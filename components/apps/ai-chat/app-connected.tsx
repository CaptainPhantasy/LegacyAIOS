'use client';

import { useState } from 'react';
import { Send, AlertCircle, Settings } from 'lucide-react';

export default function AiChatApp() {
  const [messages, setMessages] = useState<Array<{ role: string; content: string }>>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showApiKeyPrompt, setShowApiKeyPrompt] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    // Check for API key in localStorage
    const apiConfig = localStorage.getItem('legacyai-api-config');
    let apiKey = '';
    if (apiConfig) {
      const parsed = JSON.parse(apiConfig);
      apiKey = parsed.openrouter_api_key || parsed.anthropic_api_key || parsed.openai_api_key || '';
    }

    if (!apiKey) {
      setShowApiKeyPrompt(true);
      setError('No API keys configured. Please set up your API keys in Workspace Settings.');
      return;
    }

    // Add user message
    const userMessage = { role: 'user', content: input };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);
    setError(null);

    try {
      // Call the MVP AI API with API key from localStorage
      const response = await fetch('/api/ai/chat-mvp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Config': apiConfig || '{}',
        },
        body: JSON.stringify({
          messages: [...messages, userMessage],
          model: 'claude-3.5-sonnet',
          max_tokens: 2000,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        if (response.status === 400 && errorText.includes('No API configuration')) {
          setShowApiKeyPrompt(true);
          throw new Error('No API keys configured. Please set up your API keys in Workspace Settings.');
        } else if (response.status === 400 && errorText.includes('No valid API key')) {
          setShowApiKeyPrompt(true);
          throw new Error('No valid API key found. Please configure at least one API key in Workspace Settings.');
        } else {
          throw new Error(errorText || 'Failed to get response from AI service');
        }
      }

      const data = await response.json();

      // Add AI response
      const aiMessage = {
        role: 'assistant',
        content: data.content || 'I apologize, but I couldn\'t generate a response.'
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
    // Open Settings window
    const event = new CustomEvent('open-window', {
      detail: { appId: 'settings' }
    });
    window.dispatchEvent(event);
  };

  return (
    <div className="flex h-full flex-col  ">
      <header className="border-b border-black/10 bg-black/5 text-slate-800 px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-slate-900">AI Chat</h1>
            <p className="text-sm text-slate-600">Chat with Claude 3.5 Sonnet</p>
          </div>
          <button
            onClick={openSettings} className="flex items-center gap-2 rounded-lg bg-white/10 px-3 py-1.5 text-xs hover:bg-white/20 transition" >
            <Settings size={14} />
            API Settings
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-6 py-6">
        <div className="space-y-4">
          {showApiKeyPrompt && (
            <div className="mx-auto max-w-lg rounded-xl border border-amber-500/40 bg-amber-500/10 p-6 text-center">
              <AlertCircle className="mx-auto mb-3 text-amber-400" size={32} />
              <h3 className="text-lg font-semibold text-amber-100 mb-2">API Keys Required</h3>
              <p className="text-sm text-amber-700/80 mb-4">
                To use AI Chat, you need to configure your API keys. You can use either:
              </p>
              <ul className="text-left text-sm text-amber-700/70 space-y-1 mb-4">
                <li>• OpenRouter API key for access to multiple models</li>
                <li>• Anthropic API key for direct Claude access</li>
              </ul>
              <button
                onClick={openSettings} className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-amber-950 hover:bg-amber-400 transition" >
                Open Settings
              </button>
            </div>
          )}

          {messages.length === 0 && !showApiKeyPrompt ? (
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
                    {msg.role === 'user' ? 'You' : 'Claude'}
                  </div>
                  <div className="text-sm whitespace-pre-wrap">{msg.content}</div>
                </div>
              </div>
            ))
          )}

          {loading && (
            <div className="flex justify-start">
              <div className="bg-white/10 rounded-2xl px-4 py-3">
                <div className="flex items-center gap-2">
                  <div className="animate-pulse">Thinking...</div>
                </div>
              </div>
            </div>
          )}

          {error && (
            <div className="mx-auto max-w-lg rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-600">
              <div className="flex items-start gap-2">
                <AlertCircle size={16} className="mt-0.5 flex-shrink-0" />
                <div>{error}</div>
              </div>
            </div>
          )}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="border-t border-black/10 bg-black/5 text-slate-800 px-6 py-4">
        <div className="flex gap-3">
          <input
            type="text" value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={loading ? "Waiting for response..." : "Type a message..."} className="flex-1 rounded-xl bg-white/10 px-4 py-3 text-sm  placeholder-slate-400 focus:bg-white/15 focus:outline-none" disabled={loading}
          />
          <button
            type="submit" className="rounded-xl bg-emerald-500 px-6 py-3 text-sm font-semibold text-white transition hover:bg-emerald-400 disabled:text-slate-500 disabled:cursor-not-allowed" disabled={!input.trim() || loading}
          >
            <Send size={18} />
          </button>
        </div>
      </form>
    </div>
  );
}