import { NextRequest } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { encrypt, decrypt } from '@/lib/crypto/encrypt';

const STORAGE_KEY = 'prompt_studio';

export const dynamic = 'force-dynamic';

export async function GET() {
  const supabase = createRouteHandlerClient({ cookies });
  const { data: { session } } = await supabase.auth.getSession();

  if (!session) {
    return new Response('Unauthorized', { status: 401 });
  }

  const { data, error } = await supabase
    .from('user_configs')
    .select('value')
    .eq('user_id', session.user.id)
    .eq('key', STORAGE_KEY)
    .maybeSingle();

  if (error) {
    return new Response(error.message, { status: 500 });
  }

  if (!data) {
    return Response.json({ prompts: [] });
  }

  try {
    const decrypted = decrypt(data.value);
    const prompts = JSON.parse(decrypted);
    return Response.json({ prompts });
  } catch (err: any) {
    return new Response(err.message ?? 'Failed to parse stored prompts', { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const supabase = createRouteHandlerClient({ cookies });
  const { data: { session } } = await supabase.auth.getSession();

  if (!session) {
    return new Response('Unauthorized', { status: 401 });
  }

  const { prompts } = await req.json();
  const serialized = JSON.stringify(prompts ?? []);
  const encrypted = encrypt(serialized);

  const { error } = await supabase
    .from('user_configs')
    .upsert({
      user_id: session.user.id,
      key: STORAGE_KEY,
      value: encrypted,
      updated_at: new Date().toISOString(),
    });

  if (error) {
    return new Response(error.message, { status: 500 });
  }

  return Response.json({ success: true });
}
