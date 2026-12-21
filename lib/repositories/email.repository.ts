/**
 * Email Repository
 *
 * Repository implementation for email management with AI features.
 */

import { SupabaseRepository } from '@/lib/data/supabase-repository';
import { getSupabaseClient } from '@/lib/data/client';
import { Filter, query, filters } from '@/lib/data';
import { escapePostgrestFilterValue } from './postgrest';

export interface Email {
  id: string;
  user_id: string;

  // Email addresses
  from_address: string;
  to_addresses: string[];
  cc_addresses?: string[];
  bcc_addresses?: string[];

  // Email content
  subject: string;
  body_text?: string;
  body_html?: string;

  // Metadata
  attachments?: Array<{
    id: string;
    name: string;
    size: number;
    type: string;
    url: string;
  }>;
  folder: 'inbox' | 'sent' | 'drafts' | 'trash' | 'archive' | 'spam' | 'important';
  is_read: boolean;
  is_starred: boolean;
  is_important: boolean;

  // Threading and organization
  thread_id?: string;
  labels?: string[];

  // AI categorization
  ai_category?: string;
  ai_priority?: number;
  ai_summary?: string;

  // Timestamps
  received_at?: string;
  sent_at?: string;
  created_at: string;
  updated_at: string;
}

export interface EmailDraft {
  id: string;
  user_id: string;

  to_addresses?: string[];
  cc_addresses?: string[];
  bcc_addresses?: string[];

  subject?: string;
  body_text?: string;
  body_html?: string;

  attachments?: Array<{
    id: string;
    name: string;
    size: number;
    type: string;
    url: string;
  }>;

  reply_to_email_id?: string;
  forward_email_id?: string;

  created_at: string;
  updated_at: string;
}

export interface EmailTemplate {
  id: string;
  user_id: string;

  name: string;
  description?: string;

  subject: string;
  body_text?: string;
  body_html?: string;

  tags?: string[];
  usage_count: number;

  created_at: string;
  updated_at: string;
}

/**
 * Email Repository with additional helper methods
 */
export class EmailRepository extends SupabaseRepository<Email> {
  private draftsRepo: SupabaseRepository<EmailDraft>;
  private templatesRepo: SupabaseRepository<EmailTemplate>;

  constructor() {
    super('emails', getSupabaseClient());
    this.draftsRepo = new SupabaseRepository<EmailDraft>('email_drafts', getSupabaseClient());
    this.templatesRepo = new SupabaseRepository<EmailTemplate>('email_templates', getSupabaseClient());
  }

  /**
   * Get emails by folder
   */
  async getByFolder(folder: Email['folder']): Promise<Email[]> {
    return this.findAll(
      query<Email>()
        .whereEquals('folder', folder)
        .orderBy('received_at', 'desc')
        .orderBy('created_at', 'desc')
        .build()
    );
  }

  /**
   * Get unread emails count
   */
  async getUnreadCount(folder?: Email['folder']): Promise<number> {
    const filter = query<Email>()
      .whereEquals('is_read', false);

    if (folder) {
      filter.whereEquals('folder', folder);
    }

    return this.count(filter.build());
  }

  /**
   * Get starred emails
   */
  async getStarred(): Promise<Email[]> {
    return this.findAll(
      query<Email>()
        .whereEquals('is_starred', true)
        .orderBy('received_at', 'desc')
        .build()
    );
  }

  /**
   * Get important emails
   */
  async getImportant(): Promise<Email[]> {
    return this.findAll(
      query<Email>()
        .whereEquals('folder', 'important')
        .orderBy('received_at', 'desc')
        .build()
    );
  }

  /**
   * Mark email as read
   */
  async markAsRead(id: string): Promise<Email> {
    return this.update(id, { is_read: true });
  }

  /**
   * Mark email as unread
   */
  async markAsUnread(id: string): Promise<Email> {
    return this.update(id, { is_read: false });
  }

  /**
   * Toggle star
   */
  async toggleStar(id: string): Promise<Email> {
    const email = await this.find(id);
    if (!email) throw new Error('Email not found');
    return this.update(id, { is_starred: !email.is_starred });
  }

  /**
   * Move to folder
   */
  async moveToFolder(id: string, folder: Email['folder']): Promise<Email> {
    return this.update(id, { folder });
  }

