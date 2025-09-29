import { NextRequest } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { toolRegistry } from '@/lib/tools/registry';
import '@/lib/tools/built-in';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const supabase = createRouteHandlerClient({ cookies });
  const { data: { session } } = await supabase.auth.getSession();

  if (!session) {
    return new Response('Unauthorized', { status: 401 });
  }

  try {
    const body = await req.json();
    const { name, args = {}, dryRun = false } = body;
    if (!name) {
      return new Response('Tool name is required', { status: 400 });
    }

    const result = await toolRegistry.execute(name, args, dryRun);
    return Response.json({ success: true, result, dryRun });
  } catch (error: any) {
    return new Response(error.message ?? 'Failed to execute tool', { status: 400 });
  }
}
