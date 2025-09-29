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

export async function addLedger(
  userId: string, 
  credits: number, 
  reason: string, 
  meta: any = {}
): Promise<void> {
  const supabase = getServiceClient();
  
  await supabase
    .from('credits_ledger')
    .insert({
      user_id: userId,
      delta_credits: credits,
      reason,
      meta
    });
}
