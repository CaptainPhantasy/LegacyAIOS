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
