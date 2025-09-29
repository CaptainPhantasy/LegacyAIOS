import { NextRequest } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { listFiles } from '@/lib/files';

export async function GET(req: NextRequest) {
  const supabase = createRouteHandlerClient({ cookies });
  const { data: { session } } = await supabase.auth.getSession();
  
  if (!session) {
    return new Response('Unauthorized', { status: 401 });
  }
  
  try {
    const files = await listFiles(session.user.id);
    return Response.json(files);
  } catch (error: any) {
    return new Response(error.message, { status: 500 });
  }
}
