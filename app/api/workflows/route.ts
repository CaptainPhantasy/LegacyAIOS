import { NextRequest } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { encrypt, decrypt } from '@/lib/crypto/encrypt';
import { workflowEngine } from '@/lib/automation/engine';
import type { Workflow } from '@/lib/automation/types';

const STORAGE_KEY = 'workflow_studio';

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
    return Response.json({ workflows: [] });
  }

  try {
    const decrypted = decrypt(data.value);
    const workflows: Workflow[] = JSON.parse(decrypted);
    workflows.forEach((workflow) => workflowEngine.registerWorkflow(workflow));
    return Response.json({ workflows });
  } catch (err: any) {
    return new Response(err.message ?? 'Failed to parse workflows', { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const supabase = createRouteHandlerClient({ cookies });
  const { data: { session } } = await supabase.auth.getSession();

  if (!session) {
    return new Response('Unauthorized', { status: 401 });
  }

  const { workflows } = await req.json();
  const serialized = JSON.stringify(workflows ?? []);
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

  (workflows as Workflow[]).forEach((workflow) => workflowEngine.registerWorkflow(workflow));

  return Response.json({ success: true });
}
