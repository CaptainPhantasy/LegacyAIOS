'use client';

import { useState, useRef, useEffect } from 'react';
import {
  Send, AlertCircle, Settings, Wrench, Calculator,
  Globe, Calendar, Cloud, Loader2, ChevronDown, ChevronRight
} from 'lucide-react';

interface Message {
  role: string;
  content: string;
  tool_calls?: any[];
  timestamp?: string;
}

const TOOL_ICONS: Record<string, any> = {
  calculator: Calculator,
  web_search: Globe,
  get_current_time: Calendar,
  get_weather: Cloud
};

export default function AiChatAppOpenAI() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showApiKeyPrompt, setShowApiKeyPrompt] = useState(false);
  const [toolsEnabled, setToolsEnabled] = useState(true);
  const [expandedTools, setExpandedTools] = useState<Set<number>>(new Set());
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const toggleToolExpansion = (index: number) => {
    const newExpanded = new Set(expandedTools);
    if (newExpanded.has(index)) {
      newExpanded.delete(index);
    } else {
      newExpanded.add(index);
    }
    setExpandedTools(newExpanded);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    // Check for OpenAI API key in localStorage
    const apiConfig = localStorage.getItem('legacyai-api-config');
    let openaiKey = '';
    if (apiConfig) {
      const parsed = JSON.parse(apiConfig);
      openaiKey = parsed.openai_api_key || '';
    }

    if (!openaiKey) {
      setShowApiKeyPrompt(true);
      setError('OpenAI API key required. Please set up your OpenAI API key in Workspace Settings.');
      return;
    }

    // Add user message
    const userMessage = {
      role: 'user',
      content: input,
      timestamp: new Date().toISOString()
    };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);
    setError(null);

    try {
      // Call the simplified OpenAI API
      const response = await fetch('/api/ai/chat-openai', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Config': apiConfig || '{}',
        },
        body: JSON.stringify({
          messages: [...messages, userMessage],
          model: 'gpt-4-turbo-preview',
          max_tokens: 2000,
          tools_enabled: toolsEnabled,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || 'Failed to get response from OpenAI');
      }

      const data = await response.json();

      // Add AI response with tool calls info
      const aiMessage: Message = {
        role: 'assistant',
        content: data.content || 'I processed your request.',
        tool_calls: data.tool_calls,
        timestamp: new Date().toISOString()
      };
      setMessages(prev => [...prev, aiMessage]);

    } catch (err: any) {
      console.error('AI Chat error:', err);
      setError(err.message || 'Failed to connect to OpenAI service');
    } finally {
      setLoading(false);
    }
  };

  const openSettings = () => {
    const event = new CustomEvent('open-window', {
      detail: { appId: 'settings' }
    });
    window.dispatchEvent(event);
  };

  const formatToolResult = (result: any) => {
    if (typeof result === 'string') return result;
    return JSON.stringify(result, null, 2);
  };

  return (
    <div className="flex h-full flex-col">
      <header className="border-b border-black/10 bg-black/5 px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-slate-900">AI Chat</h1>
            <p className="text-sm text-slate-600">
              OpenAI GPT-4 {toolsEnabled ? 'with Tools' : ''}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setToolsEnabled(!toolsEnabled)}
              className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs transition ${
                toolsEnabled
                  ? 'bg-emerald-500/20 text-emerald-600 hover:bg-emerald-500/30'
                  : 'bg-white/10 text-slate-600 hover:bg-white/20'
              }`}
            >
              <Wrench size={14} />
              {toolsEnabled ? 'Tools Enabled' : 'Tools Disabled'}
            </button>
            <button
              onClick={openSettings}
              className="flex items-center gap-2 rounded-lg bg-white/10 px-3 py-1.5 text-xs hover:bg-white/20 transition"
            >
              <Settings size={14} />
              API Settings
            </button>
          </div>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-6 py-6">
        <div className="space-y-4">
          {showApiKeyPrompt && (
            <div className="mx-auto max-w-lg rounded-xl border border-amber-500/40 bg-amber-500/10 p-6 text-center">
              <AlertCircle className="mx-auto mb-3 text-amber-400" size={32} />
              <h3 className="text-lg font-semibold text-amber-700 mb-2">OpenAI API Key Required</h3>
              <p className="text-sm text-amber-600 mb-4">
                To use AI Chat with tools, you need to configure your OpenAI API key.
              </p>
              <button
                onClick={openSettings}
                className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-amber-950 hover:bg-amber-400 transition"
              >
                Open Settings
              </button>
            </div>
          )}

          {messages.length === 0 && !showApiKeyPrompt ? (
            <div className="text-center text-slate-500 mt-8">
              <Wrench className="mx-auto mb-4 text-slate-400" size={48} />
              <p className="text-lg mb-2">Start a conversation with tool support</p>
              <p className="text-sm text-slate-600">
                Available tools: Calculator, Time, Weather, Web Search
              </p>
            </div>
          ) : (
            messages.map((msg, idx) => (
              <div key={idx}>
                <div className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[70%] rounded-2xl px-4 py-3 ${
                    msg.role === 'user'
                      ? 'bg-emerald-500/20 text-slate-800'
                      : 'bg-white/10 text-slate-800'
                  }`}>
                    <div className="text-xs font-semibold mb-1 text-slate-700">
                      {msg.role === 'user' ? 'You' : 'GPT-4'}
                    </div>
                    <div className="text-sm whitespace-pre-wrap">{msg.content}</div>
                  </div>
                </div>

                {/* Tool calls display */}
                {msg.tool_calls && msg.tool_calls.length > 0 && (
                  <div className="mt-2 ml-8 space-y-2">
                    {msg.tool_calls.map((toolCall, toolIdx) => {
                      const Icon = TOOL_ICONS[toolCall.tool] || Wrench;
                      const isExpanded = expandedTools.has(idx * 100 + toolIdx);

                      return (
                        <div
                          key={toolIdx}
                          className="rounded-lg border border-black/10 bg-black/5 p-3"
                        >
                          <button
                            onClick={() => toggleToolExpansion(idx * 100 + toolIdx)}
                            className="flex w-full items-center gap-2 text-left"
                          >
                            <Icon size={16} className="text-emerald-600" />
                            <span className="text-xs font-semibold text-slate-700">
                              {toolCall.tool.replace(/_/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase())}
                            </span>
                            {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                          </button>

                          {isExpanded && (
                            <div className="mt-2 space-y-2 text-xs">
                              <div>
                                <div className="font-semibold text-slate-600">Input:</div>
                                <pre className="mt-1 rounded bg-white/50 p-2 text-slate-600 overflow-x-auto">
                                  {formatToolResult(toolCall.input)}
                                </pre>
                              </div>
                              <div>
                                <div className="font-semibold text-slate-600">
                                  {toolCall.error ? 'Error:' : 'Result:'}
                                </div>
                                <pre className={`mt-1 rounded p-2 overflow-x-auto ${
                                  toolCall.error
                                    ? 'bg-rose-50 text-rose-600'
                                    : 'bg-emerald-50 text-emerald-700'
                                }`}>
                                  {formatToolResult(toolCall.error || toolCall.result)}
                                </pre>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))
          )}

          {loading && (
            <div className="flex justify-start">
              <div className="bg-white/10 rounded-2xl px-4 py-3">
                <div className="flex items-center gap-2">
                  <Loader2 className="animate-spin text-slate-600" size={16} />
                  <div className="text-sm text-slate-600">Thinking...</div>
                </div>
              </div>
            </div>
          )}

          {error && !showApiKeyPrompt && (
            <div className="mx-auto max-w-lg rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-600">
              <div className="flex items-start gap-2">
                <AlertCircle size={16} className="mt-0.5 flex-shrink-0" />
                <div>{error}</div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      <form onSubmit={handleSubmit} className="border-t border-black/10 bg-black/5 px-6 py-4">
        <div className="flex gap-3">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={loading ? "Waiting for response..." : "Ask me anything or try: 'Calculate 15% tip on $80' or 'What's the weather?'"}
            className="flex-1 rounded-xl bg-white/10 px-4 py-3 text-sm text-slate-800 placeholder-slate-500 focus:bg-white/15 focus:outline-none"
            disabled={loading}
          />
          <button
            type="submit"
            className="rounded-xl bg-emerald-500 px-6 py-3 text-sm font-semibold text-white transition hover:bg-emerald-400 disabled:bg-slate-400 disabled:cursor-not-allowed"
            disabled={!input.trim() || loading}
          >
            <Send size={18} />
          </button>
        </div>
      </form>
    </div>
  );
}