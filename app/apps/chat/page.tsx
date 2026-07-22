'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { RealtimeChannel } from '@supabase/supabase-js';
import {
  Send,
  Smile,
  Users,
  Hash,
  Plus,
  Sparkles,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Globe,
  Search,
  Settings,
  MessageSquare,
  TrendingUp,
  AlertTriangle,
  Zap,
} from 'lucide-react';
import { UnifiedAIService } from '@/lib/ai/unified-service';

const supabase = createClientComponentClient();
const ai = new UnifiedAIService();

interface Channel {
  id: string;
  name: string;
  description: string | null;
  created_at: string;
}

interface Message {
  id: string;
  channel_id: string;
  user_id: string;
  content: string;
  created_at: string;
  user_email?: string;
  sentiment?: number;
  moderation_flags?: string[];
  ai_enhanced?: boolean;
}

interface UserPresence {
  user_id: string;
  channel_id: string;
  status: 'online' | 'away' | 'offline';
  last_seen: string;
  user_email?: string;
}

const EMOJI_LIST = ['😀', '😂', '❤️', '👍', '🎉', '🔥', '💯', '👀', '🙌', '✨', '🚀', '💪'];

type AIFeature =
  | 'summarization'
  | 'smartReplies'
  | 'enhancement'
  | 'moderation'
  | 'sentiment'
  | 'translation'
  | 'search'
  | 'actionItems';

interface AISettings {
  summarization: boolean;
  smartReplies: boolean;
  enhancement: boolean;
  moderation: boolean;
  sentiment: boolean;
  translation: boolean;
  search: boolean;
  actionItems: boolean;
}

