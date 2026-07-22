import { NextRequest, NextResponse } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { z } from 'zod';

const ContactSchema = z.object({
  name: z.string(),
  email: z.string().optional(),
  phone: z.string().optional(),
  company: z.string().optional(),
  address: z.string().optional(),
  notes: z.string().optional(),
  avatar_url: z.string().optional(),
  groups: z.array(z.string()).optional(),
});

const RequestSchema = z.object({
  contact: ContactSchema,
});

export async function POST(request: NextRequest) {
  try {
    // Authenticate
    const supabase = createRouteHandlerClient({ cookies });
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Parse and validate request
    const body = await request.json();
    const { contact } = RequestSchema.parse(body);

    // Build AI prompt for contact enhancement
    const prompt = `You are a contact management assistant. Given the following contact information, enhance and complete missing details intelligently.

Current contact data:
- Name: ${contact.name || 'Unknown'}
- Email: ${contact.email || 'Not provided'}
- Phone: ${contact.phone || 'Not provided'}
- Company: ${contact.company || 'Not provided'}
- Address: ${contact.address || 'Not provided'}
- Notes: ${contact.notes || 'Not provided'}

Task:
1. If the name looks incomplete or informal, suggest a more formal version
2. If email is missing but name/company provided, suggest a professional email format
3. If company is provided, suggest potential industry/notes
4. Format phone numbers consistently (if provided)
5. Detect and suggest duplicate contacts if similar names exist
6. Return ONLY the enhanced fields that should be updated (don't return unchanged fields)

Return a JSON object with only the fields that should be enhanced. Do not include fields that are already complete or should remain unchanged.`;

    // Call AI API for enhancement
    const aiResponse = await fetch(
      `${process.env.NEXT_PUBLIC_SUPABASE_URL?.replace('.supabase.co', '') || 'http://localhost:3847'}/api/ai`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          messages: [
            {
              role: 'system',
              content:
                'You are a contact management AI. Enhance contact details intelligently and return only fields that need updating.',
            },
            { role: 'user', content: prompt },
          ],
          model: 'openai/gpt-4o-mini',
          temperature: 0.3,
          responseFormat: {
            type: 'json_object',
            schema: {
              type: 'object',
              properties: {
                name: { type: 'string', description: 'Enhanced or formatted name' },
                email: { type: 'string', description: 'Suggested email address' },
                phone: { type: 'string', description: 'Formatted phone number' },
                company: { type: 'string', description: 'Company name' },
                address: { type: 'string', description: 'Formatted address' },
                notes: { type: 'string', description: 'Enhanced notes with context' },
                suggestedGroups: {
                  type: 'array',
                  items: { type: 'string' },
                  description: 'Suggested group categories',
                },
              },
              additionalProperties: false,
            },
          },
        }),
      }
    );

    if (!aiResponse.ok) {
      const errorText = await aiResponse.text();
      throw new Error(`AI API error: ${errorText}`);
    }

    const aiResult = await aiResponse.json();
    const enhanced = aiResult.choices?.[0]?.message?.content;

    if (!enhanced) {
      throw new Error('No AI response received');
    }

    // Parse AI response
    let enhancedData: any = {};
    try {
      enhancedData = JSON.parse(enhanced);
    } catch {
      enhancedData = { notes: 'AI enhancement available but could not parse response' };
    }

    // Merge suggested groups with existing groups
    if (enhancedData.suggestedGroups && Array.isArray(enhancedData.suggestedGroups)) {
      const existingGroups = contact.groups || [];
      const newGroups = enhancedData.suggestedGroups.filter(
        (g: string) => !existingGroups.includes(g)
      );
      enhancedData.groups = [...existingGroups, ...newGroups];
      delete enhancedData.suggestedGroups;
    }

    // Return enhanced contact data (only changed fields)
    return NextResponse.json({
      enhanced: enhancedData,
      message: 'Contact enhanced successfully',
    });
  } catch (error: any) {
    console.error('AI enhance error:', error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: error.message || 'Failed to enhance contact' },
      { status: 500 }
    );
  }
}