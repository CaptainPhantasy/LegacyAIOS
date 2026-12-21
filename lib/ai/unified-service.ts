/**
 * Last debugged: 2025-09-30
 * Agent: AI-Service-Debugger
 * Fixed: Converted error class imports from 'import type' to regular imports
 */

/**
 * Unified AI Service Layer
 *
 * A comprehensive, reusable AI service layer for LegacyAI OS.
 * Provides a consistent interface for all AI operations across all apps.
 *
 * Features:
 * - Multi-provider support (OpenAI, Anthropic, OpenRouter)
 * - Automatic provider fallback on failure
 * - Streaming support for all methods
 * - Token tracking and cost estimation
 * - Error handling with automatic retries
 * - Full TypeScript type safety
 * - Integration with existing credit system
 *
 * Usage:
 *
 * ```typescript
 * // Client-side usage
 * const service = new UnifiedAIService({ userId: 'user-123' });
 *
 * // Chat with AI
 * const response = await service.chat([
 *   { role: 'user', content: 'Hello!' }
 * ]);
 *
 * // Analyze content
 * const tags = await service.analyze('Some text to analyze', 'tags');
 *
 * // Generate content
 * const summary = await service.generate('summary', {
 *   context: 'Long article text...'
 * });
 *
 * // Transform content
 * const simplified = await service.transform('Complex text', 'simplify');
 *
 * // Streaming
 * await service.stream(
 *   [{ role: 'user', content: 'Tell me a story' }],
 *   {
 *     onChunk: (chunk) => console.log(chunk),
 *     onComplete: (response) => console.log('Done!', response)
 *   }
 * );
 * ```
 */

import OpenAI from 'openai';
import { providerRegistry } from './providers';
import { estimateCredits, estimateCost } from './costs';
import {
  ValidationError,
  RateLimitError,
  ProviderError,
  InsufficientCreditsError,
} from './types';
import type {
  AIMessage,
  AIResponse,
  AIProvider,
  BaseAIOptions,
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
  ServiceConfig,
  ProviderConfig,
  SentimentAnalysis,
  TagAnalysis,
  SummaryAnalysis,
  CategoryAnalysis,
  EntityAnalysis,
  IntentAnalysis,
  LanguageAnalysis,
  AIServiceError,
  TokenUsage,
} from './types';

/**
 * Default configuration values
 */
const DEFAULT_CONFIG: Required<ServiceConfig> = {
  defaultModel: 'anthropic/claude-3.5-sonnet',
  defaultTemperature: 0.7,
  defaultMaxTokens: 2000,
  enableRetries: true,
  maxRetries: 3,
  retryDelay: 1000,
  enableFallback: true,
  fallbackModel: 'openai/gpt-4o-mini',
  enableCostTracking: true,
  enableUsageLogging: true,
};

/**
 * Unified AI Service
 *
 * Main service class providing all AI operations.
 */
export class UnifiedAIService {
  private config: Required<ServiceConfig>;
  private providerConfig?: ProviderConfig;
  private userId?: string;

