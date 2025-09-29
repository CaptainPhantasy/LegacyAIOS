# LegacyAI OS — Full Project Description

## 🚀 Current Status: Beta Testing Phase
**Version**: Beta v0.1.0
**Billing**: Disabled (unlimited AI usage during beta)
**Focus**: Bug fixes, UX testing, usage pattern analysis
**Duration**: 2 weeks from deployment
**Key Feature**: All users have unlimited access to AI features for testing purposes

---

# 1. Vision & Purpose
**LegacyAI OS** is a **web-native AI-powered operating system** designed to unify natural language, voice, and perceptual inputs into a coherent developer and user environment. It treats **AI not as an add-on tool**, but as a **first-class system primitive**, embedded into every interaction — from the terminal to the editor, from file search to database queries.
The system’s goal is to provide **a fully composable, AI-augmented computing environment** where developers, analysts, and end-users can work seamlessly across workflows. It’s designed for **small-to-medium businesses (SMBs), solo developers, and advanced AI practitioners** who want an all-in-one, secure, scalable, and extensible platform.

# 2. Core Architecture
LegacyAI OS is built as a **Next.js App Router application** with TypeScript, Tailwind, and Turbopack bundling. It is structured as a **multi-app workspace**, with each app functioning like a native OS module:
* **Frontend Layer**: React + shadcn/ui + Lucide icons for consistent, minimal, modern design.
* **Integration Fabric (AI Layer)**: Orchestration layer that manages model calls, structured outputs, tool calling, and credit tracking.
* **Backend Layer**: Next.js API routes for auth, billing, AI actions, and external integrations.
* **Data Layer**: Supabase (Postgres + RLS + pgcrypto + storage) + Upstash Redis (rate limiting, ephemeral cache) + Stripe (billing).

⠀
# 3. Core Application Suite
LegacyAI OS ships with an application suite that mirrors traditional operating system functions but **AI-enhanced at the core**:
**1** **AI Chat** A streaming, structured AI interface with tool call chips, JSON schema validation, and cost-per-turn tracking.
**2** **Terminal** Natural language and command-line interface merged — supports raw shell-like commands and AI explanations.
**3** **Code Editor (Monaco)** Full code editing environment with AI-powered “Explain Code,” “Generate Tests,” and “Fix Build Error” actions, returning diffs and previews.
**4** **File Manager** Semantic search, bulk tagging, and AI-powered organization layered on Supabase Storage.
**5** **Database Browser** Natural language → SQL translation with schema introspection, enforced RLS, and explanations of query results.
**6** **Automation & Orchestration** JSON-defined tool schemas exposed via the AI Fabric. Supports chaining workflows, scheduling, and dry-run previews.
**7** **Prompt Studio & Agent Studio (stretch)** Create, test, and version AI prompts, schemas, and multi-agent orchestrations.
**8** **Settings & Observability** Global configuration, feature flags, credit usage, cost dashboards, and audit logs.

⠀
# 4. AI Fabric (OS-Level Integration Layer)
The **AI Fabric** is the heart of LegacyAI OS. It enables:
* **Vendor Abstraction**: Switch between OpenAI and OpenRouter seamlessly.
* **Tool Registry**: Central place to define structured tool schemas (e.g., list files, query DB, fetch HTTP).
* **Structured Outputs**: JSON schema validation to guarantee AI responses are machine-actionable.
* **Credit Enforcement**: Every turn is estimated, debited, and reconciled via credits ledger.
* **Rate Limiting**: Per-user, per-route sliding window via Upstash Redis.
* **Streaming UX**: Token-by-token rendering with concurrent tool call resolution.
* **Dry-Run Safety**: Any destructive action (file write, DB write) prompts a preview confirmation.

⠀
# 5. Database & Security Model
### Supabase (Postgres)
* **Auth**: Supabase Auth with RLS enforcement per-user.
* **Tables**:
  * billing_accounts — prepaid or metered mode, per-user.
  * credits_ledger — immutable ledger of purchases, debits, refunds.
  * ai_usage — logs every AI turn with token counts and cost.
  * analytics_events — flexible logging of UX, AI, and system events.
* **Views**:
  * v_credit_balances — current balances per user.
* **Policies**:
  * Strict RLS: users can only see their rows.
  * Service role inserts for system usage events.

⠀Redis (Upstash)
* **Rate limiting**: sliding windows on API routes.
* **Ephemeral caches**: AI conversation buffers and tool checkpoints.

⠀Security Patterns
* Row-level security across all tables.
* Dry-run confirmations before destructive actions.
* Stripe webhooks verified with HMAC.
* API keys injected only via Vercel env.

⠀
# 6. Billing & Credits (DEFERRED - Post-Beta)
**Status**: 🔴 **Disabled for Beta Testing** (Feature Flag: `NEXT_PUBLIC_BILLING_ENABLED=false`)

During beta testing, users have unlimited access to all AI features. The billing infrastructure is fully implemented but dormant:

