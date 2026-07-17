/**
 * Agent Configuration and Constants
 *
 * Last updated: 2025-09-30
 * Agent: Phase1-ConfigAgent
 *
 * Purpose: Defines default agent configurations, tool permissions, rate limits,
 * and agent presets for common use cases.
 *
 * Integration: Used by AgentService to configure agent behavior, tool access,
 * and permission modes. Follows the pattern established in unified-service.ts.
 */

/**
 * Permission modes for agent execution
 */
export type PermissionMode = 'default' | 'acceptEdits' | 'bypassPermissions' | 'plan';

/**
 * Default agent configuration values
 */
export const DEFAULT_AGENT_CONFIG = {
  // Model configuration
  defaultModel: 'anthropic/claude-3.5-sonnet',
  fallbackModel: 'openai/gpt-4o-mini',

  // Temperature and token limits
  defaultTemperature: 0.7,
  defaultMaxTokens: 2000,
  maxContextTokens: 100000, // Maximum context window

  // Retry and timeout configuration
  enableRetries: true,
  maxRetries: 3,
  retryDelay: 1000, // milliseconds
  defaultTimeout: 30000, // 30 seconds
  toolExecutionTimeout: 60000, // 60 seconds for tool execution

  // Permission and safety
  defaultPermissionMode: 'default' as PermissionMode,
  requireApprovalForDestructive: true,
  enableSandbox: true,

  // Cost and usage tracking
  enableCostTracking: true,
  enableUsageLogging: true,
  enableToolLogging: true,

  // Context management
  enableContextPersistence: true,
  maxContextSize: 50000, // characters
  contextCompressionThreshold: 40000,

  // Tool configuration
  enableToolCaching: true,
  maxConcurrentTools: 5,
  toolResultMaxSize: 10000, // characters
} as const;

/**
 * Tool permission configuration
 */
export interface ToolPermissions {
  requiresApproval?: boolean;
  allowedUsers?: string[];
  rateLimit?: number; // requests per minute
  maxConcurrent?: number;
  timeout?: number; // milliseconds
  costMultiplier?: number; // Additional cost factor
}

/**
 * Default tool permissions by tool name
 */
export const DEFAULT_TOOL_PERMISSIONS: Record<string, ToolPermissions> = {
  // Filesystem tool - requires approval for write operations
  filesystem: {
    requiresApproval: true,
    rateLimit: 30, // 30 operations per minute
    maxConcurrent: 3,
    timeout: 5000,
    costMultiplier: 1.0,
  },

  // App control - safe to auto-execute
  app_control: {
    requiresApproval: false,
    rateLimit: 20,
    maxConcurrent: 5,
    timeout: 3000,
    costMultiplier: 0.5,
  },

  // Datastore - requires approval for mutations
  datastore: {
    requiresApproval: true,
    rateLimit: 20,
    maxConcurrent: 3,
    timeout: 10000,
    costMultiplier: 1.5,
  },

  // WebContainer - requires approval, higher cost
  webcontainer: {
    requiresApproval: true,
    rateLimit: 10,
    maxConcurrent: 2,
    timeout: 60000,
    costMultiplier: 2.0,
  },

  // Analysis - safe, no approval needed
  analysis: {
    requiresApproval: false,
    rateLimit: 30,
    maxConcurrent: 5,
    timeout: 15000,
    costMultiplier: 1.0,
  },

  // Search - safe, no approval needed
  search: {
    requiresApproval: false,
    rateLimit: 40,
    maxConcurrent: 5,
    timeout: 5000,
    costMultiplier: 0.5,
  },

  // Code generation - requires approval
  code_generation: {
    requiresApproval: true,
    rateLimit: 15,
    maxConcurrent: 2,
    timeout: 30000,
    costMultiplier: 1.5,
  },

  // Test generation - requires approval
  test_generation: {
    requiresApproval: true,
    rateLimit: 15,
    maxConcurrent: 2,
    timeout: 30000,
    costMultiplier: 1.5,
  },
};

/**
 * Rate limit configuration per permission mode
 */
export const RATE_LIMITS_BY_MODE: Record<PermissionMode, { requestsPerMinute: number; requestsPerHour: number }> = {
  default: {
    requestsPerMinute: 20,
    requestsPerHour: 500,
  },
  acceptEdits: {
    requestsPerMinute: 30,
    requestsPerHour: 800,
  },
  bypassPermissions: {
    requestsPerMinute: 40,
    requestsPerHour: 1000,
  },
  plan: {
    requestsPerMinute: 10,
    requestsPerHour: 200,
  },
};

/**
 * Agent preset configuration for common use cases
 */
