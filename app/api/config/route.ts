import { NextRequest, NextResponse } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { encrypt, decrypt } from '@/lib/crypto/encrypt';

export async function GET() {
  const supabase = createRouteHandlerClient({ cookies });
  const { data: { session } } = await supabase.auth.getSession();
  
  if (!session) {
    return new Response('Unauthorized', { status: 401 });
  }
  
  const { data, error } = await supabase
    .from('user_configs')
    .select('key, value, updated_at')
    .eq('user_id', session.user.id);
    
  if (error) {
    return new Response(error.message, { status: 500 });
  }
  
  // Decrypt values for client
  const configs = data.map(config => ({
    key: config.key,
    value: decrypt(config.value),
    updated_at: config.updated_at
  }));
  
  return Response.json(configs);
}

export async function POST(req: NextRequest) {
  const supabase = createRouteHandlerClient({ cookies });
  const { data: { session } } = await supabase.auth.getSession();
  
  if (!session) {
    return new Response('Unauthorized', { status: 401 });
  }
  
  const { key, value } = await req.json();
  
  if (!key || !value) {
    return new Response('key and value required', { status: 400 });
  }
  
  // Encrypt value before storing
  const encryptedValue = encrypt(value);
  
  const { error } = await supabase
    .from('user_configs')
    .upsert({
      user_id: session.user.id,
      key,
      value: encryptedValue,
      updated_at: new Date().toISOString()
    });
    
  if (error) {
    return new Response(error.message, { status: 500 });
  }
  
  return Response.json({ success: true });
}

export async function DELETE(req: NextRequest) {
  const supabase = createRouteHandlerClient({ cookies });
  const { data: { session } } = await supabase.auth.getSession();
  
  if (!session) {
    return new Response('Unauthorized', { status: 401 });
  }
  
  const { key } = await req.json();
  
  const { error } = await supabase
    .from('user_configs')
    .delete()
    .eq('user_id', session.user.id)
    .eq('key', key);
    
  if (error) {
    return new Response(error.message, { status: 500 });
  }
  
  return Response.json({ success: true });
}
