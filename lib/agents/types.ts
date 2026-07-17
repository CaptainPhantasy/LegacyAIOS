/**
 * Agent SDK Type Definitions
 *
 * Last updated: 2025-09-30
 * Agent: Phase1-TypesAgent
 *
 * Purpose: Core TypeScript types and interfaces for the LegacyAI OS Agent SDK.
 * Provides type safety for agent execution, tool calling, context management,
 * and intelligent routing between UnifiedAIService and AgentService.
 *
 * Integration: Extends types from @/lib/ai/types.ts and provides agent-specific
 * types for MCP tool integration, permission management, and multi-step task execution.
 */

import type {
  AIMessage,
  TokenUsage,
  CostInfo,
  BaseAIOptions,
  AIProvider,
} from '@/lib/ai/types';

/**
 * JSON Schema type for tool input validation
 * Follows JSON Schema Draft 7 specification
 */
export interface JSONSchema {
  type: 'object' | 'string' | 'number' | 'boolean' | 'array' | 'null';
  properties?: Record<string, JSONSchema>;
  items?: JSONSchema;
  required?: string[];
  enum?: any[];
  description?: string;
  default?: any;
  minimum?: number;
  maximum?: number;
  minLength?: number;
  maxLength?: number;
  pattern?: string;
  additionalProperties?: boolean | JSONSchema;
}

/**
 * Permission modes for agent execution
 *
 * - 'default': Prompt user for approval on sensitive operations
 * - 'acceptEdits': Auto-approve file edits but prompt for destructive ops
 * - 'bypassPermissions': Execute all operations without prompting (use with caution)
 * - 'plan': Generate execution plan without running operations (dry-run mode)
 */
export type PermissionMode = 'default' | 'acceptEdits' | 'bypassPermissions' | 'plan';

/**
 * Tool call from AI agent
 * Extends base ToolCall with additional metadata for agent execution
 */
export interface ToolCall {
  /**
   * Unique identifier for this tool call
   */
  id: string;

  /**
   * Type of tool call (always 'function' for MCP tools)
   */
  type: 'function';

  /**
   * Function call details
   */
  function: {
    /**
     * Name of the tool to invoke
     */
    name: string;

    /**
     * JSON string of arguments to pass to the tool
     */
    arguments: string;
  };

  /**
   * Timestamp when tool call was created
   */
  timestamp?: string;

  /**
   * Status of tool call execution
   */
  status?: 'pending' | 'executing' | 'completed' | 'failed';
}

/**
 * Result from executing a tool
 */
export interface ToolResult {
  /**
   * Tool call ID this result corresponds to
   */
  id: string;

  /**
   * Name of the tool that was executed
   */
  toolName: string;

  /**
   * Result data from tool execution
   */
  result: any;

  /**
   * Error information if tool execution failed
   */
  error?: {
    message: string;
    code?: string;
    details?: any;
  };

  /**
   * Timestamp when tool execution completed
   */
  timestamp: string;

  /**
   * Execution duration in milliseconds
   */
  duration?: number;

  /**
   * Whether approval was required/granted
   */
  approved?: boolean;
}

/**
 * Permission requirements for MCP tools
 */
export interface ToolPermissions {
  /**
   * Whether this tool requires user approval before execution
   */
  requiresApproval?: boolean;

  /**
   * User IDs allowed to execute this tool (empty = all users)
   */
  allowedUsers?: string[];

  /**
   * Rate limit (calls per minute) for this tool
   */
  rateLimit?: number;

  /**
   * Maximum execution timeout in milliseconds
   */
  timeout?: number;

  /**
   * Scopes/capabilities required (e.g., 'filesystem:write', 'database:delete')
   */
  requiredScopes?: string[];
}

/**
 * MCP (Model Context Protocol) Tool Definition
 * Defines a tool that can be called by AI agents
 */
export interface MCPTool {
  /**
   * Unique identifier for this tool
   */
  name: string;

  /**
   * Human-readable description of what this tool does
   * Used by AI to determine when to use the tool
   */
  description: string;

  /**
   * JSON Schema defining the input structure for this tool
   */
  inputSchema: JSONSchema;

