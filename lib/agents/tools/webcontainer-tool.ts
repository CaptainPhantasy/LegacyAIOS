/**
 * WebContainer Tool for Agent SDK
 *
 * Last updated: 2025-09-30
 * Agent: Phase2-MCPTools-WebContainer
 *
 * Purpose: Provides AI agents with code execution capabilities via WebContainer.
 * Supports command execution with timeout protection, rate limiting, and security checks.
 *
 * Integration: Uses existing WebContainerManager from @/lib/webcontainer/manager.ts
 * and follows blocked commands security list from @/lib/webcontainer/blocked-commands.ts
 */

import type { MCPTool, JSONSchema } from '@/lib/agents/types';
import { webcontainer } from '@/lib/webcontainer/manager';
import { isCommandBlocked, getBlockedCommandMessage } from '@/lib/webcontainer/blocked-commands';

/**
 * Rate limiter for WebContainer tool
 * Tracks command executions per user per minute
 */
class RateLimiter {
  private calls: Map<string, number[]> = new Map();
  private readonly windowMs = 60000; // 1 minute
  private readonly maxCalls: number;

  constructor(maxCallsPerMinute: number) {
    this.maxCalls = maxCallsPerMinute;
  }

  /**
   * Check if user is within rate limit
   */
  checkLimit(userId: string): boolean {
    const now = Date.now();
    const userCalls = this.calls.get(userId) || [];

    // Filter out calls outside the window
    const recentCalls = userCalls.filter(time => now - time < this.windowMs);

    if (recentCalls.length >= this.maxCalls) {
      return false;
    }

    // Update calls
    recentCalls.push(now);
    this.calls.set(userId, recentCalls);

    return true;
  }

  /**
   * Get remaining calls for user
   */
  getRemainingCalls(userId: string): number {
    const now = Date.now();
    const userCalls = this.calls.get(userId) || [];
    const recentCalls = userCalls.filter(time => now - time < this.windowMs);
    return Math.max(0, this.maxCalls - recentCalls.length);
  }

  /**
   * Get time until next call is available
   */
  getTimeUntilReset(userId: string): number {
    const now = Date.now();
    const userCalls = this.calls.get(userId) || [];
    const recentCalls = userCalls.filter(time => now - time < this.windowMs);

    if (recentCalls.length === 0) {
      return 0;
    }

    const oldestCall = Math.min(...recentCalls);
    return Math.max(0, this.windowMs - (now - oldestCall));
  }
}

/**
 * WebContainer tool input schema
 */
const webContainerInputSchema: JSONSchema = {
  type: 'object',
  properties: {
    command: {
      type: 'string',
      description: 'Shell command to execute in the WebContainer environment',
      minLength: 1,
    },
    timeout: {
      type: 'number',
      description: 'Maximum execution time in milliseconds (default: 30000, max: 120000)',
      minimum: 1000,
      maximum: 120000,
      default: 30000,
    },
    cwd: {
      type: 'string',
      description: 'Working directory for command execution (default: /)',
      default: '/',
    },
    env: {
      type: 'object',
      description: 'Environment variables to set for command execution',
      additionalProperties: {
        type: 'string',
      },
    },
  },
  required: ['command'],
};

/**
 * WebContainer tool handler input type
 */
interface WebContainerInput {
  command: string;
  timeout?: number;
  cwd?: string;
  env?: Record<string, string>;
}

/**
 * WebContainer tool handler result type
 */
interface WebContainerResult {
  stdout: string;
  stderr: string;
  exitCode: number;
  command: string;
  duration: number;
  blocked?: boolean;
  rateLimit?: {
    remaining: number;
    resetIn: number;
  };
}

/**
 * Rate limiter instance (10 calls per minute)
 */
const rateLimiter = new RateLimiter(10);

/**
 * WebContainer tool handler
 */
async function webContainerHandler(input: WebContainerInput): Promise<WebContainerResult> {
  const startTime = Date.now();

  // Get user ID from context (would be passed via tool execution context)
  // For now, we'll use a default user ID - this should be enhanced when integrated
  const userId = 'default-user'; // TODO: Get from execution context

  // Rate limiting check
  if (!rateLimiter.checkLimit(userId)) {
    const resetIn = rateLimiter.getTimeUntilReset(userId);
    throw new Error(
      `Rate limit exceeded. Maximum 10 commands per minute. ` +
      `Try again in ${Math.ceil(resetIn / 1000)} seconds.`
    );
  }

  const { command, timeout = 30000, cwd = '/', env } = input;

  // Validate timeout
  const validTimeout = Math.min(Math.max(timeout, 1000), 120000);

  // Security check - blocked commands
  if (isCommandBlocked(command)) {
    const duration = Date.now() - startTime;
    return {
      stdout: '',
      stderr: getBlockedCommandMessage(command),
      exitCode: 1,
      command,
      duration,
      blocked: true,
      rateLimit: {
        remaining: rateLimiter.getRemainingCalls(userId),
        resetIn: rateLimiter.getTimeUntilReset(userId),
      },
    };
  }

  try {
    // Execute command via WebContainer manager
    const result = await webcontainer.execute(command, {
      timeout: validTimeout,
      cwd,
      env,
    });

    const duration = Date.now() - startTime;

    return {
      stdout: result.stdout,
      stderr: result.stderr,
      exitCode: result.exitCode,
      command,
      duration,
      rateLimit: {
        remaining: rateLimiter.getRemainingCalls(userId),
        resetIn: rateLimiter.getTimeUntilReset(userId),
      },
    };
  } catch (error: any) {
    const duration = Date.now() - startTime;

    // Handle timeout errors
    if (error.message?.includes('timeout')) {
      return {
        stdout: '',
        stderr: `Command timed out after ${validTimeout}ms`,
        exitCode: 124, // Standard timeout exit code
        command,
        duration,
        rateLimit: {
          remaining: rateLimiter.getRemainingCalls(userId),
          resetIn: rateLimiter.getTimeUntilReset(userId),
        },
      };
    }

    // Handle other execution errors
    return {
      stdout: '',
      stderr: error.message || 'Command execution failed',
      exitCode: 1,
      command,
      duration,
      rateLimit: {
        remaining: rateLimiter.getRemainingCalls(userId),
        resetIn: rateLimiter.getTimeUntilReset(userId),
      },
    };
  }
}

