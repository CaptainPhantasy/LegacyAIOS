/**
 * Unified AI Service Types
 *
 * This file contains all TypeScript type definitions for the Unified AI Service Layer.
 * It provides type safety for all AI operations across LegacyAI OS applications.
 *
 * Last debugged: 2025-09-30
 * Agent: AI-Client-Debugger
 * Fixed: Added missing systemPrompt property to StreamOptions interface
 */

/**
 * Supported AI providers
 */
export type AIProvider = 'openai' | 'anthropic' | 'openrouter';

/**
 * Message role in a conversation
 */
export type MessageRole = 'system' | 'user' | 'assistant' | 'tool';

/**
 * Message in a conversation
 */
export interface AIMessage {
  role: MessageRole;
  content: string;
  name?: string;
  tool_call_id?: string;
  tool_calls?: ToolCall[];
}

/**
 * Tool call from AI
 */
export interface ToolCall {
  id: string;
  type: 'function';
  function: {
    name: string;
    arguments: string;
  };
}

/**
 * Token usage statistics
 */
export interface TokenUsage {
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
}

/**
 * Cost information
 */
export interface CostInfo {
  credits: number;
  cost_usd: number;
}

/**
 * AI response with metadata
 */
export interface AIResponse<T = string> {
  content: T;
  model: string;
  usage?: TokenUsage;
  cost?: CostInfo;
  finishReason?: 'stop' | 'length' | 'tool_calls' | 'content_filter';
  toolCalls?: ToolCall[];
}

/**
 * Streaming chunk callback
 */
export type StreamChunkCallback = (chunk: string) => void;

/**
 * Streaming completion callback
 */
export type StreamCompleteCallback = (response: AIResponse) => void;

/**
 * Streaming error callback
 */
export type StreamErrorCallback = (error: Error) => void;

/**
 * Base options for all AI operations
 */
export interface BaseAIOptions {
  /**
   * Model to use (e.g., 'anthropic/claude-3.5-sonnet', 'openai/gpt-4o')
   */
  model?: string;

  /**
   * Temperature for randomness (0-2, default: 0.7)
   */
  temperature?: number;

  /**
   * Maximum tokens to generate
   */
  maxTokens?: number;

  /**
   * User ID for cost tracking
   */
  userId?: string;

  /**
   * Dry run mode (preview without executing)
   */
  dryRun?: boolean;

  /**
   * Enable streaming responses
   */
  stream?: boolean;

  /**
   * Provider-specific configuration override
   */
  providerConfig?: {
    apiKey?: string;
    baseURL?: string;
  };
}

/**
 * Options for chat operations
 */
export interface ChatOptions extends BaseAIOptions {
  /**
   * System prompt for the conversation
   */
  systemPrompt?: string;

  /**
   * Response format type
   */
  responseFormat?: 'text' | 'json_object' | 'json_schema';

  /**
   * JSON schema for structured output (when responseFormat is 'json_schema')
   */
  jsonSchema?: Record<string, any>;

  /**
   * Enable tool calling
   */
  tools?: boolean;

  /**
   * Tool choice strategy
   */
  toolChoice?: 'auto' | 'none' | { type: 'function'; function: { name: string } };
}

/**
 * Options for completion operations
 */
export interface CompleteOptions extends BaseAIOptions {
  /**
   * Stop sequences to end generation
   */
  stopSequences?: string[];

  /**
   * Top P sampling (0-1)
   */
  topP?: number;

  /**
   * Frequency penalty (-2 to 2)
   */
  frequencyPenalty?: number;

  /**
   * Presence penalty (-2 to 2)
   */
  presencePenalty?: number;
}

/**
 * Analysis types
 */
export type AnalysisType =
  | 'sentiment'       // Analyze sentiment (positive/negative/neutral)
  | 'tags'            // Generate tags/keywords
  | 'summary'         // Summarize content
  | 'categorize'      // Categorize into predefined categories
  | 'entities'        // Extract named entities
  | 'intent'          // Detect user intent
  | 'language';       // Detect language

/**
 * Sentiment analysis result
 */
export interface SentimentAnalysis {
  sentiment: 'positive' | 'negative' | 'neutral';
  confidence: number;
  explanation?: string;
}

/**
 * Tag analysis result
 */
export interface TagAnalysis {
  tags: string[];
  confidence?: number;
}

/**
 * Summary analysis result
 */
export interface SummaryAnalysis {
  summary: string;
  keyPoints?: string[];
}

/**
 * Category analysis result
 */
export interface CategoryAnalysis {
  category: string;
  confidence: number;
  categories?: Array<{ name: string; confidence: number }>;
}

/**
 * Entity analysis result
 */
export interface EntityAnalysis {
  entities: Array<{
    text: string;
    type: string;
    confidence: number;
  }>;
}

/**
 * Intent analysis result
 */
export interface IntentAnalysis {
  intent: string;
  confidence: number;
  parameters?: Record<string, any>;
}

/**
 * Language detection result
 */
export interface LanguageAnalysis {
  language: string;
  confidence: number;
}

