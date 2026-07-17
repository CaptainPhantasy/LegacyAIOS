/**
 * React Hooks for Agent Service
 *
 * Last updated: 2025-09-30
 * Agent: Agent-Hook-Implementer
 *
 * Purpose: Provides React hooks for using AgentService in components with
 * state management, loading indicators, error handling, and TypeScript safety.
 *
 * Integration:
 * - Wraps AgentService from /lib/agents/agent-service.ts
 * - Follows pattern from /lib/ai/client.ts useAI hook (lines 438-441)
 * - Provides helper hooks for common agent operations
 * - Manages async operations and component lifecycle
 * - Integrates with existing ProviderConfig and credits system
 */

import { useState, useCallback, useRef, useEffect } from 'react';
// TODO: AgentService needs to be refactored for client-side use via API routes
// import { AgentService } from '@/lib/agents/agent-service';
import type {
  AgentExecuteOptions,
  AgentStreamOptions,
  AgentResponse,
  MCPTool,
  PermissionMode,
  AgentServiceConfig,
} from '@/lib/agents/types';
import type { ProviderConfig } from '@/lib/ai/types';

// Temporary stub until AgentService is properly implemented for client-side
class AgentService {
  constructor(_config?: any) {
    console.warn('[AgentService] Client-side agent functionality not yet implemented');
  }
  async execute(_options: AgentExecuteOptions): Promise<AgentResponse> {
    throw new Error('Agent functionality requires server-side implementation');
  }
  async stream(_options: AgentStreamOptions): Promise<void> {
    throw new Error('Agent functionality requires server-side implementation');
  }
  registerTool(_tool: MCPTool): void {}
  unregisterTool(_name: string): void {}
  getTools(): MCPTool[] { return []; }
  getTool(_name: string): MCPTool | undefined { return undefined; }
  hasTool(_name: string): boolean { return false; }
}

/**
 * Hook configuration options
 */
export interface UseAgentOptions {
  /** User ID for credits tracking */
  userId?: string;
  /** Provider API keys configuration */
  providerConfig?: ProviderConfig;
  /** Agent service configuration */
  config?: Partial<AgentServiceConfig>;
  /** Default model to use */
  defaultModel?: string;
  /** Default permission mode */
  defaultPermissionMode?: PermissionMode;
  /** Auto-register tools on mount */
  autoRegisterTools?: MCPTool[];
}

/**
 * Agent execution state
 */
export interface AgentExecuteState {
  /** Current loading state */
  isLoading: boolean;
  /** Current error if any */
  error: Error | null;
  /** Last response */
  response: AgentResponse | null;
  /** Execution progress (0-1) */
  progress: number;
}

/**
 * Agent streaming state
 */
export interface AgentStreamState {
  /** Current streaming state */
  isStreaming: boolean;
  /** Current error if any */
  error: Error | null;
  /** Accumulated content */
  content: string;
  /** Current response metadata */
  response: AgentResponse | null;
  /** Streaming progress (0-1) */
  progress: number;
}

/**
 * Main hook for using Agent Service in React components
 *
 * @param options - Configuration options
 * @returns AgentService instance with helper methods
 *
 * @example
 * ```typescript
 * function MyComponent() {
 *   const agent = useAgent({
 *     userId: 'user-123',
 *     defaultModel: 'claude-3-5-sonnet-20241022',
 *     defaultPermissionMode: 'acceptEdits'
 *   });
 *
 *   const handleTask = async () => {
 *     const response = await agent.execute({
 *       prompt: 'Create a new file',
 *       tools: ['filesystem']
 *     });
 *     console.log(response);
 *   };
 *
 *   return <button onClick={handleTask}>Execute</button>;
 * }
 * ```
 */
export function useAgent(options?: UseAgentOptions): AgentService {
  // Create service instance ref (persists across re-renders)
  const serviceRef = useRef<AgentService | null>(null);

  // Initialize service if not already created
  if (!serviceRef.current) {
    serviceRef.current = new AgentService({
      userId: options?.userId,
      providerConfig: options?.providerConfig,
      defaultModel: options?.defaultModel,
      defaultPermissionMode: options?.defaultPermissionMode,
      ...options?.config,
    });
  }

  // Auto-register tools on mount
  useEffect(() => {
    if (options?.autoRegisterTools && serviceRef.current) {
      options.autoRegisterTools.forEach((tool) => {
        serviceRef.current!.registerTool(tool);
      });
    }
  }, [options?.autoRegisterTools]);

  return serviceRef.current;
}

/**
 * Hook for executing agent tasks with state management
 *
 * @param options - Agent hook configuration
 * @returns Execute function and state
 *
 * @example
 * ```typescript
 * function MyComponent() {
 *   const { execute, isLoading, error, response } = useAgentExecute({
 *     userId: 'user-123'
 *   });
 *
 *   const handleTask = async () => {
 *     const result = await execute({
 *       prompt: 'Analyze this code',
 *       tools: ['filesystem', 'analysis']
 *     });
 *     console.log(result);
 *   };
 *
 *   return (
 *     <div>
 *       <button onClick={handleTask} disabled={isLoading}>
 *         {isLoading ? 'Executing...' : 'Execute Task'}
 *       </button>
 *       {error && <div>Error: {error.message}</div>}
 *       {response && <div>{response.content}</div>}
 *     </div>
 *   );
 * }
 * ```
 */