  constructor(config?: Partial<ServiceConfig> & { userId?: string; providerConfig?: ProviderConfig }) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.userId = config?.userId;
    this.providerConfig = config?.providerConfig;
  }

  /**
   * Chat with AI using multi-turn conversation
   *
   * @param messages - Array of conversation messages
   * @param options - Chat options
   * @returns AI response with content and metadata
   *
   * @example
   * ```typescript
   * const response = await service.chat([
   *   { role: 'system', content: 'You are a helpful assistant.' },
   *   { role: 'user', content: 'What is the capital of France?' }
   * ], { model: 'openai/gpt-4o' });
   *
   * console.log(response.content); // "The capital of France is Paris."
   * ```
   */
  async chat(messages: AIMessage[], options?: ChatOptions): Promise<AIResponse> {
    const mergedOptions = this.mergeOptions(options);

    // Validate messages
    if (!messages || messages.length === 0) {
      throw new ValidationError('Messages array cannot be empty');
    }

    // Add system prompt if provided
    const messagesWithSystem = options?.systemPrompt
      ? [{ role: 'system' as const, content: options.systemPrompt }, ...messages]
      : messages;

    // Make API call
    return this.makeRequest(
      mergedOptions.model!,
      messagesWithSystem,
      mergedOptions,
      options?.userId || this.userId
    );
  }

  /**
   * Single prompt completion
   *
   * @param prompt - The prompt to complete
   * @param options - Completion options
   * @returns AI response with content and metadata
   *
   * @example
   * ```typescript
   * const response = await service.complete(
   *   'Write a haiku about coding',
   *   { temperature: 0.9 }
   * );
   * ```
   */
  async complete(prompt: string, options?: CompleteOptions): Promise<AIResponse> {
    if (!prompt || prompt.trim().length === 0) {
      throw new ValidationError('Prompt cannot be empty');
    }

    return this.chat(
      [{ role: 'user', content: prompt }],
      { ...options, systemPrompt: undefined }
    );
  }

  /**
   * Analyze content (sentiment, tags, summary, etc.)
   *
   * @param content - Content to analyze
   * @param type - Type of analysis to perform
   * @param options - Analysis options
   * @returns Analysis result
   *
   * @example
   * ```typescript
   * // Generate tags
   * const tags = await service.analyze('Article about AI', 'tags', { count: 5 });
   *
   * // Analyze sentiment
   * const sentiment = await service.analyze('I love this!', 'sentiment');
   * ```
   */
  async analyze(
    content: string,
    type: AnalysisType,
    options?: AnalyzeOptions
  ): Promise<AnalysisResult> {
    if (!content || content.trim().length === 0) {
      throw new ValidationError('Content cannot be empty');
    }

    const mergedOptions = this.mergeOptions(options);
    const prompt = this.buildAnalysisPrompt(content, type, options);
    const systemPrompt = this.getAnalysisSystemPrompt(type);

    const response = await this.chat(
      [{ role: 'user', content: prompt }],
      {
        ...mergedOptions,
        systemPrompt,
        responseFormat: 'json_object',
        model: mergedOptions.model || 'openai/gpt-4o-mini', // Use faster model for analysis
        maxTokens: 500,
      }
    );

    return this.parseAnalysisResult(response.content, type);
  }

  /**
   * Generate content (summaries, descriptions, tags, etc.)
   *
   * @param type - Type of content to generate
   * @param options - Generation options
   * @returns Generated content
   *
   * @example
   * ```typescript
   * // Generate summary
   * const summary = await service.generate('summary', {
   *   context: 'Long article text...',
   *   length: 'short'
   * });
   *
   * // Generate title
   * const title = await service.generate('title', {
   *   context: 'Article content...'
   * });
   * ```
   */
  async generate(type: GenerationType, options?: GenerateOptions): Promise<string> {
    const mergedOptions = this.mergeOptions(options);
    const prompt = this.buildGenerationPrompt(type, options);
    const systemPrompt = this.getGenerationSystemPrompt(type);

    const response = await this.chat(
      [{ role: 'user', content: prompt }],
      {
        ...mergedOptions,
        systemPrompt,
        maxTokens: this.getGenerationMaxTokens(type, options?.length),
      }
    );

    return response.content;
  }

  /**
   * Transform content (rewrite, expand, condense, translate, etc.)
   *
   * @param input - Content to transform
   * @param transformation - Type of transformation
   * @param options - Transformation options
   * @returns Transformed content
   *
   * @example
   * ```typescript
   * // Simplify text
   * const simple = await service.transform('Complex text', 'simplify');
   *
   * // Translate
   * const french = await service.transform('Hello world', 'translate', {
   *   targetLanguage: 'French'
   * });
   *
   * // Expand
   * const detailed = await service.transform('Brief text', 'expand');
   * ```
   */
  async transform(
    input: string,
    transformation: TransformationType,
    options?: TransformOptions
  ): Promise<string> {
    if (!input || input.trim().length === 0) {
      throw new ValidationError('Input cannot be empty');
    }

    const mergedOptions = this.mergeOptions(options);
    const prompt = this.buildTransformationPrompt(input, transformation, options);
    const systemPrompt = this.getTransformationSystemPrompt(transformation);

    const response = await this.chat(
      [{ role: 'user', content: prompt }],
      {
        ...mergedOptions,
        systemPrompt,
        maxTokens: options?.targetLength || mergedOptions.maxTokens,
      }
    );

    return response.content;
  }

  /**
   * Stream AI responses with callbacks
   *
   * @param messages - Array of conversation messages
   * @param options - Streaming options with callbacks
   *
   * @example
   * ```typescript
   * await service.stream(
   *   [{ role: 'user', content: 'Tell me a story' }],
   *   {
   *     onChunk: (chunk) => process.stdout.write(chunk),
   *     onComplete: (response) => console.log('\nDone!', response.usage),
   *     onError: (error) => console.error('Error:', error)
   *   }
   * );
   * ```
   */
  async stream(messages: AIMessage[], options: StreamOptions): Promise<void> {
    const mergedOptions = this.mergeOptions(options);

    try {
      // Get provider and client
      const { client, actualModel } = await this.getClient(mergedOptions.model!);

      // Check credits if enabled
      if (this.config.enableCostTracking && (options.userId || this.userId)) {
        await this.checkCredits(actualModel, messages, mergedOptions, options.userId || this.userId);
      }

      // Start streaming
      const completion = await client.chat.completions.create({
        model: actualModel,
        messages: messages as any,
        max_tokens: mergedOptions.maxTokens,
        temperature: mergedOptions.temperature,
        stream: true,
      });

      let fullContent = '';
      let usage: TokenUsage | undefined;

      for await (const chunk of completion) {
        const delta = chunk.choices?.[0]?.delta;
        if (delta?.content) {
          fullContent += delta.content;
          options.onChunk(delta.content);
        }

        // Capture usage if available
        if ((chunk as any).usage) {
          usage = (chunk as any).usage;
        }
      }

      // Calculate cost
      const cost = usage
        ? {
            credits: estimateCredits(
              actualModel,
              usage.prompt_tokens,
              usage.completion_tokens
            ),
            cost_usd: estimateCost(actualModel, usage),
          }
        : undefined;

      // Debit credits if enabled
      if (
        this.config.enableCostTracking &&
        cost &&
        (options.userId || this.userId)
      ) {
        await this.debitCredits(options.userId || this.userId!, cost.credits);
      }

      // Log usage if enabled
      if (this.config.enableUsageLogging && usage && (options.userId || this.userId)) {
        await this.logUsage(
          options.userId || this.userId!,
          actualModel,
          usage.prompt_tokens,
          usage.completion_tokens,
          cost?.credits || 0
        );
      }

      // Call completion callback
      if (options.onComplete) {
        options.onComplete({
          content: fullContent,
          model: actualModel,
          usage,
          cost,
          finishReason: 'stop',
        });
      }
    } catch (error) {
      if (options.onError) {
        options.onError(error as Error);
      } else {
        throw error;
      }
    }
  }

  /**
   * Private helper: Make API request with retry logic
   */
  private async makeRequest(
    model: string,
    messages: AIMessage[],
    options: BaseAIOptions,
    userId?: string,
    attempt = 1
  ): Promise<AIResponse> {
    try {
      // Get provider and client
      const { client, actualModel } = await this.getClient(model);

      // Check credits if enabled
      if (this.config.enableCostTracking && userId) {
        await this.checkCredits(actualModel, messages, options, userId);
      }

      // Build request options
      const requestOptions: any = {
        model: actualModel,
        messages: messages as any,
        max_tokens: options.maxTokens,
        temperature: options.temperature,
        stream: false,
      };

      // Add response format if specified
      if ((options as ChatOptions).responseFormat) {
        const format = (options as ChatOptions).responseFormat;
        if (format === 'json_object') {
          requestOptions.response_format = { type: 'json_object' };
        } else if (format === 'json_schema' && (options as ChatOptions).jsonSchema) {
          requestOptions.response_format = {
            type: 'json_schema',
            json_schema: {
              name: 'response_schema',
              schema: (options as ChatOptions).jsonSchema,
            },
          };
        }
      }

      // Make request
      const completion = await client.chat.completions.create(requestOptions);

      const choice = completion.choices[0];
      const usage = completion.usage;

      // Calculate cost
      const cost = usage
        ? {
            credits: estimateCredits(
              actualModel,
              usage.prompt_tokens,
              usage.completion_tokens
            ),
            cost_usd: estimateCost(actualModel, usage),
          }
        : undefined;

      // Debit credits if enabled
      if (this.config.enableCostTracking && cost && userId) {
        await this.debitCredits(userId, cost.credits);
      }

      // Log usage if enabled
      if (this.config.enableUsageLogging && usage && userId) {
        await this.logUsage(
          userId,
          actualModel,
          usage.prompt_tokens,
          usage.completion_tokens,
          cost?.credits || 0
        );
      }

      return {
        content: choice.message.content || '',
        model: actualModel,
        usage,
        cost,
        finishReason: choice.finish_reason as any,
        toolCalls: choice.message.tool_calls as any,
      };
    } catch (error: any) {
      // Handle rate limit errors
      if (error.status === 429) {
        const retryAfter = parseInt(error.headers?.['retry-after'] || '60', 10);
        throw new RateLimitError(this.getProviderFromModel(model), retryAfter);
      }

      // Retry logic
      if (
        this.config.enableRetries &&
        attempt < this.config.maxRetries &&
        this.shouldRetry(error)
      ) {
        await this.delay(this.config.retryDelay * attempt);
        return this.makeRequest(model, messages, options, userId, attempt + 1);
      }

      // Fallback to different model if enabled
      if (
        this.config.enableFallback &&
        attempt === 1 &&
        this.config.fallbackModel &&
        this.config.fallbackModel !== model
      ) {
        console.warn(`Primary model ${model} failed, falling back to ${this.config.fallbackModel}`);
        return this.makeRequest(
          this.config.fallbackModel,
          messages,
          options,
          userId,
          attempt
        );
      }

      throw new ProviderError(
        this.getProviderFromModel(model),
        error.message || 'AI request failed',
        error
      );
    }
  }

  /**
   * Private helper: Get OpenAI client for model
   */
  private async getClient(model: string): Promise<{ client: OpenAI; actualModel: string }> {
    // If provider config is provided, use it
    if (this.providerConfig) {
      const adapter = providerRegistry.getAdapterForModel(model);
      if (!adapter) {
        throw new ValidationError(`No provider available for model: ${model}`);
      }

      if (adapter.name === 'anthropic' && this.providerConfig.anthropicKey) {
        return {
          client: adapter.createClient({ apiKey: this.providerConfig.anthropicKey }),
          actualModel: model,
        };
      } else if (adapter.name === 'openrouter' && this.providerConfig.openrouterKey) {
        return {
          client: adapter.createClient({
            apiKey: this.providerConfig.openrouterKey,
            baseURL: this.providerConfig.baseURL || 'https://openrouter.ai/api/v1',
          }),
          actualModel: model,
        };
      } else if (this.providerConfig.openaiKey) {
        // Fallback to OpenAI
        return {
          client: new OpenAI({ apiKey: this.providerConfig.openaiKey }),
          // A model chosen for another provider ("anthropic/claude-3.5-sonnet")
          // is not an OpenAI model: renaming its prefix produced a name OpenAI
          // rejects. Fall back to the configured OpenAI model instead.
          actualModel: this.openAiFallbackModel(model),
        };
      }

      throw new ValidationError('No API keys configured for selected model');
    }

    // Otherwise, fetch from user config (client-side only)
    if (typeof window !== 'undefined') {
      const config = await this.fetchProviderConfig();
      const adapter = providerRegistry.getAdapterForModel(model);
      if (!adapter) {
        throw new ValidationError(`No provider available for model: ${model}`);
      }

      if (adapter.name === 'anthropic' && config.anthropicKey) {
        return {
          client: adapter.createClient({ apiKey: config.anthropicKey }),
          actualModel: model,
        };
      } else if (adapter.name === 'openrouter' && config.openrouterKey) {
        return {
          client: adapter.createClient({
            apiKey: config.openrouterKey,
            baseURL: config.baseURL || 'https://openrouter.ai/api/v1',
          }),
          actualModel: model,
        };
      }

      throw new ValidationError('No API keys configured. Please set up your API keys in Settings.');
    }

    throw new ValidationError('Cannot determine provider configuration');
  }

  /**
   * The model to send to OpenAI when the requested model belongs to another
   * provider: an OpenAI model is used as-is (prefix kept), anything else maps
   * to the configured fallback model.
   */
  private openAiFallbackModel(requested: string): string {
    if (requested.startsWith('openai/')) return requested;
    return this.config.fallbackModel;
  }

  /**
   * Private helper: Fetch provider config from API
   */
  private async fetchProviderConfig(): Promise<ProviderConfig> {
    try {
      const response = await fetch('/api/config');
      if (!response.ok) {
        throw new Error('Failed to fetch provider config');
      }
      const data = await response.json();
      return {
        openrouterKey: data.openrouterKey,
        anthropicKey: data.anthropicKey,
        openaiKey: data.openaiKey,
        baseURL: data.baseURL,
      };
    } catch (error) {
      throw new ValidationError('Failed to fetch API configuration. Please check Settings.');
    }
  }

  /**
   * Private helper: Check if user has sufficient credits
   */
  private async checkCredits(
    model: string,
    messages: AIMessage[],
    options: BaseAIOptions,
    userId?: string
  ): Promise<void> {
    if (!userId) return;

    const tokensIn = messages.reduce(
      (sum, m) => sum + (m.content?.length || 0) / 4,
      0
    );
    const estimated = estimateCredits(
      model,
      tokensIn,
      options.maxTokens || this.config.defaultMaxTokens
    );

    // Call API to check credits
    const response = await fetch('/api/billing/check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, credits: estimated }),
    });

    if (!response.ok) {
      const data = await response.json();
      throw new InsufficientCreditsError(estimated, data.balance || 0);
    }
  }

  /**
   * Private helper: Debit credits from user account
   */
  private async debitCredits(userId: string, credits: number): Promise<void> {
    await fetch('/api/billing/debit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, credits }),
    });
  }

  /**
   * Private helper: Log usage to database
   */
  private async logUsage(
    userId: string,
    model: string,
    promptTokens: number,
    completionTokens: number,
    credits: number
  ): Promise<void> {
    // This would typically call an API endpoint
    // For now, we'll skip implementation as it's already handled in the API route
  }

  /**
   * Private helper: Merge options with defaults
   */
  private mergeOptions<T extends BaseAIOptions>(options?: T): Required<BaseAIOptions> & T {
    return {
      model: options?.model || this.config.defaultModel,
      temperature: options?.temperature ?? this.config.defaultTemperature,
      maxTokens: options?.maxTokens ?? this.config.defaultMaxTokens,
      userId: options?.userId || this.userId,
      dryRun: options?.dryRun ?? false,
      stream: options?.stream ?? false,
      providerConfig: options?.providerConfig || this.providerConfig,
      ...options,
    } as any;
  }

  /**
   * Private helper: Build analysis prompt
   */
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
        throw new ValidationError(`Unknown analysis type: ${type}`);
    }
  }

  /**
   * Private helper: Get system prompt for analysis
   */
  private getAnalysisSystemPrompt(type: AnalysisType): string {
    return `You are an expert at ${type} analysis. Always respond with valid JSON. Be accurate and concise.`;
  }

  /**
   * Private helper: Parse analysis result
   */
  private parseAnalysisResult(content: string, type: AnalysisType): AnalysisResult {
    try {
      const parsed = JSON.parse(content);
      return parsed as AnalysisResult;
    } catch (error) {
      throw new ValidationError(`Failed to parse ${type} analysis result: ${content}`);
    }
  }

  /**
   * Private helper: Build generation prompt
   */
  private buildGenerationPrompt(type: GenerationType, options?: GenerateOptions): string {
    const context = options?.context || '';
    const length = options?.length || 'medium';
    const tone = options?.tone || 'professional';

    const lengthMap = {
      short: '50-100 words',
      medium: '150-300 words',
      long: '400-600 words',
    };

    const lengthText = typeof length === 'number' ? `${length} words` : lengthMap[length];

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
        throw new ValidationError(`Unknown generation type: ${type}`);
    }
  }

  /**
   * Private helper: Get system prompt for generation
   */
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

  /**
   * Private helper: Get max tokens for generation
   */
  private getGenerationMaxTokens(type: GenerationType, length?: 'short' | 'medium' | 'long' | number): number {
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

  /**
   * Private helper: Build transformation prompt
   */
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
        throw new ValidationError(`Unknown transformation type: ${transformation}`);
    }
  }

  /**
   * Private helper: Get system prompt for transformation
   */
  private getTransformationSystemPrompt(transformation: TransformationType): string {
    return `You are an expert at text transformation. Perform the requested ${transformation} operation accurately.`;
  }

  /**
   * Private helper: Get provider from model name
   */
  private getProviderFromModel(model: string): AIProvider {
    if (model.startsWith('anthropic/')) return 'anthropic';
    if (model.startsWith('openai/')) return 'openai';
    return 'openrouter';
  }

  /**
   * Private helper: Check if error should trigger retry
   */
  private shouldRetry(error: any): boolean {
    // Retry on network errors, timeouts, 5xx errors
    if (error.code === 'ECONNRESET' || error.code === 'ETIMEDOUT') return true;
    if (error.status >= 500 && error.status < 600) return true;
    return false;
  }

  /**
   * Private helper: Delay for retry
   */
  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

/**
 * Export a singleton instance for convenience
 */
export const aiService = new UnifiedAIService();
