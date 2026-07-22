'use client';
export const dynamic = 'force-dynamic';

import { useState, useMemo, useEffect, useCallback } from 'react';
import {
  Inbox, Send, Archive, Trash2, Star, Search, Plus, Reply, Forward,
  Sparkles, Loader2, Tag, Users, Calendar, CheckSquare, Paperclip,
  Mail, AlertCircle, X
} from 'lucide-react';
import { emailRepository, type Email } from '@/lib/repositories/email.repository';
import { UnifiedAIService } from '@/lib/ai/unified-service';
import { appEvents } from '@/lib/events';
import { useAuth } from '@/hooks/use-auth';

interface Folder {
  id: 'inbox' | 'sent' | 'drafts' | 'archive' | 'trash' | 'important' | 'spam';
  label: string;
  icon: typeof Inbox;
  count: number;
}

export default function EmailApp() {
  // Auth
  const { user } = useAuth();

  // State
  const [emails, setEmails] = useState<Email[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedFolder, setSelectedFolder] = useState<Folder['id']>('inbox');
  const [selectedEmailId, setSelectedEmailId] = useState<string | null>(null);
  const [showCompose, setShowCompose] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [aiSuggestions, setAiSuggestions] = useState<string[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [categorizingEmail, setCategorizingEmail] = useState<string | null>(null);

  // AI Service
  const aiService = useMemo(() => new UnifiedAIService({ userId: user?.id }), [user?.id]);

  // Folder counts
  const folders: Folder[] = useMemo(() => [
    { id: 'inbox', label: 'Inbox', icon: Inbox, count: emails.filter(e => e.folder === 'inbox').length },
    { id: 'sent', label: 'Sent', icon: Send, count: emails.filter(e => e.folder === 'sent').length },
    { id: 'drafts', label: 'Drafts', icon: Mail, count: emails.filter(e => e.folder === 'drafts').length },
    { id: 'important', label: 'Important', icon: Star, count: emails.filter(e => e.folder === 'important').length },
    { id: 'archive', label: 'Archive', icon: Archive, count: emails.filter(e => e.folder === 'archive').length },
    { id: 'spam', label: 'Spam', icon: AlertCircle, count: emails.filter(e => e.folder === 'spam').length },
    { id: 'trash', label: 'Trash', icon: Trash2, count: emails.filter(e => e.folder === 'trash').length },
  ], [emails]);

  // Filtered emails
  const filteredEmails = useMemo(() => {
    let result = emails.filter(email => email.folder === selectedFolder);
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(
        email =>
          email.subject.toLowerCase().includes(query) ||
          email.from_address.toLowerCase().includes(query) ||
          email.body_text?.toLowerCase().includes(query)
      );
    }
    return result.sort((a, b) => {
      const dateA = new Date(a.received_at || a.created_at).getTime();
      const dateB = new Date(b.received_at || b.created_at).getTime();
      return dateB - dateA;
    });
  }, [emails, selectedFolder, searchQuery]);

  // Selected email
  const selectedEmail = useMemo(
    () => emails.find(email => email.id === selectedEmailId) || null,
    [emails, selectedEmailId]
  );

  // Load emails
  const loadEmails = useCallback(async () => {
    if (!user) return;

    try {
      setLoading(true);
      const data = await emailRepository.getByFolder(selectedFolder);
      setEmails(data);
    } catch (error) {
      console.error('Failed to load emails:', error);
    } finally {
      setLoading(false);
    }
  }, [selectedFolder, user]);

  // Initial load
  useEffect(() => {
    loadEmails();
  }, [loadEmails]);

  // Mark as read
  const markAsRead = async (emailId: string) => {
    try {
      await emailRepository.markAsRead(emailId);
      setEmails(prev =>
        prev.map(email => (email.id === emailId ? { ...email, is_read: true } : email))
      );
    } catch (error) {
      console.error('Failed to mark as read:', error);
    }
  };

  // Toggle star
  const toggleStar = async (emailId: string) => {
    try {
      const updated = await emailRepository.toggleStar(emailId);
      setEmails(prev =>
        prev.map(email => (email.id === emailId ? updated : email))
      );
    } catch (error) {
      console.error('Failed to toggle star:', error);
    }
  };

  // Move to folder
  const moveToFolder = async (emailId: string, folder: Folder['id']) => {
    try {
      await emailRepository.moveToFolder(emailId, folder);
      setEmails(prev =>
        prev.map(email => (email.id === emailId ? { ...email, folder } : email))
      );
    } catch (error) {
      console.error('Failed to move email:', error);
    }
  };

  // Generate AI smart replies
  const generateAiReplies = async (email: Email) => {
    setLoadingSuggestions(true);
    setAiSuggestions([]);

    try {
      const suggestions: string[] = [];

      // Generate 3 different types of replies
      const types = ['brief', 'detailed', 'friendly'];

      for (const type of types) {
        const response = await aiService.generate('content', {
          context: `Email from: ${email.from_address}
Subject: ${email.subject}
Body: ${email.body_text}

Generate a ${type} reply to this email.`,
          length: 'short',
          tone: type === 'friendly' ? 'casual' : 'professional',
        });

        suggestions.push(response.trim());
      }

      setAiSuggestions(suggestions);
    } catch (error) {
      console.error('Failed to generate AI replies:', error);
      // Fallback suggestions
      setAiSuggestions([
        'Thanks for reaching out! I\'ll review this and get back to you shortly.',
        'This sounds great. Let\'s schedule a time to discuss further.',
        'I appreciate you sharing this. Will follow up by end of week.',
      ]);
    } finally {
      setLoadingSuggestions(false);
    }
  };

  // Categorize email with AI
  const categorizeEmail = async (email: Email) => {
    setCategorizingEmail(email.id);

    try {
      // Analyze email with AI
      const analysis = await aiService.analyze(
        `Subject: ${email.subject}\n\nBody: ${email.body_text}`,
        'categorize',
        {
          categories: ['work', 'personal', 'newsletter', 'social', 'promotional', 'important'],
        }
      );

      const category = (analysis as any).category || 'general';
      const confidence = (analysis as any).confidence || 0.5;

      // Generate summary
      const summary = await aiService.generate('summary', {
        context: `Subject: ${email.subject}\n\nBody: ${email.body_text}`,
        length: 'short',
      });

      // Update email with AI data
      await emailRepository.setAICategory(email.id, category, confidence, summary);

      setEmails(prev =>
        prev.map(e =>
          e.id === email.id
            ? {
                ...e,
                ai_category: category,
                ai_priority: confidence,
                ai_summary: summary,
              }
            : e
        )
      );
    } catch (error) {
      console.error('Failed to categorize email:', error);
    } finally {
      setCategorizingEmail(null);
    }
  };

  // Handle select email
  const handleSelectEmail = (emailId: string) => {
    setSelectedEmailId(emailId);
    markAsRead(emailId);
    setAiSuggestions([]);
  };

  // Handle create contact from email
  const handleCreateContact = (email: Email) => {
    // Extract name from email (assume "Name <email@domain.com>" format)
    const match = email.from_address.match(/^(.+?)\s*<(.+?)>$/);
    const name = match ? match[1].trim() : email.from_address.split('@')[0];
    const emailAddress = match ? match[2].trim() : email.from_address;

    // Emit event
    appEvents.emit('contact.created', {
      id: `contact_${Date.now()}`,
      name,
      email: emailAddress,
    });

    alert(`Contact created: ${name}`);
  };

  // Handle create task from email
  const handleCreateTask = (email: Email) => {
    // Emit event
    appEvents.emit('task.created', {
      id: `task_${Date.now()}`,
      title: `Follow up: ${email.subject}`,
      description: email.body_text || '',
      priority: email.is_important ? 'high' : 'medium',
    });

    alert(`Task created: Follow up on "${email.subject}"`);
  };

  // Handle create calendar event from email
  const handleCreateEvent = (email: Email) => {
    // Emit event
    appEvents.emit('calendar.event.created', {
      id: `event_${Date.now()}`,
      title: email.subject,
      startTime: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // Tomorrow
      endTime: new Date(Date.now() + 25 * 60 * 60 * 1000).toISOString(), // Tomorrow + 1 hour
    });

    alert(`Calendar event created: "${email.subject}"`);
  };

  // Format date
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  return (
    <div className="flex h-full">
      {/* Folders Sidebar */}
      <aside className="w-56 border-r border-black/10 bg-black/5 text-slate-800 px-4 py-6">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-sm font-semibold text-slate-900 uppercase tracking-wide">Email</h1>
        </div>

        <button
          onClick={() => setShowCompose(true)}
          className="w-full rounded-md bg-emerald-500 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-400 flex items-center justify-center gap-2 mb-6"
        >
          <Plus size={16} />
          Compose
        </button>

        <div className="space-y-1">
          {folders.map(folder => {
            const Icon = folder.icon;
            return (
              <button
                key={folder.id}
                onClick={() => setSelectedFolder(folder.id)}
                className={`w-full flex items-center justify-between rounded-lg px-3 py-2 text-sm transition ${
                  selectedFolder === folder.id
                    ? 'bg-emerald-500/10 text-emerald-600 font-semibold'
                    : 'text-slate-700 hover:bg-black/5'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Icon size={16} />
                  {folder.label}
                </div>
                {folder.count > 0 && (
                  <span className="text-xs text-slate-500">{folder.count}</span>
                )}
              </button>
            );
          })}
        </div>
      </aside>

      {/* Email List */}
      <div className="w-80 border-r border-black/10 bg-black/5 flex flex-col">
        <div className="p-4 border-b border-black/10">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search emails..."
              className="w-full rounded-md border border-black/10 bg-white/50 pl-9 pr-3 py-2 text-sm focus:border-emerald-400 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="p-4 text-center">
              <Loader2 className="animate-spin mx-auto mb-2" size={24} />
              <div className="text-sm text-slate-500">Loading emails...</div>
            </div>
          ) : filteredEmails.length === 0 ? (
            <div className="p-4 text-center text-sm text-slate-500">
              {searchQuery ? 'No emails found' : 'No emails in this folder'}
            </div>
          ) : (
            <div className="divide-y divide-black/10">
              {filteredEmails.map(email => (
                <button
                  key={email.id}
                  onClick={() => handleSelectEmail(email.id)}
                  className={`w-full text-left px-4 py-3 transition ${
                    selectedEmailId === email.id
                      ? 'bg-emerald-500/10 border-l-2 border-emerald-500'
                      : 'hover:bg-black/5'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <div className={`text-sm truncate ${email.is_read ? 'font-normal text-slate-700' : 'font-semibold text-slate-900'}`}>
                      {email.from_address}
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      {email.is_starred && <Star size={12} className="text-amber-500 fill-amber-500" />}
                      <div className="text-xs text-slate-500">
                        {formatDate(email.received_at || email.created_at)}
                      </div>
                    </div>
                  </div>
                  <div className={`text-sm mb-1 truncate ${email.is_read ? 'text-slate-600' : 'text-slate-900 font-medium'}`}>
                    {email.subject}
                  </div>
                  <div className="text-xs text-slate-500 truncate">
                    {email.ai_summary || email.body_text?.substring(0, 100)}
                  </div>
                  {email.ai_category && (
                    <div className="mt-1 flex items-center gap-1">
                      <Tag size={10} className="text-slate-400" />
                      <span className="text-xs text-slate-500">{email.ai_category}</span>
                    </div>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Email Preview */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {selectedEmail ? (
          <>
            <div className="border-b border-black/10 bg-white/50 px-6 py-4">
              <div className="flex items-start justify-between mb-3">
                <h2 className="text-xl font-semibold text-slate-900">{selectedEmail.subject}</h2>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => toggleStar(selectedEmail.id)}
                    className="p-2 rounded-md hover:bg-black/5 transition"
                    title="Star email"
                  >
                    <Star
                      size={18}
                      className={selectedEmail.is_starred ? 'text-amber-500 fill-amber-500' : 'text-slate-400'}
                    />
                  </button>
                  <button
                    onClick={() => moveToFolder(selectedEmail.id, 'archive')}
                    className="p-2 rounded-md hover:bg-black/5 transition"
                    title="Archive"
                  >
                    <Archive size={18} className="text-slate-600" />
                  </button>
                  <button
                    onClick={() => moveToFolder(selectedEmail.id, 'trash')}
                    className="p-2 rounded-md hover:bg-black/5 transition"
                    title="Delete"
                  >
                    <Trash2 size={18} className="text-slate-600" />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-sm">
                <div>
                  <div className="font-medium text-slate-900">{selectedEmail.from_address}</div>
                  {selectedEmail.to_addresses && selectedEmail.to_addresses.length > 0 && (
                    <div className="text-slate-500">To: {selectedEmail.to_addresses.join(', ')}</div>
                  )}
                </div>
                <div className="text-slate-500">
                  {new Date(selectedEmail.received_at || selectedEmail.created_at).toLocaleString()}
                </div>
              </div>

              {/* AI Category and Summary */}
              {selectedEmail.ai_category && (
                <div className="mt-3 p-3 rounded-lg bg-emerald-500/10 border border-emerald-400/20">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2 text-sm font-medium text-emerald-700">
                      <Sparkles size={14} />
                      AI Category: {selectedEmail.ai_category}
                      {selectedEmail.ai_priority && (
                        <span className="text-xs text-emerald-600">
                          (Priority: {Math.round(selectedEmail.ai_priority * 100)}%)
                        </span>
                      )}
                    </div>
                  </div>
                  {selectedEmail.ai_summary && (
                    <div className="text-sm text-slate-700">{selectedEmail.ai_summary}</div>
                  )}
                </div>
              )}
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-6">
              <div className="whitespace-pre-wrap text-slate-700 leading-relaxed">
                {selectedEmail.body_html ? (
                  <div dangerouslySetInnerHTML={{ __html: selectedEmail.body_html }} />
                ) : (
                  selectedEmail.body_text
                )}
              </div>
            </div>

            <div className="border-t border-black/10 bg-white/50 px-6 py-4">
              <div className="flex gap-2 mb-4 flex-wrap">
                <a
                  href={`mailto:${selectedEmail.from_address}?subject=Re: ${encodeURIComponent(selectedEmail.subject)}`}
                  className="rounded-md bg-emerald-500 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-400 flex items-center gap-2"
                >
                  <Reply size={16} />
                  Reply
                </a>
                <a
                  href={`mailto:?subject=Fwd: ${encodeURIComponent(selectedEmail.subject)}&body=${encodeURIComponent(selectedEmail.body_text || '')}`}
                  className="rounded-md border border-black/10 bg-white/50 px-4 py-2 text-sm hover:bg-black/5 flex items-center gap-2"
                >
                  <Forward size={16} />
                  Forward
                </a>
                <button
                  onClick={() => generateAiReplies(selectedEmail)}
                  disabled={loadingSuggestions}
                  className="rounded-md border border-emerald-400/50 bg-emerald-500/10 px-4 py-2 text-sm text-emerald-600 hover:bg-emerald-500/20 flex items-center gap-2 disabled:opacity-50"
                >
                  {loadingSuggestions ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Sparkles size={16} />
                      AI Suggestions
                    </>
                  )}
                </button>
                {!selectedEmail.ai_category && (
                  <button
                    onClick={() => categorizeEmail(selectedEmail)}
                    disabled={categorizingEmail === selectedEmail.id}
                    className="ml-auto rounded-md border border-blue-400/50 bg-blue-500/10 px-4 py-2 text-sm text-blue-600 hover:bg-blue-500/20 flex items-center gap-2 disabled:opacity-50"
                  >
                    {categorizingEmail === selectedEmail.id ? (
                      <>
                        <Loader2 size={16} className="animate-spin" />
                        Analyzing...
                      </>
                    ) : (
                      <>
                        <Tag size={16} />
                        Categorize
                      </>
                    )}
                  </button>
                )}
              </div>

              {/* Inter-app actions */}
              <div className="flex gap-2 mb-4 flex-wrap">
                <button
                  onClick={() => handleCreateContact(selectedEmail)}
                  className="rounded-md border border-black/10 bg-white/50 px-3 py-1.5 text-xs hover:bg-black/5 flex items-center gap-1.5"
                >
                  <Users size={14} />
                  Add to Contacts
                </button>
                <button
                  onClick={() => handleCreateTask(selectedEmail)}
                  className="rounded-md border border-black/10 bg-white/50 px-3 py-1.5 text-xs hover:bg-black/5 flex items-center gap-1.5"
                >
                  <CheckSquare size={14} />
                  Create Task
                </button>
                <button
                  onClick={() => handleCreateEvent(selectedEmail)}
                  className="rounded-md border border-black/10 bg-white/50 px-3 py-1.5 text-xs hover:bg-black/5 flex items-center gap-1.5"
                >
                  <Calendar size={14} />
                  Add to Calendar
                </button>
              </div>

              {aiSuggestions.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs uppercase tracking-wide text-slate-500 mb-2">Smart Replies</div>
                  {aiSuggestions.map((suggestion, index) => (
                    <a
                      key={index}
                      href={`mailto:${selectedEmail.from_address}?subject=Re: ${encodeURIComponent(selectedEmail.subject)}&body=${encodeURIComponent(suggestion)}`}
                      className="block w-full text-left rounded-lg border border-black/10 bg-white/50 px-4 py-3 text-sm text-slate-700 hover:border-emerald-400/50 hover:bg-emerald-500/5 transition"
                    >
                      {suggestion}
                    </a>
                  ))}
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-slate-500">
            Select an email to read
          </div>
        )}
      </main>

      {/* Compose Modal */}
      {showCompose && user && (
        <ComposeModal
          onClose={() => setShowCompose(false)}
          onSend={async (email) => {
            // Create email in sent folder
            await emailRepository.create({
              ...email,
              user_id: user.id,
              from_address: user.email || 'you@example.com',
              folder: 'sent',
              is_read: true,
              is_starred: false,
              is_important: false,
              sent_at: new Date().toISOString(),
            });

            // Emit event
            appEvents.emit('email.sent', {
              id: `email_${Date.now()}`,
              subject: email.subject,
              to: email.to_addresses,
              timestamp: new Date().toISOString(),
            });

            setShowCompose(false);
            loadEmails();
          }}
        />
      )}
    </div>
  );
}

interface ComposeModalProps {
  onClose: () => void;
  onSend: (email: {
    to_addresses: string[];
    cc_addresses?: string[];
    subject: string;
    body_text: string;
  }) => void;
}

function ComposeModal({ onClose, onSend }: ComposeModalProps) {
  const [to, setTo] = useState('');
  const [cc, setCc] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [showCc, setShowCc] = useState(false);
  const [sending, setSending] = useState(false);

  const handleSend = async () => {
    if (!to || !subject) return;

    setSending(true);
    try {
      await onSend({
        to_addresses: to.split(',').map(e => e.trim()).filter(Boolean),
        cc_addresses: cc ? cc.split(',').map(e => e.trim()).filter(Boolean) : undefined,
        subject,
        body_text: body,
      });
    } catch (error) {
      console.error('Failed to send email:', error);
      alert('Failed to send email');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-2xl w-full max-w-2xl max-h-[80vh] flex flex-col">
        <div className="flex items-center justify-between border-b border-black/10 px-6 py-4">
          <h2 className="text-lg font-semibold text-slate-900">New Message</h2>
          <button
            onClick={onClose}
            className="text-slate-500 hover:text-slate-700 text-2xl leading-none"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          <div>
            <label className="text-xs uppercase tracking-wide text-slate-500 mb-2 block">To</label>
            <input
              type="text"
              value={to}
              onChange={e => setTo(e.target.value)}
              placeholder="recipient@example.com (comma-separated for multiple)"
              className="w-full rounded-md border border-black/10 bg-black/5 px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none"
              autoFocus
            />
          </div>

          {!showCc && (
            <button
              onClick={() => setShowCc(true)}
              className="text-xs text-emerald-600 hover:text-emerald-700"
            >
              + Add Cc
            </button>
          )}

          {showCc && (
            <div>
              <label className="text-xs uppercase tracking-wide text-slate-500 mb-2 block">Cc</label>
              <input
                type="text"
                value={cc}
                onChange={e => setCc(e.target.value)}
                placeholder="cc@example.com (comma-separated for multiple)"
                className="w-full rounded-md border border-black/10 bg-black/5 px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="text-xs uppercase tracking-wide text-slate-500 mb-2 block">Subject</label>
            <input
              type="text"
              value={subject}
              onChange={e => setSubject(e.target.value)}
              placeholder="Email subject"
              className="w-full rounded-md border border-black/10 bg-black/5 px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="text-xs uppercase tracking-wide text-slate-500 mb-2 block">Message</label>
            <textarea
              value={body}
              onChange={e => setBody(e.target.value)}
              placeholder="Write your message..."
              rows={12}
              className="w-full rounded-md border border-black/10 bg-black/5 px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none resize-none"
            />
          </div>
        </div>

        <div className="border-t border-black/10 px-6 py-4 flex gap-2">
          <button
            onClick={handleSend}
            disabled={!to || !subject || sending}
            className="rounded-md bg-emerald-500 px-6 py-2 text-sm font-semibold text-white hover:bg-emerald-400 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {sending ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Sending...
              </>
            ) : (
              <>
                <Send size={16} />
                Send
              </>
            )}
          </button>
          <button
            onClick={onClose}
            disabled={sending}
            className="rounded-md border border-black/10 bg-white px-6 py-2 text-sm hover:bg-black/5 disabled:opacity-50"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
