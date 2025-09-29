'use client';

import { useMemo } from 'react';
import { useWorkspace } from './workspace-provider';

export function StatusTray() {
  const workspace = useWorkspace();

  const lastUsage = workspace.usage.slice(0, 3);
  const plannedApps = useMemo(
    () => workspace.apps.filter((app) => app.comingSoon),
    [workspace.apps]
  );

  return (
    <footer className="border-t border-white/10 bg-slate-950/85 px-6 py-4 text-xs text-white/60 backdrop-blur">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap gap-6">
          <div>
            <div className="font-semibold uppercase tracking-wide text-white/50">Recent Usage</div>
            {lastUsage.length === 0 ? (
              <div className="mt-1 text-white/40">No activity yet. Start with AI Chat or Terminal.</div>
            ) : (
              <ul className="mt-1 space-y-1">
                {lastUsage.map((entry) => (
                  <li key={entry.id} className="flex gap-2 text-white/70">
                    <span className="text-white/40">
                      {new Date(entry.created_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
                    </span>
                    <span>{entry.model}</span>
                    <span className="text-white/40">•</span>
                    <span>{entry.credits.toLocaleString()} credits</span>
                    {entry.tool_calls > 0 && (
                      <span className="text-emerald-300">({entry.tool_calls} tool)</span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <div className="font-semibold uppercase tracking-wide text-white/50">Credits</div>
            <div className="mt-1 text-white">
              Status:{' '}
              <span
                className={`font-semibold ${
                  workspace.credits.status === 'critical'
                    ? 'text-rose-300'
                    : workspace.credits.status === 'warning'
                      ? 'text-amber-200'
                      : 'text-emerald-300'
                }`}
              >
                {workspace.credits.status.toUpperCase()}
              </span>
            </div>
            {workspace.credits.lastUpdated && (
              <div className="text-white/40">
                Updated {new Date(workspace.credits.lastUpdated).toLocaleString()}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-2 text-right">
          <div className="font-semibold uppercase tracking-wide text-white/50">Upcoming Modules</div>
          {plannedApps.length === 0 ? (
            <span className="text-white/40">All planned modules are live</span>
          ) : (
            plannedApps.map((app) => (
              <span key={app.id} className="text-white/70">
                {app.name} — {app.unavailableReason ?? 'Coming soon'}
              </span>
            ))
          )}
        </div>
      </div>
    </footer>
  );
}
