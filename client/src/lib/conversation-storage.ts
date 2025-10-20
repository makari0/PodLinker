import localforage from 'localforage';
import type { Message } from '@shared/schema';

// Configure localforage
localforage.config({
  name: 'Elyon',
  storeName: 'conversations',
  description: 'Local storage for Elyon conversations'
});

export interface Conversation {
  id: string;
  title: string;
  messages: Message[];
  createdAt: Date;
  updatedAt: Date;
}

export class ConversationStorage {
  private static instance: ConversationStorage;
  private currentConversationId: string | null = null;

  static getInstance(): ConversationStorage {
    if (!ConversationStorage.instance) {
      ConversationStorage.instance = new ConversationStorage();
    }
    return ConversationStorage.instance;
  }

  // Generate conversation title from first user message
  private generateTitle(messages: Message[]): string {
    const firstUserMessage = messages.find(m => m.role === 'user');
    if (firstUserMessage) {
      const content = firstUserMessage.content.trim();
      return content.length > 50 ? content.substring(0, 50) + '...' : content;
    }
    return 'محادثة جديدة';
  }

  // Create new conversation
  async createConversation(messages: Message[] = []): Promise<string> {
    const id = `conv_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const now = new Date();
    
    const conversation: Conversation = {
      id,
      title: this.generateTitle(messages),
      messages,
      createdAt: now,
      updatedAt: now
    };

    await localforage.setItem(id, conversation);
    this.currentConversationId = id;
    return id;
  }

  // Get all conversations (sorted by updatedAt desc)
  async getAllConversations(): Promise<Conversation[]> {
    const conversations: Conversation[] = [];
    
    await localforage.iterate<Conversation, void>((conversation) => {
      conversations.push(conversation);
    });

    return conversations.sort((a, b) => 
      new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  }

  // Get specific conversation
  async getConversation(id: string): Promise<Conversation | null> {
    return await localforage.getItem<Conversation>(id);
  }

  // Update conversation messages
  async updateConversation(id: string, messages: Message[]): Promise<void> {
    const conversation = await this.getConversation(id);
    if (conversation) {
      conversation.messages = messages;
      conversation.updatedAt = new Date();
      conversation.title = this.generateTitle(messages);
      await localforage.setItem(id, conversation);
    }
  }

  // Delete conversation
  async deleteConversation(id: string): Promise<void> {
    await localforage.removeItem(id);
    if (this.currentConversationId === id) {
      this.currentConversationId = null;
    }
  }

  // Get current conversation ID
  getCurrentConversationId(): string | null {
    return this.currentConversationId;
  }

  // Set current conversation ID
  setCurrentConversationId(id: string | null): void {
    this.currentConversationId = id;
  }

  // Clear all conversations
  async clearAllConversations(): Promise<void> {
    await localforage.clear();
    this.currentConversationId = null;
  }

  // Get current conversation messages
  async getCurrentMessages(): Promise<Message[]> {
    if (!this.currentConversationId) {
      return [];
    }
    
    const conversation = await this.getConversation(this.currentConversationId);
    return conversation?.messages || [];
  }

  // Save current messages to current conversation
  async saveCurrentMessages(messages: Message[]): Promise<void> {
    if (!this.currentConversationId) {
      // Create new conversation if none exists
      await this.createConversation(messages);
    } else {
      await this.updateConversation(this.currentConversationId, messages);
    }
  }
}

export const conversationStorage = ConversationStorage.getInstance();
