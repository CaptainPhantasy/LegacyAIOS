'use client';
export const dynamic = 'force-dynamic';

import { useEffect, useMemo, useState } from 'react';
import { useWorkspace } from '@/components/workspace-provider';
import { useAuth } from '@/components/auth-provider';

interface ConfigItem {
  key: string;
  value: string;
  updated_at: string;
}

const CONFIG_DEFINITIONS: Record<string, { label: string; description: string; placeholder: string }> = {
  openrouter_api_key: {
    label: 'OpenRouter API Key',
    description: 'Used to proxy models through OpenRouter when available.',
    placeholder: 'sk-or-v1-...',
  },
  anthropic_api_key: {
    label: 'Anthropic API Key',
    description: 'Direct access to Anthropic models without OpenRouter.',
    placeholder: 'sk-ant-...',
  },
  stripe_secret_key: {
    label: 'Stripe Secret Key',
    description: 'Enable credit purchases via Stripe.',
    placeholder: 'sk_live_...',
  },
  stripe_webhook_secret: {
    label: 'Stripe Webhook Secret',
    description: 'Verify Stripe webhooks for credit purchases.',
    placeholder: 'whsec_...',
  },
  github_token: {
    label: 'GitHub Personal Access Token',
    description: 'Allow LegacyAI to perform git operations on your behalf.',
    placeholder: 'ghp_...',
  },
};

