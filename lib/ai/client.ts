/**
 * Client-Side AI Service Helper
 *
 * Simplified wrapper for using the Unified AI Service from client components.
 * This helper calls the existing /api/ai/respond endpoint while providing
 * a cleaner, more type-safe interface.
 *
 * Last debugged: 2025-09-30
 * Agent: AI-Client-Debugger
 * Fixed: Added missing systemPrompt property to StreamOptions interface
 *
 * Usage:
 *
 * ```typescript
 * import { useAI } from '@/lib/ai/client';
 *
 * function MyComponent() {
 *   const ai = useAI();
 *
 *   const handleAnalyze = async () => {
 *     const tags = await ai.analyze('Some text', 'tags', { count: 5 });
 *     console.log(tags);
 *   };
 *
 *   const handleSummarize = async () => {
 *     const summary = await ai.transform(longText, 'condense');
 *     console.log(summary);
 *   };
 *
 *   return <div>...</div>;
 * }
 * ```
 */

import type {
  AIMessage,
  AIResponse,
  ChatOptions,
  CompleteOptions,
  AnalyzeOptions,
  GenerateOptions,
  TransformOptions,
  StreamOptions,
  AnalysisType,
  AnalysisResult,
  GenerationType,
  TransformationType,
} from './types';

/**
 * Client-side AI service helper
 */
export class AIClient {
  /**
   * Chat with AI using multi-turn conversation
   */
  async chat(messages: AIMessage[], options?: ChatOptions): Promise<AIResponse> {
    const systemMessages = options?.systemPrompt
      ? [{ role: 'system' as const, content: options.systemPrompt }]
      : [];

    const requestBody: any = {
      model: options?.model || 'anthropic/claude-3.5-sonnet',
      messages: [...systemMessages, ...messages],
      max_tokens: options?.maxTokens || 2000,
      temperature: options?.temperature ?? 0.7,
      stream: options?.stream ?? false,
      dry_run: options?.dryRun ?? false,
    };

    // Add response format if specified
    if (options?.responseFormat) {
      if (options.responseFormat === 'json_object') {
        requestBody.response_format = { type: 'json_object' };
      } else if (options.responseFormat === 'json_schema' && options.jsonSchema) {
        requestBody.response_format = {
          type: 'json_schema',
          json_schema: {
            name: 'response_schema',
            schema: options.jsonSchema,
          },
        };
      }
    }

    const response = await fetch('/api/ai/respond', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(errorText || 'AI request failed');
    }

    const data = await response.json();
    const completionMessage = data?.completion?.choices?.[0]?.message;
    const usage = data?.usage;

    return {
      content: completionMessage?.content || '',
      model: requestBody.model,
      usage: usage
        ? {
            prompt_tokens: usage.prompt_tokens || 0,
            completion_tokens: usage.completion_tokens || 0,
            total_tokens:
              (usage.prompt_tokens || 0) + (usage.completion_tokens || 0),
          }
        : undefined,
      cost: usage
        ? {
            credits: usage.credits || 0,
            cost_usd: usage.cost_usd || 0,
          }
        : undefined,
      finishReason: completionMessage?.finish_reason,
      toolCalls: completionMessage?.tool_calls,
    };
  }

  /**
   * Single prompt completion
   */
  async complete(prompt: string, options?: CompleteOptions): Promise<AIResponse> {
    return this.chat([{ role: 'user', content: prompt }], options);
  }

  /**
   * Analyze content (sentiment, tags, summary, etc.)
   */
  async analyze(
    content: string,
    type: AnalysisType,
    options?: AnalyzeOptions
  ): Promise<AnalysisResult> {
    const prompt = this.buildAnalysisPrompt(content, type, options);
    const systemPrompt = this.getAnalysisSystemPrompt(type);

    const response = await this.chat([{ role: 'user', content: prompt }], {
      ...options,
      systemPrompt,
      responseFormat: 'json_object',
      model: options?.model || 'openai/gpt-4o-mini',
      maxTokens: 500,
    });

    try {
      return JSON.parse(response.content) as AnalysisResult;
    } catch (error) {
      throw new Error(`Failed to parse analysis result: ${response.content}`);
    }
  }

