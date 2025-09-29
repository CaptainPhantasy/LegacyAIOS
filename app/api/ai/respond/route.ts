import { NextRequest } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { estimateCredits } from '@/lib/ai/costs';
import { requireCredits, finalizeDebit } from '@/lib/billing/guard';
import { getAIProviderConfig } from '@/lib/config';
import { toolRegistry } from '@/lib/tools/registry';
import '@/lib/tools/built-in'; // Load built-in tools
import { providerRegistry } from '@/lib/ai/providers';
import '@/lib/ai/providers/index'; // Register providers
import OpenAI from 'openai';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  const supabase = createRouteHandlerClient({ cookies });
  const { data: { session } } = await supabase.auth.getSession();
  
  if (!session) {
    return new Response('Unauthorized', { status: 401 });
  }
  
  const body = await req.json();
  const model = body.model || 'anthropic/claude-3.5-sonnet';
  const tokensIn = body.messages.reduce((sum: number, m: any) =>
    sum + (m.content?.length || 0) / 4, 0
  );
  const tokensOutCap = body.max_tokens || 2000;

  // Check credits (DISABLED FOR BETA - users get unlimited access during testing)
  const BILLING_ENABLED = process.env.NEXT_PUBLIC_BILLING_ENABLED === 'true';
  if (BILLING_ENABLED) {
    const estimatedCredits = estimateCredits(model, tokensIn, tokensOutCap);
    await requireCredits(session.user.id, estimatedCredits);
  }
  
  try {
    // Get user's AI provider config
    const { openrouterKey, anthropicKey, baseURL } = await getAIProviderConfig(session.user.id);
    
    if (!openrouterKey && !anthropicKey) {
      return new Response('No AI provider configured. Please set up your API keys in Settings.', { status: 400 });
    }
    
    // Use provider adapter
    const adapter = providerRegistry.getAdapterForModel(model);
    if (!adapter) {
      return new Response('No provider available for selected model.', { status: 400 });
    }
    
    let client: OpenAI;
    if (adapter.name === 'anthropic' && anthropicKey) {
      client = adapter.createClient({ apiKey: anthropicKey });
    } else if (adapter.name === 'openrouter' && openrouterKey) {
      client = adapter.createClient({ apiKey: openrouterKey, baseURL });
    } else {
      return new Response('Selected model not available with your current configuration.', { status: 400 });
    }
    
    const stream = body.stream ?? false;
    const dryRun = body.dry_run ?? false;
    
    if (stream) {
      // Streaming response (simplified - tool calls not handled in streaming yet)
      const completion = await client.chat.completions.create({
        model,
        messages: body.messages,
        max_tokens: tokensOutCap,
        temperature: body.temperature ?? 0.7,
        tools: toolRegistry.getSchemas() as any,
        response_format: body.response_format,
        stream: true
      });
      
      const encoder = new TextEncoder();
      
      const streamResponse = new ReadableStream({
        async start(controller) {
          try {
            for await (const chunk of completion) {
              const data = `data: ${JSON.stringify(chunk)}\n\n`;
              controller.enqueue(encoder.encode(data));
            }
            controller.enqueue(encoder.encode('data: [DONE]\n\n'));
            controller.close();
          } catch (error) {
            controller.error(error);
          }
        }
      });
      
      return new Response(streamResponse, {
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'Cache-Control': 'no-cache',
          'Connection': 'keep-alive',
        },
      });
    } else {
      // Non-streaming response with tool calling
      const completion = await client.chat.completions.create({
        model,
        messages: body.messages,
        max_tokens: tokensOutCap,
        temperature: body.temperature ?? 0.7,
        tools: toolRegistry.getSchemas() as any,
        response_format: body.response_format,
        stream: false
      });

      let finalMessages = body.messages;
      let finalCompletion = completion;
      let totalTokensIn = completion.usage?.prompt_tokens || 0;
      let totalTokensOut = completion.usage?.completion_tokens || 0;
      const initialToolCalls = completion.choices[0].message.tool_calls ?? [];
      const toolInvocations: Array<{
        id: string;
        name: string;
        status: 'success' | 'error';
        arguments: any;
        result?: any;
        error?: string;
        dryRun: boolean;
      }> = [];

      if (initialToolCalls.length > 0) {
        finalMessages = [...body.messages, completion.choices[0].message];

        for (const toolCall of initialToolCalls) {
          const toolName = (toolCall as any).function?.name ?? 'unknown_tool';
          const rawArgs = (toolCall as any).function?.arguments ?? '{}';
          let parsedArgs: any = rawArgs;
          try {
            parsedArgs = typeof rawArgs === 'string' ? JSON.parse(rawArgs || '{}') : rawArgs;
          } catch {
            // Leave parsedArgs as string when JSON parse fails
          }

          try {
            const result = await toolRegistry.execute(toolName, parsedArgs, dryRun);
            toolInvocations.push({
              id: toolCall.id,
              name: toolName,
              status: 'success',
              arguments: parsedArgs,
              result,
              dryRun,
            });
            finalMessages.push({
              role: 'tool',
              content: typeof result === 'string' ? result : JSON.stringify(result),
              tool_call_id: toolCall.id,
            });
          } catch (error: any) {
            const message = error?.message ?? 'Tool execution failed';
            toolInvocations.push({
              id: toolCall.id,
              name: toolName,
              status: 'error',
              arguments: parsedArgs,
              error: message,
              dryRun,
            });
            finalMessages.push({
              role: 'tool',
              content: `Error: ${message}`,
              tool_call_id: toolCall.id,
            });
          }
        }

        finalCompletion = await client.chat.completions.create({
          model,
          messages: finalMessages,
          max_tokens: tokensOutCap,
          temperature: body.temperature ?? 0.7,
          response_format: body.response_format,
          stream: false
        });

        totalTokensIn += finalCompletion.usage?.prompt_tokens || 0;
        totalTokensOut += finalCompletion.usage?.completion_tokens || 0;
      }

      const actualCredits = estimateCredits(model, totalTokensIn || tokensIn, totalTokensOut);

      await supabase.from('ai_usage').insert({
        user_id: session.user.id,
        model,
        tokens_in: totalTokensIn || 0,
        tokens_out: totalTokensOut || 0,
        cost_usd: actualCredits / 1000,
        credits: actualCredits
      });

      if (BILLING_ENABLED) {
        await finalizeDebit(session.user.id, actualCredits);
      }

      return Response.json({
        completion: finalCompletion,
        usage: {
          prompt_tokens: totalTokensIn || 0,
          completion_tokens: totalTokensOut || 0,
          credits: actualCredits,
          cost_usd: actualCredits / 1000,
        },
        initialToolCalls,
        toolInvocations,
        dryRun,
        conversation: finalMessages,
      });
    }
    
  } catch (error: any) {
    console.error('AI error:', error);
    return new Response(error.message, { status: 500 });
  }
}
