'use client';

import { useState } from 'react';
import { Send, Wrench, Settings } from 'lucide-react';

interface Message {
  role: string;
  content: string;
}

export default function AiChatAppOpenAI() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [toolsEnabled, setToolsEnabled] = useState(true);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMessage = { role: 'user', content: input };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    // Simulate response
    setTimeout(() => {
      const aiMessage = { role: 'assistant', content: 'This is a simulated response.' };
      setMessages(prev => [...prev, aiMessage]);
      setLoading(false);
    }, 1000);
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
                  </div>
                </div>
              ))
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