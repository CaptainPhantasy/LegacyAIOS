/**
 * Task Analyzer for AI Request Analysis
 *
 * Last updated: 2025-09-30
 * Agent: Phase4-TaskAnalysisAgent
 *
 * Purpose: Analyzes AI requests to determine complexity, cost, and routing strategy.
 * Detects tool requirements, multi-step tasks, and cost sensitivity to enable
 * intelligent routing between UnifiedAIService and AgentService.
 *
 * Integration: Works with IntelligentRouter to analyze requests before execution.
 * Uses cost estimation from @/lib/ai/costs.ts and types from @/lib/agents/types.ts.
 */

import { estimateCredits } from '@/lib/ai/costs';
import type { AIRequest, RequestAnalysis } from '@/lib/agents/types';

/**
 * Keywords indicating tool/action requirements
 */
const TOOL_KEYWORDS = [
  'execute',
  'run',
  'create',
  'write',
  'delete',
  'search',
  'find',
  'list files',
  'open app',
  'launch',
  'close app',
  'query database',
  'save',
  'update',
  'modify',
  'install',
  'terminal',
  'command',
  'analyze code',
  'debug',
];

/**
 * Keywords indicating multi-step operations
 */
const MULTI_STEP_KEYWORDS = [
  'then',
  'after',
  'next',
  'first',
  'second',
  'finally',
  'once',
  'before',
  'step',
  'following',
  'subsequently',
  'and then',
  'after that',
];

/**
 * Keywords indicating cost sensitivity (large context/output)
 */
const COST_SENSITIVE_KEYWORDS = [
  'analyze entire',
  'all files',
  'comprehensive',
  'detailed report',
  'full analysis',
  'complete',
  'exhaustive',
  'thorough',
  'in-depth',
  'extensive',
];

/**
 * TaskAnalyzer class for analyzing AI requests
 */
export class TaskAnalyzer {
  /**
   * Analyze an AI request to determine routing strategy
   * @param request - The AI request to analyze
   * @returns RequestAnalysis with routing recommendations
   */
  analyze(request: AIRequest): RequestAnalysis {
    const promptLower = request.prompt.toLowerCase();
    const promptLength = request.prompt.length;

    // Detect if tools are required
    const requiresTools = this.detectToolRequirement(promptLower, request.tools);

    // Detect multi-step tasks
    const multiStep = this.detectMultiStep(promptLower);

    // Detect cost sensitivity
    const costSensitive = this.detectCostSensitivity(
      promptLower,
      promptLength,
      request.messages
    );

    // Determine complexity
    const complexity = this.determineComplexity(
      promptLength,
      multiStep,
      requiresTools,
      costSensitive
    );

    // Estimate cost
    const estimatedCost = this.estimateCost(request, complexity);

    // Detect suggested tools
    const suggestedTools = this.detectSuggestedTools(promptLower);

    // Determine if OpenRouter is preferred
    const preferOpenRouter = this.shouldPreferOpenRouter(
      request.model,
      costSensitive,
      complexity
    );

    // Recommend service
    const recommendedService = this.recommendService(
      requiresTools,
      multiStep,
      complexity
    );

    // Calculate confidence score
    const confidence = this.calculateConfidence(
      requiresTools,
      multiStep,
      suggestedTools.length,
      complexity
    );

    // Recommend model if not specified
    const recommendedModel = this.recommendModel(complexity, request.model);

    return {
      requiresTools,
      multiStep,
      costSensitive,
      preferOpenRouter,
      estimatedCost,
      complexity,
      recommendedService,
      recommendedModel,
      confidence,
      suggestedTools: suggestedTools.length > 0 ? suggestedTools : undefined,
    };
  }

  /**
   * Detect if request requires tools
   */
  private detectToolRequirement(promptLower: string, requestedTools?: string[]): boolean {
    // If tools are explicitly requested, return true
    if (requestedTools && requestedTools.length > 0) {
      return true;
    }

    // Check for tool-related keywords
    return TOOL_KEYWORDS.some((keyword) => promptLower.includes(keyword));
  }

  /**
   * Detect if request is multi-step
   */
  private detectMultiStep(promptLower: string): boolean {
    return MULTI_STEP_KEYWORDS.some((keyword) => promptLower.includes(keyword));
  }

  /**
   * Detect if request is cost-sensitive
   */
  private detectCostSensitivity(
    promptLower: string,
    promptLength: number,
    messages?: any[]
  ): boolean {
    // Check for cost-sensitive keywords
    const hasCostKeywords = COST_SENSITIVE_KEYWORDS.some((keyword) =>
      promptLower.includes(keyword)
    );

    // Long prompts indicate large context
    const isLongPrompt = promptLength > 2000;

    // Large conversation history indicates large context
    const hasLargeHistory = messages && messages.length > 10;

    return hasCostKeywords || isLongPrompt || hasLargeHistory || false;
  }

  /**
   * Determine complexity level
   */
  private determineComplexity(
    promptLength: number,
    multiStep: boolean,
    requiresTools: boolean,
    costSensitive: boolean
  ): 'simple' | 'moderate' | 'complex' {
    // Complex: Multi-step + tools, or cost-sensitive operations
    if ((multiStep && requiresTools) || (costSensitive && requiresTools)) {
      return 'complex';
    }

    // Moderate: Either multi-step or requires tools, or long prompt
    if (multiStep || requiresTools || promptLength > 1000) {
      return 'moderate';
    }

    // Simple: Short, single-step, no tools
    return 'simple';
  }

