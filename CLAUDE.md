# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

LegacyAI OS is a Next.js 14-based AI-powered operating system - a web-native, AI-first computing environment that treats AI as a first-class system primitive. It provides developers, SMBs, and AI practitioners with a unified platform combining natural language, voice, and perceptual inputs.

## Essential Commands

### Development
```bash
# Start development server with Turbopack on port 3847
npm run dev

# Type checking - run before committing
npx tsc --noEmit

# Linting - run before committing
npm run lint

# Run tests
npm test

# Run a single test file
npx vitest path/to/test.spec.ts

# Build for production
npm run build

# Start production server
npm start
```

### Database & Migrations
```bash
# Apply Supabase migrations
npx supabase migration up

# Generate TypeScript types from database schema
npx supabase gen types typescript --local > lib/database.types.ts
```

### Deployment
```bash
# Full deployment pipeline (validates, tests, builds, deploys)
./deploy.sh

# Deploy to Vercel manually
vercel --prod
```

## Architecture Overview

### Multi-App Workspace Structure
The system uses a modular app architecture where each app functions as an OS module:
- `/app/apps/terminal/` - WebContainer-powered terminal with AI integration
- `/app/apps/editor/` - Monaco editor with AI-powered code assistance
- `/app/apps/settings/` - User configuration and preferences

### AI Fabric (Core Integration Layer)
Central orchestration layer at `/lib/ai/` that manages:
- Multi-provider support (OpenRouter, OpenAI, Anthropic)
- Structured outputs with JSON schema validation
- Credits-based cost tracking per token
- Tool registry for AI function calling
- Streaming responses with concurrent tool resolution

### Execution Engine
Located in `/lib/execution/`, provides abstraction for code execution:
- WebContainer API for browser-based JavaScript/TypeScript execution
- Sandboxed environment with resource limits
- Blocked dangerous commands for security

### Security Architecture
- Row Level Security (RLS) enabled across all Supabase tables
- Service role key used only server-side
- Rate limiting via Upstash Redis (60 req/min on `/api/ai`)
- Dry-run previews for destructive operations
- Input validation with Zod schemas throughout

### Billing System
Credits-based prepaid system at `/lib/billing/`:
- Immutable credits ledger pattern
- Stripe integration for payment processing
- Cost estimation before AI calls
- Automatic debit after completion

## Environment Configuration

### Supabase Project Details
- **Project URL**: `https://jlhbpsggfpqaqezfpshw.supabase.co`
- **Project Ref**: `jlhbpsggfpqaqezfpshw`
- **Region**: US West 1
- **Database Password**: Stored securely in `.env` file

Required environment variables (configured in `.env` and `.env.local`):
- `NEXT_PUBLIC_SUPABASE_URL` - Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Public Supabase key
- `SUPABASE_SERVICE_ROLE_KEY` - Server-only service key
- `ENCRYPTION_KEY` - 32-byte hex key for encryption
- `OPENAI_API_KEY` - OpenAI API key (configured)
- `OPENROUTER_API_KEY` - OpenRouter API key (configured)
- `OPENROUTER_BASE_URL` - OpenRouter base URL (configured)
- `UPSTASH_REDIS_REST_URL` - Redis for rate limiting (optional)
- `STRIPE_SECRET_KEY` - Stripe billing key (optional - disabled for beta)
- `STRIPE_WEBHOOK_SECRET` - Webhook verification (optional - disabled for beta)
- `NEXT_PUBLIC_BILLING_ENABLED` - Feature flag to enable/disable billing (currently false)

## Database Schema

Key tables in Supabase:
- `organizations` - Multi-tenant organization structure
- `projects` - Projects within organizations
- `credits_ledger` - Immutable billing transactions
- `ai_usage` - Detailed AI call metrics
- `analytics_events` - Flexible event logging

All tables have comprehensive RLS policies - users can only access their own data.

## API Routes Structure

- `/api/ai/` - AI model interactions and streaming
- `/api/auth/` - Authentication and organization setup
- `/api/billing/` - Stripe checkout and credit management
- `/api/db/` - Natural language to SQL translation
- `/api/config/` - User configuration management
- `/api/stripe/webhook` - Payment webhook handler

## Testing Strategy

- Unit tests with Vitest (`npm test`)
- Component testing for React components
- API route testing with mock providers
- E2E tests with Playwright (when configured)

Always run tests and type checking before committing:
```bash
npx tsc --noEmit && npm test
```

## Code Conventions

1. **TypeScript**: Strict mode enabled, use explicit types
2. **React**: Functional components with hooks
3. **Styling**: Tailwind CSS utility classes
4. **State**: Zustand for global state management
5. **API**: Next.js API routes with Zod validation
6. **Database**: Always use RLS policies, never expose service keys
7. **AI Calls**: Always estimate and track credits
8. **Errors**: Return structured error responses with appropriate HTTP codes

## Feature Flags

Control features via environment variables:
- `NEXT_PUBLIC_WEB_TERMINAL_ENABLED` - WebContainer terminal
- `NEXT_PUBLIC_SERVER_RUNNER_ENABLED` - Server-side execution (future)

## Common Development Tasks

### Adding a New AI Tool
1. Define schema in `/lib/ai/tools/`
2. Register in tool registry
3. Add cost calculation
4. Implement handler with dry-run support

### Creating New API Route
1. Create route in `/app/api/`
2. Add Zod schema validation
3. Implement rate limiting if needed
4. Add credit checking for AI operations
5. Write tests

### Database Changes
1. Create migration in `/supabase/migrations/`
2. Add RLS policies
3. Update TypeScript types
4. Test with local Supabase

## Security Checklist

Before deploying:
- No hardcoded secrets or API keys
- RLS policies on all new tables
- Rate limiting on expensive operations
- Input validation on all API routes
- Credit checks before AI operations
- Dry-run previews for destructive actions

## Performance Considerations

- Use Turbopack in development (`npm run dev`)
- Implement streaming for AI responses
- Cache expensive computations with Redis
- Use database indexes for frequent queries
- Lazy load heavy components
- Optimize bundle size with dynamic imports