/**
 * Agent SDK MCP Tools Registry
 *
 * Last updated: 2025-09-30
 * Agent: Phase2-MCPTools
 *
 * Purpose: Central registry and exports for all MCP tools available to AI agents.
 *
 * Integration: Exports tool definitions for use by AgentService and tool execution engine.
 */

import type { MCPTool } from '@/lib/agents/types';
import { webContainerTool } from './webcontainer-tool';
import { analysisTool } from './analysis-tool';

/**
 * All available MCP tools
 */
export const availableTools: MCPTool[] = [
  webContainerTool,
  analysisTool,
  // Future tools will be added here:
  // fileSystemTool,
  // appControlTool,
  // dataStoreTool,
];

/**
 * Tool registry map for quick lookup by name
 */
export const toolRegistry = new Map<string, MCPTool>(
  availableTools.map(tool => [tool.name, tool])
);

/**
 * Get a tool by name
 */
export function getTool(name: string): MCPTool | undefined {
  return toolRegistry.get(name);
}

/**
 * Get all tools in a category
 */
export function getToolsByCategory(category: string): MCPTool[] {
  return availableTools.filter(tool => tool.category === category);
}

/**
 * Get all tool names
 */
export function getToolNames(): string[] {
  return availableTools.map(tool => tool.name);
}

/**
 * Check if a tool exists
 */
export function hasTool(name: string): boolean {
  return toolRegistry.has(name);
}

/**
 * Individual tool exports for direct import
 */
export { webContainerTool } from './webcontainer-tool';
export { analysisTool } from './analysis-tool';

/**
 * Tool categories
 */
export const TOOL_CATEGORIES = {
  EXECUTION: 'execution',
  FILESYSTEM: 'filesystem',
  APP_CONTROL: 'app-control',
  DATASTORE: 'datastore',
  ANALYSIS: 'analysis',
  COMMUNICATION: 'communication',
  SYSTEM: 'system',
} as const;

export type ToolCategory = typeof TOOL_CATEGORIES[keyof typeof TOOL_CATEGORIES];
