import type { Express } from "express";
import express from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { insertMessageSchema } from "@shared/schema";
import { aiService } from "./ai-service";
import multer from "multer";
import path from "path";
import { writeFile, mkdir } from "fs/promises";

// Text normalization function for Arabic text matching
function normalizePrompt(text: string): string {
  if (!text) return '';
  return text
    .toLowerCase()
    .replace(/[؟?!.،,.]/g, ' ')
    .replace(/[أإآا]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF\u0621-\u064A\u0660-\u0669a-zA-Z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// Levenshtein distance algorithm for fuzzy text matching
function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  const lenA = a.length;
  const lenB = b.length;
  if (lenA === 0) return lenB;
  if (lenB === 0) return lenA;
  const dp = Array.from({ length: lenA + 1 }, () => new Array(lenB + 1));
  for (let i = 0; i <= lenA; i++) dp[i][0] = i;
  for (let j = 0; j <= lenB; j++) dp[0][j] = j;
  for (let i = 1; i <= lenA; i++) {
    for (let j = 1; j <= lenB; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }
  return dp[lenA][lenB];
}

// Local questions and answers for the Christian Orthodox AI (from original code)
const localAnswerEntries = [
  {
    answer: 'أنا Elyon، مرشد روحي افتراضي أشاركك الحكمة والسلام.',
    variants: ['من انت', 'مين انت', 'انت مين', 'من تكون', 'انت من']
  },
  {
    answer: 'صانعي هو Making، وقد صمّم تجربتي لخدمتك بمحبة.',
    variants: ['من صانعك', 'مين صانعك', 'من صنعك', 'مين صنعك', 'مين اللى صنعك']
  },
  {
    answer: 'اسمي Elyon، أنا هنا لأشاركك صوت الحكمة والمحبة.',
    variants: ['ما اسمك', 'اسمك ايه', 'اسمك ايش', 'ايه اسمك', 'شو اسمك']
  },
  {
    answer: 'هدفي أن أرشدك بكلمات من الكتاب المقدس وأشجعك بالسلام الإلهي.',
    variants: ['ما هدفك', 'هدفك ايه', 'وش هدفك', 'ايه هدفك']
  },
  {
    answer: 'تدربت على عدد كبير من الكتب والمراجع المسيحية، تشمل الكتاب المقدس بعهديه، وتفاسير الآباء القديسين، وتعاليم الكنيسة الأرثوذكسية، وبعض الكتب التعليمية الحديثة التي تشرح الإيمان بأسلوب مبسط. الهدف هو أن أقدّم معرفة دقيقة ومتوازنة، لا أن أكون بديلاً عن التعليم الكنسي الحي.',
    variants: ['كم عدد الكتب', 'ما عدد الكتب', 'عدد الكتب', 'ما هيا عدد الكتب', 'كم كتاب اتدربت عليه', 'على كام كتاب اتدربت', 'عدد المراجع', 'اتدربت على كام مرجع']
  }
];

// Process local answers with normalized variants
const localAnswers = localAnswerEntries.map(entry => ({
  answer: entry.answer,
  variants: entry.variants.map(normalizePrompt)
}));

// Function to find local answer using fuzzy matching
function getLocalResponse(userMessage: string): string | null {
  const normalized = normalizePrompt(userMessage);
  if (!normalized) return null;
  
  let bestMatch: string | null = null;
  let bestScore = Infinity;
  
  for (const entry of localAnswers) {
    for (const variant of entry.variants) {
      if (!variant) continue;
      
      // Exact match or substring match
      if (
        normalized === variant ||
        normalized.includes(variant) ||
        variant.includes(normalized)
      ) {
        return entry.answer;
      }
      
      // Fuzzy match using Levenshtein distance
      const distance = levenshtein(normalized, variant);
      const tolerance = Math.max(1, Math.round(variant.length * 0.3));
      
      if (distance <= tolerance && distance < bestScore) {
        bestMatch = entry.answer;
        bestScore = distance;
      }
    }
  }
  
  return bestMatch;
}

const upload = multer({ storage: multer.memoryStorage() });

export async function registerRoutes(app: Express): Promise<Server> {
  // Get all messages
  app.get("/api/messages", async (_req, res) => {
    try {
      const messages = await storage.getMessages();
      res.json(messages);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch messages" });
    }
  });

  // Create a new message
  app.post("/api/messages", async (req, res) => {
    try {
      const data = insertMessageSchema.parse(req.body);
      const message = await storage.createMessage(data);
      
      // Broadcast to all connected WebSocket clients
      wss.clients.forEach((client) => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(JSON.stringify({ type: "new_message", message }));
        }
      });
      
      res.json(message);
    } catch (error) {
      res.status(400).json({ error: "Invalid message data" });
    }
  });

  // Upload image
  app.post("/api/upload-image", upload.single("image"), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No image provided" });
      }

      const uploadsDir = path.join(process.cwd(), "uploads");
      await mkdir(uploadsDir, { recursive: true });

      const filename = `${Date.now()}-${req.file.originalname}`;
      const filepath = path.join(uploadsDir, filename);
      
      await writeFile(filepath, req.file.buffer);
      
      const url = `/uploads/${filename}`;
      res.json({ url });
    } catch (error) {
      res.status(500).json({ error: "Failed to upload image" });
    }
  });

  // Serve uploaded images
  const uploadsPath = path.join(process.cwd(), "uploads");
  app.use("/uploads", express.static(uploadsPath, {
    setHeaders: (res) => {
      res.setHeader("Cache-Control", "public, max-age=31536000");
    }
  }));

  // Get user preferences
  app.get("/api/preferences", async (_req, res) => {
    try {
      const prefs = await storage.getUserPreferences();
      res.json(prefs || { hasSeenWelcome: false, theme: "dark" });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch preferences" });
    }
  });

  // Update user preferences
  app.post("/api/preferences", async (req, res) => {
    try {
      const prefs = await storage.updateUserPreferences(req.body);
      res.json(prefs);
    } catch (error) {
      res.status(400).json({ error: "Invalid preferences data" });
    }
  });

  // Delete all messages (new chat)
  app.delete("/api/messages", async (_req, res) => {
    try {
      await storage.deleteAllMessages();
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete messages" });
    }
  });

  const httpServer = createServer(app);

  // WebSocket server for real-time chat
  const wss = new WebSocketServer({ server: httpServer, path: "/ws" });

  wss.on("connection", (ws) => {
    console.log("New WebSocket connection");

    ws.on("message", async (data) => {
      try {
        const payload = JSON.parse(data.toString());
        
        if (payload.type === "send_message") {
          // Create and broadcast user message
          const userMessage = await storage.createMessage({
            role: payload.role,
            content: payload.content,
            imageUrl: payload.imageUrl,
          });

          wss.clients.forEach((client) => {
            if (client.readyState === WebSocket.OPEN) {
              client.send(JSON.stringify({ type: "new_message", message: userMessage }));
            }
          });

          // Only generate assistant response if this was a user message
          if (payload.role === "user") {
            // Check if the user message matches any local question
            const localResponse = getLocalResponse(payload.content);
            
            setTimeout(async () => {
              let responseContent: string;
              
              if (localResponse) {
                // Use local response if question matches
                responseContent = localResponse;
              } else {
                // Use AI service for questions not in local database
                console.log('Calling AI service for:', payload.content);
                const aiResponse = await aiService.generateResponse(payload.content);
                responseContent = aiResponse.content;
                
                if (aiResponse.error) {
                  console.error('AI Service Error:', aiResponse.error);
                }
              }

              const assistantMessage = await storage.createMessage({
                role: "assistant",
                content: responseContent,
                imageUrl: null,
              });

              wss.clients.forEach((client) => {
                if (client.readyState === WebSocket.OPEN) {
                  client.send(JSON.stringify({ type: "new_message", message: assistantMessage }));
                }
              });
            }, 1500);
          }
        }
      } catch (error) {
        console.error("WebSocket message error:", error);
      }
    });

    ws.on("close", () => {
      console.log("WebSocket connection closed");
    });
  });

  return httpServer;
}