  /**
   * Estimate cost in credits
   */
  private estimateCost(
    request: AIRequest,
    complexity: 'simple' | 'moderate' | 'complex'
  ): number {
    // Default model if not specified
    const model = request.model || 'openai/gpt-4o-mini';

    // Estimate token counts based on complexity
    let estimatedInputTokens = Math.ceil(request.prompt.length / 4);
    let estimatedOutputTokens = 100; // Default

    // Add message history tokens
    if (request.messages) {
      const historyLength = request.messages.reduce(
        (sum, msg) => sum + msg.content.length,
        0
      );
      estimatedInputTokens += Math.ceil(historyLength / 4);
    }

    // Adjust output estimate based on complexity
    switch (complexity) {
      case 'simple':
        estimatedOutputTokens = 150;
        break;
      case 'moderate':
        estimatedOutputTokens = 500;
        break;
      case 'complex':
        estimatedOutputTokens = 1500;
        break;
    }

    return estimateCredits(model, estimatedInputTokens, estimatedOutputTokens);
  }

  /**
   * Detect which tools might be needed
   */
  private detectSuggestedTools(promptLower: string): string[] {
    const tools: string[] = [];

    // FileSystem tool
    if (
      promptLower.includes('file') ||
      promptLower.includes('read') ||
      promptLower.includes('write') ||
      promptLower.includes('delete') ||
      promptLower.includes('create file')
    ) {
      tools.push('filesystem');
    }

    // WebContainer tool
    if (
      promptLower.includes('execute') ||
      promptLower.includes('run') ||
      promptLower.includes('terminal') ||
      promptLower.includes('command') ||
      promptLower.includes('install')
    ) {
      tools.push('webcontainer');
    }

    // AppControl tool
    if (
      promptLower.includes('open app') ||
      promptLower.includes('launch') ||
      promptLower.includes('close app') ||
      promptLower.includes('application')
    ) {
      tools.push('app_control');
    }

    // DataStore tool
    if (
      promptLower.includes('database') ||
      promptLower.includes('query') ||
      promptLower.includes('save') ||
      promptLower.includes('notes') ||
      promptLower.includes('tasks') ||
      promptLower.includes('contacts')
    ) {
      tools.push('datastore');
    }

    // Analysis tool
    if (
      promptLower.includes('analyze') ||
      promptLower.includes('sentiment') ||
      promptLower.includes('summarize') ||
      promptLower.includes('extract')
    ) {
      tools.push('analysis');
    }

    return tools;
  }

  /**
   * Determine if OpenRouter should be preferred
   */
  private shouldPreferOpenRouter(
    requestedModel?: string,
    costSensitive?: boolean,
    complexity?: 'simple' | 'moderate' | 'complex'
  ): boolean {
    // If OpenRouter model explicitly requested
    if (requestedModel && !requestedModel.startsWith('openai/') && !requestedModel.startsWith('anthropic/')) {
      return true;
    }

    // Prefer OpenRouter for cost-sensitive simple/moderate tasks
    if (costSensitive && complexity !== 'complex') {
      return true;
    }

    return false;
  }

  /**
   * Recommend which service to use
   */
  private recommendService(
    requiresTools: boolean,
    multiStep: boolean,
    complexity: 'simple' | 'moderate' | 'complex'
  ): 'unified' | 'agent' {
    // Use agent service for tool-requiring or multi-step tasks
    if (requiresTools || multiStep) {
      return 'agent';
    }

    // Use agent service for complex tasks
    if (complexity === 'complex') {
      return 'agent';
    }

    // Default to unified service for simple queries
    return 'unified';
  }

  /**
   * Calculate confidence score for the analysis
   */
  private calculateConfidence(
    requiresTools: boolean,
    multiStep: boolean,
    suggestedToolCount: number,
    complexity: 'simple' | 'moderate' | 'complex'
  ): number {
    let confidence = 0.5; // Base confidence

    // High confidence if clear tool requirements detected
    if (requiresTools && suggestedToolCount > 0) {
      confidence += 0.3;
    }

    // Increase confidence for clear multi-step indicators
    if (multiStep) {
      confidence += 0.15;
    }

    // Increase confidence based on complexity certainty
    if (complexity === 'simple' || complexity === 'complex') {
      confidence += 0.05;
    }

    // Cap at 1.0
    return Math.min(confidence, 1.0);
  }

  /**
   * Recommend a model if not specified
   */
  private recommendModel(
    complexity: 'simple' | 'moderate' | 'complex',
    requestedModel?: string
  ): string | undefined {
    // Don't override if model explicitly requested
    if (requestedModel) {
      return requestedModel;
    }

    // Recommend based on complexity
    switch (complexity) {
      case 'simple':
        return 'openai/gpt-4o-mini'; // Fast and cheap
      case 'moderate':
        return 'openai/gpt-4o'; // Balanced
      case 'complex':
        return 'anthropic/claude-3.5-sonnet'; // Most capable
      default:
        return undefined;
    }
  }
}

// Export types for external use
export type { AIRequest, RequestAnalysis };