* **Prepaid Default** (Post-Beta): Users will purchase credit packs (via Stripe Checkout).
* **Credits Ledger**: Immutable, append-only system ready but not enforced.
* **Usage Tracking** (Active): System logs all AI usage for analytics and future pricing calibration.
* **Beta Benefits**:
  - Unlimited AI usage for testing
  - No payment friction during onboarding
  - Usage data collection for pricing optimization
* **Post-Beta Activation**: Single flag toggle enables full billing system.
* **Debit Flow** (Ready but Disabled):
  1 Estimate credits before AI call (skipped in beta).
  2 Require credits (bypassed in beta).
  3 Record usage (active - for analytics).
  4 Debit actual credits (disabled in beta).

⠀
# 7. Observability & Analytics
* **Usage Dashboards**: Tokens, costs, tool usage, per-user or per-team.
* **Error Budgets**: Alerts on API failures, webhook retries.
* **Analytics Events**: Flexible schema for logging UX and workflow adoption.

⠀
# 8. External Integrations
* **Supabase**: ✅ Database, storage, auth, RLS (fully configured).
* **OpenAI/OpenRouter**: ✅ AI models (GPT-4, Claude 3.5, etc) - API keys configured.
* **Vercel**: ✅ Hosting, edge runtime, scheduled functions (ready for deployment).
* **Upstash Redis**: ⚠️ Rate limiting, ephemeral cache (optional - using in-memory fallback).
* **Stripe**: ⏸️ Billing deferred for post-beta (infrastructure ready, disabled via feature flag).

⠀
# 9. Developer Experience
* **Code-first**: Entire build plan ships with TypeScript interfaces, React components, and SQL migrations.
* **Exact Dependencies**: Locked versions for every package.
* **Environment Templates**: .env.example with full descriptions.
* **Security Configs**: ESLint rules, feature flags, deployment configs.
* **GitHub-ready**: Repo scaffold with workflows for linting, migrations, and deploy.

⠀
# 10. Delivery Roadmap (UPDATED)
* **Beta Testing Phase (Current - 2 weeks)**
  * ✅ AI Chat, Terminal, Code Editor, File Manager, Database Browser
  * ✅ All AI features with unlimited usage (no billing enforcement)
  * ✅ Usage tracking for analytics and pricing calibration
  * ⏸️ Stripe billing disabled (`NEXT_PUBLIC_BILLING_ENABLED=false`)
  * Focus: Bug fixes, UX refinement, usage pattern analysis

* **Post-Beta Activation (Week 3)**
  * Enable Stripe billing with calibrated pricing
  * Implement credit packs based on beta usage data
  * Activate payment processing and credit enforcement
  * Transition beta users to production accounts

* **Production Launch (Week 4)**
  * Full billing system active
  * Credits Ledger enforcement
  * Stripe prepaid billing live
  * Low balance alerts and top-up flows

* **Expansion (Months 2-3)**
  * Enhanced Observability dashboards
  * Advanced AI tool integrations
  * Performance optimizations based on beta feedback

* **Stretch (3+ months)**
  * Agent Studio, Marketplace for third-party tools
  * Offline batch AI processing
  * Voice-first interactions
  * Enterprise features

⠀
# 11. Differentiation
LegacyAI OS is not just another app shell — it is:
* **An AI-native OS**: Language and AI are primitives, not plugins.
* **Composable**: Every action is schema-validated, making workflows stackable.
* **Secure**: Built-in credits system, RLS, rate limits, and dry-run safety.
* **Extensible**: Tool registry lets devs drop in new capabilities instantly.
* **Cross-Vendor**: Works with OpenAI, OpenRouter, Anthropic, GLM, etc.


