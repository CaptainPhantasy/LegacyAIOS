import { NextRequest } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { workflowEngine } from '@/lib/automation/engine';

export async function POST(req: NextRequest) {
  const supabase = createRouteHandlerClient({ cookies });
  const { data: { session } } = await supabase.auth.getSession();
  
  if (!session) {
    return new Response('Unauthorized', { status: 401 });
  }
  
  try {
    const { workflowId, initialData } = await req.json();
    
    const executionId = await workflowEngine.executeWorkflow(workflowId, initialData);
    
    return Response.json({ executionId });
  } catch (error: any) {
    return new Response(error.message, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const executionId = searchParams.get('executionId');
  
  if (!executionId) {
    return new Response('executionId required', { status: 400 });
  }
  
  const execution = workflowEngine.getExecution(executionId);
  if (!execution) {
    return new Response('Execution not found', { status: 404 });
  }
  
  return Response.json(execution);
}