export interface AgentPreset {
  name: string;
  description: string;
  model: string;
  temperature: number;
  maxTokens: number;
  permissionMode: PermissionMode;
  tools: string[];
  systemPrompt: string;
  contextSettings?: {
    maxSize?: number;
    compressionThreshold?: number;
  };
}

/**
 * Predefined agent presets
 */
export const AGENT_PRESETS: Record<string, AgentPreset> = {
  'code-assistant': {
    name: 'Code Assistant',
    description: 'AI agent optimized for code analysis, generation, and debugging',
    model: 'anthropic/claude-3.5-sonnet',
    temperature: 0.3,
    maxTokens: 4000,
    permissionMode: 'acceptEdits',
    tools: ['filesystem', 'analysis', 'code_generation', 'test_generation', 'search'],
    systemPrompt: 'You are an expert code assistant. Analyze code, suggest improvements, generate tests, and help debug issues. Always follow best practices and provide clear explanations.',
    contextSettings: {
      maxSize: 60000,
      compressionThreshold: 50000,
    },
  },

  'diagnostics': {
    name: 'Diagnostics Agent',
    description: 'AI agent for diagnosing errors and suggesting fixes',
    model: 'anthropic/claude-3.5-sonnet',
    temperature: 0.4,
    maxTokens: 3000,
    permissionMode: 'default',
    tools: ['webcontainer', 'filesystem', 'analysis', 'search'],
    systemPrompt: 'You are an expert at diagnosing errors and problems. Analyze error messages, stack traces, and logs to identify root causes and suggest concrete fixes. Be precise and actionable.',
  },

  'automation': {
    name: 'Automation Agent',
    description: 'AI agent for automating tasks and workflows',
    model: 'anthropic/claude-3.5-sonnet',
    temperature: 0.5,
    maxTokens: 3000,
    permissionMode: 'plan',
    tools: ['app_control', 'datastore', 'filesystem', 'webcontainer', 'analysis'],
    systemPrompt: 'You are an automation expert. Plan and execute multi-step tasks efficiently. Break down complex workflows into smaller steps, handle errors gracefully, and provide progress updates.',
  },

  'data-analyst': {
    name: 'Data Analyst',
    description: 'AI agent for analyzing and visualizing data',
    model: 'openai/gpt-4o',
    temperature: 0.6,
    maxTokens: 3000,
    permissionMode: 'default',
    tools: ['datastore', 'analysis', 'search'],
    systemPrompt: 'You are a data analyst. Query, analyze, and summarize data from various sources. Identify patterns, trends, and insights. Present findings clearly and concisely.',
  },

  'content-creator': {
    name: 'Content Creator',
    description: 'AI agent for generating and editing content',
    model: 'anthropic/claude-3.5-sonnet',
    temperature: 0.8,
    maxTokens: 4000,
    permissionMode: 'default',
    tools: ['analysis', 'search'],
    systemPrompt: 'You are a creative content writer. Generate engaging, well-structured content. Adapt tone and style to the audience. Focus on clarity, readability, and impact.',
  },

  'research-assistant': {
    name: 'Research Assistant',
    description: 'AI agent for research and information gathering',
    model: 'openai/gpt-4o',
    temperature: 0.5,
    maxTokens: 3000,
    permissionMode: 'default',
    tools: ['search', 'analysis', 'datastore'],
    systemPrompt: 'You are a research assistant. Gather, synthesize, and summarize information from multiple sources. Verify facts, cite sources, and provide comprehensive answers.',
  },

  'task-planner': {
    name: 'Task Planner',
    description: 'AI agent for planning and organizing tasks',
    model: 'openai/gpt-4o-mini',
    temperature: 0.6,
    maxTokens: 2000,
    permissionMode: 'plan',
    tools: ['datastore', 'app_control', 'analysis'],
    systemPrompt: 'You are a task planning expert. Break down complex goals into actionable steps. Prioritize tasks, estimate effort, and suggest efficient workflows. Be organized and systematic.',
  },

  'general-purpose': {
    name: 'General Purpose',
    description: 'Balanced AI agent for general tasks',
    model: 'anthropic/claude-3.5-sonnet',
    temperature: 0.7,
    maxTokens: 2000,
    permissionMode: 'default',
    tools: ['filesystem', 'app_control', 'datastore', 'analysis', 'search'],
    systemPrompt: 'You are a helpful AI assistant. Handle a wide variety of tasks efficiently. Be clear, accurate, and user-focused. Ask for clarification when needed.',
  },
};

/**
 * Cost multipliers by permission mode
 * Modes that require more oversight have higher costs
 */
export const COST_MULTIPLIERS_BY_MODE: Record<PermissionMode, number> = {
  default: 1.0,
  acceptEdits: 1.2,
  bypassPermissions: 1.5,
  plan: 0.8, // Planning is cheaper as it doesn't execute
};