# LegacyAI OS - Comprehensive Production 
## Table of Contents
1 ~[Overview & Architecture](https://claude.ai/chat/36d29662-9257-4dea-beca-ced3af78c916#overview--architecture)~
2 ~[Critical Infrastructure Fixes](https://claude.ai/chat/36d29662-9257-4dea-beca-ced3af78c916#critical-infrastructure-fixes)~
3 ~[Master Build Plan](https://claude.ai/chat/36d29662-9257-4dea-beca-ced3af78c916#master-build-plan)~
4 ~[Production Code Implementation](https://claude.ai/chat/36d29662-9257-4dea-beca-ced3af78c916#production-code-implementation)~
5 ~[Deployment & Operations](https://claude.ai/chat/36d29662-9257-4dea-beca-ced3af78c916#deployment--operations)~

⠀
## Overview & Architecture
### System Architecture
LegacyAI OS is a cloud-native, vendor-agnostic AI operating system designed for SaaS deployment with the following core principles:
* **Multi-tenant by design**: RLS-enabled from day one
* **Execution abstraction**: Swappable backends (WebContainers → Server → WASM)
* **Provider agnostic**: Unified AI interface supporting OpenRouter, OpenAI, Anthropic, etc.
* **Credits-based billing**: Prepaid model with Stripe integration
* **Security-first**: Service role separation, rate limiting, audit logging

⠀Technology Stack
frontend:
- Next.js 14+ with App Router
- TypeScript, Tailwind CSS
- Shadcn/ui components
- WebContainers for browser execution

backend:
- Supabase (PostgreSQL + Auth + Storage)
- Upstash Redis (Rate limiting + Caching)
- OpenRouter/OpenAI (AI providers)
- Stripe (Billing)

deployment:
- Vercel (Primary hosting)
- Edge Runtime where applicable
- Scheduled functions for maintenance

## Critical Infrastructure Fixes
### FIX 1: Environment Configuration
# .env (not .env.production) for proper Docker/Vercel compatibility
cat > .env << EOF
# Generated $(date)
ENCRYPTION_KEY=$(openssl rand -hex 32)
JWT_SECRET=$(openssl rand -hex 32)

# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://[project].supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...

# Redis
UPSTASH_REDIS_REST_URL=https://[project].upstash.io
UPSTASH_REDIS_REST_TOKEN=AX...

# OpenRouter
OPENROUTER_API_KEY=sk-or-...

# Stripe
STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Feature Flags
NEXT_PUBLIC_WEB_TERMINAL_ENABLED=true
NEXT_PUBLIC_SERVER_RUNNER_ENABLED=false
EOF
### FIX 2: Rate Limiting (Self-Hosted Compatible)
// middleware.ts - Works with both Upstash and in-memory fallback
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const requestCounts = new Map<string, { count: number; resetTime: number }>();

function rateLimit(ip: string, limit: number = 60): boolean {
  const now = Date.now();
  const window = 60 * 1000; // 1 minute
  
  const record = requestCounts.get(ip);
  
  if (!record || record.resetTime < now) {
    requestCounts.set(ip, { count: 1, resetTime: now + window });
    return true;
  }
  
  if (record.count >= limit) {
    return false;
  }
  
  record.count++;
  return true;
}

export async function middleware(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith('/api/ai')) {
    const ip = request.ip ?? '127.0.0.1';
    
    if (!rateLimit(ip)) {
      return new NextResponse('Too Many Requests', { status: 429 });
    }
  }
  
  return NextResponse.next();
}

export const config = {
  matcher: '/api/:path*',
};
### FIX 3: Provider Adapter Architecture
// lib/ai/adapters/provider-adapter.ts
export interface ProviderAdapter {
  transformRequest(request: any): any;
  transformResponse(response: any): any;
  normalizeUsage(usage: any): { prompt: number; completion: number };
}

// lib/ai/adapters/openrouter-adapter.ts
export class OpenRouterAdapter implements ProviderAdapter {
  transformRequest(request: any) {
    return {
      ...request,
      // OpenRouter-specific headers handled in HTTP layer
    };
  }
  
  transformResponse(response: any) {
    return response; // Already OpenAI-compatible
  }
  
  normalizeUsage(usage: any) {
    return {
      prompt: usage?.prompt_tokens || 0,
      completion: usage?.completion_tokens || 0
    };
  }
}
### FIX 4: RLS Policies (Complete CRUD)
-- Critical: Add INSERT policies for user-generated content
CREATE POLICY "Users can insert their execution sessions" ON execution_sessions
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can insert their AI usage" ON ai_usage
  FOR INSERT WITH CHECK (user_id = auth.uid());

-- Ensure all tables have complete CRUD policies
### FIX 5: Service Role Protection
// lib/auth/org-manager.server.ts
// CRITICAL: Server-only to protect service role key

import { createClient } from '@supabase/supabase-js';

function getServiceClient() {
  if (typeof window !== 'undefined') {
    throw new Error('Service client called from browser!');
  }
  
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } }
  );
}

## Master Build Plan
### Phase 0: Foundation (Day 1)
**Project Initialization**
npx create-next-app@latest legacy-ai-os \
  --typescript \
  --tailwind \
  --app \
  --turbopack

cd legacy-ai-os

# Core dependencies
npm install --save \
  @supabase/supabase-js@^2.45.0 \
  @supabase/auth-helpers-nextjs@^0.10.0 \
  @webcontainer/api@^1.1.9 \
  @upstash/redis@^1.34.0 \
  @upstash/ratelimit@^2.0.0 \
  openai@^4.67.0 \
  stripe@^14.0.0 \
  xterm@^5.5.0 \
  xterm-addon-fit@^0.10.0 \
  @monaco-editor/react@^4.6.0 \
  zod@^3.23.0 \
  zustand@^4.5.0

npm install --save-dev \
  @types/node@^22.0.0 \
  prisma@^5.19.0 \
  vitest@^2.0.0 \
  playwright@^1.47.0
**Database Schema**
-- supabase/migrations/001_complete_schema.sql

-- Enable extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Organizations
CREATE TABLE orgs (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  plan text DEFAULT 'free' CHECK (plan IN ('free', 'pro', 'enterprise')),
  credits_remaining integer DEFAULT 100,
  stripe_customer_id text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Organization members
CREATE TABLE org_members (
  org_id uuid REFERENCES orgs(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  role text DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'member')),
  created_at timestamptz DEFAULT now(),
  PRIMARY KEY (org_id, user_id)
);

-- Projects
CREATE TABLE projects (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  org_id uuid REFERENCES orgs(id) ON DELETE CASCADE,
  name text NOT NULL,
  settings jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Billing accounts
CREATE TABLE billing_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  mode text NOT NULL CHECK (mode IN ('prepaid','metered')) DEFAULT 'prepaid',
  currency text NOT NULL DEFAULT 'usd',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Credits ledger (immutable)
CREATE TABLE credits_ledger (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  delta_credits bigint NOT NULL,
  reason text NOT NULL CHECK (reason IN (
    'purchase','ai_usage','refund','manual_adjustment'
  )),
  meta jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- AI usage tracking
CREATE TABLE ai_usage (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  model text NOT NULL,
  tokens_in integer NOT NULL DEFAULT 0,
  tokens_out integer NOT NULL DEFAULT 0,
  tool_calls integer NOT NULL DEFAULT 0,
  latency_ms integer NOT NULL DEFAULT 0,
  cost_usd numeric(12,6) NOT NULL DEFAULT 0,
  credits bigint NOT NULL DEFAULT 0,
  meta jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE orgs ENABLE ROW LEVEL SECURITY;
ALTER TABLE org_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE billing_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE credits_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_usage ENABLE ROW LEVEL SECURITY;

-- RLS Policies (Complete CRUD)
-- SELECT policies
CREATE POLICY "Users can view their orgs" ON orgs
  FOR SELECT USING (
    id IN (SELECT org_id FROM org_members WHERE user_id = auth.uid())
  );

CREATE POLICY "Users can view their memberships" ON org_members
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can view org projects" ON projects
  FOR SELECT USING (
    org_id IN (SELECT org_id FROM org_members WHERE user_id = auth.uid())
  );

CREATE POLICY "Users can view their billing" ON billing_accounts
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can view their credits" ON credits_ledger
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can view their usage" ON ai_usage
  FOR SELECT USING (user_id = auth.uid());

-- INSERT policies
CREATE POLICY "Users can insert projects" ON projects
  FOR INSERT WITH CHECK (
    org_id IN (SELECT org_id FROM org_members WHERE user_id = auth.uid())
  );

CREATE POLICY "Users can track usage" ON ai_usage
  FOR INSERT WITH CHECK (user_id = auth.uid());

-- Views
CREATE VIEW v_credit_balances AS
  SELECT user_id, COALESCE(SUM(delta_credits), 0)::bigint as balance
  FROM credits_ledger
  GROUP BY user_id;

-- Indexes
CREATE INDEX idx_org_members_user ON org_members(user_id);
CREATE INDEX idx_projects_org ON projects(org_id);
CREATE INDEX idx_credits_ledger_user_time ON credits_ledger(user_id, created_at DESC);
CREATE INDEX idx_ai_usage_user_time ON ai_usage(user_id, created_at DESC);
### Phase 1: Execution Engine (Week 1)
**Type System**
// lib/execution/types.ts
export interface ExecutionEngine {
  name: string;
  capabilities: EngineCapabilities;
  isAvailable(): Promise<boolean>;
  createSession(opts: SessionOptions): Promise<ExecutionSession>;
  execute(session: ExecutionSession, cmd: Command): Promise<ExecutionResult>;
  destroySession(sessionId: string): Promise<void>;
}

export interface EngineCapabilities {
  languages: string[];
  packages: string[];
  filesystem: boolean;
  network: boolean;
  maxMemoryMB: number;
  maxExecutionTimeMs: number;
}

export const WEBCONTAINER_BLOCKED_COMMANDS = [
  'python', 'pip', 'conda', 'poetry',
  'apt', 'apt-get', 'yum', 'brew',
  'sudo', 'docker', 'systemctl',
  'curl', 'wget', 'ssh', 'scp'
] as const;
**WebContainer Engine**
// lib/execution/engines/webcontainer.client.tsx
'use client';

import { WebContainer } from '@webcontainer/api';
import type { ExecutionEngine } from '../types';

export class WebContainerEngine implements ExecutionEngine {
  name = 'webcontainer';
  private containers = new Map<string, WebContainer>();
  
  capabilities = {
    languages: ['javascript', 'typescript', 'node'],
    packages: ['npm', 'pnpm', 'yarn'],
    filesystem: true,
    network: false,
    maxMemoryMB: 512,
    maxExecutionTimeMs: 30000
  };
  
  async isAvailable(): Promise<boolean> {
    if (typeof window === 'undefined') return false;
    if (!('Worker' in window)) return false;
    if ('ontouchstart' in window) return false; // Skip mobile
    return true;
  }
  
  async createSession(opts: SessionOptions): Promise<ExecutionSession> {
    const container = await WebContainer.boot();
    const session: ExecutionSession = {
      id: crypto.randomUUID(),
      engineType: this.name,
      projectId: opts.projectId,
      userId: opts.userId,
      createdAt: new Date()
    };
    
    await container.mount({
      'package.json': {
        file: {
          contents: JSON.stringify({
            name: 'workspace',
            type: 'module',
            dependencies: {}
          }, null, 2)
        }
      }
    });
    
    this.containers.set(session.id, container);
    return session;
  }
  
  async execute(session: ExecutionSession, cmd: Command): Promise<ExecutionResult> {
    const container = this.containers.get(session.id);
    if (!container) throw new Error('Session not found');
    
    const startTime = Date.now();
    const process = await container.spawn(cmd.program, cmd.args || []);
    
    let stdout = '';
    const reader = process.output.getReader();
    const decoder = new TextDecoder();
    
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      stdout += decoder.decode(value, { stream: true });
    }
    
    const exitCode = await process.exit;
    
    return {
      sessionId: session.id,
      exitCode: exitCode || 0,
      stdout,
      stderr: '',
      executionTimeMs: Date.now() - startTime
    };
  }
  
  async destroySession(sessionId: string): Promise<void> {
    const container = this.containers.get(sessionId);
    if (container) {
      await container.teardown();
      this.containers.delete(sessionId);
    }
  }
}
### Phase 2: Authentication & Organizations (Week 1-2)
**After-Signup Handler**
// app/api/auth/after-signup/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';

function getServiceClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } }
  );
}

