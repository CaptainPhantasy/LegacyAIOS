/**
 * Analysis Tool - MCP Tool for Content Analysis
 *
 * Last updated: 2025-09-30
 * Agent: Phase2-MCPToolsAgent-Analysis
 *
 * Purpose: Provides content analysis capabilities using existing AI analysis infrastructure.
 * Supports sentiment analysis, tag generation, summarization, entity extraction, intent detection,
 * language detection, and categorization.
 *
 * Integration: Delegates to UnifiedAIService.analyze() method for all analysis operations.
 * No approval required as this is a read-only operation.
 */

import { UnifiedAIService } from '@/lib/ai/unified-service';
import type { MCPTool, JSONSchema } from '@/lib/agents/types';
import type { AnalysisType, AnalyzeOptions } from '@/lib/ai/types';
import { ValidationError } from '@/lib/ai/types';

/**
 * Input schema for analysis tool
 */
const analysisInputSchema: JSONSchema = {
  type: 'object',
  properties: {
    content: {
      type: 'string',
      description: 'The content to analyze',
      minLength: 1,
    },
    analysisType: {
      type: 'string',
      enum: ['sentiment', 'tags', 'summary', 'entities', 'intent', 'language', 'categorize'],
      description: 'Type of analysis to perform',
    },
    options: {
      type: 'object',
      description: 'Additional options for the analysis',
      properties: {
        count: {
          type: 'number',
          description: 'Number of items to return (for tags)',
          minimum: 1,
          maximum: 20,
        },
        maxLength: {
          type: 'number',
          description: 'Maximum length for summaries (in words)',
          minimum: 10,
          maximum: 1000,
        },
        categories: {
          type: 'array',
          description: 'List of categories for categorization',
          items: {
            type: 'string',
          },
        },
        model: {
          type: 'string',
          description: 'AI model to use for analysis',
        },
        temperature: {
          type: 'number',
          description: 'Temperature for AI generation (0.0-1.0)',
          minimum: 0,
          maximum: 1,
        },
      },
      additionalProperties: false,
    },
  },
  required: ['content', 'analysisType'],
  additionalProperties: false,
};

/**
 * Validate input against schema
 */
function validateInput(input: any): void {
  if (!input || typeof input !== 'object') {
    throw new ValidationError('Input must be an object');
  }

  if (!input.content || typeof input.content !== 'string') {
    throw new ValidationError('Content must be a non-empty string');
  }

  if (input.content.trim().length === 0) {
    throw new ValidationError('Content cannot be empty or whitespace only');
  }

  const validTypes: AnalysisType[] = [
    'sentiment',
    'tags',
    'summary',
    'entities',
    'intent',
    'language',
    'categorize',
  ];

  if (!input.analysisType || !validTypes.includes(input.analysisType)) {
    throw new ValidationError(
      `Analysis type must be one of: ${validTypes.join(', ')}. Got: ${input.analysisType}`
    );
  }

  // Validate options if provided
  if (input.options) {
    if (typeof input.options !== 'object') {
      throw new ValidationError('Options must be an object');
    }

    if (input.options.count !== undefined) {
      if (typeof input.options.count !== 'number' || input.options.count < 1 || input.options.count > 20) {
        throw new ValidationError('Count must be a number between 1 and 20');
      }
    }

    if (input.options.maxLength !== undefined) {
      if (
        typeof input.options.maxLength !== 'number' ||
        input.options.maxLength < 10 ||
        input.options.maxLength > 1000
      ) {
        throw new ValidationError('Max length must be a number between 10 and 1000');
      }
    }

    if (input.options.categories !== undefined) {
      if (!Array.isArray(input.options.categories)) {
        throw new ValidationError('Categories must be an array');
      }
      if (input.options.categories.length === 0) {
        throw new ValidationError('Categories array cannot be empty');
      }
      if (!input.options.categories.every((c: any) => typeof c === 'string')) {
        throw new ValidationError('All categories must be strings');
      }
    }

    if (input.options.temperature !== undefined) {
      if (
        typeof input.options.temperature !== 'number' ||
        input.options.temperature < 0 ||
        input.options.temperature > 1
      ) {
        throw new ValidationError('Temperature must be a number between 0 and 1');
      }
    }
  }
}

/**
 * Handler function for analysis tool
 */
async function handleAnalysis(input: any): Promise<any> {
  try {
    // Validate input
    validateInput(input);

    const { content, analysisType, options = {} } = input;

    // Create AI service instance
    const aiService = new UnifiedAIService({
      userId: options.userId,
      providerConfig: options.providerConfig,
    });

    // Build analyze options
    const analyzeOptions: AnalyzeOptions = {
      model: options.model,
      temperature: options.temperature,
      count: options.count,
      maxLength: options.maxLength,
      categories: options.categories,
      userId: options.userId,
      providerConfig: options.providerConfig,
    };

    // Perform analysis
    const result = await aiService.analyze(content, analysisType as AnalysisType, analyzeOptions);

    return {
      success: true,
      analysisType,
      result,
      metadata: {
        contentLength: content.length,
        timestamp: new Date().toISOString(),
      },
    };
  } catch (error: any) {
    // Handle errors gracefully
    console.error('[AnalysisTool] Error during analysis:', error);

    return {
      success: false,
      error: {
        message: error.message || 'Analysis failed',
        code: error.code || 'ANALYSIS_ERROR',
        details: {
          name: error.name,
          stack: process.env.NODE_ENV === 'development' ? error.stack : undefined,
        },
      },
    };
  }
}

