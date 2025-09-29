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
export async function trackAIUsage(
  userId: string,
  model: string,
  tokensIn: number,
  tokensOut: number,
  latency: number,
  cost: number
) {
  await trackEvent(userId, 'ai_turn', {
    model,
    tokens_in: tokensIn,
    tokens_out: tokensOut,
    latency_ms: latency,
    cost_usd: cost
  });
}

export async function trackAppUsage(
  userId: string,
  app: string,
  action: string,
  metadata?: any
) {
  await trackEvent(userId, 'app_usage', {
    app,
    action,
    metadata
  });
}
