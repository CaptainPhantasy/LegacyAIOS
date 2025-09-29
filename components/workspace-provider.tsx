'use client';

import { createContext, useContext, useCallback, useEffect, useMemo, useState } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import type { PostgrestError } from '@supabase/supabase-js';
import { useAuth } from './auth-provider';
import { workspaceApps, type WorkspaceApp } from '@/lib/workspace/apps';

interface CreditLedgerEntry {
  id: string;
  delta_credits: number;
  reason: string;
  meta: Record<string, any>;
  created_at: string;
}

interface UsageEntry {
  id: string;
  model: string;
  credits: number;
  cost_usd: number;
  created_at: string;
  tool_calls: number;
  tokens_in?: number;
  tokens_out?: number;
}

interface OrgSummary {
  id: string;
  name: string;
  plan: 'free' | 'pro' | 'enterprise';
  credits_remaining: number | null;
}

interface CreditSummary {
  balance: number;
  cap: number;
  status: 'healthy' | 'warning' | 'critical';
  ledger: CreditLedgerEntry[];
  lastUpdated: string | null;
}

interface WorkspaceState {
  loading: boolean;
  org: OrgSummary | null;
  credits: CreditSummary;
  usage: UsageEntry[];
  apps: WorkspaceApp[];
  errors: PostgrestError[];
  refresh: () => Promise<void>;
}

const DEFAULT_CREDIT_CAP: Record<OrgSummary['plan'], number> = {
  free: 10_000,
  pro: 27_500,
  enterprise: 120_000,
};

const WorkspaceContext = createContext<WorkspaceState | undefined>(undefined);

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const { user, orgId, loading: authLoading } = useAuth();
  const supabase = useMemo(() => createClientComponentClient(), []);
  const [state, setState] = useState<Omit<WorkspaceState, 'refresh'>>({
    loading: true,
    org: null,
    credits: {
      balance: 0,
      cap: DEFAULT_CREDIT_CAP.free,
      status: 'healthy',
      ledger: [],
      lastUpdated: null,
    },
    usage: [],
    apps: workspaceApps,
    errors: [],
  });

  const computeStatus = (balance: number, cap: number): CreditSummary['status'] => {
    const ratio = cap === 0 ? 1 : balance / cap;
    if (ratio <= 0.1) return 'critical';
    if (ratio <= 0.3) return 'warning';
    return 'healthy';
  };

  const fetchSnapshot = useCallback(async () => {
    if (!user) {
      setState((prev) => ({
        ...prev,
        loading: false,
        org: null,
        credits: {
          balance: 0,
          cap: DEFAULT_CREDIT_CAP.free,
          status: 'healthy',
          ledger: [],
          lastUpdated: null,
        },
        usage: [],
        errors: [],
      }));
      return;
    }

    const errors: PostgrestError[] = [];

    const [orgRes, balanceRes, ledgerRes, usageRes] = await Promise.all([
      orgId
        ? supabase
            .from('orgs')
            .select('id, name, plan, credits_remaining')
            .eq('id', orgId)
            .maybeSingle()
        : Promise.resolve({ data: null, error: null }),
      supabase
        .from('v_credit_balances')
        .select('balance')
        .eq('user_id', user.id)
        .maybeSingle(),
      supabase
        .from('credits_ledger')
        .select('id, delta_credits, reason, meta, created_at')
        .order('created_at', { ascending: false })
        .limit(8),
      supabase
        .from('ai_usage')
        .select('id, model, credits, cost_usd, created_at, tool_calls, tokens_in, tokens_out')
        .order('created_at', { ascending: false })
        .limit(8),
    ]);

    if (orgRes.error) errors.push(orgRes.error);
    if (balanceRes.error) errors.push(balanceRes.error);
    if (ledgerRes.error) errors.push(ledgerRes.error);
    if (usageRes.error) errors.push(usageRes.error);

    const org: OrgSummary | null = orgRes.data
      ? {
          id: orgRes.data.id,
          name: orgRes.data.name,
          plan: orgRes.data.plan,
          credits_remaining: orgRes.data.credits_remaining,
        }
      : null;

    const cap = org ? DEFAULT_CREDIT_CAP[org.plan] : DEFAULT_CREDIT_CAP.free;
    const balance = balanceRes.data?.balance ?? 0;

    setState({
      loading: false,
      org,
      credits: {
        balance,
        cap,
        status: computeStatus(balance, cap),
        ledger: ledgerRes.data ?? [],
        lastUpdated: ledgerRes.data?.[0]?.created_at ?? null,
      },
      usage: usageRes.data ?? [],
      apps: workspaceApps,
      errors,
    });
  }, [user, orgId, supabase]);

  useEffect(() => {
    if (authLoading) return;
    fetchSnapshot();
  }, [authLoading, fetchSnapshot]);

  const value = useMemo<WorkspaceState>(() => ({
    ...state,
    refresh: fetchSnapshot,
  }), [state, fetchSnapshot]);

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace() {
  const context = useContext(WorkspaceContext);
  if (context === undefined) {
    throw new Error('useWorkspace must be used within a WorkspaceProvider');
  }
  return context;
}