export async function POST(request: NextRequest) {
  const { userId, email, fullName } = await request.json();
  
  if (!userId) {
    return NextResponse.json({ error: 'userId required' }, { status: 400 });
  }
  
  const supabase = getServiceClient();
  
  try {
    // Check if already has org (idempotent)
    const { data: existing } = await supabase
      .from('org_members')
      .select('org_id')
      .eq('user_id', userId)
      .maybeSingle();
    
    if (existing) {
      return NextResponse.json({ 
        orgId: existing.org_id,
        message: 'Organization already exists'
      });
    }
    
    // Create personal org
    const slug = email?.split('@')[0] || userId.slice(0, 8);
    const { data: org, error: orgError } = await supabase
      .from('orgs')
      .insert({
        name: fullName ? `${fullName}'s Workspace` : 'My Workspace',
        slug: `${slug}-${Date.now()}`
      })
      .select('id')
      .single();
    
    if (orgError) throw orgError;
    
    // Add as owner
    await supabase
      .from('org_members')
      .insert({
        org_id: org.id,
        user_id: userId,
        role: 'owner'
      });
    
    // Create default project
    await supabase
      .from('projects')
      .insert({
        org_id: org.id,
        name: 'Default Project'
      });
    
    return NextResponse.json({ 
      orgId: org.id,
      message: 'Organization created successfully'
    });
    
  } catch (error: any) {
    console.error('After-signup error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create organization' },
      { status: 500 }
    );
  }
}
### Phase 3: Core Applications (Week 2)
**Terminal Application**
// app/apps/terminal/page.tsx
'use client';

