/**
 * MCP Server Setup - In-Process Model Context Protocol Server
 *
 * Last updated: 2025-09-30
 * Agent: Phase2-MCPServer-Agent
 *
 * Purpose: Sets up an in-process MCP (Model Context Protocol) server with all available
 * tools for the LegacyAI OS Agent SDK. This server manages tool registration and provides
 * a centralized interface for all MCP tool operations.
 *
 * Integration: Uses @anthropic-ai/claude-agent-sdk to create MCP server and registers
 * all tools from /lib/agents/tools/ directory. Provides convenience functions for
 * accessing registered tools.
 */

import { createSdkMcpServer } from '@anthropic-ai/claude-agent-sdk';
import type { MCPTool } from '@/lib/agents/types';

// Import all MCP tools
import { analysisTool } from '@/lib/agents/tools/analysis-tool';
import { appControlTool } from '@/lib/agents/tools/app-control-tool';
import { webContainerTool } from '@/lib/agents/tools/webcontainer-tool';
import { fileSystemTool } from '@/lib/agents/tools/filesystem-tool';
import { dataStoreTool } from '@/lib/agents/tools/datastore-tool';

/**
 * MCP Server configuration
 */
const MCP_SERVER_CONFIG = {
  name: 'legacyai-os-mcp-server',
  version: '1.0.0',
  description: 'MCP server for LegacyAI OS with filesystem, app control, data, execution, and analysis tools',
};

/**
 * All registered tools
 * This array contains all MCP tools available to the agent
 */
const registeredTools: MCPTool[] = [
  analysisTool,
  appControlTool,
  webContainerTool,
  fileSystemTool,
  dataStoreTool,
];

/**
 * Create MCP server instance with all tools registered
 *
 * The server is configured with:
 * - Name: legacyai-os-mcp-server
 * - Version: 1.0.0
 * - All available tools from the tools directory
 *
 * Tools registered:
 * 1. analysis - AI-powered content analysis (sentiment, tags, summary, entities, etc.)
 * 2. app_control - Application lifecycle management (launch, close, focus, etc.)
 * 3. webcontainer - Code execution in browser-based Node.js runtime
 * 4. filesystem - File system operations (read, write, list, delete, move, copy)
 * 5. datastore - Database operations (query, create, update, delete for notes, tasks, contacts, etc.)
 */
const mcpServer = createSdkMcpServer({
  name: MCP_SERVER_CONFIG.name,
  version: MCP_SERVER_CONFIG.version,
  tools: registeredTools.map((tool) => ({
    name: tool.name,
    description: tool.description,
    inputSchema: tool.inputSchema,
    handler: tool.handler,
  })),
});

/**
 * Get all registered tools
 *
 * @returns Array of all registered MCP tools
 *
 * @example
 * ```typescript
 * const tools = getAllTools();
 * console.log(`${tools.length} tools registered`);
 * tools.forEach(tool => {
 *   console.log(`- ${tool.name}: ${tool.description}`);
 * });
 * ```
 */
export function getAllTools(): MCPTool[] {
  return [...registeredTools];
}

/**
 * Get tool by name
 *
 * @param name - Tool name to retrieve
 * @returns MCP tool definition or undefined if not found
 *
 * @example
 * ```typescript
 * const analysisTool = getToolByName('analysis');
 * if (analysisTool) {
 *   console.log(`Found tool: ${analysisTool.name}`);
 * }
 * ```
 */
export function getToolByName(name: string): MCPTool | undefined {
  return registeredTools.find((tool) => tool.name === name);
}

/**
 * Get all tool names
 *
 * @returns Array of registered tool names
 *
 * @example
 * ```typescript
 * const toolNames = getToolNames();
 * console.log('Available tools:', toolNames.join(', '));
 * ```
 */
export function getToolNames(): string[] {
  return registeredTools.map((tool) => tool.name);
}

/**
 * Get tools by category
 *
 * @param category - Category to filter by
 * @returns Array of tools in the specified category
 *
 * @example
 * ```typescript
 * const aiTools = getToolsByCategory('ai');
 * const appTools = getToolsByCategory('app-control');
 * ```
 */
export function getToolsByCategory(category: string): MCPTool[] {
  return registeredTools.filter((tool) => tool.category === category);
}

/**
 * Get tool statistics
 *
 * @returns Object containing statistics about registered tools
 *
 * @example
 * ```typescript
 * const stats = getToolStats();
 * console.log(`Total tools: ${stats.totalTools}`);
 * console.log('Categories:', stats.categories);
 * ```
 */
export function getToolStats(): {
  totalTools: number;
  categories: string[];
  toolsByCategory: Record<string, number>;
  toolsRequiringApproval: number;
  toolsWithRateLimit: number;
} {
  const categorySet = new Set(registeredTools.map((t) => t.category).filter(Boolean));
  const categories = Array.from(categorySet);
  const toolsByCategory: Record<string, number> = {};

  categories.forEach((category) => {
    toolsByCategory[category!] = registeredTools.filter((t) => t.category === category).length;
  });

  return {
    totalTools: registeredTools.length,
    categories: categories as string[],
    toolsByCategory,
    toolsRequiringApproval: registeredTools.filter((t) => t.permissions?.requiresApproval).length,
    toolsWithRateLimit: registeredTools.filter((t) => t.permissions?.rateLimit).length,
  };
}

/**
 * Log tool registration information
 * Useful for debugging and monitoring
 */
function logToolRegistration(): void {
  const stats = getToolStats();

  console.log('[MCP Server] Initialized with configuration:');
  console.log(`  Name: ${MCP_SERVER_CONFIG.name}`);
  console.log(`  Version: ${MCP_SERVER_CONFIG.version}`);
  console.log(`  Total Tools: ${stats.totalTools}`);
  console.log(`  Categories: ${stats.categories.join(', ')}`);
  console.log(`  Tools Requiring Approval: ${stats.toolsRequiringApproval}`);
  console.log(`  Tools With Rate Limit: ${stats.toolsWithRateLimit}`);
  console.log('\nRegistered Tools:');

  registeredTools.forEach((tool, index) => {
    console.log(`  ${index + 1}. ${tool.name} (${tool.category || 'uncategorized'})`);
    console.log(`     ${tool.description.split('\n')[0].substring(0, 80)}...`);
    if (tool.permissions?.requiresApproval) {
      console.log(`     ⚠️  Requires approval`);
    }
    if (tool.permissions?.rateLimit) {
      console.log(`     🚦 Rate limit: ${tool.permissions.rateLimit}/min`);
    }
  });
}

// Log registration info in development mode
if (process.env.NODE_ENV === 'development') {
  logToolRegistration();
}

/**
 * Export MCP server instance
 *
 * This server can be used with the Claude Agent SDK to provide
 * tool calling capabilities to AI agents.
 */
export default mcpServer;

/**
 * Export MCP server configuration for reference
 */
export { MCP_SERVER_CONFIG };

/**
 * Export registered tools array
 */
export { registeredTools };