/**
 * Analysis Tool Definition
 *
 * Analyzes content using AI to extract insights such as sentiment, tags, summaries,
 * entities, intent, language, or categories.
 *
 * @example
 * ```typescript
 * // Sentiment analysis
 * const result = await analysisTool.handler({
 *   content: "I love this product! It's amazing!",
 *   analysisType: "sentiment"
 * });
 *
 * // Tag generation
 * const tags = await analysisTool.handler({
 *   content: "Article about artificial intelligence and machine learning",
 *   analysisType: "tags",
 *   options: { count: 5 }
 * });
 *
 * // Summarization
 * const summary = await analysisTool.handler({
 *   content: "Long article text...",
 *   analysisType: "summary",
 *   options: { maxLength: 100 }
 * });
 *
 * // Categorization
 * const category = await analysisTool.handler({
 *   content: "Product description text",
 *   analysisType: "categorize",
 *   options: { categories: ["Electronics", "Clothing", "Food"] }
 * });
 * ```
 */
export const analysisTool: MCPTool = {
  name: 'analysis',
  description:
    'Analyze content using AI to extract insights. Supports sentiment analysis, tag generation, ' +
    'summarization, entity extraction, intent detection, language detection, and categorization. ' +
    'This is a read-only operation that does not modify any data.',
  inputSchema: analysisInputSchema,
  handler: handleAnalysis,
  permissions: {
    requiresApproval: false, // Read-only operation, no approval needed
    rateLimit: 30, // 30 requests per minute
    timeout: 30000, // 30 seconds
  },
  version: '1.0.0',
  category: 'ai',
  examples: [
    {
      description: 'Analyze sentiment of customer feedback',
      input: {
        content: "This product exceeded my expectations! Highly recommended.",
        analysisType: 'sentiment',
      },
      output: {
        success: true,
        analysisType: 'sentiment',
        result: {
          sentiment: 'positive',
          confidence: 0.95,
          explanation: 'The text expresses strong positive sentiment with enthusiastic language.',
        },
      },
    },
    {
      description: 'Generate tags for a blog post',
      input: {
        content: 'A comprehensive guide to building modern web applications with React and TypeScript',
        analysisType: 'tags',
        options: { count: 5 },
      },
      output: {
        success: true,
        analysisType: 'tags',
        result: {
          tags: ['React', 'TypeScript', 'Web Development', 'JavaScript', 'Frontend'],
        },
      },
    },
    {
      description: 'Summarize a long article',
      input: {
        content: 'Long article about climate change and its effects...',
        analysisType: 'summary',
        options: { maxLength: 50 },
      },
      output: {
        success: true,
        analysisType: 'summary',
        result: {
          summary: 'Climate change is causing global temperature rise and environmental disruption.',
          keyPoints: ['Rising temperatures', 'Environmental impact', 'Urgent action needed'],
        },
      },
    },
    {
      description: 'Extract entities from text',
      input: {
        content: 'Apple Inc. CEO Tim Cook announced new products at the event in Cupertino.',
        analysisType: 'entities',
      },
      output: {
        success: true,
        analysisType: 'entities',
        result: {
          entities: [
            { text: 'Apple Inc.', type: 'ORGANIZATION', confidence: 0.98 },
            { text: 'Tim Cook', type: 'PERSON', confidence: 0.99 },
            { text: 'Cupertino', type: 'LOCATION', confidence: 0.95 },
          ],
        },
      },
    },
    {
      description: 'Detect user intent',
      input: {
        content: 'I want to book a flight to Paris next week',
        analysisType: 'intent',
      },
      output: {
        success: true,
        analysisType: 'intent',
        result: {
          intent: 'book_flight',
          confidence: 0.92,
          parameters: {
            destination: 'Paris',
            timeframe: 'next week',
          },
        },
      },
    },
    {
      description: 'Detect language',
      input: {
        content: 'Bonjour, comment allez-vous?',
        analysisType: 'language',
      },
      output: {
        success: true,
        analysisType: 'language',
        result: {
          language: 'French',
          confidence: 0.99,
        },
      },
    },
    {
      description: 'Categorize content',
      input: {
        content: 'Latest smartphone with 5G connectivity and advanced camera system',
        analysisType: 'categorize',
        options: { categories: ['Electronics', 'Clothing', 'Food', 'Books'] },
      },
      output: {
        success: true,
        analysisType: 'categorize',
        result: {
          category: 'Electronics',
          confidence: 0.97,
        },
      },
    },
  ],
};

/**
 * Export type for analysis tool input
 */
export interface AnalysisToolInput {
  content: string;
  analysisType: 'sentiment' | 'tags' | 'summary' | 'entities' | 'intent' | 'language' | 'categorize';
  options?: {
    count?: number;
    maxLength?: number;
    categories?: string[];
    model?: string;
    temperature?: number;
    userId?: string;
    providerConfig?: any;
  };
}

/**
 * Export type for analysis tool output
 */
export interface AnalysisToolOutput {
  success: boolean;
  analysisType?: string;
  result?: any;
  metadata?: {
    contentLength: number;
    timestamp: string;
  };
  error?: {
    message: string;
    code: string;
    details?: any;
  };
}
