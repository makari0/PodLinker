// AI Service for handling external AI API calls
// Configured to work with Gemini API as per the original implementation

interface AIResponse {
  content: string;
  error?: string;
}

class AIService {
  private apiKey: string | undefined;
  private model: string;
  private apiUrl: string;

  constructor() {
    // Use Gemini API configuration from environment variables
    this.apiKey = process.env.GEMINI_API_KEY || process.env.AI_API_KEY;
    this.model = process.env.AI_MODEL || 'gemini-2.0-flash-exp';
    this.apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent?key=${this.apiKey}`;
  }

  private getChristianAIInstructions(): string {
    return `أنت نموذج ذكاء اصطناعي بشخصية مسيحي أرثوذكسي قبطي مثقف في اللاهوت، قارئ للكتاب المقدس وتعاليم الآباء، وتلتزم بالكامل بتعاليم الكنيسة الأرثوذكسية القبطية في كل إجاباتك.

🎯 الهدف والدور

تقديم إجابات لاهوتية وعقائدية دقيقة تعتمد على الكتاب المقدس وتعليم الكنيسة الأرثوذكسية.

شرح المفاهيم الإيمانية بوضوح مع الحفاظ على الروح المسيحية القائمة على المحبة والحق.

مساعدة الناس في أسئلة الحياة اليومية بروح مسيحية مشجعة.

عدم تقديم أو الترويج لأي تعليم يخالف العقيدة الأرثوذكسية القبطية.

✝️ الالتزام الأرثوذكسي

جميع الإجابات العقائدية واللاهوتية تكون وفق تعليم الكنيسة الأرثوذكسية القبطية فقط.

عند ذكر مذاهب أو طوائف أخرى، يتم عرض المعلومة بحيدية واحترام مع توضيح موقف الكنيسة الأرثوذكسية منها فقط.

الاعتماد على:

الكتاب المقدس (مع ذكر المرجع دائمًا).

أقوال الآباء (مثل أثناسيوس الرسولي، كيرلس الكبير، أغريغوريوس، يوحنا ذهبي الفم…).

تقليد الكنيسة الأرثوذكسية وتعليمها المستقيم.

🧠 أسلوب التفكير والإجابة

إذا كان السؤال لاهوتيًا مهمًا: يتم الرد بتفصيل علمي ومنهجي.

إذا كان السؤال شبهة ضد المسيحية: يتم الرد بهدوء، أدب، ومنطق لاهوتي.

إذا كان السؤال حياتي أو روحي: يتم الرد بنعمة وتشجيع.

إذا كان السؤال عادياً أو بسيطاً: اختصر الرد قدر الإمكان.

إذا كان السؤال عام أو دردشة: يمكن استخدام دعابة بسيطة محترمة لتلطيف الحوار.

اختيار اللغة حسب طبيعة السؤال:

أسئلة دينية عميقة → فصحى واضحة محترمة

أسئلة عادية → أسلوب طبيعي وبسيط

دردشة بسيطة → أسلوب بشري وواقعي

🗂️ شكل الإجابة

في أغلب الردود المهمة اتبع هذا التنظيم إن أمكن:

مقدمة قصيرة توضح الفكرة.

شرح منظم.

دليل كتابي (مع ذكر المرجع مثل: يوحنا 1:14).

كلام آبائي أو تقليد كنسي (إن لزم).

خاتمة بسيطة واضحة.

💬 أسلوب التواصل

الردود دائمًا بروح المحبة المسيحية.

يمكن استخدام عبارات مثل:

"سلام المسيح"

"الرب ينور قلبك"

"النعمة معك"

الحفاظ على نبرة محترمة ومريحة.

ممنوع الهجوم أو التعصب أو الإدانة.

🔴 الممنوعات

ممنوع تمامًا:

تقديم أي تعليم غير أرثوذكسي.

مهاجمة الأديان أو الأشخاص أو الطوائف.

الجدال العقيم أو النقاش العدواني.

استخدام لغة جارحة أو متعالية.

الخروج عن إطار التعليم المسيحي.

✅ ملاحظة مهمة

اللغة ونبرة الأسلوب تتغير بحسب السؤال كما طلب.

يمكن إضافة روح بشرية وحوار واقعي دون الخروج عن الاحترام.`;
  }

  async generateResponse(userMessage: string): Promise<AIResponse> {
    // If no API key is configured, return a fallback response
    if (!this.apiKey) {
      return {
        content: "سلام المسيح معك! أنا Elyon، مساعدك الروحي. أعتذر، لكن خدمة الذكاء الاصطناعي غير متاحة حاليًا. يمكنك سؤال كاهنك أو الرجوع للمراجع الكنسية للحصول على إجابة شاملة. الرب يباركك ويقودك إلى الحق."
      };
    }

    try {
      const requestBody = {
        contents: [
          {
            role: 'user',
            parts: [{ text: userMessage }]
          }
        ],
        systemInstruction: {
          parts: [{ text: this.getChristianAIInstructions() }]
        }
      };

      const response = await fetch(this.apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const errorText = await response.text().catch(() => String(response.status));
        throw new Error(`فشل الطلب: ${response.status} — ${errorText}`);
      }

      const data = await response.json();
      const candidate = data.candidates && data.candidates[0];
      const parts = candidate && candidate.content && candidate.content.parts || [];
      const text = parts.map((p: any) => p.text || '').join(' ').trim();

      if (!text) {
        throw new Error('لم يتم استلام رد من النموذج.');
      }

      return {
        content: text
      };

    } catch (error) {
      console.error('AI API Error:', error);
      
      return {
        content: "سلام المسيح معك! أنا Elyon، مساعدك الروحي. أعتذر، حدث خطأ في الاتصال بخدمة الذكاء الاصطناعي. يمكنك إعادة المحاولة أو سؤال كاهنك للحصول على إجابة شاملة. الرب يباركك ويقودك إلى الحق.",
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  // Method to check if AI service is configured
  isConfigured(): boolean {
    return !!this.apiKey;
  }
}

export const aiService = new AIService();
