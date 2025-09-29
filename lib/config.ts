import { createClient } from '@supabase/supabase-js';
import { decrypt } from './crypto/encrypt';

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

export async function getUserConfig(userId: string, key: string): Promise<string | null> {
  const supabase = getServiceClient();
  
  const { data, error } = await supabase
    .from('user_configs')
    .select('value')
    .eq('user_id', userId)
    .eq('key', key)
    .maybeSingle();
    
  if (error || !data) {
    return null;
  }
  
  try {
    return decrypt(data.value);
  } catch (error) {
    console.error('Failed to decrypt config:', error);
    return null;
  }
}

export async function getAIProviderConfig(userId: string) {
  // Try user config first, fall back to system config
  const openrouterKey = await getUserConfig(userId, 'openrouter_api_key') || process.env.OPENROUTER_API_KEY;
  const anthropicKey = await getUserConfig(userId, 'anthropic_api_key');
  
  return {
    openrouterKey,
    anthropicKey,
    baseURL: process.env.OPENROUTER_BASE_URL || 'https://openrouter.ai/api/v1'
  };
}