  /**
   * Generate content (summaries, descriptions, tags, etc.)
   */
  async generate(
    type: GenerationType,
    options?: GenerateOptions
  ): Promise<string> {
    const prompt = this.buildGenerationPrompt(type, options);
    const systemPrompt = this.getGenerationSystemPrompt(type);

    const response = await this.chat([{ role: 'user', content: prompt }], {
      ...options,
      systemPrompt,
      maxTokens: this.getGenerationMaxTokens(type, options?.length),
    });

    return response.content;
  }

  /**
   * Transform content (rewrite, expand, condense, translate, etc.)
   */
  async transform(
    input: string,
    transformation: TransformationType,
    options?: TransformOptions
  ): Promise<string> {
    const prompt = this.buildTransformationPrompt(input, transformation, options);
    const systemPrompt = this.getTransformationSystemPrompt(transformation);

    const response = await this.chat([{ role: 'user', content: prompt }], {
      ...options,
      systemPrompt,
      maxTokens: options?.targetLength || options?.maxTokens || 2000,
    });

    return response.content;
  }

  /**
   * Stream AI responses with callbacks
   */
  async stream(messages: AIMessage[], options: StreamOptions): Promise<void> {
    const systemMessages = options?.systemPrompt
      ? [{ role: 'system' as const, content: options.systemPrompt }]
      : [];

    const requestBody = {
      model: options.model || 'anthropic/claude-3.5-sonnet',
      messages: [...systemMessages, ...messages],
      max_tokens: options.maxTokens || 2000,
      temperature: options.temperature ?? 0.7,
      stream: true,
      dry_run: options.dryRun ?? false,
    };

    const response = await fetch('/api/ai/respond', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok || !response.body) {
      const errorText = await response.text();
      if (options.onError) {
        options.onError(new Error(errorText || 'Streaming request failed'));
      }
      return;
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let fullContent = '';

    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const dataStr = line.slice(6);
          if (dataStr === '[DONE]') continue;

          try {
            const chunk = JSON.parse(dataStr);
            const delta = chunk.choices?.[0]?.delta;
            if (delta?.content) {
              fullContent += delta.content;
              options.onChunk(delta.content);
            }
          } catch (error) {
            console.error('Error parsing stream chunk:', error);
          }
        }
      }