  /**
   * Handler function that executes the tool logic
   * @param input - Validated input matching inputSchema
   * @returns Promise resolving to tool execution result
   */
  handler: (input: any) => Promise<any>;

  /**
   * Permission and security configuration
   */
  permissions?: ToolPermissions;

  /**
   * Tool version for compatibility tracking
   */
  version?: string;

  /**
   * Category for tool organization (e.g., 'filesystem', 'database', 'app-control')
   */
  category?: string;

  /**
   * Examples of how to use this tool
   */
  examples?: Array<{
    description: string;
    input: any;
    output?: any;
  }>;
}

/**
 * Options for executing an agent task
 */
export interface AgentExecuteOptions extends BaseAIOptions {
  /**
   * The task prompt or instruction for the agent
   */
  prompt: string;

  /**
   * Tool names to make available to the agent
   * If not specified, all registered tools are available
   */
  tools?: string[];

  /**
   * Context data to pass to the agent
   * Can include session state, user preferences, previous results, etc.
   */
  context?: Record<string, any>;

  /**
   * Permission mode for this execution
   * @default 'default'
   */
  permissionMode?: PermissionMode;

  /**
   * Model to use for agent execution
   * Inherits from BaseAIOptions but can override
   */
  model?: string;

  /**
   * User ID for authentication and cost tracking
   */
  userId?: string;

  /**
   * Session ID for context continuity across multiple executions
   */
  sessionId?: string;

  /**
   * Maximum number of tool calls to allow in a single execution
   * Prevents infinite loops
   * @default 10
   */
  maxToolCalls?: number;

  /**
   * Maximum execution time in milliseconds
   * @default 60000 (1 minute)
   */
  timeout?: number;

  /**
   * Conversation history for multi-turn interactions
   */
  messages?: AIMessage[];

  /**
   * Whether to save context after execution
   * @default true
   */
  saveContext?: boolean;
}

/**
 * Response from agent execution
 */
export interface AgentResponse {
  /**
   * The agent's text response
   */
  content: string;

  /**
   * Tool calls made during execution
   */
  toolCalls?: ToolCall[];

  /**
   * Results from executed tools
   */
  toolResults?: ToolResult[];

  /**
   * Token usage statistics
   */
  usage?: TokenUsage;

  /**
   * Cost information
   */
  cost?: CostInfo;

  /**
   * Updated context after execution
   */
  context?: Record<string, any>;

  /**
   * Model used for execution
   */
  model?: string;

  /**
   * Finish reason
   */
  finishReason?: 'stop' | 'length' | 'tool_calls' | 'content_filter' | 'timeout';

  /**
   * Whether execution was completed successfully
   */
  success: boolean;

  /**
   * Error information if execution failed
   */
  error?: {
    message: string;
    code?: string;
    details?: any;
  };

  /**
   * Session ID for this execution
   */
  sessionId?: string;

  /**
   * Execution duration in milliseconds
   */
  duration?: number;

  /**
   * Timestamp when execution started
   */
  timestamp: string;
}

/**
 * Callback for streaming agent responses
 */
export type AgentStreamChunkCallback = (chunk: {
  /**
   * Text delta/chunk
   */
  content?: string;

  /**
   * Tool call being made
   */
  toolCall?: ToolCall;

  /**
   * Tool result received
   */
  toolResult?: ToolResult;

  /**
   * Type of chunk
   */
  type: 'content' | 'tool_call' | 'tool_result' | 'thinking';
}) => void;

/**
 * Callback when agent streaming completes
 */
export type AgentStreamCompleteCallback = (response: AgentResponse) => void;

/**
 * Callback for agent streaming errors
 */
export type AgentStreamErrorCallback = (error: Error) => void;

/**
 * Options for streaming agent execution
 */
export interface AgentStreamOptions extends AgentExecuteOptions {
  /**
   * Callback for each chunk
   */
  onChunk: AgentStreamChunkCallback;

  /**
   * Callback when complete
   */
  onComplete?: AgentStreamCompleteCallback;

  /**
   * Callback for errors
   */
  onError?: AgentStreamErrorCallback;

  /**
   * Whether to stream tool execution updates
   * @default true
   */
  streamToolCalls?: boolean;
}

/**
 * Request analysis for intelligent routing
 */
