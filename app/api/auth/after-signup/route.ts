import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';

function getServiceClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } }
  );
}

export async function POST(request: NextRequest) {
  const { userId, email, fullName } = await request.json();
  
  if (!userId) {
    return NextResponse.json({ error: 'userId required' }, { status: 400 });
  }
  
  const supabase = getServiceClient();
  
  try {
    // Check if already has org (idempotent)
    const { data: existing } = await supabase
      .from('org_members')
      .select('org_id')
      .eq('user_id', userId)
      .maybeSingle();
    
    if (existing) {
      return NextResponse.json({ 
        orgId: existing.org_id,
        message: 'Organization already exists'
      });
    }
    
    // Create personal org
    const slug = email?.split('@')[0] || userId.slice(0, 8);
    const { data: org, error: orgError } = await supabase
      .from('orgs')
      .insert({
        name: fullName ? `${fullName}'s Workspace` : 'My Workspace',
        slug: `${slug}-${Date.now()}`
      })
      .select('id')
      .single();
    
    if (orgError) throw orgError;
    
    // Add as owner
    await supabase
      .from('org_members')
      .insert({
        org_id: org.id,
        user_id: userId,
        role: 'owner'
      });
    
    // Create default project
    await supabase
      .from('projects')
      .insert({
        org_id: org.id,
        name: 'Default Project'
      });
    
    return NextResponse.json({ 
      orgId: org.id,
      message: 'Organization created successfully'
    });
    
  } catch (error: any) {
    console.error('After-signup error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create organization' },
      { status: 500 }
    );
  }
}
