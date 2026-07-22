/**
 * Intelligent Router for LegacyAI OS
 *
 * Last updated: 2025-09-30
 * Agent: Phase4-IntelligentRouter
 *
 * Purpose: Analyzes incoming AI requests and intelligently routes them to the
 * most appropriate service (UnifiedAIService vs AgentService) based on:
 * - Task complexity
 * - Tool requirements
 * - Cost sensitivity
 * - Multi-step workflow detection
 * - Provider preferences
 *
 * Integration:
 * - Uses UnifiedAIService for simple chat, analysis, cost-sensitive operations
 * - Uses AgentService for tool-using tasks, multi-step workflows, code tasks
 * - Analyzes request patterns to determine optimal routing
 * - Provides cost estimation and complexity analysis
 * - Includes fallback strategies and error handling
 */

import { UnifiedAIService } from './unified-service';
import { AgentService } from '../agents/agent-service';
import { estimateCredits } from './costs';
import { ValidationError, AIServiceError } from './types';
import type {
  AIRequest,
  RequestAnalysis,
  RouterConfig,
  AgentResponse,
} from '../agents/types';
import type {
  AIResponse,
  AIMessage,
  ProviderConfig,
} from './types';

/**
 * Default router configuration
 */
const DEFAULT_ROUTER_CONFIG: Required<RouterConfig> = {
  enabled: true,
  defaultService: 'unified',
  confidenceThreshold: 0.7,
  enableCostRouting: true,
  enableComplexityRouting: true,
  preferAgentForTools: true,
};

/**
 * Keywords that indicate tool usage requirements
 */
const TOOL_KEYWORDS = [
  'create file',
  'write file',
  'read file',
  'delete file',
  'new file',
  'execute',
  'run command',
  'terminal',
  'bash',
  'shell',
  'database',
  'query',
  'insert',
  'update',
  'delete',
  'launch app',
  'open app',
  'close app',
  'window',
  'analyze code',
  'refactor',
  'debug',
  'test',
  'build',
  'deploy',
  'install',
  'configure',
  'search files',
  'list files',
];

/**
 * Keywords that indicate multi-step workflows
 */
const MULTI_STEP_KEYWORDS = [
  'and then',
  'after that',
  'next',
  'followed by',
  'step by step',
  'first',
  'second',
  'finally',
  'workflow',
  'pipeline',
  'process',
  'automate',
  'orchestrate',
];

/**
 * Keywords that indicate simple queries
 */
const SIMPLE_QUERY_KEYWORDS = [
  'what is',
  'explain',
  'describe',
  'tell me',
  'how does',
  'why',
  'when',
  'who',
  'where',
  'define',
  'meaning of',
];

/**
 * Request Analyzer
 *
 * Analyzes incoming requests to determine routing strategy.
 * Examines prompt content, context, and options to classify
 * the request's complexity, tool requirements, and optimal service.
 */
export class RequestAnalyzer {
  /**
   * Analyze a request to determine routing strategy
   *
   * @param request - The AI request to analyze
   * @returns Request analysis with routing recommendation
   *
   * @example
   * ```typescript
   * const analyzer = new RequestAnalyzer();
   * const analysis = analyzer.analyze({
   *   prompt: 'Create a new file called hello.txt',
   *   tools: ['filesystem']
   * });
   * console.log(analysis.recommendedService); // 'agent'
   * console.log(analysis.requiresTools); // true
   * ```
   */
  analyze(request: AIRequest): RequestAnalysis {
    const prompt = request.prompt.toLowerCase();
    const hasExplicitTools = !!(request.tools && request.tools.length > 0);

    // Analyze tool requirements
    const requiresTools = hasExplicitTools || this.detectToolRequirement(prompt);

    // Analyze multi-step nature
    const multiStep = this.detectMultiStep(prompt, request.messages);

    // Analyze cost sensitivity
    const costSensitive = this.detectCostSensitivity(request);

    // Analyze provider preference
    const preferOpenRouter = request.model?.includes('openrouter') || false;

    // Estimate complexity
    const complexity = this.estimateComplexity(
      prompt,
      requiresTools,
      multiStep,
      request.messages
    );

    // Estimate cost
    const estimatedCost = this.estimateCost(request);

    // Determine recommended service
    const recommendedService = this.determineService(
      requiresTools,
      multiStep,
      costSensitive,
      preferOpenRouter,
      complexity
    );

    // Determine recommended model
    const recommendedModel = this.determineModel(
      recommendedService,
      complexity,
      costSensitive,
      request.model
    );

    // Detect suggested tools
    const suggestedTools = hasExplicitTools
      ? request.tools
      : this.detectSuggestedTools(prompt);

    // Calculate confidence
    const confidence = this.calculateConfidence(
      requiresTools,
      multiStep,
      complexity,
      hasExplicitTools
    );

    return {
      requiresTools,
      multiStep,
      costSensitive,
      preferOpenRouter,
      estimatedCost,
      complexity,
      recommendedService,
      recommendedModel,
      suggestedTools,
      confidence,
    };
  }

