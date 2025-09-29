#!/bin/bash
# deploy.sh - Production deployment

set -e

echo "🚀 LegacyAI OS Deployment"

# Validate environment (core requirements only)
required_vars=(
  "NEXT_PUBLIC_SUPABASE_URL"
  "NEXT_PUBLIC_SUPABASE_ANON_KEY"
  "SUPABASE_SERVICE_ROLE_KEY"
  "OPENROUTER_API_KEY"
)

# Optional services (warn if missing but don't fail)
optional_vars=(
  "UPSTASH_REDIS_REST_URL"
  "UPSTASH_REDIS_REST_TOKEN"
  "STRIPE_SECRET_KEY"
  "STRIPE_WEBHOOK_SECRET"
)

for var in "${required_vars[@]}"; do
  if [ -z "${!var}" ]; then
    echo "❌ Error: $var is not set"
    exit 1
  fi
done

echo "✅ Required environment variables validated"

# Check optional services
echo ""
echo "📋 Checking optional services..."
for var in "${optional_vars[@]}"; do
  if [ -z "${!var}" ]; then
    echo "⚠️  Warning: $var is not set (optional)"
  else
    echo "✅ $var is configured"
  fi
done
echo ""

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
