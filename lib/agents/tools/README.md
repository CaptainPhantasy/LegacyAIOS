# Agent SDK MCP Tools

**Last Updated**: 2025-09-30
**Status**: Phase 2 - WebContainer Tool Complete

## Overview

This directory contains MCP (Model Context Protocol) tools that enable AI agents to interact with the LegacyAI OS environment. Each tool provides specific capabilities that agents can use to accomplish tasks.

## WebContainer Tool

**File**: `webcontainer-tool.ts`
**Status**: ✅ Complete
**Version**: 1.0.0

### Purpose

Provides AI agents with code execution capabilities via WebContainer, a browser-based Node.js runtime. Enables agents to run JavaScript/TypeScript code, execute shell commands, install packages, and manage files.

### Features

#### 1. **Command Execution**
- Run JavaScript/TypeScript files with Node.js
- Execute shell commands (ls, cat, mkdir, echo, etc.)
- Install and manage npm packages
- Run build tools (webpack, vite, tsc, etc.)

#### 2. **Security**
- **Blocked Commands**: Prevents execution of dangerous commands
  - Destructive operations: `sudo`, `rm -rf /`, `chmod 777`
  - System modifications: `shutdown`, `reboot`, `mkfs`
  - Heavy package managers: `pip`, `conda`, `brew`
  - Direct network operations: `curl`, `wget`, `ssh`
- **Rate Limiting**: Maximum 10 commands per minute per user
- **Timeout Protection**: Default 30s, maximum 120s
- **Approval Required**: All executions require user approval

#### 3. **Rate Limiting**
- **Limit**: 10 commands per minute per user
- **Window**: Rolling 60-second window
- **Tracking**: Per-user call history with automatic cleanup
- **Feedback**: Returns remaining calls and reset time in response

#### 4. **Timeout Management**
- **Default**: 30,000ms (30 seconds)
- **Maximum**: 120,000ms (2 minutes)
- **Minimum**: 1,000ms (1 second)
- **Validation**: Automatically clamps to valid range

#### 5. **Result Capture**
- **stdout**: Standard output from command
- **stderr**: Standard error output
- **exitCode**: Process exit code (0 = success)
- **duration**: Execution time in milliseconds
- **rateLimit**: Remaining calls and reset time

### Usage

#### Input Schema

```typescript
{
  command: string;        // Required: Shell command to execute
  timeout?: number;       // Optional: Timeout in ms (default: 30000, max: 120000)
  cwd?: string;          // Optional: Working directory (default: /)
  env?: Record<string, string>; // Optional: Environment variables
}
```

#### Output Schema

```typescript
{
  stdout: string;        // Standard output
  stderr: string;        // Standard error
  exitCode: number;      // Process exit code
  command: string;       // Executed command
  duration: number;      // Execution time in ms
  blocked?: boolean;     // True if command was blocked
  rateLimit: {
    remaining: number;   // Remaining calls in current window
    resetIn: number;     // Time until rate limit resets (ms)
  }
}
```

### Examples

#### Example 1: Run JavaScript File

```typescript
// Input
{
  command: "node index.js"
}

// Output
{
  stdout: "Welcome to WebContainer!\nNode version: v18.0.0\nPlatform: linux\n",
  stderr: "",
  exitCode: 0,
  command: "node index.js",
  duration: 245,
  rateLimit: {
    remaining: 9,
    resetIn: 60000
  }
}
```

#### Example 2: List Files

```typescript
// Input
{
  command: "ls -la"
}

// Output
{
  stdout: "total 12\ndrwxr-xr-x 2 user user 4096 Sep 30 12:00 .\n...",
  stderr: "",
  exitCode: 0,
  command: "ls -la",
  duration: 156,
  rateLimit: {
    remaining: 8,
    resetIn: 55000
  }
}
```

#### Example 3: Install npm Package

```typescript
// Input
{
  command: "npm install lodash",
  timeout: 60000  // 60 second timeout for package installation
}

// Output
{
  stdout: "added 1 package in 2.3s\n",
  stderr: "",
  exitCode: 0,
  command: "npm install lodash",
  duration: 2345,
  rateLimit: {
    remaining: 7,
    resetIn: 52000
  }
}
```

#### Example 4: Create File

```typescript
// Input
{
  command: "echo \"export const greeting = 'Hello, World!';\" > greet.js"
}

// Output
{
  stdout: "",
  stderr: "",
  exitCode: 0,
  command: "echo \"export const greeting = 'Hello, World!';\" > greet.js",
  duration: 89,
  rateLimit: {
    remaining: 6,
    resetIn: 48000
  }
}
```

#### Example 5: Blocked Command

```typescript
// Input
{
  command: "sudo rm -rf /"
}

// Output
{
  stdout: "",
  stderr: "Command blocked for security: \"sudo rm -rf /\"\n\nThis command has been blocked to protect the WebContainer environment.\nBlocked commands include:\n- Destructive file operations (rm -rf /)\n- System modifications (sudo, chmod 777)\n- Heavy package managers (pip, conda, brew)\n- Direct network operations (curl, wget)\n\nFor npm packages, use: npm install <package>\nFor file operations, use standard Unix commands without destructive flags.",
  exitCode: 1,
  command: "sudo rm -rf /",
  duration: 12,
  blocked: true,
  rateLimit: {
    remaining: 5,
    resetIn: 45000
  }
}
```

