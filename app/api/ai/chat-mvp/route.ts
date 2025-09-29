import { NextRequest } from 'next/server';

export const runtime = 'edge';

export async function POST(req: NextRequest) {
  try {
    // Get API config from header (sent from frontend)
    const apiConfigHeader = req.headers.get('X-API-Config');
    if (!apiConfigHeader) {
      return new Response('No API configuration provided', { status: 400 });
    }

    const apiConfig = JSON.parse(apiConfigHeader);
    const { messages, model = 'claude-3.5-sonnet', max_tokens = 2000 } = await req.json();

    // Determine which API to use based on available keys
    if (apiConfig.openrouter_api_key) {
      // Use OpenRouter
      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiConfig.openrouter_api_key}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': req.headers.get('referer') || 'http://localhost:3847',
          'X-Title': 'LegacyAI OS',
        },
        body: JSON.stringify({
          model: 'anthropic/claude-3.5-sonnet',
          messages,
          max_tokens,
        }),
      });

      if (!response.ok) {
        const error = await response.text();
        console.error('OpenRouter error:', error);
        return new Response(`OpenRouter API error: ${error}`, { status: response.status });
      }

      const data = await response.json();
      return Response.json({
        content: data.choices[0].message.content,
        usage: data.usage,
      });

    } else if (apiConfig.anthropic_api_key) {
      // Use Anthropic directly
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'x-api-key': apiConfig.anthropic_api_key,
          'anthropic-version': '2023-06-01',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'claude-3-5-sonnet-20241022',
          messages: messages.filter((m: any) => m.role !== 'system'),
          max_tokens,
          system: messages.find((m: any) => m.role === 'system')?.content,
        }),
      });

      if (!response.ok) {
        const error = await response.text();
        console.error('Anthropic error:', error);
        return new Response(`Anthropic API error: ${error}`, { status: response.status });
      }

      const data = await response.json();
      return Response.json({
        content: data.content[0].text,
        usage: data.usage,
      });

    } else if (apiConfig.openai_api_key) {
      // Use OpenAI
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiConfig.openai_api_key}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'gpt-4-turbo-preview',
          messages,
          max_tokens,
        }),
      });

      if (!response.ok) {
        const error = await response.text();
        console.error('OpenAI error:', error);
        return new Response(`OpenAI API error: ${error}`, { status: response.status });
      }

      const data = await response.json();
      return Response.json({
        content: data.choices[0].message.content,
        usage: data.usage,
      });

    } else {
      return new Response('No valid API key found in configuration', { status: 400 });
    }

  } catch (error: any) {
    console.error('Chat API error:', error);
    return new Response(`Server error: ${error.message}`, { status: 500 });
  }
}