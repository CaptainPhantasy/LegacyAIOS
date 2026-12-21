'use client';

import { useState } from 'react';
import { Send, Wrench, Settings } from 'lucide-react';

interface ToolCallInfo {
  tool: string;
  input: string;
  output: string;
}

interface Message {
  role: string;
  content: string;
  tool_calls?: ToolCallInfo[];
}

export default function AiChatAppOpenAI() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toolsEnabled, setToolsEnabled] = useState(true);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    // The saved API config (Workspace Settings) is passed to the route, which
    // resolves the OpenAI key server-side; nothing secret lives in this component.
    const apiConfig = localStorage.getItem('legacyai-api-config');
    const parsedConfig = apiConfig ? JSON.parse(apiConfig) : null;
    if (!parsedConfig?.openai_api_key) {
      setError('No OpenAI API key configured. Add one in API Settings.');
      return;
    }

    const userMessage: Message = { role: 'user', content: input };
    const history = [...messages, userMessage];
    setMessages(history);
    setInput('');
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/ai/chat-openai', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Config': apiConfig || '{}',
        },
        body: JSON.stringify({
          messages: history.map(({ role, content }) => ({ role, content })),
          max_tokens: 2000,
          tools_enabled: toolsEnabled,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || 'Failed to get response from AI service');
      }

      const data = await response.json();
      const aiMessage: Message = {
        role: 'assistant',
        content: data.content || 'I could not generate a response.',
        tool_calls: Array.isArray(data.tool_calls) ? data.tool_calls : undefined,
      };
      setMessages(prev => [...prev, aiMessage]);
    } catch (err: any) {
      console.error('AI Chat error:', err);
      setError(err.message || 'Failed to connect to AI service');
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

  return (
    <div className="flex h-full">
      <aside className="w-72 border-r border-black/10 bg-black/5 text-slate-800 px-4 py-6">
        <div className="flex items-center justify-between">
          <h1 className="text-sm font-semibold text-slate-900 uppercase tracking-wide text-slate-500">AI Chat</h1>
          <button
            onClick={() => setToolsEnabled(!toolsEnabled)}
            className={`rounded-md px-3 py-1 text-xs font-semibold text-white transition ${
              toolsEnabled
                ? 'bg-emerald-500 hover:bg-emerald-400'
                : 'bg-slate-400 hover:bg-slate-500'
            }`}
          >
            {toolsEnabled ? 'Tools On' : 'Tools Off'}
          </button>
        </div>
        <div className="mt-4 text-xs text-slate-600">
          <div className="font-semibold mb-2">OpenAI GPT-4</div>
          <div className="mt-2">Available tools:</div>
          <div className="mt-1 space-y-1">
            <div>• Calculator</div>
            <div>• Time</div>
            <div>• Weather</div>
            <div>• Web Search</div>
          </div>
        </div>
        <button
          onClick={openSettings}
          className="mt-4 w-full flex items-center gap-2 rounded-lg bg-white/10 px-3 py-1.5 text-xs hover:bg-white/20 transition"
        >
          <Settings size={14} />
          API Settings
        </button>
      </aside>

      <main className="flex flex-1 overflow-hidden">
        <div className="flex-1 overflow-y-auto border-r border-black/10 bg-black/5 text-slate-800 px-6 py-6">
          <div className="space-y-4">
            {messages.length === 0 ? (
              <div className="text-center text-slate-500 mt-8">
                <Wrench className="mx-auto mb-4 text-slate-400" size={48} />
                <p className="text-lg mb-2">Start a conversation with tool support</p>
                <p className="text-sm text-slate-600">
                  Available tools: Calculator, Time, Weather, Web Search
                </p>
              </div>
            ) : (
              messages.map((msg, idx) => (
                <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[70%] rounded-2xl px-4 py-3 ${
                    msg.role === 'user'
                      ? 'bg-emerald-500/20 text-slate-800'
                      : 'bg-white/10 text-slate-800'
                  }`}>
                    <div className="text-xs font-semibold mb-1 text-slate-700">
                      {msg.role === 'user' ? 'You' : 'GPT-4'}
                    </div>
                    <div className="text-sm whitespace-pre-wrap">{msg.content}</div>
                    {msg.tool_calls && msg.tool_calls.length > 0 && (
                      <details className="mt-2 text-xs text-slate-600">
                        <summary className="cursor-pointer">Used {msg.tool_calls.length} tool{msg.tool_calls.length === 1 ? '' : 's'}</summary>
                        <ul className="mt-1 space-y-1">
                          {msg.tool_calls.map((call, i) => (
                            <li key={i}>
                              <span className="font-mono font-semibold">{call.tool}</span>
                              <span className="text-slate-500"> · {call.output}</span>
                            </li>
                          ))}
                        </ul>
                      </details>
                    )}
                  </div>
                </div>
              ))
            )}
            {error && (
              <div role="alert" className="flex justify-start">
                <div className="max-w-[70%] rounded-2xl bg-red-500/10 px-4 py-3 text-sm text-red-700">{error}</div>
              </div>
            )}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-white/10 rounded-2xl px-4 py-3">
                  <div className="text-sm text-slate-600">Thinking...</div>
                </div>
              </div>
            )}
          </div>

          <form onSubmit={handleSubmit} className="sticky bottom-0 mt-6">
            <div className="flex gap-3">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={loading ? "Waiting for response..." : "Ask me anything or try: 'Calculate 15% tip on $80'"}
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
      </main>
    </div>
  );
}