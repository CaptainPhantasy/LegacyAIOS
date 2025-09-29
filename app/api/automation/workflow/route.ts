import { NextRequest } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { workflowEngine } from '@/lib/automation/engine';
import { Workflow } from '@/lib/automation/types';

export async function POST(req: NextRequest) {
  const supabase = createRouteHandlerClient({ cookies });
  const { data: { session } } = await supabase.auth.getSession();
  
  if (!session) {
    return new Response('Unauthorized', { status: 401 });
  }
  
  try {
    const workflow: Workflow = await req.json();
    
    // Validate workflow
    if (!workflow.id || !workflow.steps) {
      return new Response('Invalid workflow format', { status: 400 });
    }
    
    workflowEngine.registerWorkflow(workflow);
    
    return Response.json({ success: true });
  } catch (error: any) {
    return new Response(error.message, { status: 500 });
  }
}

export async function GET() {
  // Return registered workflows (in production, store in database)
  const workflows = Array.from(workflowEngine['workflows'].values());
  return Response.json(workflows);
}