  /**
   * Detect if prompt requires tool usage
   */
  private detectToolRequirement(prompt: string): boolean {
    return TOOL_KEYWORDS.some(keyword => prompt.includes(keyword));
  }

  /**
   * Detect if prompt describes multi-step workflow
   */
  private detectMultiStep(prompt: string, messages?: AIMessage[]): boolean {
    // Check for multi-step keywords in prompt
    const hasMultiStepKeywords = MULTI_STEP_KEYWORDS.some(
      keyword => prompt.includes(keyword)
    );

    // Check for numbered steps (1., 2., 3., etc.)
    const hasNumberedSteps = /\d+\.\s/.test(prompt);

    // Check for bulleted lists
    const hasBulletPoints = /[-*]\s/.test(prompt);

    // Check conversation length (long conversations are often multi-step)
    const hasLongConversation = !!(messages && messages.length > 4);

    return hasMultiStepKeywords || hasNumberedSteps || hasBulletPoints || hasLongConversation;
  }

  /**
   * Detect if user is cost-sensitive
   */
  private detectCostSensitivity(request: AIRequest): boolean {
    // Check if user explicitly requested a cheaper model
    const usesEconomyModel = request.model?.includes('mini') ||
                            request.model?.includes('gpt-3.5') ||
                            request.model?.includes('haiku');

    // Check if user provided context about cost
    const prompt = request.prompt.toLowerCase();
    const mentionsCost = prompt.includes('cheap') ||
                        prompt.includes('inexpensive') ||
                        prompt.includes('economical') ||
                        prompt.includes('budget');

    return usesEconomyModel || mentionsCost;
  }

  /**
   * Estimate request complexity
   */
  private estimateComplexity(
    prompt: string,
    requiresTools: boolean,
    multiStep: boolean,
    messages?: AIMessage[]
  ): 'simple' | 'moderate' | 'complex' {
    // Complex: requires tools, multi-step, or long conversation
    if (requiresTools || multiStep || (messages && messages.length > 6)) {
      return 'complex';
    }

    // Simple: short prompt, simple query, no context
    const isSimpleQuery = SIMPLE_QUERY_KEYWORDS.some(
      keyword => prompt.includes(keyword)
    );
    const isVeryShortPrompt = prompt.length < 50;
    const isShortPrompt = prompt.length < 100;
    const noContext = !messages || messages.length <= 2;

    // Very short simple queries
    if (isSimpleQuery && isVeryShortPrompt && noContext) {
      return 'simple';
    }

    // Moderate: longer explanations, examples requested, medium-length prompts
    const requestsExamples = prompt.includes('example') || prompt.includes('with examples');
    const isLongPrompt = prompt.length >= 50;

    if ((isSimpleQuery && (isLongPrompt || requestsExamples)) || (!isSimpleQuery && isShortPrompt)) {
      return 'moderate';
    }

    // Default to simple for short queries, moderate otherwise
    return isShortPrompt ? 'simple' : 'moderate';
  }

  /**
   * Estimate cost in credits
   */
  private estimateCost(request: AIRequest): number {
    const promptLength = request.prompt.length;
    const messageLength = request.messages?.reduce(
      (sum, m) => sum + (m.content?.length || 0),
      0
    ) || 0;

    const totalLength = promptLength + messageLength;
    const estimatedInputTokens = Math.ceil(totalLength / 4);
    const estimatedOutputTokens = request.options?.maxTokens || 2000;

    const model = request.model || 'anthropic/claude-3.5-sonnet';

    return estimateCredits(model, estimatedInputTokens, estimatedOutputTokens);
  }

  /**
   * Determine which service should handle the request
   */
  private determineService(
    requiresTools: boolean,
    multiStep: boolean,
    costSensitive: boolean,
    preferOpenRouter: boolean,
    complexity: 'simple' | 'moderate' | 'complex'
  ): 'unified' | 'agent' {
    // If requires tools or multi-step, use agent service
    if (requiresTools || multiStep) {
      return 'agent';
    }

    // If cost-sensitive or prefers OpenRouter, use unified service
    // (UnifiedAIService has better OpenRouter integration)
    if (costSensitive || preferOpenRouter) {
      return 'unified';
    }

    // If complex but no tools, use agent service for advanced reasoning
    if (complexity === 'complex') {
      return 'agent';
    }

    // Default to unified service for simple/moderate queries
    return 'unified';
  }

