/**
 * AI Chat Repository
 *
 * Repository for managing AI chat conversations and messages
 */

import { createClient } from '@supabase/supabase-js';
import type { AIMessage } from '@/lib/ai/types';

export interface Conversation {
  id: string;
  user_id: string;
  title: string;
  model?: string;
  provider?: string;
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
  tool_calls?: any;
  tool_call_id?: string;
  tokens?: number;
  cost?: number;
  created_at: string;
}

/**
 * Repository for AI chat conversations and messages
 */
export class AIChatRepository {
  private supabase;

  constructor(supabaseUrl: string, supabaseKey: string) {
    this.supabase = createClient(supabaseUrl, supabaseKey);
  }

  // ==================== Conversations ====================

  /**
   * Get all conversations for a user
   */
  async getConversations(userId: string): Promise<Conversation[]> {
    const { data, error } = await this.supabase
      .from('ai_conversations')
      .select('*')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false });

    if (error) throw error;
    return data || [];
  }

  /**
   * Get a single conversation by ID
   */
  async getConversation(conversationId: string): Promise<Conversation | null> {
    const { data, error } = await this.supabase
      .from('ai_conversations')
      .select('*')
      .eq('id', conversationId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw error;
    }
    return data;
  }

  /**
   * Create a new conversation
   */
  async createConversation(
    userId: string,
    title: string,
    model?: string,
    provider?: string
  ): Promise<Conversation> {
    const { data, error } = await this.supabase
      .from('ai_conversations')
      .insert({
        user_id: userId,
        title,
        model,
        provider,
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  /**
   * Update conversation metadata
   */
  async updateConversation(
    conversationId: string,
    updates: Partial<Pick<Conversation, 'title' | 'model' | 'provider'>>
  ): Promise<Conversation> {
    const { data, error } = await this.supabase
      .from('ai_conversations')
      .update(updates)
      .eq('id', conversationId)
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  /**
   * Delete a conversation (cascades to messages)
   */
  async deleteConversation(conversationId: string): Promise<void> {
    const { error } = await this.supabase
      .from('ai_conversations')
      .delete()
      .eq('id', conversationId);

    if (error) throw error;
  }

  // ==================== Messages ====================

  /**
   * Get all messages for a conversation
   */
  async getMessages(conversationId: string): Promise<Message[]> {
    const { data, error } = await this.supabase
      .from('ai_messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true });

    if (error) throw error;
    return data || [];
  }

  /**
   * Add a single message to a conversation
   */
  async addMessage(
    conversationId: string,
    role: Message['role'],
    content: string,
    options?: {
      tool_calls?: any;
      tool_call_id?: string;
      tokens?: number;
      cost?: number;
    }
  ): Promise<Message> {
    const { data, error } = await this.supabase
      .from('ai_messages')
      .insert({
        conversation_id: conversationId,
        role,
        content,
        ...options,
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  /**
   * Add multiple messages in a batch
   */
  async addMessages(
    conversationId: string,
    messages: Array<{
      role: Message['role'];
      content: string;
      tool_calls?: any;
      tool_call_id?: string;
      tokens?: number;
      cost?: number;
    }>
  ): Promise<Message[]> {
    const records = messages.map((msg) => ({
      conversation_id: conversationId,
      ...msg,
    }));

    const { data, error } = await this.supabase
      .from('ai_messages')
      .insert(records)
      .select();

    if (error) throw error;
    return data || [];
  }

  /**
   * Delete all messages in a conversation
   */
  async deleteMessages(conversationId: string): Promise<void> {
    const { error } = await this.supabase
      .from('ai_messages')
      .delete()
      .eq('conversation_id', conversationId);

    if (error) throw error;
  }

  /**
   * Convert AI messages to database format
   */
  async convertAndSaveMessages(
    conversationId: string,
    aiMessages: AIMessage[]
  ): Promise<Message[]> {
    const messages = aiMessages.map((msg) => ({
      role: msg.role as Message['role'],
      content: msg.content,
      tool_calls: msg.tool_calls ? JSON.stringify(msg.tool_calls) : undefined,
      tool_call_id: msg.tool_call_id,
    }));

    return this.addMessages(conversationId, messages);
  }

  // ==================== Real-time ====================

  /**
   * Subscribe to conversation updates
   */
  subscribeToConversations(
    userId: string,
    callback: (payload: any) => void
  ): () => void {
    const channel = this.supabase
      .channel('ai_conversations_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'ai_conversations',
          filter: `user_id=eq.${userId}`,
        },
        callback
      )
      .subscribe();

    return () => {
      channel.unsubscribe();
    };
  }

  /**
   * Subscribe to message updates for a conversation
   */
  subscribeToMessages(
    conversationId: string,
    callback: (payload: any) => void
  ): () => void {
    const channel = this.supabase
      .channel('ai_messages_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'ai_messages',
          filter: `conversation_id=eq.${conversationId}`,
        },
        callback
      )
      .subscribe();

    return () => {
      channel.unsubscribe();
    };
  }

  // ==================== Export ====================

  /**
   * Export conversation as Markdown
   */
  async exportConversationAsMarkdown(conversationId: string): Promise<string> {
    const conversation = await this.getConversation(conversationId);
    const messages = await this.getMessages(conversationId);

    if (!conversation) throw new Error('Conversation not found');

    let markdown = `# ${conversation.title}\n\n`;
    markdown += `**Model:** ${conversation.model || 'Unknown'}\n`;
    markdown += `**Provider:** ${conversation.provider || 'Unknown'}\n`;
    markdown += `**Created:** ${new Date(conversation.created_at).toLocaleString()}\n\n`;
    markdown += `---\n\n`;

    for (const msg of messages) {
      const timestamp = new Date(msg.created_at).toLocaleTimeString();
      const role = msg.role.charAt(0).toUpperCase() + msg.role.slice(1);

      markdown += `### ${role} (${timestamp})\n\n`;
      markdown += `${msg.content}\n\n`;

      if (msg.tokens) {
        markdown += `*Tokens: ${msg.tokens}*\n\n`;
      }
    }

    return markdown;
  }

  /**
   * Export conversation as JSON
   */
  async exportConversationAsJSON(conversationId: string): Promise<string> {
    const conversation = await this.getConversation(conversationId);
    const messages = await this.getMessages(conversationId);

    if (!conversation) throw new Error('Conversation not found');

    const exportData = {
      conversation,
      messages,
      exported_at: new Date().toISOString(),
    };

    return JSON.stringify(exportData, null, 2);
  }

  // ==================== Statistics ====================

  /**
   * Get conversation statistics
   */
  async getConversationStats(conversationId: string): Promise<{
    messageCount: number;
    totalTokens: number;
    totalCost: number;
  }> {
    const { data, error } = await this.supabase
      .from('ai_messages')
      .select('tokens, cost')
      .eq('conversation_id', conversationId);

    if (error) throw error;

    const messageCount = data?.length || 0;
    const totalTokens = data?.reduce((sum, msg) => sum + (msg.tokens || 0), 0) || 0;
    const totalCost = data?.reduce((sum, msg) => sum + (msg.cost || 0), 0) || 0;

    return { messageCount, totalTokens, totalCost };
  }
}