  /**
   * Move multiple emails to folder (batch operation)
   */
  async moveManyToFolder(ids: string[], folder: Email['folder']): Promise<void> {
    await Promise.all(ids.map((id) => this.moveToFolder(id, folder)));
  }

  /**
   * Search emails
   */
  async searchEmails(searchQuery: string, folder?: Email['folder']): Promise<Email[]> {
    const filterBuilder = query<Email>();

    if (folder) {
      filterBuilder.whereEquals('folder', folder);
    }

    // Full-text search across subject and body
    // Note: For proper implementation, use Supabase's full-text search
    // For now, we'll use a simple ILIKE search
    // PostgREST splits `or()` on commas and gives `()` and `.` structural
    // meaning, so the user-typed query is quoted and escaped before it is
    // embedded in a filter value (see escapePostgrestFilterValue).
    const lowerQuery = escapePostgrestFilterValue(searchQuery);

    const { data, error } = await getSupabaseClient()
      .from('emails')
      .select('*')
      .or(
        `subject.ilike.${lowerQuery},body_text.ilike.${lowerQuery},from_address.ilike.${lowerQuery}`
      )
      .eq('folder', folder || 'inbox')
      .order('received_at', { ascending: false });

    if (error) throw error;
    return (data || []) as Email[];
  }

  /**
   * Get emails by thread
   */
  async getByThread(threadId: string): Promise<Email[]> {
    return this.findAll(
      query<Email>()
        .whereEquals('thread_id', threadId)
        .orderBy('received_at', 'asc')
        .build()
    );
  }

  /**
   * Get emails by label
   */
  async getByLabel(label: string): Promise<Email[]> {
    const { data, error } = await getSupabaseClient()
      .from('emails')
      .select('*')
      .contains('labels', [label])
      .order('received_at', { ascending: false });

    if (error) throw error;
    return (data || []) as Email[];
  }

  /**
   * Add label to email
   */
  async addLabel(id: string, label: string): Promise<Email> {
    const email = await this.find(id);
    if (!email) throw new Error('Email not found');

    const labels = email.labels || [];
    if (labels.includes(label)) return email;

    return this.update(id, { labels: [...labels, label] });
  }

  /**
   * Remove label from email
   */
  async removeLabel(id: string, label: string): Promise<Email> {
    const email = await this.find(id);
    if (!email) throw new Error('Email not found');

    const labels = (email.labels || []).filter((l) => l !== label);
    return this.update(id, { labels });
  }

  /**
   * Set AI categorization
   */
  async setAICategory(id: string, category: string, priority: number, summary?: string): Promise<Email> {
    return this.update(id, {
      ai_category: category,
      ai_priority: priority,
      ai_summary: summary,
    });
  }

  /**
   * Get emails by AI category
   */
  async getByAICategory(category: string): Promise<Email[]> {
    return this.findAll(
      query<Email>()
        .whereEquals('ai_category', category)
        .orderBy('ai_priority', 'desc')
        .orderBy('received_at', 'desc')
        .build()
    );
  }

  /**
   * Get recent emails (last N days)
   */
  async getRecentEmails(days: number = 7, folder?: Email['folder']): Promise<Email[]> {
    const filterBuilder = query<Email>();

    if (folder) {
      filterBuilder.whereEquals('folder', folder);
    }

    return this.findAll(filters.recent<Email>(days));
  }

  // ========================================
  // Draft Management
  // ========================================

  /**
   * Get all drafts
   */
  async getDrafts(): Promise<EmailDraft[]> {
    return this.draftsRepo.findAll(
      query<EmailDraft>()
        .orderBy('updated_at', 'desc')
        .build()
    );
  }

  /**
   * Create draft
   */
  async createDraft(data: Partial<EmailDraft>): Promise<EmailDraft> {
    return this.draftsRepo.create(data);
  }

  /**
   * Update draft
   */
  async updateDraft(id: string, data: Partial<EmailDraft>): Promise<EmailDraft> {
    return this.draftsRepo.update(id, data);
  }

  /**
   * Delete draft
   */
  async deleteDraft(id: string): Promise<void> {
    return this.draftsRepo.delete(id);
  }