  /**
   * Determine optimal model for request
   */
  private determineModel(
    service: 'unified' | 'agent',
    complexity: 'simple' | 'moderate' | 'complex',
    costSensitive: boolean,
    requestedModel?: string
  ): string {
    // If user explicitly requested a model, use it
    if (requestedModel) {
      return requestedModel;
    }

    // For agent service, use Claude Sonnet
    if (service === 'agent') {
      return 'claude-3-5-sonnet-20241022';
    }

    // For unified service, choose based on complexity and cost sensitivity
    if (complexity === 'simple' || costSensitive) {
      return 'openai/gpt-4o-mini';
    }

    if (complexity === 'complex') {
      return 'anthropic/claude-3.5-sonnet';
    }

    // Default to balanced option
    return 'openai/gpt-4o';
  }

  /**
   * Detect which tools might be needed based on prompt
   */
  private detectSuggestedTools(prompt: string): string[] {
    const tools: string[] = [];

    // File system operations
    if (/\b(file|folder|directory|read|write|create|delete)\b/i.test(prompt)) {
      tools.push('filesystem');
    }

    // Code execution
    if (/\b(execute|run|terminal|bash|shell|command)\b/i.test(prompt)) {
      tools.push('webcontainer');
    }

    // Data operations
    if (/\b(database|query|insert|update|delete|data|store)\b/i.test(prompt)) {
      tools.push('datastore');
    }

    // App control
    if (/\b(app|application|launch|open|close|window)\b/i.test(prompt)) {
      tools.push('appcontrol');
    }

    // Analysis
    if (/\b(analyze|analysis|examine|inspect|review)\b/i.test(prompt)) {
      tools.push('analysis');
    }

    return tools;
  }

  /**
   * Calculate confidence in routing decision
   */
  private calculateConfidence(
    requiresTools: boolean,
    multiStep: boolean,
    complexity: 'simple' | 'moderate' | 'complex',
    hasExplicitTools: boolean
  ): number {
    let confidence = 0.5; // Base confidence

    // High confidence for explicit tool requests
    if (hasExplicitTools) {
      confidence = 0.95;
    }
    // High confidence for clear tool indicators
    else if (requiresTools && multiStep) {
      confidence = 0.9;
    }
    // High confidence for clear tool or multi-step indicators
    else if (requiresTools || multiStep) {
      confidence = 0.85;
    }
    // Medium-high confidence for simple queries
    else if (complexity === 'simple') {
      confidence = 0.75;
    }
    // Medium confidence for moderate complexity
    else if (complexity === 'moderate') {
      confidence = 0.65;
    }
    // Medium-low confidence for complex without clear indicators
    else if (complexity === 'complex') {
      confidence = 0.7;
    }

    return confidence;
  }
}

/**
 * Intelligent Router
 *
 * Main router class that analyzes requests and routes them to the
 * appropriate AI service (UnifiedAIService or AgentService).
 *
 * Features:
 * - Automatic request analysis
 * - Cost-based routing
 * - Complexity-based routing
 * - Tool requirement detection
 * - Multi-step workflow detection
 * - Fallback strategies
 * - Error handling
 *
 * Usage:
 *
 * ```typescript
 * const router = new IntelligentRouter({
 *   userId: 'user-123',
 *   providerConfig: { anthropicKey: 'sk-...' }
 * });
 *
 * const response = await router.route({
 *   prompt: 'Create a new file called hello.txt',
 *   tools: ['filesystem']
 * });
 * ```
 */
export class IntelligentRouter {
  private unifiedService: UnifiedAIService;
  private agentService: AgentService;
  private analyzer: RequestAnalyzer;
  private config: Required<RouterConfig>;
  private userId?: string;
  private providerConfig?: ProviderConfig;

  constructor(
    config?: Partial<RouterConfig> & {
      userId?: string;
      providerConfig?: ProviderConfig;
    }
  ) {
    this.config = { ...DEFAULT_ROUTER_CONFIG, ...config };
    this.userId = config?.userId;
    this.providerConfig = config?.providerConfig;

    // Initialize services
    this.unifiedService = new UnifiedAIService({
      userId: this.userId,
      providerConfig: this.providerConfig,
    });

    this.agentService = new AgentService({
      userId: this.userId,
      providerConfig: this.providerConfig,
    });

    this.analyzer = new RequestAnalyzer();
  }