import { useEffect, useRef, useState } from 'react';
import { Terminal } from 'xterm';
import { FitAddon } from 'xterm-addon-fit';
import 'xterm/css/xterm.css';
import { ExecutionManager } from '@/lib/execution/manager.client';
import { useAuth } from '@/components/auth-provider';
import { WEBCONTAINER_BLOCKED_COMMANDS } from '@/lib/execution/types';

export default function TerminalApp() {
  const terminalRef = useRef<HTMLDivElement>(null);
  const { session, orgId } = useAuth();
  const [manager] = useState(() => new ExecutionManager());
  
  useEffect(() => {
    if (!terminalRef.current) return;
    
    const term = new Terminal({
      theme: {
        background: '#1e1e2e',
        foreground: '#cdd6f4',
        cursor: '#f5e0dc',
        selection: '#45475a'
      },
      fontSize: 14,
      fontFamily: '"Cascadia Code", "Fira Code", monospace',
      cursorBlink: true,
      convertEol: true
    });
    
    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);
    term.open(terminalRef.current);
    fitAddon.fit();
    
    // Welcome message
    term.writeln('\x1b[1;35m╭─────────────────────────────────────╮\x1b[0m');
    term.writeln('\x1b[1;35m│     🚀 LegacyAI Terminal v1.0       │\x1b[0m');
    term.writeln('\x1b[1;35m╰─────────────────────────────────────╯\x1b[0m');
    term.writeln('');
    term.writeln('\x1b[32m✓ Engine:\x1b[0m WebContainer (Browser)');
    term.writeln('\x1b[32m✓ Languages:\x1b[0m JavaScript, TypeScript, Node.js');
    term.writeln('');
    term.writeln('\x1b[33m⚠ Blocked Commands:\x1b[0m');
    term.writeln(`  ${WEBCONTAINER_BLOCKED_COMMANDS.slice(0, 8).join(', ')}...`);
    term.writeln('');
    term.write('$ ');
    
    let currentLine = '';
    let history: string[] = [];
    let historyIndex = -1;
    
    term.onData(async (data) => {
      if (data === '\r') { // Enter
        term.writeln('');
        
        if (currentLine.trim()) {
          history.push(currentLine);
          historyIndex = history.length;
          
          try {
            const result = await manager.executeCommand(currentLine, {
              projectId: orgId || 'demo',
              orgId: orgId || 'demo',
              userId: session?.user?.id || 'demo',
              user: { plan: 'free' }
            });
            
            if (result.stdout) {
              term.write(result.stdout);
              if (!result.stdout.endsWith('\n')) {
                term.writeln('');
              }
            }
            
            if (result.stderr) {
              term.write(`\x1b[31m${result.stderr}\x1b[0m`);
              if (!result.stderr.endsWith('\n')) {
                term.writeln('');
              }
            }
            
          } catch (error: any) {
            term.writeln(`\x1b[31m❌ ${error.message}\x1b[0m`);
          }
        }
        
        currentLine = '';
        term.write('$ ');
        
      } else if (data === '\x7f') { // Backspace
        if (currentLine.length > 0) {
          currentLine = currentLine.slice(0, -1);
          term.write('\b \b');
        }
        
      } else if (data === '\x1b[A') { // Up arrow
        if (historyIndex > 0) {
          term.write('\r\x1b[K$ ');
          historyIndex--;
          currentLine = history[historyIndex];
          term.write(currentLine);
        }
        
      } else if (data === '\x1b[B') { // Down arrow
        if (historyIndex < history.length - 1) {
          term.write('\r\x1b[K$ ');
          historyIndex++;
          currentLine = history[historyIndex];
          term.write(currentLine);
        }
        
      } else {
        currentLine += data;
        term.write(data);
      }
    });
    
    const handleResize = () => fitAddon.fit();
    window.addEventListener('resize', handleResize);
    
    return () => {
      window.removeEventListener('resize', handleResize);
      term.dispose();
    };
  }, [session, orgId]);
  
  return (
    <div className="h-full bg-[#1e1e2e] flex flex-col">
      <div className="p-4 pb-2 flex gap-2 flex-wrap border-b border-gray-800">
        <Badge variant="success">WebContainer</Badge>
        <Badge>JavaScript</Badge>
        <Badge>TypeScript</Badge>
        <Badge>📁 Filesystem</Badge>
        <Badge variant="warning">🚫 No TCP</Badge>
      </div>
      
      <div ref={terminalRef} className="flex-1 p-4" />
      
      <div className="p-2 bg-gray-900 text-xs text-gray-400 flex justify-between">
        <span>Ready</span>
        <span>WebContainer Engine • Free Plan • 100 credits</span>
      </div>
    </div>
  );
}

