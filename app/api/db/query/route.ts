import { NextRequest } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import OpenAI from 'openai';
import type { ChatCompletionMessageParam } from 'openai/resources/chat/completions';

function getOpenAIClient() {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error('OPENROUTER_API_KEY is not configured');
  }

  return new OpenAI({
    baseURL: process.env.OPENROUTER_BASE_URL || 'https://openrouter.ai/api/v1',
    apiKey,
  });
}

export async function POST(req: NextRequest) {
  const openai = getOpenAIClient();
  const payload = await req.json();
  const { naturalLanguage, projectId, dryRun = false, includeAnalysis = true } = payload;
  
  // Get schema (cached in production)
  const schema = {
    tables: [
      {
        name: 'projects',
        columns: ['id', 'name', 'org_id', 'created_at']
      },
      {
        name: 'ai_usage',
        columns: ['id', 'user_id', 'model', 'tokens_in', 'tokens_out', 'created_at']
      }
    ]
  };
  
  // Generate SQL
  const prompt = `Given this schema: ${JSON.stringify(schema)}
    Write a PostgreSQL SELECT query for: "${naturalLanguage}"
    Return only the SQL query, no explanation.
    Ensure it's safe (no mutations, no system tables).`;
  
  const completion = await openai.chat.completions.create({
    model: 'openai/gpt-4o-mini',
    messages: [{ role: 'user', content: prompt }],
    temperature: 0
  });
  
  const sql = completion.choices[0].message.content || '';
  
  // Validate it's a SELECT
  if (!/^\s*SELECT/i.test(sql)) {
    return new Response('Only SELECT queries allowed', { status: 400 });
  }
  let analysis: any = null;
  if (includeAnalysis) {
    const explainPrompt: ChatCompletionMessageParam[] = [
      {
        role: 'system',
        content: 'You analyze SQL queries and respond with JSON containing summary, tables, filters, and risks.'
      },
      {
        role: 'user',
        content: `Explain this SQL query in plain English and list the tables and key filters: ${sql}`
      }
    ];

    try {
      const explanation = await openai.chat.completions.create({
        model: 'openai/gpt-4o-mini',
        messages: explainPrompt,
        temperature: 0.1,
        response_format: { type: 'json_object' }
      });
      const rawContent = explanation.choices[0]?.message?.content;
      analysis = rawContent ? JSON.parse(rawContent) : null;
    } catch (error) {
      console.error('Failed to analyze SQL', error);
      analysis = null;
    }
  }

  
  let results: any[] = [];
  let executed = false;

  if (!dryRun) {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!supabaseUrl || !supabaseAnonKey) {
      return new Response('Supabase is not configured', { status: 503 });
    }

    // Execute with RLS
    const supabase = createClient(
      supabaseUrl,
      supabaseAnonKey,
      {
        global: {
          headers: {
            Authorization: req.headers.get('Authorization') || ''
          }
        }
      }
    );

    const { data, error } = await supabase.rpc('execute_safe_query', {
      query_text: sql,
      max_rows: 1000
    });

    if (error) {
      return new Response(error.message, { status: 400 });
    }

    results = data ?? [];
    executed = true;
  }

  return Response.json({ sql, results, analysis, executed, dryRun });
}