export function useAgentExecute(options?: UseAgentOptions) {
  const agent = useAgent(options);
  const [state, setState] = useState<AgentExecuteState>({
    isLoading: false,
    error: null,
    response: null,
    progress: 0,
  });

  const execute = useCallback(
    async (executeOptions: AgentExecuteOptions): Promise<AgentResponse> => {
      setState({
        isLoading: true,
        error: null,
        response: null,
        progress: 0,
      });

      try {
        const response = await agent.execute(executeOptions);
        setState({
          isLoading: false,
          error: null,
          response,
          progress: 1,
        });
        return response;
      } catch (error) {
        const err = error instanceof Error ? error : new Error(String(error));
        setState({
          isLoading: false,
          error: err,
          response: null,
          progress: 0,
        });
        throw err;
      }
    },
    [agent]
  );

  const reset = useCallback(() => {
    setState({
      isLoading: false,
      error: null,
      response: null,
      progress: 0,
    });
  }, []);

  return {
    execute,
    reset,
    ...state,
  };
}

/**
 * Hook for streaming agent responses with state management
 *
 * @param options - Agent hook configuration
 * @returns Stream function and state
 *
 * @example
 * ```typescript
 * function MyComponent() {
 *   const { stream, isStreaming, content, error } = useAgentStream({
 *     userId: 'user-123'
 *   });
 *
 *   const handleStream = async () => {
 *     await stream({
 *       prompt: 'Write a long article about AI',
 *       tools: ['analysis'],
 *       onChunk: (chunk) => console.log('Chunk:', chunk),
 *       onToolCall: (tool) => console.log('Tool:', tool.name)
 *     });
 *   };
 *
 *   return (
 *     <div>
 *       <button onClick={handleStream} disabled={isStreaming}>
 *         {isStreaming ? 'Streaming...' : 'Start Stream'}
 *       </button>
 *       {error && <div>Error: {error.message}</div>}
 *       <div>{content}</div>
 *     </div>
 *   );
 * }
 * ```
 */
export function useAgentStream(options?: UseAgentOptions) {
  const agent = useAgent(options);
  const [state, setState] = useState<AgentStreamState>({
    isStreaming: false,
    error: null,
    content: '',
    response: null,
    progress: 0,
  });

  const stream = useCallback(
    async (streamOptions: Omit<AgentStreamOptions, 'onChunk' | 'onComplete' | 'onError'> & {
      onChunk?: AgentStreamOptions['onChunk'];
      onComplete?: AgentStreamOptions['onComplete'];
      onError?: AgentStreamOptions['onError'];
    }): Promise<void> => {
      setState({
        isStreaming: true,
        error: null,
        content: '',
        response: null,
        progress: 0,
      });

      try {
        await agent.stream({
          ...streamOptions,
          onChunk: (chunk) => {
            // Handle different chunk types
            if (chunk.type === 'content' && chunk.content) {
              setState((prev) => ({
                ...prev,
                content: prev.content + chunk.content,
              }));
            }
            // Always pass through to user's onChunk handler if provided
            streamOptions.onChunk?.(chunk);
          },
          onComplete: (response: AgentResponse) => {
            setState({
              isStreaming: false,
              error: null,
              content: response.content,
              response,
              progress: 1,
            });
            // Call user's onComplete handler if provided
            streamOptions.onComplete?.(response);
          },
          onError: (error: Error) => {
            setState({
              isStreaming: false,
              error,
              content: '',
              response: null,
              progress: 0,
            });
            // Call user's onError handler if provided
            streamOptions.onError?.(error);
          },
        });
      } catch (error) {
        const err = error instanceof Error ? error : new Error(String(error));
        setState({
          isStreaming: false,
          error: err,
          content: '',
          response: null,
          progress: 0,
        });
        throw err;
      }
    },
    [agent]
  );

  const reset = useCallback(() => {
    setState({
      isStreaming: false,
      error: null,
      content: '',
      response: null,
      progress: 0,
    });
  }, []);

  return {
    stream,
    reset,
    ...state,
  };
}

/**
 * Hook for managing agent tools
 *
 * @param options - Agent hook configuration
 * @returns Tool management functions
 *
 * @example
 * ```typescript
 * function MyComponent() {
 *   const { registerTool, unregisterTool, getTools, hasTool } = useAgentTools();
 *
 *   useEffect(() => {
 *     registerTool({
 *       name: 'custom_tool',
 *       description: 'My custom tool',
 *       inputSchema: { type: 'object', properties: {} },
 *       handler: async (input) => ({ result: 'success' })
 *     });
 *   }, []);
 *
 *   const tools = getTools();
 *
 *   return <div>Registered {tools.length} tools</div>;
 * }
 * ```
 */
export function useAgentTools(options?: UseAgentOptions) {
  const agent = useAgent(options);

  const registerTool = useCallback(
    (tool: MCPTool) => {
      agent.registerTool(tool);
    },
    [agent]
  );

  const unregisterTool = useCallback(
    (name: string) => {
      agent.unregisterTool(name);
    },
    [agent]
  );

  const getTools = useCallback(() => {
    return agent.getTools();
  }, [agent]);

  const getTool = useCallback(
    (name: string) => {
      return agent.getTool(name);
    },
    [agent]
  );

  const hasTool = useCallback(
    (name: string) => {
      return agent.hasTool(name);
    },
    [agent]
  );

  return {
    registerTool,
    unregisterTool,
    getTools,
    getTool,
    hasTool,
  };
}