export interface RequestAnalysis {
  /**
   * Whether the request requires tool usage
   */
  requiresTools: boolean;

  /**
   * Whether the request is multi-step
   */
  multiStep: boolean;

  /**
   * Whether cost optimization is a priority
   */
  costSensitive: boolean;

  /**
   * Whether OpenRouter is preferred provider
   */
  preferOpenRouter: boolean;

  /**
   * Estimated cost in credits
   */
  estimatedCost: number;

  /**
   * Complexity level of the request
   */
  complexity: 'simple' | 'moderate' | 'complex';

  /**
   * Recommended service to handle this request
   */
  recommendedService: 'unified' | 'agent';

  /**
   * Recommended model for this request
   */
  recommendedModel?: string;

  /**
   * Confidence score for the analysis (0-1)
   */
  confidence: number;

  /**
   * Detected tools that might be needed
   */
  suggestedTools?: string[];
}

/**
 * AI request that can be routed to different services
 */
export interface AIRequest {
  /**
   * The user's prompt/message
   */
  prompt: string;

  /**
   * Conversation history
   */
  messages?: AIMessage[];

  /**
   * Requested model
   */
  model?: string;

  /**
   * Available tools
   */
  tools?: string[];

  /**
   * User ID
   */
  userId?: string;

  /**
   * Additional options
   */
  options?: Partial<BaseAIOptions>;

  /**
   * Session context
   */
  context?: Record<string, any>;
}

/**
 * Context storage entry
 */
export interface ContextEntry {
  /**
   * Session ID
   */
  sessionId: string;

  /**
   * User ID
   */
  userId: string;

  /**
   * Context data
   */
  data: Record<string, any>;

  /**
   * Timestamp when created
   */
  createdAt: string;

  /**
   * Timestamp when last updated
   */
  updatedAt: string;

  /**
   * Expiration timestamp (optional)
   */
  expiresAt?: string;

  /**
   * Metadata about the context
   */
  metadata?: {
    /**
     * Application that created this context
     */
    appId?: string;

    /**
     * Tags for organization
     */
    tags?: string[];

    /**
     * Version for compatibility
     */
    version?: string;
  };
}

/**
 * Agent execution plan (for 'plan' permission mode)
 */
export interface ExecutionPlan {
  /**
   * Unique plan ID
   */
  id: string;

  /**
   * Steps in the execution plan
   */
  steps: Array<{
    /**
     * Step number
     */
    step: number;

    /**
     * Description of what this step does
     */
    description: string;

    /**
     * Tool to be called (if any)
     */
    tool?: string;

    /**
     * Tool input (if any)
     */
    input?: any;

    /**
     * Estimated cost for this step
     */
    estimatedCost?: number;

    /**
     * Whether this step requires approval
     */
    requiresApproval?: boolean;

    /**
     * Risk level of this step
     */
    riskLevel?: 'low' | 'medium' | 'high';
  }>;

  /**
   * Total estimated cost
   */
  totalEstimatedCost: number;

  /**
   * Total estimated duration in milliseconds
   */
  totalEstimatedDuration?: number;

  /**
   * Timestamp when plan was created
   */
  createdAt: string;

  /**
   * User ID who requested the plan
   */
  userId?: string;
}

/**
 * Tool registry entry
 */
export interface ToolRegistryEntry {
  /**
   * The MCP tool definition
   */
  tool: MCPTool;

  /**
   * Number of times this tool has been called
   */
  callCount: number;

  /**
   * Number of successful executions
   */
  successCount: number;

  /**
   * Number of failed executions
   */
  failureCount: number;

  /**
   * Average execution duration in milliseconds
   */
  averageDuration?: number;

  /**
   * Timestamp when registered
   */
  registeredAt: string;

  /**
   * Last time this tool was called
   */
  lastCalledAt?: string;

  /**
   * Whether this tool is currently enabled
   */
  enabled: boolean;
}

/**
 * Agent error types
 */
export class AgentError extends Error {
  constructor(
    message: string,
    public code: string,
    public details?: any
  ) {
    super(message);
    this.name = 'AgentError';
  }
}

