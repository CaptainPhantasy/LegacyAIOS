import { createClient } from '@supabase/supabase-js';

const bucket = 'user-files';

function getSupabaseClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error('Supabase file storage is not configured');
  }

  return createClient(url, anonKey);
}

export async function listFiles(userId: string, prefix = '') {
  const supabase = getSupabaseClient();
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
  const supabase = getSupabaseClient();
  const fullPath = `${userId}/${path}`;
  const { data, error } = await supabase.storage
    .from(bucket)
    .upload(fullPath, file, { upsert: true });
    
  if (error) throw error;
  return data;
}

export async function deleteFile(userId: string, path: string) {
  const supabase = getSupabaseClient();
  const fullPath = `${userId}/${path}`;
  const { error } = await supabase.storage
    .from(bucket)
    .remove([fullPath]);
    
  if (error) throw error;
  return true;
}
