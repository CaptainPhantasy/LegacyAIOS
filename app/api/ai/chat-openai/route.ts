import { NextRequest } from 'next/server';
import toolRegistry from '@/lib/tools/tool-registry-simple';

export const runtime = 'edge';

export async function POST(req: NextRequest) {
  try {
    // Get API config from header
    const apiConfigHeader = req.headers.get('X-API-Config');
    if (!apiConfigHeader) {
      return new Response('No API configuration provided', { status: 400 });
    }

    const apiConfig = JSON.parse(apiConfigHeader);

    // For now, only use OpenAI
    if (!apiConfig.openai_api_key) {
      return new Response('OpenAI API key required for tool calling', { status: 400 });
    }

    const {
      messages,
      model = 'gpt-4-turbo-preview',
      max_tokens = 2000,
      tools_enabled = true
    } = await req.json();

    // Get tools for OpenAI if enabled
    const tools = tools_enabled ? toolRegistry.getToolsForOpenAI() : undefined;

    // Make initial API call
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiConfig.openai_api_key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages,
        max_tokens,
        tools,
        tool_choice: tools ? 'auto' : undefined
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      console.error('OpenAI error:', error);
      return new Response(`OpenAI API error: ${error}`, { status: response.status });
    }

    const data = await response.json();
    const assistantMessage = data.choices[0].message;

    // Process tool calls if any
    const toolCalls = [];
    let finalContent = assistantMessage.content;

    if (assistantMessage.tool_calls && assistantMessage.tool_calls.length > 0) {
      // Build the follow-up messages array
      const followUpMessages = [...messages];

      // Add the assistant's message with tool_calls (must include all fields)
      // Ensure each tool_call has the required 'type' field
      const formattedToolCalls = assistantMessage.tool_calls.map((tc: any) => ({
        ...tc,
        type: tc.type || 'function'
      }));

      followUpMessages.push({
        role: assistantMessage.role,
        content: assistantMessage.content,
        tool_calls: formattedToolCalls
      });

      // Execute each tool and add tool response messages
      for (const toolCall of assistantMessage.tool_calls) {
        try {
          const args = typeof toolCall.function.arguments === 'string'
            ? JSON.parse(toolCall.function.arguments)
            : toolCall.function.arguments;

          const result = await toolRegistry.execute(toolCall.function.name, args);

          toolCalls.push({
            tool: toolCall.function.name,
            input: args,
            result,
            id: toolCall.id
          });

          // Add tool response message
          followUpMessages.push({
            role: 'tool',
            tool_call_id: toolCall.id,
            content: JSON.stringify(result)
          });
        } catch (error: any) {
          console.error(`Tool execution error for ${toolCall.function.name}:`, error);

          toolCalls.push({
            tool: toolCall.function.name,
            input: toolCall.function.arguments,
            error: error.message,
            id: toolCall.id
          });

          followUpMessages.push({
            role: 'tool',
            tool_call_id: toolCall.id,
            content: JSON.stringify({ error: error.message })
          });
        }
      }

      // Make follow-up call with tool results
      const followUpResponse = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiConfig.openai_api_key}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          messages: followUpMessages,
          max_tokens
        }),
      });

      if (followUpResponse.ok) {
        const followUpData = await followUpResponse.json();
        finalContent = followUpData.choices[0].message.content;
      } else {
        const errorText = await followUpResponse.text();
        console.error('Follow-up call failed:', errorText);
        // Try to parse and show a better error message
        try {
          const errorJson = JSON.parse(errorText);
          if (errorJson.error?.message) {
            return new Response(`OpenAI API error: ${errorJson.error.message}`, { status: 500 });
          }
        } catch {
          // If parsing fails, return the raw error
        }
        return new Response(`OpenAI API error: ${errorText}`, { status: 500 });
      }
    }

    return Response.json({
      content: finalContent || 'I processed your request with the tools.',
      tool_calls: toolCalls,
      usage: data.usage
    });

  } catch (error: any) {
    console.error('Chat OpenAI API error:', error);
    return new Response(`Server error: ${error.message}`, { status: 500 });
  }
}