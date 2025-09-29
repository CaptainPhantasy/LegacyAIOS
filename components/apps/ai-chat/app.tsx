'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { estimateCredits } from '@/lib/ai/costs';
import { useWorkspace } from '@/components/workspace-provider';

type ToolStatus = 'success' | 'error' | 'pending';

interface ToolInvocation {
  id: string;
  name: string;
  status: ToolStatus;
  arguments: any;
  result?: any;
  error?: string;
  dryRun: boolean;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'tool';
  content: string;
  createdAt: string;
  toolCallId?: string;
  toolCalls?: ToolInvocation[];
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    credits?: number;
    cost_usd?: number;
  };
  responseMode?: string;
  dryRun?: boolean;
}

interface TurnUsage {
  id: string;
  model: string;
  credits: number;
  cost: number;
  promptTokens: number;
  completionTokens: number;
  toolCount: number;
  responseMode: string;
  dryRun: boolean;
  timestamp: string;
}

const DEFAULT_SYSTEM_PROMPT =
  'You are the LegacyAI Copilot. Provide concise, actionable answers. Prefer tool calls when they add value. Respect dry-run safety. Output structured JSON when requested.';

const DEFAULT_JSON_SCHEMA = JSON.stringify(
  {
    type: 'object',
    properties: {
      summary: { type: 'string', description: 'Short human-readable summary' },
      action_items: {
        type: 'array',
        items: {
          type: 'string',
        },
      },
    },
    required: ['summary'],
  },
  null,
  2,
);

function formatMaybeJson(value: any) {
  if (value == null) return '';
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return JSON.stringify(parsed, null, 2);
    } catch {
      return value;
    }
  }
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