      if (options.onComplete) {
        options.onComplete({
          content: fullContent,
          model: requestBody.model,
          finishReason: 'stop',
        });
      }
    } catch (error) {
      if (options.onError) {
        options.onError(error as Error);
      }
    }
  }

  // Private helper methods

  private buildAnalysisPrompt(
    content: string,
    type: AnalysisType,
    options?: AnalyzeOptions
  ): string {
    switch (type) {
      case 'sentiment':
        return `Analyze the sentiment of the following text. Respond with JSON: {"sentiment": "positive|negative|neutral", "confidence": 0.0-1.0, "explanation": "brief explanation"}\n\nText: ${content}`;

      case 'tags':
        const count = options?.count || 5;
        return `Generate ${count} relevant tags/keywords for the following content. Respond with JSON: {"tags": ["tag1", "tag2", ...]}\n\nContent: ${content}`;

      case 'summary':
        const maxLength = options?.maxLength || 200;
        return `Summarize the following content in ${maxLength} words or less. Respond with JSON: {"summary": "summary text", "keyPoints": ["point1", "point2", ...]}\n\nContent: ${content}`;

      case 'categorize':
        const categories = options?.categories || [];
        return `Categorize the following content${categories.length > 0 ? ` into one of these categories: ${categories.join(', ')}` : ''}. Respond with JSON: {"category": "category name", "confidence": 0.0-1.0}\n\nContent: ${content}`;

      case 'entities':
        return `Extract named entities from the following text. Respond with JSON: {"entities": [{"text": "entity", "type": "PERSON|ORG|LOCATION|etc", "confidence": 0.0-1.0}, ...]}\n\nText: ${content}`;

      case 'intent':
        return `Detect the user intent from the following text. Respond with JSON: {"intent": "intent name", "confidence": 0.0-1.0, "parameters": {...}}\n\nText: ${content}`;

      case 'language':
        return `Detect the language of the following text. Respond with JSON: {"language": "language name or code", "confidence": 0.0-1.0}\n\nText: ${content}`;

      default:
        throw new Error(`Unknown analysis type: ${type}`);
    }
  }

  private getAnalysisSystemPrompt(type: AnalysisType): string {
    return `You are an expert at ${type} analysis. Always respond with valid JSON. Be accurate and concise.`;
  }

  private buildGenerationPrompt(
    type: GenerationType,
    options?: GenerateOptions
  ): string {
    const context = options?.context || '';
    const length = options?.length || 'medium';
    const tone = options?.tone || 'professional';

    const lengthMap = {
      short: '50-100 words',
      medium: '150-300 words',
      long: '400-600 words',
    };

    const lengthText =
      typeof length === 'number' ? `${length} words` : lengthMap[length];

    switch (type) {
      case 'summary':
        return `Generate a ${lengthText} summary with a ${tone} tone.\n\nContext:\n${context}`;

      case 'description':
        return `Generate a ${lengthText} description with a ${tone} tone.\n\nContext:\n${context}`;

      case 'title':
        return `Generate a compelling title (5-10 words) with a ${tone} tone.\n\nContext:\n${context}`;

      case 'tags':
        return `Generate 5-10 relevant tags.\n\nContext:\n${context}`;

      case 'outline':
        return `Generate a detailed outline with a ${tone} tone.\n\nContext:\n${context}`;

      case 'content':
        return `Generate ${lengthText} of content with a ${tone} tone.\n\nBrief:\n${context}`;

      case 'code':
        return `Generate code based on the following specification:\n\n${context}`;

      case 'test':
        return `Generate comprehensive tests for the following code:\n\n${context}`;

      default:
        throw new Error(`Unknown generation type: ${type}`);
    }
  }

  private getGenerationSystemPrompt(type: GenerationType): string {
    switch (type) {
      case 'code':
        return 'You are an expert programmer. Generate clean, well-documented code with best practices.';
      case 'test':
        return 'You are an expert at writing comprehensive tests. Generate thorough test cases covering edge cases.';
      default:
        return 'You are an expert content generator. Create high-quality, relevant content.';
    }
  }

  private getGenerationMaxTokens(
    type: GenerationType,
    length?: 'short' | 'medium' | 'long' | number
  ): number {
    if (typeof length === 'number') return length;

    const lengthMap = {
      short: 300,
      medium: 800,
      long: 2000,
    };

    if (type === 'title' || type === 'tags') return 100;
    if (type === 'code' || type === 'test') return 2000;

    return lengthMap[length || 'medium'];
  }

  private buildTransformationPrompt(
    input: string,
    transformation: TransformationType,
    options?: TransformOptions
  ): string {
    switch (transformation) {
      case 'rewrite':
        return `Rewrite the following text in different words while preserving the meaning:\n\n${input}`;

      case 'expand':
        return `Expand the following text to make it more detailed and comprehensive:\n\n${input}`;

      case 'condense':
        return `Condense the following text to make it shorter and more concise:\n\n${input}`;

      case 'simplify':
        return `Simplify the following text to make it easier to understand:\n\n${input}`;

      case 'formalize':
        return `Rewrite the following text in a more formal tone:\n\n${input}`;

      case 'casualize':
        return `Rewrite the following text in a more casual, friendly tone:\n\n${input}`;

      case 'translate':
        const lang = options?.targetLanguage || 'Spanish';
        return `Translate the following text to ${lang}:\n\n${input}`;

      case 'fix-grammar':
        return `Fix all grammar and spelling errors in the following text:\n\n${input}`;

      case 'fix-spelling':
        return `Fix only spelling errors (keep grammar as-is) in the following text:\n\n${input}`;

      default:
        throw new Error(`Unknown transformation type: ${transformation}`);
    }
  }

  private getTransformationSystemPrompt(
    transformation: TransformationType
  ): string {
    return `You are an expert at text transformation. Perform the requested ${transformation} operation accurately.`;
  }
}

/**
 * Hook for using AI client in React components
 */
export function useAI(): AIClient {
  // In the future, this could include context like user ID, preferences, etc.
  return new AIClient();
}

/**
 * Singleton instance for non-React usage
 */
export const aiClient = new AIClient();
