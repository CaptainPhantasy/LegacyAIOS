'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Fragment, useMemo } from 'react';
import { useAuth } from './auth-provider';
import { useWorkspace } from './workspace-provider';
import type { WorkspaceApp } from '@/lib/workspace/apps';

interface CategoryGroup {
  name: string;
  apps: WorkspaceApp[];
}

const CATEGORY_ORDER: Array<{ key: WorkspaceApp['category']; label: string }> = [
  { key: 'Core', label: 'Core Apps' },
  { key: 'Intelligence', label: 'AI Modules' },
  { key: 'Automation', label: 'Automation' },
  { key: 'System', label: 'System' },
];

function classifyApps(apps: WorkspaceApp[]): CategoryGroup[] {
  return CATEGORY_ORDER.map((category) => ({
    name: category.label,
    apps: apps.filter((app) => app.category === category.key),
  })).filter((group) => group.apps.length > 0);
}

function AppLink({ app, isActive }: { app: WorkspaceApp; isActive: boolean }) {
  const baseClasses =
    'group flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors';
  const activeClasses = isActive
    ? 'bg-white/10 text-white shadow-inner'
    : 'text-slate-300 hover:bg-white/5 hover:text-white';

  if (!app.path) {
    return (
      <div
        className={`${baseClasses} ${
          isActive ? 'bg-white/10 text-white' : 'text-slate-500'
        } cursor-not-allowed border border-white/5`}
      >
        {typeof app.icon === 'string' ? (
          <span className="text-lg" aria-hidden>{app.icon}</span>
        ) : (
          <app.icon size={20} className="text-slate-400" />
        )}
        <div className="flex flex-1 flex-col">
          <span className="font-medium">
            {app.name}
            {app.badgeText && (
              <span className="ml-2 rounded-full border border-white/20 px-2 py-0.5 text-[10px] uppercase tracking-wide text-white/70">
                {app.badgeText}
              </span>
            )}
          </span>
          <span className="text-xs text-slate-400">{app.unavailableReason ?? 'Coming soon'}</span>
        </div>
        <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] uppercase tracking-wide text-white/60">
          Soon
        </span>
      </div>
    );
  }

  return (
    <Link href={app.path} className={`${baseClasses} ${activeClasses}`}>
      {typeof app.icon === 'string' ? (
        <span className="text-lg" aria-hidden>{app.icon}</span>
      ) : (
        <app.icon size={20} className="text-current" />
      )}
      <div className="flex flex-1 flex-col text-left">
        <span className="font-medium flex items-center gap-2">
          {app.name}
          {app.badgeText && (
            <span className="rounded-full border border-white/20 px-2 py-0.5 text-[10px] uppercase tracking-wide text-white/70">
              {app.badgeText}
            </span>
          )}
        </span>
        <span className="text-xs text-slate-400 leading-snug">{app.description}</span>
      </div>
      <span
        className={`min-w-[70px] rounded-full px-2 py-0.5 text-center text-[10px] font-semibold uppercase tracking-wide ${
          app.status === 'live'
            ? 'bg-emerald-400/10 text-emerald-300'
            : app.status === 'beta'
              ? 'bg-amber-400/10 text-amber-200'
              : 'bg-slate-500/20 text-slate-200'
        }`}
      >
        {app.status === 'beta' ? 'Beta' : app.status === 'live' ? 'Live' : 'Preview'}
      </span>
    </Link>
  );
}

export function Navigation() {
  const pathname = usePathname();
  const { signOut, user } = useAuth();
  const workspace = useWorkspace();

  const groups = useMemo(() => classifyApps(workspace.apps), [workspace.apps]);

  return (
    <aside className="flex h-full w-72 flex-col bg-slate-950/95 text-white backdrop-blur lg:w-80">
      <div className="flex items-center justify-between px-4 py-5 border-b border-white/10">
        <div className="flex flex-col">
          <Link href="/" className="text-xl font-semibold">
            LegacyAI OS
          </Link>
          <span className="text-xs text-white/60">
            {workspace.org?.name ?? 'Personal Workspace'}
          </span>
        </div>
        <div className="flex flex-col items-end">
          <span className="text-xs font-medium uppercase text-white/50">Credits</span>
          <span
            className={`text-sm font-semibold ${
              workspace.credits.status === 'critical'
                ? 'text-rose-300'
                : workspace.credits.status === 'warning'
                  ? 'text-amber-200'
                  : 'text-emerald-200'
            }`}
          >
            {workspace.credits.balance.toLocaleString()} / {workspace.credits.cap.toLocaleString()}
          </span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-6 space-y-8">
        {groups.map((group) => (
          <Fragment key={group.name}>
            <div>
              <div className="mb-3 text-xs font-semibold uppercase tracking-wide text-white/40">
                {group.name}
              </div>
              <div className="space-y-2">
                {group.apps.map((app) => (
                  <AppLink key={app.id} app={app} isActive={app.path === pathname} />
                ))}
              </div>
            </div>
          </Fragment>
        ))}
      </div>

      <div className="border-t border-white/10 px-4 py-5 text-sm text-white/70">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex flex-col">
            <span className="text-xs uppercase tracking-wide text-white/50">Signed in</span>
            <span>{user?.email ?? 'Anonymous'}</span>
          </div>
          <button
            onClick={signOut}
            className="rounded-md border border-white/20 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white hover:bg-white/10"
          >
            Sign out
          </button>
        </div>
        {workspace.credits.lastUpdated && (
          <div className="text-[11px] text-white/40">
            Last credit update {new Date(workspace.credits.lastUpdated).toLocaleString()}
          </div>
        )}
      </div>
    </aside>
  );
}
