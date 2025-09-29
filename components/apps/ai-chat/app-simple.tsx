'use client';

import { useState } from 'react';
import { Send } from 'lucide-react';

export default function AiChatApp() {
  const [messages, setMessages] = useState<Array<{ role: string; content: string }>>([]);
  const [input, setInput] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    // Add user message
    const userMessage = { role: 'user', content: input };
    setMessages(prev => [...prev, userMessage]);

    // Simulate AI response
    setTimeout(() => {
      const aiMessage = { role: 'assistant', content: `You said: "${input}"` };
      setMessages(prev => [...prev, aiMessage]);
    }, 500);

    setInput('');
  };

  return (
    <div className="flex h-full flex-col  ">
      <header className="border-b border-black/10 bg-black/5 text-slate-800 px-6 py-4">
        <h1 className="text-xl font-semibold text-slate-900">AI Chat</h1>
        <p className="text-sm text-slate-600">Chat with the LegacyAI copilot</p>
      </header>

      <div className="flex-1 overflow-y-auto px-6 py-6">
        <div className="space-y-4">
          {messages.length === 0 ? (
            <div className="text-center text-slate-500 mt-8">
              Start a conversation by typing a message below
            </div>
          ) : (
            messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[70%] rounded-2xl px-4 py-3 ${
                    msg.role === 'user'
                      ? 'bg-emerald-500/20 text-emerald-100'
                      : 'bg-white/10 '
                  }`}
                >
                  <div className="text-xs font-semibold mb-1 text-slate-700">
                    {msg.role === 'user' ? 'You' : 'Assistant'}
                  </div>
                  <div className="text-sm">{msg.content}</div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="border-t border-black/10 bg-black/5 text-slate-800 px-6 py-4">
        <div className="flex gap-3">
          <input
            type="text" value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type a message..." className="flex-1 rounded-xl bg-white/10 px-4 py-3 text-sm  placeholder-slate-400 focus:bg-white/15 focus:outline-none" />
          <button
            type="submit" className="rounded-xl bg-emerald-500 px-6 py-3 text-sm font-semibold text-white transition hover:bg-emerald-400 disabled:text-slate-500 disabled:cursor-not-allowed" disabled={!input.trim()}
          >
            <Send size={18} />
          </button>
        </div>
      </form>
    </div>
  );
}