function Badge({ children, variant = 'default' }: { 
  children: React.ReactNode;
  variant?: 'default' | 'warning' | 'success';
}) {
  const colors = {
    default: 'bg-violet-600',
    warning: 'bg-amber-600',
    success: 'bg-green-600'
  };
  
  return (
    <span className={`px-2 py-1 text-xs text-white rounded ${colors[variant]}`}>
      {children}
    </span>
  );
}

## Production Code Implementation
### AI Integration
**Cost Calculation**
// lib/ai/costs.ts
export const COST_PER_TOKEN: Record<string, { input: number; output: number }> = {
  // Anthropic
  'anthropic/claude-3.5-sonnet': { input: 0.000003, output: 0.000015 },
  'anthropic/claude-3-opus': { input: 0.000015, output: 0.000075 },
  
  // OpenAI
  'openai/gpt-4o': { input: 0.0000025, output: 0.00001 },
  'openai/gpt-4o-mini': { input: 0.00000015, output: 0.0000006 },
  
  // Default
  'default': { input: 0.000001, output: 0.000002 }
};

export function estimateCost(
  model: string,
  usage?: { prompt_tokens?: number; completion_tokens?: number }
): number {
  if (!usage) return 0;
  
  const rates = COST_PER_TOKEN[model] || COST_PER_TOKEN['default'];
  const inputCost = (usage.prompt_tokens || 0) * rates.input;
  const outputCost = (usage.completion_tokens || 0) * rates.output;
  
  return Math.round((inputCost + outputCost) * 1000000) / 1000000;
}

// Map to credits (1 credit = $0.001)
export function estimateCredits(model: string, tokensIn: number, tokensOutCap: number) {
  const usage = { 
    prompt_tokens: tokensIn, 
    completion_tokens: tokensOutCap 
  };
  const cost = estimateCost(model, usage);
  return Math.ceil(cost * 1000);
}
**AI Response Route**
// app/api/ai/respond/route.ts
import { NextRequest } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { limit } from '@/lib/rateLimiter';
import { estimateCredits } from '@/lib/ai/costs';
import { requireCredits, finalizeDebit } from '@/lib/billing/guard';
import OpenAI from 'openai';

export const runtime = 'nodejs';
export const maxDuration = 60;

const openai = new OpenAI({
  baseURL: process.env.OPENROUTER_BASE_URL || 'https://openrouter.ai/api/v1',
  apiKey: process.env.OPENROUTER_API_KEY
});