/**
 * WebContainer MCP Tool Definition
 *
 * Enables AI agents to execute code in a browser-based Node.js runtime.
 *
 * Security Features:
 * - Blocked commands list (sudo, rm -rf, etc.)
 * - Rate limiting (10 commands per minute)
 * - Timeout protection (default 30s, max 120s)
 * - Requires approval for all executions
 *
 * Capabilities:
 * - Run JavaScript/TypeScript code
 * - Execute shell commands (ls, cat, mkdir, etc.)
 * - Install npm packages
 * - Run build tools and scripts
 * - Capture stdout, stderr, exit code
 */
export const webContainerTool: MCPTool = {
  name: 'webcontainer',
  description: `Execute code in browser-based Node.js runtime (WebContainer).

Supports:
- Running JavaScript/TypeScript files with node
- Shell commands: ls, cat, mkdir, echo, grep, etc.
- npm commands: npm install, npm run, npm test
- File operations: creating, reading, listing files
- Build tools: webpack, vite, tsc, etc.

Security:
- Blocked commands: sudo, rm -rf /, system modifications
- Rate limit: 10 commands per minute
- Timeout: 30s default, 120s maximum
- Sandboxed environment

Examples:
- node index.js
- npm install lodash
- ls -la
- cat package.json
- mkdir src && echo "console.log('hello')" > src/index.js

Output includes stdout, stderr, exit code, and execution duration.`,

  inputSchema: webContainerInputSchema,

  handler: webContainerHandler,

  permissions: {
    requiresApproval: true,
    rateLimit: 10, // per minute
    timeout: 30000, // 30 seconds default
    requiredScopes: ['webcontainer:execute'],
  },

  version: '1.0.0',
  category: 'execution',

  examples: [
    {
      description: 'Run a JavaScript file',
      input: {
        command: 'node index.js',
      },
      output: {
        stdout: 'Welcome to WebContainer!\nNode version: v18.0.0\nPlatform: linux\n',
        stderr: '',
        exitCode: 0,
        command: 'node index.js',
        duration: 245,
      },
    },
    {
      description: 'List files in current directory',
      input: {
        command: 'ls -la',
      },
      output: {
        stdout: 'total 12\ndrwxr-xr-x 2 user user 4096 Sep 30 12:00 .\ndrwxr-xr-x 3 user user 4096 Sep 30 12:00 ..\n-rw-r--r-- 1 user user  215 Sep 30 12:00 index.js\n-rw-r--r-- 1 user user  312 Sep 30 12:00 package.json\n',
        stderr: '',
        exitCode: 0,
        command: 'ls -la',
        duration: 156,
      },
    },
    {
      description: 'Install npm package',
      input: {
        command: 'npm install lodash',
        timeout: 60000,
      },
      output: {
        stdout: 'added 1 package in 2.3s\n',
        stderr: '',
        exitCode: 0,
        command: 'npm install lodash',
        duration: 2345,
      },
    },
    {
      description: 'Create file with echo',
      input: {
        command: 'echo "export const greeting = \'Hello, World!\';" > greet.js',
      },
      output: {
        stdout: '',
        stderr: '',
        exitCode: 0,
        command: 'echo "export const greeting = \'Hello, World!\';" > greet.js',
        duration: 89,
      },
    },
    {
      description: 'Blocked command attempt',
      input: {
        command: 'sudo rm -rf /',
      },
      output: {
        stdout: '',
        stderr: 'Command blocked for security: "sudo rm -rf /"\n\nThis command has been blocked to protect the WebContainer environment.\nBlocked commands include:\n- Destructive file operations (rm -rf /)\n- System modifications (sudo, chmod 777)\n- Heavy package managers (pip, conda, brew)\n- Direct network operations (curl, wget)\n\nFor npm packages, use: npm install <package>\nFor file operations, use standard Unix commands without destructive flags.',
        exitCode: 1,
        command: 'sudo rm -rf /',
        duration: 12,
        blocked: true,
      },
    },
  ],
};

/**
 * Export handler and schema for testing/reuse
 */
export { webContainerHandler, webContainerInputSchema };

/**
 * Export rate limiter for testing/monitoring
 */
export { rateLimiter };