export default function SettingsApp() {
  const workspace = useWorkspace();
  const { session } = useAuth();
  const [configs, setConfigs] = useState<ConfigItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (session) {
      loadConfigs();
    }
  }, [session]);

  const loadConfigs = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/config', { cache: 'no-store' });
      if (!response.ok) {
        throw new Error(await response.text());
      }
      const data = await response.json();
      setConfigs(data);
    } catch (err: any) {
      setError(err.message ?? 'Failed to load configuration');
    } finally {
      setLoading(false);
    }
  };

  const upsertConfig = async (key: string, value: string) => {
    setSaving(key);
    setError(null);
    try {
      const response = await fetch('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key, value }),
      });
      if (!response.ok) {
        throw new Error(await response.text());
      }
      await loadConfigs();
    } catch (err: any) {
      setError(err.message ?? 'Failed to save configuration');
    } finally {
      setSaving(null);
    }
  };

  const removeConfig = async (key: string) => {
    if (!confirm('Delete this configuration value?')) return;
    setSaving(key);
    setError(null);
    try {
      const response = await fetch('/api/config', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key }),
      });
      if (!response.ok) {
        throw new Error(await response.text());
      }
      await loadConfigs();
    } catch (err: any) {
      setError(err.message ?? 'Failed to delete configuration');
    } finally {
      setSaving(null);
    }
  };

  const getConfigValue = (key: string) => configs.find((config) => config.key === key)?.value ?? '';

  const ledger = useMemo(() => workspace.credits.ledger.slice(0, 10), [workspace.credits.ledger]);
  const aiUsage = useMemo(() => workspace.usage.slice(0, 10), [workspace.usage]);

  return (
    <div className="flex h-full flex-col  ">
      <header className="border-b border-black/10 bg-black/5 text-slate-800 px-6 py-4">
        <h1 className="text-xl font-semibold text-slate-900">Workspace Settings</h1>
        <p className="text-sm text-slate-600">Manage billing, observability, and secure configuration.</p>
      </header>

      <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
        <section className="grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-black/10 bg-black/5 text-slate-800 p-5 shadow-lg">
            <h2 className="text-sm font-semibold text-slate-900 uppercase tracking-wide text-slate-500">Credit Balance</h2>
            <div className="mt-3 text-2xl font-semibold ">
              {workspace.credits.balance.toLocaleString()}
              <span className="ml-2 text-sm text-slate-500">/ {workspace.credits.cap.toLocaleString()}</span>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Plan: {workspace.org?.plan ?? 'free'} · Status: {workspace.credits.status.toUpperCase()}
            </p>
          </div>

          <div className="rounded-2xl border border-black/10 bg-black/5 text-slate-800 p-5 shadow-lg">
            <h2 className="text-sm font-semibold text-slate-900 uppercase tracking-wide text-slate-500">Recent Spend</h2>
            <p className="mt-3 text-2xl font-semibold ">
              {aiUsage.reduce((sum, entry) => sum + entry.credits, 0).toLocaleString()} credits
            </p>
            <p className="mt-2 text-xs text-slate-500">Across {aiUsage.length} requests in the latest activity window.</p>
          </div>

          <div className="rounded-2xl border border-black/10 bg-black/5 text-slate-800 p-5 shadow-lg">
            <h2 className="text-sm font-semibold text-slate-900 uppercase tracking-wide text-slate-500">Billing Contact</h2>
            <p className="mt-3 text-sm text-slate-700">
              {workspace.org ? `${workspace.org.name} · ${workspace.org.plan.toUpperCase()} plan` : 'Personal workspace'}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Need to upgrade? Contact support@legacyai.os to adjust plan limits.
            </p>
          </div>
        </section>

        <section id="ledger" className="rounded-2xl border border-black/10 bg-black/5 text-slate-800 p-6 shadow-lg">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 ">Credits Ledger</h2>
              <p className="text-xs text-slate-500">Immutable ledger of credit adjustments.</p>
            </div>
          </div>
          <div className="overflow-hidden rounded-lg border border-black/10">
            <table className="min-w-full divide-y divide-white/10 text-sm">
              <thead className="bg-white/5 text-slate-600">
                <tr>
                  <th className="px-4 py-2 text-left font-medium">Timestamp</th>
                  <th className="px-4 py-2 text-left font-medium">Reason</th>
                  <th className="px-4 py-2 text-right font-medium">Credits</th>
                </tr>
              </thead>
              <tbody>
                {ledger.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="px-4 py-6 text-center text-slate-400">
                      No ledger entries yet.
                    </td>
                  </tr>
                ) : (
                  ledger.map((entry) => (
                    <tr key={entry.id} className="odd:bg-white/0 even:bg-white/5">
                      <td className="px-4 py-2 text-slate-700">{new Date(entry.created_at).toLocaleString()}</td>
                      <td className="px-4 py-2 capitalize text-slate-800">{entry.reason.replace('_', ' ')}</td>
                      <td
                        className={`px-4 py-2 text-right font-semibold ${
                          entry.delta_credits >= 0 ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {entry.delta_credits >= 0 ? '+' : ''}
                        {entry.delta_credits.toLocaleString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-2xl border border-black/10 bg-black/5 text-slate-800 p-6 shadow-lg">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 ">AI Usage Analytics</h2>
              <p className="text-xs text-slate-500">Audit recent requests, token usage, and tool invocations.</p>
            </div>
          </div>
          <div className="overflow-hidden rounded-lg border border-black/10">
            <table className="min-w-full divide-y divide-white/10 text-sm">
              <thead className="bg-white/5 text-slate-600">
                <tr>
                  <th className="px-4 py-2 text-left font-medium">Timestamp</th>
                  <th className="px-4 py-2 text-left font-medium">Model</th>
                  <th className="px-4 py-2 text-right font-medium">Credits</th>
                  <th className="px-4 py-2 text-right font-medium">Tokens</th>
                  <th className="px-4 py-2 text-right font-medium">Tool Calls</th>
                </tr>
              </thead>
              <tbody>
                {aiUsage.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-slate-400">
                      No AI usage recorded.
                    </td>
                  </tr>
                ) : (
                  aiUsage.map((entry) => (
                    <tr key={entry.id} className="odd:bg-white/0 even:bg-white/5">
                      <td className="px-4 py-2 text-slate-700">{new Date(entry.created_at).toLocaleString()}</td>
                      <td className="px-4 py-2 text-slate-800">{entry.model}</td>
                      <td className="px-4 py-2 text-right text-slate-800">{entry.credits.toLocaleString()}</td>
                      <td className="px-4 py-2 text-right text-slate-600">
                        {(entry.tokens_in ?? 0) + (entry.tokens_out ?? 0)}
                      </td>
                      <td className="px-4 py-2 text-right text-slate-600">{entry.tool_calls}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-2xl border border-black/10 bg-black/5 text-slate-800 p-6 shadow-lg">
          <div className="mb-6">
            <h2 className="text-lg font-semibold text-slate-900 ">Secure Configuration</h2>
            <p className="text-xs text-slate-500">API keys are encrypted before storage and never returned in plaintext.</p>
          </div>

          {loading ? (
            <div className="text-sm text-slate-600">Loading configuration...</div>
          ) : (
            <div className="space-y-6">
              {Object.entries(CONFIG_DEFINITIONS).map(([key, def]) => (
                <div key={key} className="rounded-xl border border-black/10 bg-black/5 text-slate-800 p-5">
                  <div className="flex flex-col gap-1">
                    <h3 className="text-sm font-semibold text-slate-900 ">{def.label}</h3>
                    <p className="text-xs text-slate-500">{def.description}</p>
                  </div>

                  <div className="mt-4 flex flex-col gap-3 md:flex-row md:items-center">
                    <input
                      type="password" placeholder={def.placeholder}
                      value={getConfigValue(key)}
                      onChange={(event) => {
                        const value = event.target.value;
                        setConfigs((prev) => {
                          const others = prev.filter((config) => config.key !== key);
                          return value
                            ? [
                                ...others,
                                { key, value, updated_at: new Date().toISOString() },
                              ]
                            : others;
                        });
                      }} className="flex-1 rounded-md border border-black/10 bg-black/10 px-3 py-2 text-sm  focus:border-emerald-400 focus:outline-none" />
                    <div className="flex gap-2">
                      <button
                        onClick={() => upsertConfig(key, getConfigValue(key))}
                        disabled={saving === key} className="rounded-md bg-emerald-500 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-emerald-500/40 disabled:text-emerald-600" >
                        {saving === key ? 'Saving...' : 'Save'}
                      </button>
                      {getConfigValue(key) && (
                        <button
                          onClick={() => removeConfig(key)} className="rounded-md border border-rose-400/40 bg-rose-500/10 px-4 py-2 text-sm text-rose-600 hover:bg-rose-500/20" >
                          Delete
                        </button>
                      )}
                    </div>
                  </div>

                  {configs.find((config) => config.key === key)?.updated_at && (
                    <p className="mt-2 text-[11px] uppercase tracking-wide text-slate-400">
                      Last updated {new Date(configs.find((config) => config.key === key)!.updated_at).toLocaleString()}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="mt-6 rounded-xl border border-amber-400/30 bg-amber-400/10 p-5 text-xs text-amber-100">
            <h3 className="text-sm font-semibold text-slate-900 uppercase tracking-wide text-amber-700">Security Notice</h3>
            <p className="mt-2">
              Secrets are encrypted at rest. Rotate keys regularly and avoid sharing configuration values outside the secure console.
            </p>
          </div>

          {error && <p className="mt-4 text-sm text-rose-600">{error}</p>}
        </section>
      </div>
    </div>
  );
}