export async function POST(req: NextRequest) {
  const supabase = createRouteHandlerClient({ cookies });
  const { data: { session } } = await supabase.auth.getSession();
  
  if (!session) {
    return new Response('Unauthorized', { status: 401 });
  }
  
  // Rate limit
  const { allowed } = await limit(`ai:${session.user.id}`, 10, 60);
  if (!allowed) {
    return new Response('Rate limit exceeded', { status: 429 });
  }
  
  const body = await req.json();
  const model = body.model || 'anthropic/claude-3.5-sonnet';
  const tokensIn = body.messages.reduce((sum: number, m: any) => 
    sum + (m.content?.length || 0) / 4, 0
  );
  const tokensOutCap = body.max_tokens || 2000;
  
  // Check credits
  const estimatedCredits = estimateCredits(model, tokensIn, tokensOutCap);
  await requireCredits(session.user.id, estimatedCredits);
  
  try {
    // Make AI call
    const completion = await openai.chat.completions.create({
      model,
      messages: body.messages,
      max_tokens: tokensOutCap,
      temperature: body.temperature ?? 0.7,
      tools: body.tools,
      stream: body.stream ?? false
    });
    
    // Log usage
    const actualCredits = estimateCredits(model, 
      completion.usage?.prompt_tokens || tokensIn,
      completion.usage?.completion_tokens || 0
    );
    
    await supabase.from('ai_usage').insert({
      user_id: session.user.id,
      model,
      tokens_in: completion.usage?.prompt_tokens || 0,
      tokens_out: completion.usage?.completion_tokens || 0,
      cost_usd: actualCredits / 1000,
      credits: actualCredits
    });
    
    // Debit credits
    await finalizeDebit(session.user.id, actualCredits);
    
    return Response.json(completion);
    
  } catch (error: any) {
    console.error('AI error:', error);
    return new Response(error.message, { status: 500 });
  }
}
### Billing Integration
**Stripe Checkout**
// app/api/billing/checkout/route.ts
import Stripe from 'stripe';
import { NextRequest } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { 
  apiVersion: '2023-10-16' 
});

export async function POST(req: NextRequest) {
  const supabase = createRouteHandlerClient({ cookies });
  const { data: { session } } = await supabase.auth.getSession();
  
  if (!session) {
    return new Response('Unauthorized', { status: 401 });
  }
  
  const { priceId, credits } = await req.json();
  
  const checkoutSession = await stripe.checkout.sessions.create({
    mode: 'payment',
    customer_email: session.user.email,
    line_items: [{
      price: priceId,
      quantity: 1
    }],
    metadata: {
      userId: session.user.id,
      credits: credits.toString()
    },
    success_url: `${process.env.APP_URL}/dashboard?purchase=success`,
    cancel_url: `${process.env.APP_URL}/billing`
  });
  
  return Response.json({ url: checkoutSession.url });
}
**Stripe Webhook**
// app/api/stripe/webhook/route.ts
import Stripe from 'stripe';
import { NextRequest } from 'next/server';
import { addLedger } from '@/lib/billing/db';

export const runtime = 'edge';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { 
  apiVersion: '2023-10-16' 
});

export async function POST(req: NextRequest) {
  const payload = await req.text();
  const sig = req.headers.get('stripe-signature')!;
  
  let event: Stripe.Event;
  
  try {
    event = stripe.webhooks.constructEvent(
      payload, 
      sig, 
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err: any) {
    return new Response(`Webhook Error: ${err.message}`, { status: 400 });
  }
  
  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session;
    const userId = session.metadata?.userId;
    const credits = parseInt(session.metadata?.credits || '0');
    
    if (userId && credits > 0) {
      await addLedger(userId, credits, 'purchase', { 
        stripe_session_id: session.id 
      });
    }
  }
  
  return new Response('ok');
}
### File Management
**File Operations**
// lib/files.ts
import { createClient } from '@supabase/supabase-js';

const bucket = 'user-files';

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function listFiles(userId: string, prefix = '') {
  const path = `${userId}/${prefix}`;
  const { data, error } = await supabase.storage
    .from(bucket)
    .list(path, { 
      limit: 100, 
      sortBy: { column: 'name', order: 'asc' } 
    });
    
  if (error) throw error;
  return data;
}

export async function uploadFile(userId: string, path: string, file: File) {
  const fullPath = `${userId}/${path}`;
  const { data, error } = await supabase.storage
    .from(bucket)
    .upload(fullPath, file, { upsert: true });
    
  if (error) throw error;
  return data;
}

export async function deleteFile(userId: string, path: string) {
  const fullPath = `${userId}/${path}`;
  const { error } = await supabase.storage
    .from(bucket)
    .remove([fullPath]);
    
  if (error) throw error;
  return true;
}
### Database Browser
**Natural Language to SQL**
// app/api/db/query/route.ts
import { NextRequest } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import OpenAI from 'openai';

const openai = new OpenAI({
  baseURL: process.env.OPENROUTER_BASE_URL,
  apiKey: process.env.OPENROUTER_API_KEY
});