/**
 * Analysis result union type
 */
export type AnalysisResult =
  | SentimentAnalysis
  | TagAnalysis
  | SummaryAnalysis
  | CategoryAnalysis
  | EntityAnalysis
  | IntentAnalysis
  | LanguageAnalysis;

/**
 * Options for analysis operations
 */
export interface AnalyzeOptions extends BaseAIOptions {
  /**
   * Number of results to return (for tags, categories, etc.)
   */
  count?: number;

  /**
   * Categories for categorization
   */
  categories?: string[];

  /**
   * Maximum summary length
   */
  maxLength?: number;
}

/**
 * Generation types
 */
export type GenerationType =
  | 'summary'         // Generate a summary
  | 'description'     // Generate a description
  | 'title'           // Generate a title
  | 'tags'            // Generate tags
  | 'outline'         // Generate an outline
  | 'content'         // Generate content from outline/brief
  | 'code'            // Generate code
  | 'test';           // Generate tests

/**
 * Options for generation operations
 */
export interface GenerateOptions extends BaseAIOptions {
  /**
   * Context or input for generation
   */
  context?: string;

  /**
   * Target length or word count
   */
  length?: 'short' | 'medium' | 'long' | number;

  /**
   * Tone/style for generation
   */
  tone?: 'formal' | 'casual' | 'professional' | 'friendly' | 'technical';

  /**
   * Format for output
   */
  format?: 'markdown' | 'html' | 'plain' | 'json';
}

/**
 * Transformation types
 */
export type TransformationType =
  | 'rewrite'         // Rewrite in different words
  | 'expand'          // Make longer/more detailed
  | 'condense'        // Make shorter/more concise
  | 'simplify'        // Make simpler/easier to understand
  | 'formalize'       // Make more formal
  | 'casualize'       // Make more casual
  | 'translate'       // Translate to another language
  | 'fix-grammar'     // Fix grammar and spelling
  | 'fix-spelling';   // Fix spelling only

/**
 * Options for transformation operations
 */
export interface TransformOptions extends BaseAIOptions {
  /**
   * Target language (for translation)
   */
  targetLanguage?: string;

  /**
   * Target length (for expand/condense)
   */
  targetLength?: number;

  /**
   * Preserve formatting
   */
  preserveFormatting?: boolean;
}

/**
 * Streaming options
 */
export interface StreamOptions extends BaseAIOptions {
  /**
   * System prompt for the conversation
   */
  systemPrompt?: string;

  /**
   * Callback for each chunk
   */
  onChunk: StreamChunkCallback;

  /**
   * Callback when complete
   */
  onComplete?: StreamCompleteCallback;

  /**
   * Callback for errors
   */
  onError?: StreamErrorCallback;
}

/**
 * Provider configuration
 */
export interface ProviderConfig {
  openrouterKey?: string;
  anthropicKey?: string;
  openaiKey?: string;
  baseURL?: string;
}

/**
 * Service configuration
 */
export interface ServiceConfig {
  /**
   * Default model to use
   */
  defaultModel?: string;

  /**
   * Default temperature
   */
  defaultTemperature?: number;

  /**
   * Default max tokens
   */
  defaultMaxTokens?: number;

  /**
   * Enable automatic retries
   */
  enableRetries?: boolean;

  /**
   * Maximum retry attempts
   */
  maxRetries?: number;

  /**
   * Retry delay in milliseconds
   */
  retryDelay?: number;

  /**
   * Enable provider fallback
   */
  enableFallback?: boolean;

  /**
   * Fallback model if primary fails
   */
  fallbackModel?: string;

  /**
   * Enable cost tracking
   */
  enableCostTracking?: boolean;

  /**
   * Enable usage logging
   */
  enableUsageLogging?: boolean;
}

/**
 * Error types
 */
export class AIServiceError extends Error {
  constructor(
    message: string,
    public code: string,
    public provider?: AIProvider,
    public originalError?: Error
  ) {
    super(message);
    this.name = 'AIServiceError';
  }
}

export class InsufficientCreditsError extends AIServiceError {
  constructor(required: number, available: number) {
    super(
      `Insufficient credits. Required: ${required}, Available: ${available}`,
      'INSUFFICIENT_CREDITS'
    );
    this.name = 'InsufficientCreditsError';
  }
}

export class ProviderError extends AIServiceError {
  constructor(provider: AIProvider, message: string, originalError?: Error) {
    super(message, 'PROVIDER_ERROR', provider, originalError);
    this.name = 'ProviderError';
  }
}

export class RateLimitError extends AIServiceError {
  constructor(provider: AIProvider, retryAfter?: number) {
    super(
      `Rate limit exceeded${retryAfter ? `. Retry after ${retryAfter}s` : ''}`,
      'RATE_LIMIT',
      provider
    );
    this.name = 'RateLimitError';
  }
}

export class ValidationError extends AIServiceError {
  constructor(message: string) {
    super(message, 'VALIDATION_ERROR');
    this.name = 'ValidationError';
  }
}