  /**
   * Route a request to the appropriate AI service
   *
   * @param request - The AI request to route
   * @returns AI response from the selected service
   *
   * @example
   * ```typescript
   * // Tool-using task -> AgentService
   * const response1 = await router.route({
   *   prompt: 'Create a new file called hello.txt with content "Hello World"',
   *   tools: ['filesystem']
   * });
   *
   * // Simple chat -> UnifiedAIService
   * const response2 = await router.route({
   *   prompt: 'What is the capital of France?'
   * });
   *
   * // Cost-sensitive -> UnifiedAIService with cheaper model
   * const response3 = await router.route({
   *   prompt: 'Explain how async/await works',
   *   model: 'openai/gpt-4o-mini'
   * });
   * ```
   */
  async route(
    request: AIRequest
  ): Promise<AIResponse | AgentResponse> {
    // Validate request
    if (!request.prompt || request.prompt.trim().length === 0) {
      throw new ValidationError('Request prompt cannot be empty');
    }

    // If routing is disabled, use default service
    if (!this.config.enabled) {
      return this.executeOnDefaultService(request);
    }

    // Analyze request
    const analysis = this.analyzer.analyze(request);

    // Log routing decision
    console.log('[IntelligentRouter] Request analysis:', {
      service: analysis.recommendedService,
      model: analysis.recommendedModel,
      complexity: analysis.complexity,
      requiresTools: analysis.requiresTools,
      multiStep: analysis.multiStep,
      confidence: analysis.confidence,
      estimatedCost: analysis.estimatedCost,
    });

    // Check confidence threshold
    if (analysis.confidence < this.config.confidenceThreshold) {
      console.warn(
        `[IntelligentRouter] Low confidence (${analysis.confidence}), using default service`
      );
      return this.executeOnDefaultService(request);
    }

    // Route to appropriate service
    try {
      if (analysis.recommendedService === 'agent') {
        return await this.executeOnAgentService(request, analysis);
      } else {
        return await this.executeOnUnifiedService(request, analysis);
      }
    } catch (error: any) {
      console.error('[IntelligentRouter] Execution error:', error);

      // Fallback to alternative service on error
      if (analysis.recommendedService === 'agent') {
        console.log('[IntelligentRouter] Falling back to UnifiedAIService');
        return await this.executeOnUnifiedService(request, analysis);
      } else {
        console.log('[IntelligentRouter] Falling back to AgentService');
        return await this.executeOnAgentService(request, analysis);
      }
    }
  }

  /**
   * Analyze a request without executing it
   *
   * @param request - The AI request to analyze
   * @returns Request analysis with routing recommendation
   *
   * @example
   * ```typescript
   * const analysis = await router.analyzeRequest({
   *   prompt: 'Create a new file'
   * });
   * console.log(analysis.recommendedService); // 'agent'
   * console.log(analysis.estimatedCost); // 150
   * ```
   */
  analyzeRequest(request: AIRequest): RequestAnalysis {
    return this.analyzer.analyze(request);
  }

  /**
   * Execute request on default service
   */
  private async executeOnDefaultService(
    request: AIRequest
  ): Promise<AIResponse | AgentResponse> {
    if (this.config.defaultService === 'agent') {
      return await this.executeOnAgentService(request);
    } else {
      return await this.executeOnUnifiedService(request);
    }
  }

  /**
   * Execute request on UnifiedAIService
   */
  private async executeOnUnifiedService(
    request: AIRequest,
    analysis?: RequestAnalysis
  ): Promise<AIResponse> {
    console.log('[IntelligentRouter] Routing to UnifiedAIService');

    const messages: AIMessage[] = request.messages || [
      { role: 'user', content: request.prompt }
    ];

    const model = analysis?.recommendedModel || request.model;

    return await this.unifiedService.chat(messages, {
      model,
      userId: request.userId || this.userId,
      ...request.options,
    });
  }

  /**
   * Execute request on AgentService
   */
  private async executeOnAgentService(
    request: AIRequest,
    analysis?: RequestAnalysis
  ): Promise<AgentResponse> {
    console.log('[IntelligentRouter] Routing to AgentService');

    const tools = request.tools || analysis?.suggestedTools;
    const model = analysis?.recommendedModel || request.model;

    const response = await this.agentService.execute({
      prompt: request.prompt,
      tools,
      context: request.context,
      model,
      userId: request.userId || this.userId,
      messages: request.messages,
      ...request.options,
    });

    // Add success flag if not present (for compatibility)
    return {
      ...response,
      success: true,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Get the UnifiedAIService instance
   */
  getUnifiedService(): UnifiedAIService {
    return this.unifiedService;
  }

  /**
   * Get the AgentService instance
   */
  getAgentService(): AgentService {
    return this.agentService;
  }

  /**
   * Update router configuration
   */
  updateConfig(config: Partial<RouterConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Get current router configuration
   */
  getConfig(): Required<RouterConfig> {
    return { ...this.config };
  }
}

/**
 * Export a singleton instance for convenience
 */
export const intelligentRouter = new IntelligentRouter();

/**
 * Export helper function for quick routing
 */
export async function routeRequest(
  request: AIRequest,
  config?: {
    userId?: string;
    providerConfig?: ProviderConfig;
    routerConfig?: Partial<RouterConfig>;
  }
): Promise<AIResponse | AgentResponse> {
  const router = new IntelligentRouter({
    userId: config?.userId,
    providerConfig: config?.providerConfig,
    ...config?.routerConfig,
  });

  return await router.route(request);
}
