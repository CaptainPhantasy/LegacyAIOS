/**
 * Supabase Client Helper
 *
 * Provides a centralized way to get the Supabase client with proper configuration.
 *
 * Fixed 2025-09-30: Added type assertions for GenericSchema compatibility
 */

import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { SupabaseClient } from '@supabase/supabase-js';

/**
 * Get or create the Supabase client singleton
 *
 * This ensures we reuse the same client instance across the application
 * for better connection pooling and performance.
 */
let supabaseClient: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient {
  if (!supabaseClient) {
    supabaseClient = createClientComponentClient() as unknown as SupabaseClient;
  }
  return supabaseClient as SupabaseClient;
}

/**
 * Create a new Supabase client instance
 *
 * Use this when you need a fresh client instance (e.g., for testing)
 */
export function createSupabaseClient(): SupabaseClient {
  return createClientComponentClient() as unknown as SupabaseClient;
}

/**
 * Reset the singleton (useful for testing)
 */
export function resetSupabaseClient(): void {
  supabaseClient = null;
}
