'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import {
  Send,
  Plus,
  Trash2,
  Download,
  Settings,
  Square,
  RotateCcw,
  Copy,
  Check,
  MessageSquare,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { createClient } from '@supabase/supabase-js';
import { useAI } from '@/lib/ai/client';
import { AIChatRepository } from '@/lib/data/ai-chat-repository';
import type { AIMessage } from '@/lib/ai/types';
import type { Conversation, Message } from '@/lib/data/ai-chat-repository';

// Provider and model configurations
const PROVIDERS = [
  {
    id: 'openrouter',
    name: 'OpenRouter',
    models: [
      { id: 'anthropic/claude-3.5-sonnet', name: 'Claude 3.5 Sonnet' },
      { id: 'anthropic/claude-3-opus', name: 'Claude 3 Opus' },
      { id: 'openai/gpt-4o', name: 'GPT-4o' },
      { id: 'openai/gpt-4o-mini', name: 'GPT-4o Mini' },
      { id: 'google/gemini-2.0-flash-exp', name: 'Gemini 2.0 Flash' },
    ],
  },
  {
    id: 'anthropic',
    name: 'Anthropic',
    models: [
      { id: 'claude-3-5-sonnet-20241022', name: 'Claude 3.5 Sonnet' },
      { id: 'claude-3-opus-20240229', name: 'Claude 3 Opus' },
      { id: 'claude-3-haiku-20240307', name: 'Claude 3 Haiku' },
    ],
  },
  {
    id: 'openai',
    name: 'OpenAI',
    models: [
      { id: 'gpt-4o', name: 'GPT-4o' },
      { id: 'gpt-4o-mini', name: 'GPT-4o Mini' },
      { id: 'gpt-4-turbo', name: 'GPT-4 Turbo' },
    ],
  },
];