function ToolChip({ invocation }: { invocation: ToolInvocation }) {
  const statusStyles =
    invocation.status === 'success'
      ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-400/40'
      : invocation.status === 'error'
        ? 'bg-rose-500/10 text-rose-600 border border-rose-400/40'
        : 'bg-amber-500/10 text-amber-700 border border-amber-400/40';

  return (
    <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium ${statusStyles}`}>
      <span aria-hidden>🛠️</span>
      {invocation.name}
      <span className="text-slate-600">— {invocation.status}</span>
      {invocation.dryRun && (
        <span className="rounded border border-black/20 px-1 text-[10px] uppercase text-slate-700">Dry Run</span>
      )}
    </span>
  );
}

function MessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === 'user';
  const isTool = message.role === 'tool';
  const alignment = isUser ? 'items-end' : 'items-start';
  const bubbleClasses = isUser
    ? 'bg-emerald-500 text-white'
    : isTool
      ? 'bg-black/5 text-emerald-600 border border-emerald-400/40'
      : 'bg-black/5 text-slate-800  border border-black/10';

  return (
    <div className={`flex ${alignment}`}>
      <div className={`max-w-2xl space-y-3 rounded-2xl px-4 py-3 shadow-lg ${bubbleClasses}`}>
        <div className="whitespace-pre-wrap text-sm leading-relaxed">
          {isTool ? (
            <pre className="max-h-72 overflow-auto text-xs text-emerald-600">
              {formatMaybeJson(message.content)}
            </pre>
          ) : (
            message.content
          )}
        </div>
        {message.toolCalls && message.toolCalls.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {message.toolCalls.map((call) => (
              <ToolChip key={call.id} invocation={call} />
            ))}
          </div>
        )}
        {message.usage && (message.usage.prompt_tokens || message.usage.completion_tokens) && (
          <div className="text-[11px] uppercase tracking-wide text-slate-500">
            {message.usage.prompt_tokens ?? 0} prompt · {message.usage.completion_tokens ?? 0} completion tokens ·{' '}
            {message.usage.credits ?? 0} credits
          </div>
        )}
      </div>
    </div>
  );
}

interface AiChatAppProps {
  variant?: 'page' | 'window';
}

export function AiChatApp({ variant = 'page' }: AiChatAppProps) {
  const workspace = useWorkspace();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [turns, setTurns] = useState<TurnUsage[]>([]);
  const [input, setInput] = useState('');
  const [systemPrompt, setSystemPrompt] = useState(DEFAULT_SYSTEM_PROMPT);
  const [model, setModel] = useState('anthropic/claude-3.5-sonnet');
  const [maxTokens, setMaxTokens] = useState(1200);
  const [stream, setStream] = useState(false);
  const [dryRun, setDryRun] = useState(true);
  const [responseMode, setResponseMode] = useState<'text' | 'json_object' | 'json_schema'>('text');
  const [schemaText, setSchemaText] = useState(DEFAULT_JSON_SCHEMA);
  const [schemaError, setSchemaError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const estimatedCredits = useMemo(() => {
    const tokensIn =
      messages
        .filter((m) => m.role !== 'tool')
        .reduce((sum, message) => sum + message.content.length / 4, 0) + input.length / 4;
    return estimateCredits(model, tokensIn, maxTokens);
  }, [messages, input, model, maxTokens]);

  const totals = useMemo(() => {
    const totalCredits = turns.reduce((sum, turn) => sum + turn.credits, 0);
    const totalTools = turns.reduce((sum, turn) => sum + turn.toolCount, 0);
    const lastTurn = turns[turns.length - 1];
    return { totalCredits, totalTools, turns: turns.length, lastTurn };
  }, [turns]);

  const recentToolCalls = useMemo(
    () =>
      messages
        .filter((message) => message.toolCalls && message.toolCalls.length > 0)
        .flatMap((message) => message.toolCalls as ToolInvocation[])
        .slice(-5),
    [messages],
  );

  const buildResponseFormat = () => {
    if (responseMode === 'text') return undefined;
    if (responseMode === 'json_object') {
      return { type: 'json_object' };
    }
    try {
      const parsed = JSON.parse(schemaText);
      setSchemaError(null);
      return {
        type: 'json_schema',
        json_schema: {
          name: 'legacyai_schema',
          schema: parsed,
        },
      };
    } catch (err: any) {
      setSchemaError(err.message ?? 'Invalid JSON schema');
      throw err;
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!input.trim() || isLoading) return;

    try {
      buildResponseFormat();
    } catch {
      return;
    }

    setIsLoading(true);
    setError(null);

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: input.trim(),
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);

    const conversation = [
      ...(systemPrompt.trim()
        ? [{ role: 'system', content: systemPrompt.trim() }]
        : []),
      ...messages.map((message) => ({
        role: message.role,
        content: message.content,
        tool_call_id: message.role === 'tool' ? message.toolCallId : undefined,
      })),
      { role: 'user', content: input.trim() },
    ];

    const payload: any = {
      model,
      messages: conversation,
      max_tokens: maxTokens,
      temperature: 0.7,
      stream,
      dry_run: dryRun,
    };

    try {
      payload.response_format = buildResponseFormat();
    } catch {
      setIsLoading(false);
      return;
    }

    setInput('');

    if (stream) {
      await runStreamingRequest(payload);
    } else {
      await runStandardRequest(payload);
    }

    setIsLoading(false);
  };

  const runStreamingRequest = async (payload: any) => {
    try {
      const response = await fetch('/api/ai/respond', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!response.ok || !response.body) {
        throw new Error(await response.text());
      }

      const assistantId = crypto.randomUUID();
      const startMessage: ChatMessage = {
        id: assistantId,
        role: 'assistant',
        content: '',
        createdAt: new Date().toISOString(),
        toolCalls: [],
        responseMode,
        dryRun,
      };

      setMessages((prev) => [...prev, startMessage]);

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      const toolCallBuffer: Record<number, { id: string; name: string; arguments: string }> = {};

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const dataStr = line.slice(6);
          if (dataStr === '[DONE]') continue;

          try {
            const chunk = JSON.parse(dataStr);
            const delta = chunk.choices?.[0]?.delta;
            if (!delta) continue;

            if (delta.content) {
              setMessages((prev) =>
                prev.map((message) =>
                  message.id === assistantId
                    ? {
                        ...message,
                        content: `${message.content}${delta.content}`,
                      }
                    : message,
                ),
              );
            }

            if (delta.tool_calls) {
              for (const toolDelta of delta.tool_calls) {
                const index = toolDelta.index ?? 0;
                toolCallBuffer[index] = {
                  id: toolDelta.id ?? toolCallBuffer[index]?.id ?? `call-${index}`,
                  name: toolDelta.function?.name ?? toolCallBuffer[index]?.name ?? 'tool_call',
                  arguments: `${toolCallBuffer[index]?.arguments ?? ''}${toolDelta.function?.arguments ?? ''}`,
                };
              }
              const toolCalls: ToolInvocation[] = Object.values(toolCallBuffer).map((call) => ({
                id: call.id,
                name: call.name,
                status: 'pending',
                arguments: call.arguments,
                dryRun,
              }));
              setMessages((prev) =>
                prev.map((message) =>
                  message.id === assistantId
                    ? {
                        ...message,
                        toolCalls,
                      }
                    : message,
                ),
              );
            }
          } catch (err) {
            console.error('Stream parse error', err);
          }
        }
      }
    } catch (err: any) {
      setError(err.message ?? 'Failed to fetch response');
    }
  };

  const runStandardRequest = async (payload: any) => {
    try {
      const response = await fetch('/api/ai/respond', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(await response.text());
      }

      const data = await response.json();
      const completionMessage = data?.completion?.choices?.[0]?.message;
      const usage = data?.usage ?? {};
      const toolInvocations: ToolInvocation[] = (data?.toolInvocations || []).map((invocation: any) => ({
        id: invocation.id,
        name: invocation.name,
        status: invocation.status as ToolStatus,
        arguments: invocation.arguments,
        result: invocation.result,
        error: invocation.error,
        dryRun: invocation.dryRun,
      }));
      const initialToolCalls = (data?.initialToolCalls || []).map((call: any) => ({
        id: call.id,
        name: call.function?.name ?? 'tool_call',
        arguments: call.function?.arguments,
      }));

      const toolMessages: ChatMessage[] = toolInvocations.map((invocation) => ({
        id: `tool-${invocation.id}`,
        role: 'tool',
        content:
          invocation.status === 'success'
            ? formatMaybeJson(invocation.result)
            : `Error: ${invocation.error ?? 'Unknown error'}`,
        createdAt: new Date().toISOString(),
        toolCallId: invocation.id,
      }));

      const invocationMap = new Map(toolInvocations.map((inv) => [inv.id, inv]));
      const assistantMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: completionMessage?.content ?? '',
        createdAt: new Date().toISOString(),
        usage,
        responseMode,
        dryRun,
        toolCalls: initialToolCalls.map((call: any) => {
          const execution = invocationMap.get(call.id);
          if (!execution) {
            return {
              id: call.id,
              name: call.name,
              status: 'pending',
              arguments: call.arguments,
              dryRun,
            } as ToolInvocation;
          }
          return execution;
        }),
      };

      setMessages((prev) => [...prev, ...toolMessages, assistantMessage]);

      setTurns((prev) => [
        ...prev,
        {
          id: assistantMessage.id,
          model,
          credits: usage.credits ?? 0,
          cost: usage.cost_usd ?? 0,
          promptTokens: usage.prompt_tokens ?? 0,
          completionTokens: usage.completion_tokens ?? 0,
          toolCount: toolInvocations.length,
          responseMode,
          dryRun,
          timestamp: new Date().toISOString(),
        },
      ]);
    } catch (err: any) {
      console.error(err);
      setError(err.message ?? 'Failed to fetch response');
    }
  };

  const containerClasses =
    variant === 'window'
      ? 'flex h-full w-full flex-col '
      : 'flex h-full  ';

  return (
    <div className={containerClasses}>
      <div className="flex flex-1 flex-col">
        {variant !== 'window' && (
          <div className="border-b border-black/10 bg-black/5 px-6 py-4 text-sm text-slate-700">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-xl font-semibold text-slate-900 ">AI Chat</h1>
                <p className="text-xs text-slate-500">Tool-aware copilot with credit tracking and structured output controls.</p>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="rounded-full border border-black/20 px-3 py-1 uppercase tracking-wide text-slate-600">
                  Balance: {workspace.credits.balance.toLocaleString()} credits
                </span>
                <span className="rounded-full border border-emerald-400/40 bg-emerald-500/10 px-3 py-1 text-emerald-600">
                  Estimated turn cost: {estimatedCredits} credits
                </span>
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-1 overflow-hidden">
          <div className="flex-1 overflow-y-auto px-6 py-6">
            <div className="flex flex-col space-y-6">
              {messages.map((message) => (
                <MessageBubble key={message.id} message={message} />
              ))}
              {error && (
                <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-600">
                  {error}
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          </div>

          <aside className="hidden w-80 flex-col border-l border-black/10 bg-black/5 px-5 py-6 text-sm text-slate-700 lg:flex">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Account</h2>
              <div className="mt-3 space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span>Balance</span>
                  <span className="font-semibold text-emerald-400">{workspace.credits.balance.toLocaleString()} credits</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Est. turn</span>
                  <span className="font-semibold text-amber-400">{estimatedCredits} credits</span>
                </div>
              </div>
            </div>

            <div className="mt-6">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Session Metrics</h2>
              <div className="mt-3 space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span>Total credits</span>
                  <span className="font-semibold ">{totals.totalCredits.toLocaleString()}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Tool calls</span>
                  <span className="font-semibold ">{totals.totalTools}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Turns</span>
                  <span className="font-semibold ">{totals.turns}</span>
                </div>
              </div>
            </div>

            <div className="mt-6">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Last Turn</h2>
              {totals.lastTurn ? (
                <div className="mt-3 space-y-2 rounded-lg border border-black/10 bg-black/5 p-4 text-xs text-slate-700">
                  <div className="flex items-center justify-between">
                    <span>Credits</span>
                    <span className="font-semibold ">{totals.lastTurn.credits}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Tokens</span>
                    <span className="font-semibold ">
                      {totals.lastTurn.promptTokens}/{totals.lastTurn.completionTokens}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Response</span>
                    <span>{totals.lastTurn.responseMode}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Dry run</span>
                    <span>{totals.lastTurn.dryRun ? 'Yes' : 'No'}</span>
                  </div>
                </div>
              ) : (
                <p className="mt-3 text-xs text-slate-400">No requests yet.</p>
              )}
            </div>

            <div className="mt-6">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Tool Activity</h2>
              {recentToolCalls.length === 0 ? (
                <p className="mt-3 text-xs text-slate-400">Tool calls will appear here once invoked.</p>
              ) : (
                <ul className="mt-3 space-y-2 text-xs">
                  {recentToolCalls.map((call) => (
                    <li key={`${call.id}-summary`} className="flex flex-col rounded-md border border-black/10 bg-black/5 text-slate-800 p-3">
                      <span className="font-semibold ">{call.name}</span>
                      <span className="text-slate-500">{call.status}</span>
                      {call.error && <span className="text-rose-600">{call.error}</span>}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </aside>
        </div>

        <form onSubmit={handleSubmit} className="border-t border-black/10 bg-black/5 text-slate-800 px-6 py-4">
          <div className="mb-3 grid gap-3 md:grid-cols-2">
            <div className="flex flex-col gap-2 text-xs">
              <label className="text-slate-600">Model</label>
              <select
                value={model}
                onChange={(event) => setModel(event.target.value)} className="rounded-md border border-black/10 bg-black/5 px-3 py-2 text-sm  focus:border-emerald-400 focus:outline-none" >
                <option value="anthropic/claude-3.5-sonnet">Claude 3.5 Sonnet</option>
                <option value="openai/gpt-4o">GPT-4o</option>
                <option value="openai/gpt-4o-mini">GPT-4o Mini</option>
              </select>
            </div>
            <div className="flex flex-col gap-2 text-xs">
              <label className="text-slate-600">Max Tokens</label>
              <input
                type="number" min={200}
                max={4000}
                value={maxTokens}
                onChange={(event) => setMaxTokens(Number(event.target.value))} className="rounded-md border border-black/10 bg-black/5 px-3 py-2 text-sm  focus:border-emerald-400 focus:outline-none" />
            </div>
          </div>

          <div className="mb-4 flex flex-wrap items-center gap-4 text-xs text-slate-700">
            <label className="flex items-center gap-2">
              <input
                type="checkbox" checked={stream}
                onChange={(event) => setStream(event.target.checked)} className="h-4 w-4 rounded border-black/20 bg-transparent" />
              Live stream (tool calls disabled)
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox" checked={dryRun}
                onChange={(event) => setDryRun(event.target.checked)} className="h-4 w-4 rounded border-black/20 bg-transparent" />
              Dry-run tools
            </label>
            <div className="flex items-center gap-2">
              <span>Response mode:</span>
              <select
                value={responseMode}
                onChange={(event) => setResponseMode(event.target.value as any)} className="rounded-md border border-black/10 bg-black/5 px-2 py-1 text-xs " >
                <option value="text">Text</option>
                <option value="json_object">JSON Object</option>
                <option value="json_schema">JSON Schema</option>
              </select>
            </div>
          </div>

          {responseMode === 'json_schema' && (
            <div className="mb-4">
              <label className="text-xs uppercase tracking-wide text-slate-500">JSON Schema</label>
              <textarea
                value={schemaText}
                onChange={(event) => setSchemaText(event.target.value)}
                rows={6} className="mt-2 w-full rounded-md border border-black/10 bg-black/10 p-3 font-mono text-xs  focus:border-emerald-400 focus:outline-none" />
              {schemaError && <p className="mt-1 text-xs text-rose-600">{schemaError}</p>}
            </div>
          )}

          <div className="mb-4">
            <label className="text-xs uppercase tracking-wide text-slate-500">System prompt</label>
            <textarea
              value={systemPrompt}
              onChange={(event) => setSystemPrompt(event.target.value)}
              rows={3} className="mt-2 w-full rounded-md border border-black/10 bg-black/10 p-3 text-sm  focus:border-emerald-400 focus:outline-none" />
          </div>

          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <div className="flex flex-1 items-center gap-3 rounded-2xl border border-black/10 bg-black/10 text-slate-800 px-4 py-3">
              <span className="font-mono text-emerald-600">You</span>
              <input
                type="text" value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder="Ask about data, generate code, or orchestrate tools" className="flex-1 bg-transparent text-sm  focus:outline-none" disabled={isLoading}
              />
            </div>
            <button
              type="submit" disabled={isLoading || !input.trim()} className="rounded-xl bg-emerald-500 px-6 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-emerald-500/40 disabled:text-emerald-600" >
              {isLoading ? 'Thinking...' : 'Send'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
