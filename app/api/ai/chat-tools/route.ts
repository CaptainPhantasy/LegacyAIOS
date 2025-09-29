import { NextRequest } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import toolRegistry from '@/lib/tools/tool-registry';

export const runtime = 'edge';

export async function POST(req: NextRequest) {
  try {
    // Get API config from header
    const apiConfigHeader = req.headers.get('X-API-Config');
    if (!apiConfigHeader) {
      return new Response('No API configuration provided', { status: 400 });
    }

    const apiConfig = JSON.parse(apiConfigHeader);
    const {
      messages,
      model = 'claude-3-5-sonnet-20241022',
      max_tokens = 4096,
      tools_enabled = true
    } = await req.json();

    // Use Anthropic directly if key is available
    if (apiConfig.anthropic_api_key) {
      const anthropic = new Anthropic({
        apiKey: apiConfig.anthropic_api_key
      });

      // Get available tools if enabled
      const tools = tools_enabled ? toolRegistry.getToolsForClaude() : undefined;

      // Make API call with tools
      const response = await anthropic.messages.create({
        model,
        max_tokens,
        messages: messages.filter((m: any) => m.role !== 'system'),
        system: messages.find((m: any) => m.role === 'system')?.content,
        tools
      });

      // Process tool calls if any
      let finalContent = '';
      const toolCalls = [];

      for (const content of response.content) {
        if (content.type === 'text') {
          finalContent += content.text;
        } else if (content.type === 'tool_use') {
          // Execute the tool
          try {
            const result = await toolRegistry.execute(content.name, content.input);
            toolCalls.push({
              tool: content.name,
              input: content.input,
              result,
              id: content.id
            });
          } catch (error: any) {
            toolCalls.push({
              tool: content.name,
              input: content.input,
              error: error.message,
              id: content.id
            });
          }
        }
      }

      // If there were tool calls, make a follow-up request with results
      if (toolCalls.length > 0) {
        const toolResultMessages = [
          ...messages,
          {
            role: 'assistant',
            content: response.content
          },
          {
            role: 'user',
            content: toolCalls.map(tc => ({
              type: 'tool_result',
              tool_use_id: tc.id,
              content: JSON.stringify(tc.result || { error: tc.error })
            }))
          }
        ];

        const followUp = await anthropic.messages.create({
          model,
          max_tokens,
          messages: toolResultMessages.filter((m: any) => m.role !== 'system'),
          system: messages.find((m: any) => m.role === 'system')?.content
        });

        finalContent = followUp.content
          .filter((c: any) => c.type === 'text')
          .map((c: any) => c.text)
          .join('');
      }

      return Response.json({
        content: finalContent,
        tool_calls: toolCalls,
        usage: response.usage
      });

    } else if (apiConfig.openrouter_api_key) {
      // OpenRouter with simulated tool support
      const tools = tools_enabled ? toolRegistry.getToolsForClaude() : [];

      // Transform tools to OpenAI format for OpenRouter
      const openaiTools = tools.map(tool => ({
        type: 'function',
        function: {
          name: tool.name,
          description: tool.description,
          parameters: tool.input_schema
        }
      }));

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
          tools: openaiTools.length > 0 ? openaiTools : undefined,
          tool_choice: openaiTools.length > 0 ? 'auto' : undefined
        }),
      });

      if (!response.ok) {
        const error = await response.text();
        console.error('OpenRouter error:', error);
        return new Response(`OpenRouter API error: ${error}`, { status: response.status });
      }

      const data = await response.json();

      // Process tool calls if any
      const toolCalls = [];
      if (data.choices[0].message.tool_calls) {
        for (const toolCall of data.choices[0].message.tool_calls) {
          try {
            const args = JSON.parse(toolCall.function.arguments);
            const result = await toolRegistry.execute(toolCall.function.name, args);
            toolCalls.push({
              tool: toolCall.function.name,
              input: args,
              result,
              id: toolCall.id
            });
          } catch (error: any) {
            toolCalls.push({
              tool: toolCall.function.name,
              input: toolCall.function.arguments,
              error: error.message,
              id: toolCall.id
            });
          }
        }

        // Make follow-up call with tool results
        if (toolCalls.length > 0) {
          const followUpMessages = [
            ...messages,
            data.choices[0].message,
            {
              role: 'function',
              name: toolCalls[0].tool,
              content: JSON.stringify(toolCalls[0].result || { error: toolCalls[0].error })
            }
          ];

          const followUpResponse = await fetch('https://openrouter.ai/api/v1/chat/completions', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${apiConfig.openrouter_api_key}`,
              'Content-Type': 'application/json',
              'HTTP-Referer': req.headers.get('referer') || 'http://localhost:3847',
              'X-Title': 'LegacyAI OS',
            },
            body: JSON.stringify({
              model: 'anthropic/claude-3.5-sonnet',
              messages: followUpMessages,
              max_tokens
            }),
          });

          if (followUpResponse.ok) {
            const followUpData = await followUpResponse.json();
            return Response.json({
              content: followUpData.choices[0].message.content,
              tool_calls: toolCalls,
              usage: followUpData.usage
            });
          }
        }
      }

      return Response.json({
        content: data.choices[0].message.content,
        tool_calls: toolCalls,
        usage: data.usage
      });

    } else if (apiConfig.openai_api_key) {
      // OpenAI with native tool support
      const tools = tools_enabled ? toolRegistry.getToolsForClaude() : [];

      const openaiTools = tools.map(tool => ({
        type: 'function',
        function: {
          name: tool.name,
          description: tool.description,
          parameters: tool.input_schema
        }
      }));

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
          tools: openaiTools.length > 0 ? openaiTools : undefined,
          tool_choice: openaiTools.length > 0 ? 'auto' : undefined
        }),
      });

      if (!response.ok) {
        const error = await response.text();
        console.error('OpenAI error:', error);
        return new Response(`OpenAI API error: ${error}`, { status: response.status });
      }

      const data = await response.json();

      // Process tool calls
      const toolCalls = [];
      if (data.choices[0].message.tool_calls) {
        for (const toolCall of data.choices[0].message.tool_calls) {
          try {
            const args = JSON.parse(toolCall.function.arguments);
            const result = await toolRegistry.execute(toolCall.function.name, args);
            toolCalls.push({
              tool: toolCall.function.name,
              input: args,
              result,
              id: toolCall.id
            });
          } catch (error: any) {
            toolCalls.push({
              tool: toolCall.function.name,
              input: toolCall.function.arguments,
              error: error.message,
              id: toolCall.id
            });
          }
        }
      }

      return Response.json({
        content: data.choices[0].message.content || 'Tool execution completed',
        tool_calls: toolCalls,
        usage: data.usage
      });

    } else {
      return new Response('No valid API key found in configuration', { status: 400 });
    }

  } catch (error: any) {
    console.error('Chat Tools API error:', error);
    return new Response(`Server error: ${error.message}`, { status: 500 });
  }
}