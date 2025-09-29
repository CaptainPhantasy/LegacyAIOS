# Security Checklist

## Environment Configuration
- [ ] All secrets in Vercel env vars (not .env.production)
- [ ] Service role keys never exposed to client
- [ ] CORS properly configured

## Database
- [ ] RLS enabled on all tables
- [ ] Complete CRUD policies for all user data
- [ ] Service role used only server-side
- [ ] No direct user access to service role

## API Security
- [ ] Rate limiting on all routes
- [ ] Input validation with Zod schemas
- [ ] Error messages don't leak internals
- [ ] Proper authentication on all protected routes

## Billing
- [ ] Stripe webhook signature verification
- [ ] Credits checked before AI calls
- [ ] Immutable ledger pattern for credits
- [ ] No negative credit balances allowed

## AI Integration
- [ ] Cost estimation before AI calls
- [ ] Usage logging for all AI interactions
- [ ] Rate limits on AI API calls
- [ ] Input sanitization for AI prompts

## File Storage
- [ ] User-scoped file paths
- [ ] File type validation
- [ ] Size limits enforced
- [ ] Secure file access URLs

## Execution Engine
- [ ] Sandboxed code execution
- [ ] Resource limits (CPU, memory, time)
- [ ] Blocked dangerous commands
- [ ] Isolated execution environments
