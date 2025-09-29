// MCP Server Implementation for LegacyAI OS
// Exposes tools and resources to AI agents via Model Context Protocol

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListResourcesRequestSchema,
  ListToolsRequestSchema,
  ReadResourceRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import toolRegistry from '@/lib/tools/tool-registry-simple';

export class MCPServer {
  private server: Server;

  constructor() {
    this.server = new Server(
      {
        name: 'legacyai-mcp-server',
        version: '1.0.0',
      },
      {
        capabilities: {
          tools: {},
          resources: {},
        },
      }
    );

    this.setupHandlers();
  }

  private setupHandlers() {
    // List available tools
    this.server.setRequestHandler(ListToolsRequestSchema, async () => {
      const tools = toolRegistry.getTools();

      return {
        tools: tools.map(tool => ({
          name: tool.name,
          description: tool.description,
          inputSchema: tool.parameters,
        })),
      };
    });

    // Execute tool calls
    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;

      try {
        const result = await toolRegistry.execute(name, args);

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      } catch (error: any) {
        return {
          content: [
            {
              type: 'text',
              text: `Error executing tool ${name}: ${error.message}`,
            },
          ],
          isError: true,
        };
      }
    });

    // List available resources (future expansion)
    this.server.setRequestHandler(ListResourcesRequestSchema, async () => {
      return {
        resources: [
          {
            uri: 'file:///workspace',
            name: 'Workspace Files',
            description: 'Access to user workspace files',
            mimeType: 'text/plain',
          },
          {
            uri: 'settings://api-keys',
            name: 'API Configuration',
            description: 'Access to API key configuration',
            mimeType: 'application/json',
          },
        ],
      };
    });

    // Read resource content
    this.server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
      const { uri } = request.params;

      // Handle different resource types
      if (uri.startsWith('file://')) {
        // File system access (with appropriate permissions)
        return {
          contents: [
            {
              uri,
              mimeType: 'text/plain',
              text: 'File content would be read here',
            },
          ],
        };
      }

      if (uri.startsWith('settings://')) {
        // Settings access (sanitized)
        return {
          contents: [
            {
              uri,
              mimeType: 'application/json',
              text: JSON.stringify({ configured: true }, null, 2),
            },
          ],
        };
      }

      throw new Error(`Unknown resource: ${uri}`);
    });
  }

  async start() {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.error('MCP server running on stdio');
  }
}

// Export for use in the application
export default MCPServer;