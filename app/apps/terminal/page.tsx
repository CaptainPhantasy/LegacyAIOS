'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ExecutionManager } from '@/lib/execution/manager.client';
import type { ExecutionResult } from '@/lib/execution/types';
import { WEBCONTAINER_BLOCKED_COMMANDS } from '@/lib/execution/types';
import { useAuth } from '@/components/auth-provider';
import { useWorkspace } from '@/components/workspace-provider';

interface TerminalEntry {
  id: string;
  command: string;
  status: 'pending' | 'running' | 'success' | 'error' | 'blocked';
  result?: ExecutionResult;
  startedAt: Date;
  finishedAt?: Date;
  warning?: string;
}

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export default function TerminalApp() {
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<TerminalEntry[]>([]);
  const [engineReady, setEngineReady] = useState(false);
  const [engineError, setEngineError] = useState<string | null>(null);
  const historyEndRef = useRef<HTMLDivElement>(null);
  const manager = useMemo(() => new ExecutionManager(), []);
  const { user, orgId } = useAuth();
  const workspace = useWorkspace();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const engine = await manager.getAvailableEngine();
        if (!cancelled) {
          setEngineReady(Boolean(engine));
          if (!engine) {
            setEngineError('WebContainer engine is not available in this browser.');
          }
        }
      } catch (error: any) {
        if (!cancelled) {
          setEngineError(error.message ?? 'Failed to initialize engine');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [manager]);

  useEffect(() => {
    historyEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [history]);

  const runCommand = async (command: string) => {
    const trimmed = command.trim();
    if (!trimmed) return;

    const commandWord = trimmed.split(/\s+/)[0]?.toLowerCase();
    if (WEBCONTAINER_BLOCKED_COMMANDS.includes(commandWord as (typeof WEBCONTAINER_BLOCKED_COMMANDS)[number])) {
      setHistory((prev) => [
        {
          id: crypto.randomUUID(),
          command: trimmed,
          status: 'blocked',
          startedAt: new Date(),
          warning: `${commandWord} is blocked in WebContainer for safety.`,
        },
        ...prev,
      ]);
      return;
    }

    const entryId = crypto.randomUUID();
    setHistory((prev) => [
      {
        id: entryId,
        command: trimmed,
        status: 'running',
        startedAt: new Date(),
      },
      ...prev,
    ]);

    try {
      const result = await manager.executeCommand(trimmed, {
        projectId: `${user?.id ?? 'anon'}-default`,
        userId: user?.id ?? 'anon',
        orgId: orgId ?? undefined,
        user: {
          plan: workspace.org?.plan ?? 'free',
        },
      });

      setHistory((prev) =>
        prev.map((item) =>
          item.id === entryId
            ? {
                ...item,
                status: result.exitCode === 0 ? 'success' : 'error',
                finishedAt: new Date(),
                result,
              }
            : item
        )
      );
    } catch (error: any) {
      setHistory((prev) =>
        prev.map((item) =>
          item.id === entryId
            ? {
                ...item,
                status: 'error',
                finishedAt: new Date(),
                warning: error.message ?? 'Failed to execute command',
              }
            : item
        )
      );
    }
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!engineReady) return;
    const current = input;
    setInput('');
    runCommand(current);
  };

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-black/10 bg-black/5 px-6 py-4 text-sm text-slate-700">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 text-emerald-700">
            <span className="h-2 w-2 rounded-full bg-emerald-400" aria-hidden />
            WebContainer Engine
          </span>
          <span className="inline-flex items-center gap-2 rounded-full border border-black/20 px-3 py-1 text-slate-800">
            Plan: {workspace.org?.plan ?? 'free'}
          </span>
          <span className="inline-flex items-center gap-2 rounded-full border border-black/20 px-3 py-1 text-slate-800">
            Credits: {workspace.credits.balance.toLocaleString()}
          </span>
          <span className="inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-amber-700">
            Blocked: {WEBCONTAINER_BLOCKED_COMMANDS.slice(0, 4).join(', ')}...
          </span>
        </div>
        {engineError && (
          <p className="mt-2 text-xs text-rose-600">{engineError}</p>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-4">
        <div className="space-y-4">
          {history.length === 0 ? (
            <div className="rounded-lg border border-black/10 bg-black/5 p-6 text-sm text-slate-500">
              <p className="font-medium text-slate-700">Welcome to the LegacyAI Terminal</p>
              <ul className="mt-3 space-y-1 text-xs">
                <li>• Run JavaScript/TypeScript commands instantly in-browser.</li>
                <li>• Safe-mode blocks package managers and network calls.</li>
                <li>• Use <code className="rounded bg-black/10 text-slate-800 px-1">node file.js</code> to execute scripts you create.</li>
              </ul>
            </div>
          ) : (
            history.map((entry) => (
              <div
                key={entry.id}
                className="rounded-lg border border-black/10 bg-black/5 p-4 text-sm text-slate-700"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="font-mono">
                    <span className="text-emerald-600">$</span> {entry.command}
                  </div>
                  <div
                    className={`flex items-center gap-2 text-xs uppercase tracking-wide text-slate-600 ${
                      entry.status === 'success'
                        ? 'text-emerald-600'
                        : entry.status === 'running'
                          ? 'text-amber-700'
                          : entry.status === 'blocked'
                            ? 'text-amber-700'
                            : 'text-rose-600'
                    }`}
                  >
                    {entry.status === 'running'
                      ? 'Running...'
                      : entry.status === 'success'
                        ? 'Completed'
                        : entry.status === 'blocked'
                          ? 'Blocked'
                          : 'Error'}
                    {entry.result && <span>({entry.result.executionTimeMs} ms)</span>}
                  </div>
                </div>

                {entry.warning && (
                  <p className="mt-2 text-xs text-amber-700">{entry.warning}</p>
                )}

                {entry.result && entry.result.stdout && (
                  <pre className="mt-3 overflow-x-auto rounded-md bg-black/20 p-3 text-xs text-emerald-700">
                    {entry.result.stdout}
                  </pre>
                )}

                {entry.result && entry.result.stderr && (
                  <pre className="mt-3 overflow-x-auto rounded-md bg-rose-500/10 p-3 text-xs text-rose-600">
                    {entry.result.stderr}
                  </pre>
                )}
              </div>
            ))
          )}
          <div ref={historyEndRef} />
        </div>
      </div>

      <form onSubmit={handleSubmit} className="border-t border-black/10 bg-black/5 text-slate-800 px-6 py-4">
        <div className="flex flex-col gap-2 md:flex-row md:items-center">
          <label htmlFor="terminal-input" className="text-xs uppercase tracking-wide text-slate-400">
            Command
          </label>
          <div className="flex flex-1 items-center gap-2">
            <span className="font-mono text-emerald-600">$</span>
            <input
              id="terminal-input"
              type="text"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder={engineReady ? 'Enter command, e.g. node -v' : 'Engine loading...'}
              className="h-10 flex-1 rounded-md border border-black/20 bg-black/10 px-3 font-mono text-sm shadow-inner focus:border-emerald-400 focus:outline-none"
              disabled={!engineReady}
            />
            <button
              type="submit"
              disabled={!engineReady || input.trim().length === 0}
              className="rounded-md bg-emerald-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-emerald-500/40 disabled:text-emerald-600"
            >
              Run
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