/**
 * Context compression settings
 */
export const CONTEXT_COMPRESSION_CONFIG = {
  enabled: true,
  threshold: 40000, // characters
  targetSize: 30000, // characters after compression
  strategy: 'summarize' as 'summarize' | 'truncate',
  preserveRecent: true,
  recentMessageCount: 10,
};

/**
 * Tool execution configuration
 */
export const TOOL_EXECUTION_CONFIG = {
  maxConcurrent: 5,
  defaultTimeout: 30000, // 30 seconds
  maxRetries: 2,
  retryDelay: 2000, // 2 seconds
  enableDryRun: true,
  requireConfirmation: ['filesystem.write', 'filesystem.delete', 'datastore.delete', 'webcontainer.execute'],
};

/**
 * Sandbox configuration for code execution
 */
export const SANDBOX_CONFIG = {
  enabled: true,
  blockedCommands: ['rm -rf', 'sudo', 'chmod', 'chown', 'mkfs', 'dd'],
  blockedPaths: ['/etc', '/sys', '/proc', '/boot', '/root'],
  maxMemory: 512, // MB
  maxCpu: 50, // Percentage
  networkAccess: true,
  fileSystemAccess: 'sandboxed' as 'sandboxed' | 'full' | 'none',
};

/**
 * Logging configuration
 */
export const LOGGING_CONFIG = {
  enableAgentLogs: true,
  enableToolLogs: true,
  enablePerformanceLogs: true,
  logLevel: 'info' as 'debug' | 'info' | 'warn' | 'error',
  maxLogSize: 1000000, // 1MB
  retentionDays: 30,
};

/**
 * Error handling configuration
 */
export const ERROR_CONFIG = {
  enableRetries: true,
  maxRetries: 3,
  retryableErrors: ['rate_limit', 'timeout', 'network_error', 'service_unavailable'],
  gracefulFallback: true,
  fallbackModel: 'openai/gpt-4o-mini',
  errorReporting: true,
};

/**
 * Helper function to get tool permissions
 */
export function getToolPermissions(toolName: string): ToolPermissions {
  return DEFAULT_TOOL_PERMISSIONS[toolName] || {
    requiresApproval: false,
    rateLimit: 20,
    maxConcurrent: 3,
    timeout: 10000,
    costMultiplier: 1.0,
  };
}

/**
 * Helper function to get agent preset by name
 */
export function getAgentPreset(presetName: string): AgentPreset | undefined {
  return AGENT_PRESETS[presetName];
}

/**
 * Helper function to check if a tool requires approval
 */
export function requiresApproval(toolName: string, permissionMode: PermissionMode): boolean {
  if (permissionMode === 'bypassPermissions') return false;
  if (permissionMode === 'plan') return true; // Plans always need approval

  const permissions = getToolPermissions(toolName);
  return permissions.requiresApproval ?? false;
}

/**
 * Helper function to get rate limit for permission mode
 */
export function getRateLimit(permissionMode: PermissionMode): { requestsPerMinute: number; requestsPerHour: number } {
  return RATE_LIMITS_BY_MODE[permissionMode];
}

/**
 * Helper function to calculate total cost multiplier
 */
export function calculateCostMultiplier(
  permissionMode: PermissionMode,
  tools: string[]
): number {
  const modeMultiplier = COST_MULTIPLIERS_BY_MODE[permissionMode];
  const toolMultipliers = tools.map(tool => getToolPermissions(tool).costMultiplier || 1.0);
  const avgToolMultiplier = toolMultipliers.length > 0
    ? toolMultipliers.reduce((sum, m) => sum + m, 0) / toolMultipliers.length
    : 1.0;

  return modeMultiplier * avgToolMultiplier;
}

/**
 * Export all configurations as a single object for convenience
 */
export const AgentConfig = {
  DEFAULT: DEFAULT_AGENT_CONFIG,
  TOOL_PERMISSIONS: DEFAULT_TOOL_PERMISSIONS,
  RATE_LIMITS: RATE_LIMITS_BY_MODE,
  PRESETS: AGENT_PRESETS,
  COST_MULTIPLIERS: COST_MULTIPLIERS_BY_MODE,
  CONTEXT_COMPRESSION: CONTEXT_COMPRESSION_CONFIG,
  TOOL_EXECUTION: TOOL_EXECUTION_CONFIG,
  SANDBOX: SANDBOX_CONFIG,
  LOGGING: LOGGING_CONFIG,
  ERROR: ERROR_CONFIG,

  // Helper functions
  getToolPermissions,
  getAgentPreset,
  requiresApproval,
  getRateLimit,
  calculateCostMultiplier,
} as const;