export default function AIChatAppProduction() {
  const ai = useAI();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // State
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [currentConversation, setCurrentConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingContent, setStreamingContent] = useState('');
  const [selectedProvider, setSelectedProvider] = useState('openrouter');
  const [selectedModel, setSelectedModel] = useState('anthropic/claude-3.5-sonnet');
  const [isLoading, setIsLoading] = useState(false);
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  // Repository
  const [repository, setRepository] = useState<AIChatRepository | null>(null);
  const [userId, setUserId] = useState<string | null>(null);

  // Initialize Supabase and repository
  useEffect(() => {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (supabaseUrl && supabaseKey) {
      const supabase = createClient(supabaseUrl, supabaseKey);
      const repo = new AIChatRepository(supabaseUrl, supabaseKey);
      setRepository(repo);

      // Get current user
      supabase.auth.getUser().then(({ data }) => {
        if (data.user) {
          setUserId(data.user.id);
        }
      });
    }
  }, []);


  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingContent]);

  const loadConversations = useCallback(async () => {
    if (!repository || !userId) return;
    try {
      const convos = await repository.getConversations(userId);
      setConversations(convos);
    } catch (error) {
      console.error('Failed to load conversations:', error);
    }
  }, [repository, userId]);

  const loadMessages = useCallback(async (conversationId: string) => {
    if (!repository) return;
    try {
      const msgs = await repository.getMessages(conversationId);
      setMessages(msgs);
    } catch (error) {
      console.error('Failed to load messages:', error);
    }
  }, [repository]);

  // Load conversations
  useEffect(() => {
    if (repository && userId) {
      loadConversations();
    }
  }, [loadConversations, repository, userId]);

  // Load messages when conversation changes
  useEffect(() => {
    if (repository && currentConversation) {
      loadMessages(currentConversation.id);
    } else {
      setMessages([]);
    }
  }, [loadMessages, repository, currentConversation]);


  const createNewConversation = async () => {
    if (!repository || !userId) return;
    try {
      const title = `New Conversation ${new Date().toLocaleDateString()}`;
      const conversation = await repository.createConversation(
        userId,
        title,
        selectedModel,
        selectedProvider
      );
      setConversations([conversation, ...conversations]);
      setCurrentConversation(conversation);
      setMessages([]);
    } catch (error) {
      console.error('Failed to create conversation:', error);
    }
  };

  const deleteConversation = async (conversationId: string) => {
    if (!repository) return;
    try {
      await repository.deleteConversation(conversationId);
      setConversations(conversations.filter((c) => c.id !== conversationId));
      if (currentConversation?.id === conversationId) {
        setCurrentConversation(null);
        setMessages([]);
      }
    } catch (error) {
      console.error('Failed to delete conversation:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isStreaming || !repository) return;

    // Create conversation if none exists
    let conversation = currentConversation;
    if (!conversation) {
      if (!userId) return;
      conversation = await repository.createConversation(
        userId,
        input.slice(0, 50) + (input.length > 50 ? '...' : ''),
        selectedModel,
        selectedProvider
      );
      setCurrentConversation(conversation);
      setConversations([conversation, ...conversations]);
    }

    const userMessage = input;
    setInput('');
    setIsStreaming(true);
    setStreamingContent('');

    try {
      // Save user message
      await repository.addMessage(conversation.id, 'user', userMessage);
      await loadMessages(conversation.id);

      // Build message history for AI
      const chatMessages: AIMessage[] = messages.map((m) => ({
        role: m.role,
        content: m.content,
      }));
      chatMessages.push({ role: 'user', content: userMessage });

      // Stream AI response
      abortControllerRef.current = new AbortController();

      await ai.stream(chatMessages, {
        model: selectedModel,
        onChunk: (chunk) => {
          setStreamingContent((prev) => prev + chunk);
        },
        onComplete: async (response) => {
          // Save assistant message
          await repository.addMessage(
            conversation!.id,
            'assistant',
            response.content,
            {
              tokens: response.usage?.total_tokens,
              cost: response.cost?.cost_usd,
            }
          );
          setStreamingContent('');
          setIsStreaming(false);
          await loadMessages(conversation!.id);
        },
        onError: (error) => {
          console.error('Streaming error:', error);
          setStreamingContent('');
          setIsStreaming(false);
        },
      });
    } catch (error) {
      console.error('Failed to send message:', error);
      setIsStreaming(false);
      setStreamingContent('');
    }
  };

  const stopGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      setIsStreaming(false);
      setStreamingContent('');
    }
  };

  const regenerateResponse = async () => {
    if (!currentConversation || !repository || messages.length === 0) return;

    // Remove last assistant message
    const lastMessage = messages[messages.length - 1];
    if (lastMessage.role !== 'assistant') return;

    setIsStreaming(true);
    setStreamingContent('');

    try {
      // Get conversation history without last assistant message
      const chatMessages: AIMessage[] = messages
        .slice(0, -1)
        .map((m) => ({
          role: m.role,
          content: m.content,
        }));

      // Stream new response
      await ai.stream(chatMessages, {
        model: selectedModel,
        onChunk: (chunk) => {
          setStreamingContent((prev) => prev + chunk);
        },
        onComplete: async (response) => {
          // Save new assistant message
          await repository.addMessage(
            currentConversation.id,
            'assistant',
            response.content,
            {
              tokens: response.usage?.total_tokens,
              cost: response.cost?.cost_usd,
            }
          );
          setStreamingContent('');
          setIsStreaming(false);
          await loadMessages(currentConversation.id);
        },
        onError: (error) => {
          console.error('Regeneration error:', error);
          setStreamingContent('');
          setIsStreaming(false);
        },
      });
    } catch (error) {
      console.error('Failed to regenerate:', error);
      setIsStreaming(false);
      setStreamingContent('');
    }
  };

  const copyMessage = (content: string, messageId: string) => {
    navigator.clipboard.writeText(content);
    setCopiedMessageId(messageId);
    setTimeout(() => setCopiedMessageId(null), 2000);
  };

  const exportMarkdown = async () => {
    if (!currentConversation || !repository) return;
    try {
      const markdown = await repository.exportConversationAsMarkdown(
        currentConversation.id
      );
      const blob = new Blob([markdown], { type: 'text/markdown' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${currentConversation.title}.md`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Failed to export markdown:', error);
    }
  };

  const exportJSON = async () => {
    if (!currentConversation || !repository) return;
    try {
      const json = await repository.exportConversationAsJSON(
        currentConversation.id
      );
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${currentConversation.title}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Failed to export JSON:', error);
    }
  };

  const openSettings = () => {
    const event = new CustomEvent('open-window', {
      detail: { appId: 'settings' },
    });
    window.dispatchEvent(event);
  };

  const currentProviderModels =
    PROVIDERS.find((p) => p.id === selectedProvider)?.models || [];

  return (
    <div className="flex h-full bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Sidebar */}
      <aside
        className={`${
          sidebarCollapsed ? 'w-0' : 'w-72'
        } transition-all duration-300 border-r border-slate-200 bg-white flex flex-col overflow-hidden`}
      >
        {!sidebarCollapsed && (
          <>
            <div className="p-4 border-b border-slate-200">
              <button
                onClick={createNewConversation}
                className="w-full flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg px-4 py-2.5 font-medium transition"
              >
                <Plus size={18} />
                New Conversation
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {conversations.length === 0 ? (
                <div className="text-center text-slate-500 text-sm py-8">
                  No conversations yet
                </div>
              ) : (
                conversations.map((conv) => (
                  <div
                    key={conv.id}
                    className={`group relative rounded-lg p-3 cursor-pointer transition ${
                      currentConversation?.id === conv.id
                        ? 'bg-emerald-50 border-emerald-200 border'
                        : 'hover:bg-slate-50 border border-transparent'
                    }`}
                    onClick={() => setCurrentConversation(conv)}
                  >
                    <div className="flex items-start gap-2">
                      <MessageSquare
                        size={16}
                        className="text-slate-400 mt-0.5 flex-shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-slate-900 truncate">
                          {conv.title}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {new Date(conv.updated_at).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (
                          confirm('Delete this conversation?')
                        ) {
                          deleteConversation(conv.id);
                        }
                      }}
                      className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-red-50 text-red-500 transition"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="p-4 border-t border-slate-200 space-y-2">
              <button
                onClick={openSettings}
                className="w-full flex items-center gap-2 text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-lg px-3 py-2 text-sm transition"
              >
                <Settings size={16} />
                API Settings
              </button>
            </div>
          </>
        )}
      </aside>

      {/* Sidebar Toggle */}
      <button
        onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
        className="absolute left-0 top-1/2 -translate-y-1/2 bg-white border border-slate-200 rounded-r-lg p-1 hover:bg-slate-50 transition z-10"
        style={{ left: sidebarCollapsed ? 0 : 288 }}
      >
        {sidebarCollapsed ? (
          <ChevronRight size={16} className="text-slate-600" />
        ) : (
          <ChevronLeft size={16} className="text-slate-600" />
        )}
      </button>

      {/* Main Chat Area */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="bg-white border-b border-slate-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-lg font-semibold text-slate-900">
                {currentConversation?.title || 'AI Chat'}
              </h1>
              <div className="flex items-center gap-4 mt-1">
                <select
                  value={selectedProvider}
                  onChange={(e) => {
                    setSelectedProvider(e.target.value);
                    const provider = PROVIDERS.find((p) => p.id === e.target.value);
                    if (provider) {
                      setSelectedModel(provider.models[0].id);
                    }
                  }}
                  className="text-xs bg-slate-50 border border-slate-200 rounded px-2 py-1"
                >
                  {PROVIDERS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <select
                  value={selectedModel}
                  onChange={(e) => setSelectedModel(e.target.value)}
                  className="text-xs bg-slate-50 border border-slate-200 rounded px-2 py-1"
                >
                  {currentProviderModels.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={exportMarkdown}
                disabled={!currentConversation || messages.length === 0}
                className="flex items-center gap-2 text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-lg px-3 py-2 text-sm transition disabled:opacity-50 disabled:cursor-not-allowed"
                title="Export as Markdown"
              >
                <Download size={16} />
                Markdown
              </button>
              <button
                onClick={exportJSON}
                disabled={!currentConversation || messages.length === 0}
                className="flex items-center gap-2 text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-lg px-3 py-2 text-sm transition disabled:opacity-50 disabled:cursor-not-allowed"
                title="Export as JSON"
              >
                <Download size={16} />
                JSON
              </button>
            </div>
          </div>
        </header>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          {messages.length === 0 && !streamingContent ? (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <MessageSquare size={64} className="text-slate-300 mb-4" />
              <h2 className="text-2xl font-semibold text-slate-700 mb-2">
                Start a conversation
              </h2>
              <p className="text-slate-500 max-w-md">
                Ask anything and get AI-powered responses with support for multiple
                providers and models.
              </p>
            </div>
          ) : (
            <div className="max-w-4xl mx-auto space-y-6">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${
                    msg.role === 'user' ? 'justify-end' : 'justify-start'
                  }`}
                >
                  <div
                    className={`max-w-[80%] rounded-2xl px-5 py-3 ${
                      msg.role === 'user'
                        ? 'bg-emerald-500 text-white'
                        : 'bg-white border border-slate-200 text-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span
                        className={`text-xs font-semibold ${
                          msg.role === 'user' ? 'text-emerald-100' : 'text-slate-500'
                        }`}
                      >
                        {msg.role === 'user' ? 'You' : 'Assistant'}
                      </span>
                      {msg.role === 'assistant' && (
                        <button
                          onClick={() => copyMessage(msg.content, msg.id)}
                          className="ml-2 p-1 rounded hover:bg-slate-100 transition"
                        >
                          {copiedMessageId === msg.id ? (
                            <Check size={14} className="text-emerald-500" />
                          ) : (
                            <Copy size={14} className="text-slate-400" />
                          )}
                        </button>
                      )}
                    </div>
                    <div className="text-sm whitespace-pre-wrap leading-relaxed">
                      {msg.content}
                    </div>
                    {msg.tokens && (
                      <div
                        className={`text-xs mt-2 ${
                          msg.role === 'user' ? 'text-emerald-100' : 'text-slate-400'
                        }`}
                      >
                        {msg.tokens} tokens
                        {msg.cost && ` · $${msg.cost.toFixed(4)}`}
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {streamingContent && (
                <div className="flex justify-start">
                  <div className="max-w-[80%] bg-white border border-slate-200 rounded-2xl px-5 py-3">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold text-slate-500">
                        Assistant
                      </span>
                    </div>
                    <div className="text-sm whitespace-pre-wrap leading-relaxed text-slate-800">
                      {streamingContent}
                      <span className="inline-block w-1 h-4 bg-emerald-500 ml-1 animate-pulse" />
                    </div>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Input */}
        <div className="bg-white border-t border-slate-200 px-6 py-4">
          <form onSubmit={handleSubmit} className="max-w-4xl mx-auto">
            <div className="flex gap-3">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  isStreaming
                    ? 'AI is responding...'
                    : 'Ask anything...'
                }
                className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                disabled={isStreaming}
              />
              {isStreaming ? (
                <button
                  type="button"
                  onClick={stopGeneration}
                  className="rounded-xl bg-red-500 px-6 py-3 text-sm font-semibold text-white transition hover:bg-red-600"
                >
                  <Square size={18} />
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={regenerateResponse}
                    disabled={messages.length === 0}
                    className="rounded-xl bg-slate-200 px-4 py-3 text-slate-600 transition hover:bg-slate-300 disabled:opacity-50 disabled:cursor-not-allowed"
                    title="Regenerate last response"
                  >
                    <RotateCcw size={18} />
                  </button>
                  <button
                    type="submit"
                    className="rounded-xl bg-emerald-500 px-6 py-3 text-sm font-semibold text-white transition hover:bg-emerald-600 disabled:bg-slate-300 disabled:cursor-not-allowed"
                    disabled={!input.trim()}
                  >
                    <Send size={18} />
                  </button>
                </>
              )}
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