export class ToolExecutionError extends AgentError {
  constructor(toolName: string, message: string, details?: any) {
    super(`Tool '${toolName}' execution failed: ${message}`, 'TOOL_EXECUTION_ERROR', details);
    this.name = 'ToolExecutionError';
  }
}

export class PermissionDeniedError extends AgentError {
  constructor(operation: string, details?: any) {
    super(`Permission denied for operation: ${operation}`, 'PERMISSION_DENIED', details);
    this.name = 'PermissionDeniedError';
  }
}

export class ContextError extends AgentError {
  constructor(message: string, details?: any) {
    super(message, 'CONTEXT_ERROR', details);
    this.name = 'ContextError';
  }
}

export class ToolNotFoundError extends AgentError {
  constructor(toolName: string) {
    super(`Tool '${toolName}' not found in registry`, 'TOOL_NOT_FOUND', { toolName });
    this.name = 'ToolNotFoundError';
  }
}

export class InvalidToolInputError extends AgentError {
  constructor(toolName: string, validationErrors: any) {
    super(
      `Invalid input for tool '${toolName}'`,
      'INVALID_TOOL_INPUT',
      { toolName, validationErrors }
    );
    this.name = 'InvalidToolInputError';
  }
}

export class ExecutionTimeoutError extends AgentError {
  constructor(timeout: number) {
    super(`Agent execution timed out after ${timeout}ms`, 'EXECUTION_TIMEOUT', { timeout });
    this.name = 'ExecutionTimeoutError';
  }
}

export class MaxToolCallsExceededError extends AgentError {
  constructor(maxCalls: number) {
    super(
      `Maximum number of tool calls (${maxCalls}) exceeded`,
      'MAX_TOOL_CALLS_EXCEEDED',
      { maxCalls }
    );
    this.name = 'MaxToolCallsExceededError';
  }
}

/**
 * Agent configuration
 */
export interface AgentConfig {
  /**
   * Default model for agent execution
   */
  defaultModel?: string;

  /**
   * Default permission mode
   */
  defaultPermissionMode?: PermissionMode;

  /**
   * Default maximum tool calls
   */
  defaultMaxToolCalls?: number;

  /**
   * Default execution timeout
   */
  defaultTimeout?: number;

  /**
   * Enable context persistence
   */
  enableContextPersistence?: boolean;

  /**
   * Context expiration time in milliseconds
   */
  contextExpirationMs?: number;

  /**
   * Enable tool usage tracking
   */
  enableToolTracking?: boolean;

  /**
   * Enable cost estimation
   */
  enableCostEstimation?: boolean;

  /**
   * Provider to use for agent execution
   */
  provider?: AIProvider;

  /**
   * Tool execution parallelism
   */
  allowParallelToolCalls?: boolean;

  /**
   * Maximum parallel tool calls
   */
  maxParallelToolCalls?: number;
}

/**
 * Agent service configuration (alias for AgentConfig)
 */
export type AgentServiceConfig = AgentConfig & {
  /**
   * Enable retries on failures
   */
  enableRetries?: boolean;

  /**
   * Maximum number of retries
   */
  maxRetries?: number;

  /**
   * Delay between retries in milliseconds
   */
  retryDelay?: number;

  /**
   * Enable cost tracking
   */
  enableCostTracking?: boolean;

  /**
   * Enable usage logging
   */
  enableUsageLogging?: boolean;

  /**
   * Tool timeout in milliseconds
   */
  toolTimeout?: number;

  /**
   * Maximum concurrent tools
   */
  maxConcurrentTools?: number;

  /**
   * Default max tokens
   */
  defaultMaxTokens?: number;
};

/**
 * Router configuration
 */
export interface RouterConfig {
  /**
   * Enable intelligent routing
   */
  enabled?: boolean;

  /**
   * Default service when routing is disabled
   */
  defaultService?: 'unified' | 'agent';

  /**
   * Confidence threshold for routing decisions (0-1)
   */
  confidenceThreshold?: number;

  /**
   * Enable cost-based routing
   */
  enableCostRouting?: boolean;

  /**
   * Enable complexity-based routing
   */
  enableComplexityRouting?: boolean;

  /**
   * Prefer agent service for tool-requiring requests
   */
  preferAgentForTools?: boolean;
}
