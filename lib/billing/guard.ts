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

export async function requireCredits(userId: string, credits: number): Promise<void> {
  const supabase = getServiceClient();
  
  // Get current balance
  const { data: balance } = await supabase
    .from('v_credit_balances')
    .select('balance')
    .eq('user_id', userId)
    .single();
  
  if (!balance || balance.balance < credits) {
    throw new Error('Insufficient credits. Please purchase more credits.');
  }
}

export async function finalizeDebit(userId: string, credits: number): Promise<void> {
  const supabase = getServiceClient();
  
  await supabase
    .from('credits_ledger')
    .insert({
      user_id: userId,
      delta_credits: -credits,
      reason: 'ai_usage',
      meta: {}
    });
}