#### Example 6: Rate Limit Exceeded

```typescript
// After 10 commands in a minute
// Input
{
  command: "ls"
}

// Error thrown
{
  error: "Rate limit exceeded. Maximum 10 commands per minute. Try again in 23 seconds."
}
```

### Integration

The WebContainer tool integrates with:

1. **WebContainer Manager** (`@/lib/webcontainer/manager.ts`)
   - Singleton manager for WebContainer instance
   - Handles boot, execution, file operations
   - Provides process management

2. **Blocked Commands** (`@/lib/webcontainer/blocked-commands.ts`)
   - Security list of dangerous commands
   - Pattern matching for command validation
   - User-friendly error messages

3. **Agent Types** (`@/lib/agents/types.ts`)
   - MCPTool interface definition
   - Tool permissions and metadata
   - JSON Schema validation

### Security Considerations

#### Blocked Commands List
- **File Operations**: `rm -rf /`, `rm -rf ~`, `rm -rf *`, `dd`
- **System Commands**: `sudo`, `su`, `passwd`, `chown`, `chmod 777`
- **System Modification**: `mkfs`, `fdisk`, `shutdown`, `reboot`
- **Package Managers**: `pip`, `conda`, `brew`, `apt`, `yum`
- **Network Operations**: `curl`, `wget`, `ssh`, `telnet`, `nc`
- **Process Control**: `kill -9 -1`, `killall`, `pkill`

#### Rate Limiting Strategy
- **Per-User**: Each user has independent rate limits
- **Rolling Window**: 60-second rolling window for call counting
- **Automatic Cleanup**: Old calls are automatically removed
- **Graceful Degradation**: Returns clear error with retry time

#### Timeout Protection
- **Default**: 30 seconds for most commands
- **Extended**: Up to 120 seconds for package installation
- **Automatic**: Commands that exceed timeout are terminated
- **Clear Feedback**: Timeout errors return standard exit code 124

### Error Handling

The tool handles the following error scenarios:

1. **Blocked Commands**: Returns error in stderr with exit code 1
2. **Rate Limit**: Throws error with retry time
3. **Timeout**: Returns timeout message in stderr with exit code 124
4. **Execution Failure**: Captures error message in stderr
5. **Invalid Input**: Validates and clamps timeout values

### Testing

To test the WebContainer tool:

```typescript
import { webContainerTool } from '@/lib/agents/tools/webcontainer-tool';

// Test basic command execution
const result = await webContainerTool.handler({
  command: 'echo "Hello, World!"'
});

console.log(result.stdout); // "Hello, World!\n"
console.log(result.exitCode); // 0
```

### Future Enhancements

Potential improvements for future versions:

1. **User Context**: Extract user ID from execution context instead of using default
2. **Streaming Output**: Support streaming stdout/stderr for long-running commands
3. **Process Management**: Allow agents to spawn and manage background processes
4. **File Watching**: Support watching files for changes during execution
5. **Resource Limits**: Add memory and CPU usage tracking
6. **Audit Logging**: Log all command executions to database
7. **Custom Blocklists**: Allow users to define custom blocked commands
8. **Parallel Execution**: Support running multiple commands concurrently

## Upcoming Tools

### FileSystem Tool
**Status**: 📋 Planned
**Purpose**: Direct file system access (read, write, list, delete, move)

### AppControl Tool
**Status**: 📋 Planned
**Purpose**: Launch, close, and manage LegacyAI OS applications

### DataStore Tool
**Status**: 📋 Planned
**Purpose**: Access Supabase data (notes, tasks, contacts, calendar)

### Analysis Tool
**Status**: 📋 Planned
**Purpose**: Content analysis using AI (sentiment, tags, summary, entities)

## Development Guidelines

When creating new tools:

1. **Follow MCPTool Interface**: Implement all required fields
2. **Add Security**: Include permissions, rate limiting, approval requirements
3. **Provide Examples**: Include 3-5 usage examples in the tool definition
4. **Document Thoroughly**: Add comprehensive JSDoc comments
5. **Error Handling**: Gracefully handle all error scenarios
6. **Type Safety**: Use strict TypeScript types throughout
7. **Integration**: Use existing LegacyAI OS services and patterns
8. **Testing**: Write unit tests for tool handlers

## Architecture

```
lib/agents/tools/
├── README.md                    # This file
├── webcontainer-tool.ts         # ✅ WebContainer execution tool
├── filesystem-tool.ts           # 📋 Planned
├── app-control-tool.ts          # 📋 Planned
├── datastore-tool.ts            # 📋 Planned
├── analysis-tool.ts             # 📋 Planned
└── index.ts                     # Tool registry and exports
```

## References

- **Types**: [`../types.ts`](../types.ts)
- **WebContainer Manager**: [`../../webcontainer/manager.ts`](../../webcontainer/manager.ts)
- **Blocked Commands**: [`../../webcontainer/blocked-commands.ts`](../../webcontainer/blocked-commands.ts)