  /**
   * Send draft (convert to sent email)
   */
  async sendDraft(draftId: string): Promise<Email> {
    const draft = await this.draftsRepo.find(draftId);
    if (!draft) throw new Error('Draft not found');

    // Create email from draft
    const email = await this.create({
      user_id: draft.user_id,
      from_address: 'you@example.com', // This should come from user settings
      to_addresses: draft.to_addresses || [],
      cc_addresses: draft.cc_addresses || [],
      bcc_addresses: draft.bcc_addresses || [],
      subject: draft.subject || '',
      body_text: draft.body_text,
      body_html: draft.body_html,
      attachments: draft.attachments,
      folder: 'sent',
      is_read: true,
      is_starred: false,
      is_important: false,
      sent_at: new Date().toISOString(),
    });

    // Delete draft
    await this.deleteDraft(draftId);

    return email;
  }

  // ========================================
  // Template Management
  // ========================================

  /**
   * Get all templates
   */
  async getTemplates(): Promise<EmailTemplate[]> {
    return this.templatesRepo.findAll(
      query<EmailTemplate>()
        .orderBy('name', 'asc')
        .build()
    );
  }

  /**
   * Get template by ID
   */
  async getTemplate(id: string): Promise<EmailTemplate | null> {
    return this.templatesRepo.find(id);
  }

  /**
   * Create template
   */
  async createTemplate(data: Partial<EmailTemplate>): Promise<EmailTemplate> {
    return this.templatesRepo.create({
      ...data,
      usage_count: 0,
    });
  }

  /**
   * Update template
   */
  async updateTemplate(id: string, data: Partial<EmailTemplate>): Promise<EmailTemplate> {
    return this.templatesRepo.update(id, data);
  }

  /**
   * Delete template
   */
  async deleteTemplate(id: string): Promise<void> {
    return this.templatesRepo.delete(id);
  }

  /**
   * Increment template usage
   */
  async incrementTemplateUsage(id: string): Promise<EmailTemplate> {
    const template = await this.templatesRepo.find(id);
    if (!template) throw new Error('Template not found');

    return this.templatesRepo.update(id, {
      usage_count: template.usage_count + 1,
    });
  }

  /**
   * Get most used templates
   */
  async getMostUsedTemplates(limit: number = 5): Promise<EmailTemplate[]> {
    return this.templatesRepo.findAll(
      query<EmailTemplate>()
        .orderBy('usage_count', 'desc')
        .limit(limit)
        .build()
    );
  }

  /**
   * Search templates
   */
  async searchTemplates(searchQuery: string): Promise<EmailTemplate[]> {
    const lowerQuery = `%${searchQuery.toLowerCase()}%`;

    const { data, error } = await getSupabaseClient()
      .from('email_templates')
      .select('*')
      .or(
        `name.ilike.${lowerQuery},description.ilike.${lowerQuery},subject.ilike.${lowerQuery}`
      )
      .order('name', { ascending: true });

    if (error) throw error;
    return (data || []) as EmailTemplate[];
  }

  // ========================================
  // Utility Methods
  // ========================================

  /**
   * Generate thread ID from subject
   */
  generateThreadId(subject: string): string {
    // Remove Re:, Fwd:, etc.
    const cleanSubject = subject
      .replace(/^(Re:|Fwd?:|RE:|FWD?:)\s*/gi, '')
      .trim()
      .toLowerCase();

    // Simple hash function
    let hash = 0;
    for (let i = 0; i < cleanSubject.length; i++) {
      const char = cleanSubject.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return `thread_${Math.abs(hash)}`;
  }

  /**
   * Extract email addresses from string
   */
  extractEmailAddresses(text: string): string[] {
    const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
    return text.match(emailRegex) || [];
  }

  /**
   * Check if email contains invitation
   */
  detectInvitation(email: Email): boolean {
    const invitationKeywords = [
      'meeting',
      'calendar',
      'invite',
      'invitation',
      'event',
      'schedule',
      'appointment',
    ];

    const text = `${email.subject} ${email.body_text || ''}`.toLowerCase();

    return invitationKeywords.some((keyword) => text.includes(keyword));
  }

  /**
   * Check if email contains task
   */
  detectTask(email: Email): boolean {
    const taskKeywords = [
      'todo',
      'task',
      'action item',
      'please',
      'could you',
      'need to',
      'deadline',
      'due',
    ];

    const text = `${email.subject} ${email.body_text || ''}`.toLowerCase();

    return taskKeywords.some((keyword) => text.includes(keyword));
  }
}

// Export singleton instance
export const emailRepository = new EmailRepository();
