import { NextRequest, NextResponse } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';

export const dynamic = 'force-dynamic';

interface ParsedEvent {
  title: string;
  description: string | null;
  start_time: string;
  end_time: string;
  location: string | null;
  color: string;
  reminder_minutes: number;
}

export async function POST(request: NextRequest) {
  try {
    const supabase = createRouteHandlerClient({ cookies });

    // Verify authentication
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { input } = await request.json();

    if (!input || typeof input !== 'string') {
      return NextResponse.json({ error: 'Invalid input' }, { status: 400 });
    }

    // Use OpenAI or other AI provider to parse natural language
    const openaiApiKey = process.env.OPENAI_API_KEY;
    const openrouterApiKey = process.env.OPENROUTER_API_KEY;

    if (!openaiApiKey && !openrouterApiKey) {
      return NextResponse.json(
        { error: 'AI provider not configured' },
        { status: 500 }
      );
    }

    // Use OpenRouter if available, fallback to OpenAI
    const apiKey = openrouterApiKey || openaiApiKey;
    const apiUrl = openrouterApiKey
      ? process.env.OPENROUTER_BASE_URL || 'https://openrouter.ai/api/v1'
      : 'https://api.openai.com/v1';
    const model = openrouterApiKey ? 'openai/gpt-4o-mini' : 'gpt-4o-mini';

    const systemPrompt = `You are an event parser. Parse natural language input into structured calendar events.
Current date and time: ${new Date().toISOString()}

Rules:
- If no date specified, assume today
- If no time specified, assume 9:00 AM for start and 10:00 AM for end
- If only start time specified, assume 1 hour duration
- Parse relative dates like "tomorrow", "next Monday", "in 3 days"
- Default color to #3b82f6 (blue)
- Default reminder to 15 minutes

Return JSON with this exact structure:
{
  "title": "event title",
  "description": "event description or null",
  "start_time": "ISO 8601 datetime",
  "end_time": "ISO 8601 datetime",
  "location": "location or null",
  "color": "#3b82f6",
  "reminder_minutes": 15
}`;

    const response = await fetch(`${apiUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
        ...(openrouterApiKey && {
          'HTTP-Referer': request.headers.get('origin') || 'https://legacyai.app',
          'X-Title': 'LegacyAI OS Calendar',
        }),
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: input },
        ],
        response_format: { type: 'json_object' },
        temperature: 0.3,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('AI API error:', errorText);
      return NextResponse.json(
        { error: 'Failed to parse event with AI' },
        { status: 500 }
      );
    }

    const aiResponse = await response.json();
    const content = aiResponse.choices?.[0]?.message?.content;

    if (!content) {
      return NextResponse.json(
        { error: 'No response from AI' },
        { status: 500 }
      );
    }

    const parsed: ParsedEvent = JSON.parse(content);

    // Validate the parsed event
    if (!parsed.title || !parsed.start_time || !parsed.end_time) {
      return NextResponse.json(
        { error: 'Invalid event data from AI' },
        { status: 400 }
      );
    }

    // Ensure dates are valid
    const startDate = new Date(parsed.start_time);
    const endDate = new Date(parsed.end_time);

    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      return NextResponse.json(
        { error: 'Invalid dates in parsed event' },
        { status: 400 }
      );
    }

    if (endDate <= startDate) {
      return NextResponse.json(
        { error: 'End time must be after start time' },
        { status: 400 }
      );
    }

    return NextResponse.json(parsed);
  } catch (error: any) {
    console.error('Parse event error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}