export default function ChatApp() {
  const [channels, setChannels] = useState<Channel[]>([]);
  const [selectedChannelId, setSelectedChannelId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [presenceList, setPresenceList] = useState<UserPresence[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [currentUserEmail, setCurrentUserEmail] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [newChannelName, setNewChannelName] = useState('');
  const [showNewChannelForm, setShowNewChannelForm] = useState(false);

  // AI Feature States
  const [showAIPanel, setShowAIPanel] = useState(false);
  const [aiSettings, setAiSettings] = useState<AISettings>({
    summarization: true,
    smartReplies: true,
    enhancement: true,
    moderation: true,
    sentiment: true,
    translation: false,
    search: true,
    actionItems: true,
  });
  const [channelSummary, setChannelSummary] = useState<string>('');
  const [summaryPeriod, setSummaryPeriod] = useState<'hour' | 'today' | 'week'>('today');
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [smartReplies, setSmartReplies] = useState<string[]>([]);
  const [loadingReplies, setLoadingReplies] = useState(false);
  const [enhancementMode, setEnhancementMode] = useState<
    'grammar' | 'professional' | 'casual' | 'expand' | 'condense' | null
  >(null);
  const [enhancedMessage, setEnhancedMessage] = useState('');
  const [loadingEnhancement, setLoadingEnhancement] = useState(false);
  const [moderationWarning, setModerationWarning] = useState<string | null>(null);
  const [translatedMessages, setTranslatedMessages] = useState<Record<string, string>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Message[]>([]);
  const [actionItems, setActionItems] = useState<Array<{ text: string; messageId: string }>>([]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const channelSubscriptionRef = useRef<RealtimeChannel | null>(null);
  const presenceChannelRef = useRef<RealtimeChannel | null>(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Load user and initial data
  useEffect(() => {
    const loadInitialData = async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) {
          setError('Not authenticated');
          setLoading(false);
          return;
        }

        setCurrentUserId(user.id);
        setCurrentUserEmail(user.email || 'Unknown User');

        // Load channels
        const { data: channelsData, error: channelsError } = await supabase
          .from('chat_channels')
          .select('*')
          .order('created_at', { ascending: true });

        if (channelsError) throw channelsError;

        if (channelsData && channelsData.length > 0) {
          setChannels(channelsData);
          setSelectedChannelId(channelsData[0].id);
        }

        setLoading(false);
      } catch (err: any) {
        console.error('Error loading initial data:', err);
        setError(err.message || 'Failed to load data');
        setLoading(false);
      }
    };

    loadInitialData();
  }, []);

  // Load messages when channel changes
  useEffect(() => {
    if (!selectedChannelId) return;

    const loadMessages = async () => {
      try {
        const { data: messagesData, error: messagesError } = await supabase
          .from('chat_messages')
          .select('*')
          .eq('channel_id', selectedChannelId)
          .order('created_at', { ascending: true });

        if (messagesError) throw messagesError;

        // Get user emails for messages
        if (messagesData && messagesData.length > 0) {
          const userIds = Array.from(new Set(messagesData.map((m) => m.user_id)));

          // For client-side we won't have access to admin API, so we'll use a simpler approach
          // In production, you'd want to add user_email to the messages table or use a server API
          const messagesWithEmails = messagesData.map((msg) => ({
            ...msg,
            user_email: msg.user_id === currentUserId ? currentUserEmail || 'Unknown User' : 'Unknown User',
          }));

          setMessages(messagesWithEmails);
        } else {
          setMessages([]);
        }
      } catch (err: any) {
        console.error('Error loading messages:', err);
        // Don't set error state for message loading failures, just log
      }
    };

    loadMessages();
  }, [selectedChannelId, currentUserId, currentUserEmail]);

  // Subscribe to realtime messages
  useEffect(() => {
    if (!selectedChannelId) return;

    // Clean up previous subscription
    if (channelSubscriptionRef.current) {
      supabase.removeChannel(channelSubscriptionRef.current);
    }

    // Create new subscription
    const channel = supabase
      .channel(`chat:${selectedChannelId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'chat_messages',
          filter: `channel_id=eq.${selectedChannelId}`,
        },
        async (payload) => {
          const newMsg = payload.new as Message;

          // Get user email
          const {
            data: { user },
          } = await supabase.auth.getUser();
          let userEmail = 'Unknown User';
          if (newMsg.user_id === user?.id) {
            userEmail = user?.email || 'Unknown User';
          }
          // Note: For other users, we can't get their email from client-side
          // In production, you'd want to add user_email to messages table or use server API

          setMessages((prev) => [...prev, { ...newMsg, user_email: userEmail }]);
        }
      )
      .subscribe();

    channelSubscriptionRef.current = channel;

    return () => {
      if (channelSubscriptionRef.current) {
        supabase.removeChannel(channelSubscriptionRef.current);
      }
    };
  }, [selectedChannelId]);

  // Subscribe to presence
  useEffect(() => {
    if (!selectedChannelId || !currentUserId) return;

    // Clean up previous presence channel
    if (presenceChannelRef.current) {
      supabase.removeChannel(presenceChannelRef.current);
    }

    const presenceChannel = supabase.channel(`presence:${selectedChannelId}`, {
      config: {
        presence: {
          key: currentUserId,
        },
      },
    });

    presenceChannel
      .on('presence', { event: 'sync' }, () => {
        const state = presenceChannel.presenceState();
        const presenceUsers: UserPresence[] = [];

        Object.keys(state).forEach((key) => {
          const presences = state[key] as any[];
          presences.forEach((presence) => {
            presenceUsers.push({
              user_id: key,
              channel_id: selectedChannelId,
              status: 'online',
              last_seen: new Date().toISOString(),
              user_email: presence.user_email || 'Unknown User',
            });
          });
        });

        setPresenceList(presenceUsers);
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await presenceChannel.track({
            user_id: currentUserId,
            user_email: currentUserEmail,
            online_at: new Date().toISOString(),
          });
        }
      });

    presenceChannelRef.current = presenceChannel;

    return () => {
      if (presenceChannelRef.current) {
        presenceChannelRef.current.untrack();
        supabase.removeChannel(presenceChannelRef.current);
      }
    };
  }, [selectedChannelId, currentUserId, currentUserEmail]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedChannelId || !currentUserId) return;

    try {
      // AI Moderation check
      const isSafe = await handleModerateMessage(newMessage.trim());
      if (!isSafe) {
        // Show warning but allow sending anyway
        return;
      }

      const { error: insertError } = await supabase.from('chat_messages').insert({
        channel_id: selectedChannelId,
        user_id: currentUserId,
        content: newMessage.trim(),
        ai_enhanced: enhancementMode !== null,
      });

      if (insertError) throw insertError;

      setNewMessage('');
      setShowEmojiPicker(false);
      setEnhancedMessage('');
      setEnhancementMode(null);
      setModerationWarning(null);
    } catch (err: any) {
      console.error('Error sending message:', err);
      setError(err.message || 'Failed to send message');
    }
  };

  const handleSendAnyway = async () => {
    if (!newMessage.trim() || !selectedChannelId || !currentUserId) return;

    try {
      const { error: insertError } = await supabase.from('chat_messages').insert({
        channel_id: selectedChannelId,
        user_id: currentUserId,
        content: newMessage.trim(),
        moderation_flags: ['user-override'],
      });

      if (insertError) throw insertError;

      setNewMessage('');
      setModerationWarning(null);
    } catch (err: any) {
      console.error('Error sending message:', err);
      setError(err.message || 'Failed to send message');
    }
  };

  const handleEmojiClick = (emoji: string) => {
    setNewMessage((prev) => prev + emoji);
    setShowEmojiPicker(false);
  };

  const handleCreateChannel = async () => {
    if (!newChannelName.trim() || !currentUserId) return;

    try {
      // Get user's org_id
      const { data: memberData, error: memberError } = await supabase
        .from('org_members')
        .select('org_id')
        .eq('user_id', currentUserId)
        .single();

      if (memberError) throw memberError;

      const { data: channelData, error: channelError } = await supabase
        .from('chat_channels')
        .insert({
          name: newChannelName.trim(),
          description: null,
          org_id: memberData.org_id,
          created_by: currentUserId,
        })
        .select()
        .single();

      if (channelError) throw channelError;

      setChannels((prev) => [...prev, channelData]);
      setSelectedChannelId(channelData.id);
      setNewChannelName('');
      setShowNewChannelForm(false);
    } catch (err: any) {
      console.error('Error creating channel:', err);
      setError(err.message || 'Failed to create channel');
    }
  };

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatDate = (timestamp: string) => {
    const date = new Date(timestamp);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return 'Today';
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday';
    } else {
      return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
    }
  };

  // ========== AI FEATURES ==========

  // 1. AI Message Summarization
  const handleSummarizeChannel = async () => {
    if (!selectedChannelId || messages.length === 0) return;

    setLoadingSummary(true);
    try {
      // Filter messages by period
      const now = new Date();
      const filteredMessages = messages.filter((msg) => {
        const msgDate = new Date(msg.created_at);
        const diffHours = (now.getTime() - msgDate.getTime()) / (1000 * 60 * 60);

        if (summaryPeriod === 'hour') return diffHours <= 1;
        if (summaryPeriod === 'today') return diffHours <= 24;
        if (summaryPeriod === 'week') return diffHours <= 168;
        return true;
      });

      if (filteredMessages.length === 0) {
        setChannelSummary('No messages in this time period.');
        setLoadingSummary(false);
        return;
      }

      // Build context
      const context = filteredMessages
        .map((msg) => `${msg.user_email}: ${msg.content}`)
        .join('\n');

      const summary = await ai.generate('summary', {
        context,
        length: 'medium',
        tone: 'professional',
      });

      setChannelSummary(summary);
    } catch (err: any) {
      console.error('Summarization error:', err);
      setError('Failed to generate summary');
    } finally {
      setLoadingSummary(false);
    }
  };

  // 2. Smart Replies
  const handleGenerateSmartReplies = useCallback(async () => {
    if (messages.length < 2) return;

    setLoadingReplies(true);
    try {
      // Get last 5 messages for context
      const recentMessages = messages.slice(-5);
      const context = recentMessages
        .map((msg) => `${msg.user_email}: ${msg.content}`)
        .join('\n');

      const prompt = `Based on this conversation, suggest 3 brief, natural reply options (each 5-15 words):\n\n${context}\n\nRespond with JSON: {"replies": ["reply1", "reply2", "reply3"]}`;

      const response = await ai.chat(
        [{ role: 'user', content: prompt }],
        {
          responseFormat: 'json_object',
          model: 'openai/gpt-4o-mini',
          maxTokens: 200,
        }
      );

      const parsed = JSON.parse(response.content);
      setSmartReplies(parsed.replies || []);
    } catch (err: any) {
      console.error('Smart replies error:', err);
      setSmartReplies(['Got it!', 'Thanks for the update.', 'Sounds good!']);
    } finally {
      setLoadingReplies(false);
    }
  }, [messages]);

  // 3. Message Enhancement
  const handleEnhanceMessage = async (mode: 'grammar' | 'professional' | 'casual' | 'expand' | 'condense') => {
    if (!newMessage.trim()) return;

    setLoadingEnhancement(true);
    setEnhancementMode(mode);

    try {
      let enhanced = '';

      if (mode === 'grammar') {
        enhanced = await ai.transform(newMessage, 'fix-grammar');
      } else if (mode === 'professional') {
        enhanced = await ai.transform(newMessage, 'formalize');
      } else if (mode === 'casual') {
        enhanced = await ai.transform(newMessage, 'casualize');
      } else if (mode === 'expand') {
        enhanced = await ai.transform(newMessage, 'expand');
      } else if (mode === 'condense') {
        enhanced = await ai.transform(newMessage, 'condense');
      }

      setEnhancedMessage(enhanced);
    } catch (err: any) {
      console.error('Enhancement error:', err);
      setError('Failed to enhance message');
    } finally {
      setLoadingEnhancement(false);
    }
  };

  const handleAcceptEnhancement = () => {
    setNewMessage(enhancedMessage);
    setEnhancedMessage('');
    setEnhancementMode(null);
  };

  const handleRejectEnhancement = () => {
    setEnhancedMessage('');
    setEnhancementMode(null);
  };

  // 4. AI Moderation
  const handleModerateMessage = async (content: string): Promise<boolean> => {
    if (!aiSettings.moderation) return true;

    try {
      const prompt = `Analyze this message for inappropriate content (spam, profanity, harassment, threats). Respond with JSON: {"safe": true/false, "issues": ["issue1", ...], "explanation": "brief explanation"}\n\nMessage: ${content}`;

      const response = await ai.chat(
        [{ role: 'user', content: prompt }],
        {
          responseFormat: 'json_object',
          model: 'openai/gpt-4o-mini',
          maxTokens: 150,
        }
      );

      const parsed = JSON.parse(response.content);

      if (!parsed.safe) {
        setModerationWarning(
          `Warning: ${parsed.explanation || 'This message may contain inappropriate content.'}\nIssues: ${parsed.issues.join(', ')}`
        );
        return false;
      }

      return true;
    } catch (err: any) {
      console.error('Moderation error:', err);
      return true; // Allow on error
    }
  };

  // 5. Sentiment Analysis
  const handleAnalyzeSentiment = useCallback(async (messageId: string, content: string) => {
    if (!aiSettings.sentiment) return;

    try {
      const result = await ai.analyze(content, 'sentiment');
      const sentiment = (result as any).sentiment;
      const score =
        sentiment === 'positive' ? 1 : sentiment === 'negative' ? -1 : 0;

      // Update message with sentiment
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === messageId ? { ...msg, sentiment: score } : msg
        )
      );
    } catch (err: any) {
      console.error('Sentiment analysis error:', err);
    }
  }, [aiSettings.sentiment]);

  // 6. Message Translation
  const handleTranslateMessage = async (messageId: string, content: string) => {
    try {
      const translated = await ai.transform(content, 'translate', {
        targetLanguage: 'English',
      });

      setTranslatedMessages((prev) => ({ ...prev, [messageId]: translated }));
    } catch (err: any) {
      console.error('Translation error:', err);
      setError('Failed to translate message');
    }
  };

  // 7. Smart Search
  const handleSmartSearch = async () => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }

    try {
      // Simple keyword search + AI semantic understanding
      const keywordResults = messages.filter((msg) =>
        msg.content.toLowerCase().includes(searchQuery.toLowerCase())
      );

      if (keywordResults.length > 0) {
        setSearchResults(keywordResults);
      } else {
        // If no keyword matches, use AI to understand intent
        const prompt = `The user is searching for: "${searchQuery}"\n\nWhich of these messages are relevant? Respond with message indices (comma-separated):\n\n${messages
          .map((msg, idx) => `${idx}: ${msg.content}`)
          .slice(0, 50)
          .join('\n')}`;

        const response = await ai.complete(prompt, {
          maxTokens: 100,
          model: 'openai/gpt-4o-mini',
        });

        const indices = response.content
          .split(',')
          .map((s) => parseInt(s.trim()))
          .filter((n) => !isNaN(n) && n < messages.length);

        setSearchResults(indices.map((i) => messages[i]));
      }
    } catch (err: any) {
      console.error('Search error:', err);
      setSearchResults([]);
    }
  };

  // 8. Action Item Detection
  const detectActionItems = useCallback(async (message: Message) => {
    if (!aiSettings.actionItems) return;

    try {
      const prompt = `Detect action items or tasks in this message. Respond with JSON: {"hasActionItems": true/false, "items": ["item1", ...]}\n\nMessage: ${message.content}`;

      const response = await ai.chat(
        [{ role: 'user', content: prompt }],
        {
          responseFormat: 'json_object',
          model: 'openai/gpt-4o-mini',
          maxTokens: 150,
        }
      );

      const parsed = JSON.parse(response.content);

      if (parsed.hasActionItems && parsed.items.length > 0) {
        setActionItems((prev) => [
          ...prev,
          ...parsed.items.map((item: string) => ({
            text: item,
            messageId: message.id,
          })),
        ]);
      }
    } catch (err: any) {
      console.error('Action item detection error:', err);
    }
  }, [aiSettings.actionItems]);

  // Auto-generate smart replies when messages change
  useEffect(() => {
    if (aiSettings.smartReplies && messages.length > 0 && selectedChannelId) {
      handleGenerateSmartReplies();
    }
  }, [messages.length, selectedChannelId, aiSettings.smartReplies, handleGenerateSmartReplies]);

  // Analyze sentiment for new messages
  useEffect(() => {
    if (aiSettings.sentiment && messages.length > 0) {
      const lastMessage = messages[messages.length - 1];
      if (lastMessage && !lastMessage.sentiment) {
        handleAnalyzeSentiment(lastMessage.id, lastMessage.content);
      }
    }
  }, [messages, aiSettings.sentiment, handleAnalyzeSentiment]);

  // Detect action items in new messages
  useEffect(() => {
    if (aiSettings.actionItems && messages.length > 0) {
      const lastMessage = messages[messages.length - 1];
      if (lastMessage) {
        detectActionItems(lastMessage);
      }
    }
  }, [messages, aiSettings.actionItems, detectActionItems]);

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center bg-slate-50">
        <p className="text-sm text-slate-500">Loading chat...</p>
      </div>
    );
  }

  if (error && !channels.length) {
    return (
      <div className="flex h-full items-center justify-center bg-slate-50">
        <div className="text-center">
          <p className="text-sm text-rose-600">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 rounded-md bg-emerald-500 px-4 py-2 text-sm text-white hover:bg-emerald-400"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const getSentimentEmoji = (sentiment?: number) => {
    if (sentiment === undefined) return null;
    if (sentiment > 0) return '😊';
    if (sentiment < 0) return '😟';
    return '😐';
  };

  return (
    <div className="flex h-full overflow-hidden bg-white">
      {/* Channels Sidebar */}
      <aside className="flex w-56 flex-col border-r border-slate-200 bg-slate-50">
        <div className="border-b border-slate-200 px-4 py-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Channels</h2>
            <button
              onClick={() => setShowNewChannelForm(!showNewChannelForm)}
              className="rounded-md p-1 text-slate-500 hover:bg-slate-200 hover:text-slate-700"
              title="New Channel"
            >
              <Plus size={16} />
            </button>
          </div>
        </div>

        {showNewChannelForm && (
          <div className="border-b border-slate-200 bg-white p-3">
            <input
              type="text"
              value={newChannelName}
              onChange={(e) => setNewChannelName(e.target.value)}
              placeholder="Channel name"
              className="w-full rounded-md border border-slate-300 px-2 py-1 text-xs focus:border-emerald-400 focus:outline-none"
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCreateChannel();
                if (e.key === 'Escape') {
                  setShowNewChannelForm(false);
                  setNewChannelName('');
                }
              }}
            />
            <div className="mt-2 flex gap-2">
              <button
                onClick={handleCreateChannel}
                className="rounded-md bg-emerald-500 px-2 py-1 text-xs text-white hover:bg-emerald-400"
              >
                Create
              </button>
              <button
                onClick={() => {
                  setShowNewChannelForm(false);
                  setNewChannelName('');
                }}
                className="rounded-md bg-slate-200 px-2 py-1 text-xs text-slate-700 hover:bg-slate-300"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-2 py-2">
          {channels.map((channel) => (
            <button
              key={channel.id}
              onClick={() => setSelectedChannelId(channel.id)}
              className={`mb-1 flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm transition ${
                selectedChannelId === channel.id
                  ? 'bg-emerald-500 text-white'
                  : 'text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Hash size={16} className="flex-shrink-0" />
              <span className="truncate">{channel.name}</span>
            </button>
          ))}
          {channels.length === 0 && (
            <p className="px-3 py-2 text-xs text-slate-400">No channels yet</p>
          )}
        </div>

        {/* Online Users */}
        <div className="border-t border-slate-200 px-4 py-3">
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <Users size={14} />
            <span>Online ({presenceList.length})</span>
          </div>
          <div className="space-y-1">
            {presenceList.map((presence) => (
              <div key={presence.user_id} className="flex items-center gap-2 text-xs">
                <div className="h-2 w-2 rounded-full bg-emerald-500"></div>
                <span className="truncate text-slate-700">
                  {presence.user_email}
                  {presence.user_id === currentUserId && ' (you)'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </aside>

      {/* Messages Area */}
      <main className="flex flex-1 flex-col">
        {selectedChannelId ? (
          <>
            {/* Channel Header */}
            <div className="border-b border-slate-200 bg-white px-6 py-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Hash size={20} className="text-slate-500" />
                  <h3 className="text-lg font-semibold text-slate-900">
                    {channels.find((c) => c.id === selectedChannelId)?.name || 'Channel'}
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleSummarizeChannel}
                    disabled={loadingSummary}
                    className="flex items-center gap-1 rounded-md bg-emerald-500 px-3 py-1.5 text-xs text-white hover:bg-emerald-400 disabled:opacity-50"
                    title="Summarize channel"
                  >
                    <Sparkles size={14} />
                    {loadingSummary ? 'Summarizing...' : 'Summarize'}
                  </button>
                  <button
                    onClick={() => setShowAIPanel(!showAIPanel)}
                    className={`rounded-md p-1.5 transition ${
                      showAIPanel
                        ? 'bg-emerald-500 text-white'
                        : 'text-slate-500 hover:bg-slate-100 hover:text-slate-700'
                    }`}
                    title="Toggle AI Panel"
                  >
                    <Sparkles size={18} />
                  </button>
                </div>
              </div>
              {channels.find((c) => c.id === selectedChannelId)?.description && (
                <p className="mt-1 text-xs text-slate-500">
                  {channels.find((c) => c.id === selectedChannelId)?.description}
                </p>
              )}
            </div>

            {/* Messages List */}
            <div className="flex-1 overflow-y-auto bg-slate-50 px-6 py-4">
              {messages.length === 0 ? (
                <div className="flex h-full items-center justify-center">
                  <p className="text-sm text-slate-400">No messages yet. Start the conversation!</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {messages.map((message, index) => {
                    const showDate =
                      index === 0 ||
                      formatDate(messages[index - 1].created_at) !== formatDate(message.created_at);

                    return (
                      <div key={message.id}>
                        {showDate && (
                          <div className="my-4 flex items-center gap-3">
                            <div className="h-px flex-1 bg-slate-300"></div>
                            <span className="text-xs font-semibold text-slate-500">
                              {formatDate(message.created_at)}
                            </span>
                            <div className="h-px flex-1 bg-slate-300"></div>
                          </div>
                        )}

                        <div
                          className={`flex gap-3 ${
                            message.user_id === currentUserId ? 'flex-row-reverse' : 'flex-row'
                          }`}
                        >
                          <div
                            className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                              message.user_id === currentUserId
                                ? 'bg-emerald-500 text-white'
                                : 'bg-slate-300 text-slate-700'
                            }`}
                          >
                            {message.user_email?.charAt(0).toUpperCase() || '?'}
                          </div>
                          <div
                            className={`flex-1 ${
                              message.user_id === currentUserId ? 'text-right' : 'text-left'
                            }`}
                          >
                            <div className="mb-1 flex items-center gap-2">
                              <span
                                className={`text-xs font-semibold text-slate-700 ${
                                  message.user_id === currentUserId ? 'order-2' : 'order-1'
                                }`}
                              >
                                {message.user_email}
                              </span>
                              <span
                                className={`text-[10px] text-slate-400 ${
                                  message.user_id === currentUserId ? 'order-1' : 'order-2'
                                }`}
                              >
                                {formatTime(message.created_at)}
                              </span>
                            </div>
                            <div className="space-y-1">
                              <div
                                className={`inline-block max-w-md rounded-lg px-3 py-2 text-sm ${
                                  message.user_id === currentUserId
                                    ? 'bg-emerald-500 text-white'
                                    : 'bg-white text-slate-900'
                                }`}
                              >
                                {message.content}
                                {aiSettings.sentiment && message.sentiment !== undefined && (
                                  <span className="ml-2 text-xs opacity-60">
                                    {getSentimentEmoji(message.sentiment)}
                                  </span>
                                )}
                              </div>
                              {translatedMessages[message.id] && (
                                <div
                                  className={`inline-block max-w-md rounded-lg border-2 px-3 py-2 text-xs ${
                                    message.user_id === currentUserId
                                      ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                                      : 'border-slate-300 bg-slate-50 text-slate-700'
                                  }`}
                                >
                                  <span className="font-semibold">Translation: </span>
                                  {translatedMessages[message.id]}
                                </div>
                              )}
                              {message.user_id !== currentUserId && (
                                <div className="flex gap-1">
                                  <button
                                    onClick={() => handleTranslateMessage(message.id, message.content)}
                                    className="rounded px-2 py-0.5 text-[10px] text-slate-500 hover:bg-slate-100"
                                    title="Translate"
                                  >
                                    <Globe size={12} className="inline" /> Translate
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>
              )}
            </div>

            {/* Message Input */}
            <div className="border-t border-slate-200 bg-white px-6 py-4">
              {error && (
                <div className="mb-2 rounded-md bg-rose-50 px-3 py-2 text-xs text-rose-600">
                  {error}
                </div>
              )}

              {/* Moderation Warning */}
              {moderationWarning && (
                <div className="mb-3 rounded-md bg-amber-50 border border-amber-200 px-3 py-2">
                  <div className="flex items-start gap-2">
                    <AlertTriangle size={16} className="mt-0.5 flex-shrink-0 text-amber-600" />
                    <div className="flex-1">
                      <p className="text-xs text-amber-900 whitespace-pre-line">{moderationWarning}</p>
                      <div className="mt-2 flex gap-2">
                        <button
                          onClick={() => setModerationWarning(null)}
                          className="rounded-md bg-slate-200 px-2 py-1 text-xs text-slate-700 hover:bg-slate-300"
                        >
                          Edit Message
                        </button>
                        <button
                          onClick={handleSendAnyway}
                          className="rounded-md bg-amber-500 px-2 py-1 text-xs text-white hover:bg-amber-400"
                        >
                          Send Anyway
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Enhancement Preview */}
              {enhancedMessage && (
                <div className="mb-3 rounded-md bg-emerald-50 border border-emerald-200 px-3 py-2">
                  <div className="flex items-start gap-2">
                    <Sparkles size={16} className="mt-0.5 flex-shrink-0 text-emerald-600" />
                    <div className="flex-1">
                      <p className="text-xs font-semibold text-emerald-900 mb-1">
                        Enhanced ({enhancementMode}):
                      </p>
                      <p className="text-xs text-emerald-800 mb-2">{enhancedMessage}</p>
                      <div className="flex gap-2">
                        <button
                          onClick={handleAcceptEnhancement}
                          className="flex items-center gap-1 rounded-md bg-emerald-500 px-2 py-1 text-xs text-white hover:bg-emerald-400"
                        >
                          <CheckCircle2 size={12} /> Use This
                        </button>
                        <button
                          onClick={handleRejectEnhancement}
                          className="flex items-center gap-1 rounded-md bg-slate-200 px-2 py-1 text-xs text-slate-700 hover:bg-slate-300"
                        >
                          <XCircle size={12} /> Keep Original
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Smart Replies */}
              {aiSettings.smartReplies && smartReplies.length > 0 && !newMessage && (
                <div className="mb-3 flex flex-wrap gap-2">
                  <span className="text-xs text-slate-500 font-semibold">Quick replies:</span>
                  {smartReplies.map((reply, idx) => (
                    <button
                      key={idx}
                      onClick={() => setNewMessage(reply)}
                      className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-700 hover:bg-slate-200"
                    >
                      {reply}
                    </button>
                  ))}
                  <button
                    onClick={handleGenerateSmartReplies}
                    disabled={loadingReplies}
                    className="rounded-full bg-emerald-100 px-2 py-1 text-xs text-emerald-700 hover:bg-emerald-200 disabled:opacity-50"
                    title="Regenerate"
                  >
                    <RefreshCw size={12} />
                  </button>
                </div>
              )}

              <form onSubmit={handleSendMessage} className="flex items-end gap-2">
                <div className="relative flex-1">
                  <textarea
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSendMessage(e);
                      }
                    }}
                    placeholder="Type a message..."
                    rows={1}
                    className="w-full resize-none rounded-lg border border-slate-300 px-4 py-2 pr-10 text-sm focus:border-emerald-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                    className="absolute bottom-2 right-2 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                  >
                    <Smile size={18} />
                  </button>

                  {showEmojiPicker && (
                    <div className="absolute bottom-full right-0 mb-2 rounded-lg border border-slate-200 bg-white p-2 shadow-lg">
                      <div className="grid grid-cols-6 gap-1">
                        {EMOJI_LIST.map((emoji) => (
                          <button
                            key={emoji}
                            type="button"
                            onClick={() => handleEmojiClick(emoji)}
                            className="rounded p-1 text-lg hover:bg-slate-100"
                          >
                            {emoji}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {aiSettings.enhancement && newMessage.trim() && (
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => {
                        const menu = document.getElementById('enhance-menu');
                        if (menu) menu.classList.toggle('hidden');
                      }}
                      disabled={loadingEnhancement}
                      className="rounded-lg bg-purple-500 p-2 text-white transition hover:bg-purple-400 disabled:opacity-50"
                      title="Enhance with AI"
                    >
                      <Zap size={20} />
                    </button>
                    <div
                      id="enhance-menu"
                      className="absolute bottom-full right-0 mb-2 hidden w-48 rounded-lg border border-slate-200 bg-white py-1 shadow-lg"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          handleEnhanceMessage('grammar');
                          document.getElementById('enhance-menu')?.classList.add('hidden');
                        }}
                        className="w-full px-3 py-2 text-left text-xs hover:bg-slate-100"
                      >
                        Fix Grammar
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          handleEnhanceMessage('professional');
                          document.getElementById('enhance-menu')?.classList.add('hidden');
                        }}
                        className="w-full px-3 py-2 text-left text-xs hover:bg-slate-100"
                      >
                        Make Professional
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          handleEnhanceMessage('casual');
                          document.getElementById('enhance-menu')?.classList.add('hidden');
                        }}
                        className="w-full px-3 py-2 text-left text-xs hover:bg-slate-100"
                      >
                        Make Casual
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          handleEnhanceMessage('expand');
                          document.getElementById('enhance-menu')?.classList.add('hidden');
                        }}
                        className="w-full px-3 py-2 text-left text-xs hover:bg-slate-100"
                      >
                        Expand (Add Detail)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          handleEnhanceMessage('condense');
                          document.getElementById('enhance-menu')?.classList.add('hidden');
                        }}
                        className="w-full px-3 py-2 text-left text-xs hover:bg-slate-100"
                      >
                        Condense (Shorten)
                      </button>
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={!newMessage.trim()}
                  className="rounded-lg bg-emerald-500 p-2 text-white transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Send size={20} />
                </button>
              </form>
            </div>
          </>
        ) : (
          <div className="flex h-full items-center justify-center">
            <p className="text-sm text-slate-500">Select a channel to start chatting</p>
          </div>
        )}
      </main>

      {/* AI Panel */}
      {showAIPanel && selectedChannelId && (
        <aside className="flex w-80 flex-col border-l border-slate-200 bg-slate-50">
          <div className="border-b border-slate-200 bg-white px-4 py-3">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Sparkles size={16} className="text-emerald-500" />
                AI Features
              </h2>
              <button
                onClick={() => setShowAIPanel(false)}
                className="rounded-md p-1 text-slate-500 hover:bg-slate-100"
              >
                <XCircle size={16} />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {/* Channel Summary */}
            <div className="rounded-lg bg-white p-3 shadow-sm">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-xs font-semibold text-slate-700">Channel Summary</h3>
                <select
                  value={summaryPeriod}
                  onChange={(e) => setSummaryPeriod(e.target.value as any)}
                  className="rounded border border-slate-300 px-2 py-0.5 text-xs"
                >
                  <option value="hour">Last Hour</option>
                  <option value="today">Today</option>
                  <option value="week">Last 7 Days</option>
                </select>
              </div>
              {channelSummary ? (
                <p className="text-xs text-slate-600 whitespace-pre-line">{channelSummary}</p>
              ) : (
                <p className="text-xs text-slate-400 italic">No summary yet. Click &quot;Summarize&quot; above.</p>
              )}
            </div>

            {/* Action Items */}
            {aiSettings.actionItems && actionItems.length > 0 && (
              <div className="rounded-lg bg-white p-3 shadow-sm">
                <h3 className="mb-2 flex items-center gap-1 text-xs font-semibold text-slate-700">
                  <MessageSquare size={14} />
                  Detected Action Items ({actionItems.length})
                </h3>
                <div className="space-y-2">
                  {actionItems.slice(0, 5).map((item, idx) => (
                    <div key={idx} className="flex items-start gap-2 text-xs">
                      <div className="mt-0.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-emerald-500"></div>
                      <p className="flex-1 text-slate-600">{item.text}</p>
                    </div>
                  ))}
                  {actionItems.length > 5 && (
                    <p className="text-xs text-slate-400">+{actionItems.length - 5} more</p>
                  )}
                </div>
              </div>
            )}

            {/* Smart Search */}
            {aiSettings.search && (
              <div className="rounded-lg bg-white p-3 shadow-sm">
                <h3 className="mb-2 flex items-center gap-1 text-xs font-semibold text-slate-700">
                  <Search size={14} />
                  Smart Search
                </h3>
                <div className="relative">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSmartSearch();
                    }}
                    placeholder="Search messages..."
                    className="w-full rounded-md border border-slate-300 px-2 py-1.5 pr-8 text-xs focus:border-emerald-400 focus:outline-none"
                  />
                  <button
                    onClick={handleSmartSearch}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    <Search size={14} />
                  </button>
                </div>
                {searchResults.length > 0 && (
                  <div className="mt-2 max-h-40 space-y-2 overflow-y-auto">
                    {searchResults.map((msg) => (
                      <div
                        key={msg.id}
                        className="rounded border border-slate-200 bg-slate-50 p-2 text-xs"
                      >
                        <p className="font-semibold text-slate-700">{msg.user_email}</p>
                        <p className="text-slate-600">{msg.content.slice(0, 80)}...</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* AI Settings */}
            <div className="rounded-lg bg-white p-3 shadow-sm">
              <h3 className="mb-2 flex items-center gap-1 text-xs font-semibold text-slate-700">
                <Settings size={14} />
                AI Settings
              </h3>
              <div className="space-y-2">
                {Object.entries(aiSettings).map(([key, value]) => (
                  <label key={key} className="flex items-center gap-2 text-xs">
                    <input
                      type="checkbox"
                      checked={value}
                      onChange={(e) =>
                        setAiSettings((prev) => ({
                          ...prev,
                          [key]: e.target.checked,
                        }))
                      }
                      className="rounded border-slate-300 text-emerald-500 focus:ring-emerald-400"
                    />
                    <span className="capitalize text-slate-700">
                      {key.replace(/([A-Z])/g, ' $1').trim()}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {/* AI Usage Stats */}
            <div className="rounded-lg bg-white p-3 shadow-sm">
              <h3 className="mb-2 flex items-center gap-1 text-xs font-semibold text-slate-700">
                <TrendingUp size={14} />
                AI Usage
              </h3>
              <div className="space-y-1 text-xs text-slate-600">
                <div className="flex justify-between">
                  <span>Messages analyzed:</span>
                  <span className="font-semibold">
                    {messages.filter((m) => m.sentiment !== undefined).length}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Action items found:</span>
                  <span className="font-semibold">{actionItems.length}</span>
                </div>
                <div className="flex justify-between">
                  <span>Smart replies generated:</span>
                  <span className="font-semibold">{smartReplies.length > 0 ? 'Yes' : 'No'}</span>
                </div>
              </div>
            </div>
          </div>
        </aside>
      )}
    </div>
  );
}