export async function POST(req: NextRequest) {
  const { naturalLanguage, projectId } = await req.json();
  
  // Get schema (cached in production)
  const schema = {
    tables: [
      {
        name: 'projects',
        columns: ['id', 'name', 'org_id', 'created_at']
      },
      {
        name: 'ai_usage',
        columns: ['id', 'user_id', 'model', 'tokens_in', 'tokens_out', 'created_at']
      }
    ]
  };
  
  // Generate SQL
  const prompt = `Given this schema: ${JSON.stringify(schema)}
    Write a PostgreSQL SELECT query for: "${naturalLanguage}"
    Return only the SQL query, no explanation.
    Ensure it's safe (no mutations, no system tables).`;
  
  const completion = await openai.chat.completions.create({
    model: 'openai/gpt-4o-mini',
    messages: [{ role: 'user', content: prompt }],
    temperature: 0
  });
  
  const sql = completion.choices[0].message.content || '';
  
  // Validate it's a SELECT
  if (!/^\s*SELECT/i.test(sql)) {
    return new Response('Only SELECT queries allowed', { status: 400 });
  }
  
  // Execute with RLS
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      global: {
        headers: {
          Authorization: req.headers.get('Authorization') || ''
        }
      }
    }
  );
  
  const { data, error } = await supabase.rpc('execute_safe_query', {
    query_text: sql,
    max_rows: 1000
  });
  
  if (error) {
    return new Response(error.message, { status: 400 });
  }
  
  return Response.json({ sql, results: data });
}

## Deployment & Operations
### Deployment Script
#!/bin/bash
# deploy.sh - Production deployment

set -e

echo "🚀 LegacyAI OS Deployment"

# Validate environment (Beta configuration)
required_vars=(
  "NEXT_PUBLIC_SUPABASE_URL"
  "NEXT_PUBLIC_SUPABASE_ANON_KEY"
  "SUPABASE_SERVICE_ROLE_KEY"
  "OPENROUTER_API_KEY"
)

# Optional for beta (will be required post-beta)
optional_vars=(
  "STRIPE_SECRET_KEY"
  "STRIPE_WEBHOOK_SECRET"
  "UPSTASH_REDIS_REST_URL"
  "UPSTASH_REDIS_REST_TOKEN"
)

for var in "${required_vars[@]}"; do
  if [ -z "${!var}" ]; then
    echo "❌ Error: $var is not set"
    exit 1
  fi
done

echo "✅ Environment validated"

# Type check
echo "📝 Running type checks..."
npx tsc --noEmit || { echo "❌ Type errors found"; exit 1; }
echo "✅ Types valid"

# Tests
echo "🧪 Running tests..."
npm test || { echo "❌ Tests failed"; exit 1; }
echo "✅ Tests passed"

# Build
echo "🔨 Building application..."
npm run build || { echo "❌ Build failed"; exit 1; }
echo "✅ Build successful"

# Deploy to Vercel
echo "🌐 Deploying to Vercel..."
vercel --prod || { echo "❌ Deployment failed"; exit 1; }

echo "✅ Deployment complete!"
### Monitoring & Observability
// lib/monitoring.ts
export async function trackEvent(
  userId: string,
  type: string,
  data: any
) {
  const supabase = getServiceClient();
  
  await supabase.from('analytics_events').insert({
    user_id: userId,
    type,
    data,
    created_at: new Date().toISOString()
  });
}

// Usage
await trackEvent(userId, 'ai_turn', {
  model,
  tokens_in,
  tokens_out,
  latency_ms,
  cost_usd
});
### Security Checklist
security_checklist:
  environment:
    - [ ] All secrets in Vercel env vars
    - [ ] Service role keys never exposed to client
    - [ ] CORS properly configured
    
  database:
    - [ ] RLS enabled on all tables
    - [ ] Complete CRUD policies
    - [ ] Service role used only server-side
    
  api:
    - [ ] Rate limiting on all routes
    - [ ] Input validation with Zod
    - [ ] Error messages don't leak internals
    
  billing:
    - [ ] Webhook signature verification
    - [ ] Credits checked before AI calls
    - [ ] Immutable ledger pattern

## Launch Sequence
### Week 1: Foundation
* Day 1: Setup Supabase, run migrations
* Day 2: Auth flow with org creation
* Day 3: WebContainer terminal working
* Day 4: AI chat with streaming
* Day 5-7: Testing & polish

⠀Week 2: Features
* Day 8-9: File manager with Supabase Storage
* Day 10-11: Monaco editor with AI actions
* Day 12-13: Database browser with NL→SQL
* Day 14: Stripe integration & billing

⠀Week 3: Production
* Day 15-16: Performance optimization
* Day 17-18: Security audit
* Day 19-20: Documentation
* Day 21: Launch!

⠀
## Success Metrics
technical_metrics:
  response_time: < 200ms p95
  ai_latency: < 2s first token
  uptime: > 99.9%
  error_rate: < 0.1%
  
business_metrics:
  activation: > 60% complete onboarding
  retention: > 40% weekly active
  conversion: > 5% free to paid
  support_tickets: < 2% of MAU
  
scale_targets:
  free_tier: 1000 users on day 1
  infrastructure: Auto-scales to 10k
  costs: < $500/mo at 1k users

## 
**1** **Start fast**: Working demo in 1 week
**2** **Scale naturally**: Cloud-native from day one
**3** **Stay secure**: RLS + service role separation
**4** **Bill accurately**: Credits with Stripe integration
**5** **Iterate quickly**: Swappable execution engines
