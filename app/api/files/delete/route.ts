import { NextRequest } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { deleteFile } from '@/lib/files';

export async function POST(req: NextRequest) {
  const supabase = createRouteHandlerClient({ cookies });
  const { data: { session } } = await supabase.auth.getSession();
  
  if (!session) {
    return new Response('Unauthorized', { status: 401 });
  }
  
  try {
    const { path } = await req.json();
    
    if (!path) {
      return new Response('No path provided', { status: 400 });
    }
    
    await deleteFile(session.user.id, path);
    return Response.json({ success: true });
  } catch (error: any) {
    return new Response(error.message, { status: 500 });
  }
}
