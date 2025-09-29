interface Tool {
  name: string;
  description: string;
  parameters: {
    type: 'object';
    properties: Record<string, any>;
    required?: string[];
  };
  handler: (args: any) => Promise<any>;
  dryRun?: boolean; // Whether this tool supports dry-run mode
}

class ToolRegistry {
  private tools: Map<string, Tool> = new Map();

  register(tool: Tool) {
    this.tools.set(tool.name, tool);
  }

  get(name: string): Tool | undefined {
    return this.tools.get(name);
  }

  getAll(): Tool[] {
    return Array.from(this.tools.values());
  }

  getSchemas() {
    return this.getAll().map(tool => ({
      type: 'function',
      function: {
        name: tool.name,
        description: tool.description,
        parameters: tool.parameters
      }
    }));
  }

  async execute(name: string, args: any, dryRun: boolean = false): Promise<any> {
    const tool = this.get(name);
    if (!tool) {
      throw new Error(`Tool ${name} not found`);
    }

    if (dryRun) {
      if (!tool.dryRun) {
        throw new Error(`Tool ${name} does not support dry-run mode`);
      }
      return { dryRun: true, tool: name, args };
    }

    return await tool.handler(args);
  }
}

export const toolRegistry = new ToolRegistry();
