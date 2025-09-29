// Tool Registry for AI Chat
// Manages available tools and their execution

export interface ToolParameter {
  name: string;
  type: 'string' | 'number' | 'boolean' | 'object' | 'array';
  description: string;
  required?: boolean;
  enum?: string[];
  properties?: Record<string, ToolParameter>;
  items?: ToolParameter;
}

export interface Tool {
  name: string;
  description: string;
  category: 'web' | 'system' | 'data' | 'calculation' | 'mcp';
  input_schema: {
    type: 'object';
    properties: Record<string, ToolParameter>;
    required?: string[];
  };
  handler: (params: any) => Promise<any>;
}

// Built-in tools
const tools: Map<string, Tool> = new Map();

// Calculator tool
tools.set('calculator', {
  name: 'calculator',
  description: 'Perform mathematical calculations',
  category: 'calculation',
  input_schema: {
    type: 'object',
    properties: {
      expression: {
        name: 'expression',
        type: 'string',
        description: 'Mathematical expression to evaluate (e.g., "2 + 2 * 3")',
        required: true
      }
    },
    required: ['expression']
  },
  handler: async (params: { expression: string }) => {
    try {
      // Safe math evaluation (basic operations only)
      const safeExpression = params.expression.replace(/[^0-9+\-*/().\s]/g, '');
      const result = Function('"use strict"; return (' + safeExpression + ')')();
      return {
        result,
        expression: params.expression,
        formatted: `${params.expression} = ${result}`
      };
    } catch (error: any) {
      throw new Error(`Failed to calculate: ${error.message}`);
    }
  }
});

// Web search tool (simulated)
tools.set('web_search', {
  name: 'web_search',
  description: 'Search the web for information',
  category: 'web',
  input_schema: {
    type: 'object',
    properties: {
      query: {
        name: 'query',
        type: 'string',
        description: 'Search query',
        required: true
      },
      limit: {
        name: 'limit',
        type: 'number',
        description: 'Maximum number of results (default: 5)',
        required: false
      }
    },
    required: ['query']
  },
  handler: async (params: { query: string; limit?: number }) => {
    // In a real implementation, this would call a search API
    return {
      results: [
        {
          title: `Search result for: ${params.query}`,
          url: 'https://example.com',
          snippet: 'This is a simulated search result. In production, this would fetch real web results.'
        }
      ],
      query: params.query,
      count: 1
    };
  }
});

// Get current datetime tool
tools.set('get_datetime', {
  name: 'get_datetime',
  description: 'Get the current date and time',
  category: 'system',
  input_schema: {
    type: 'object',
    properties: {
      timezone: {
        name: 'timezone',
        type: 'string',
        description: 'Timezone (e.g., "America/New_York", "Europe/London")',
        required: false
      },
      format: {
        name: 'format',
        type: 'string',
        description: 'Date format (e.g., "ISO", "locale", "unix")',
        required: false,
        enum: ['ISO', 'locale', 'unix']
      }
    }
  },
  handler: async (params: { timezone?: string; format?: string }) => {
    const now = new Date();

    let formatted: string | number;
    switch (params.format) {
      case 'unix':
        formatted = Math.floor(now.getTime() / 1000);
        break;
      case 'locale':
        formatted = now.toLocaleString(undefined, {
          timeZone: params.timezone
        });
        break;
      case 'ISO':
      default:
        formatted = now.toISOString();
    }

    return {
      datetime: formatted,
      timezone: params.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone,
      format: params.format || 'ISO',
      unix: Math.floor(now.getTime() / 1000),
      year: now.getFullYear(),
      month: now.getMonth() + 1,
      day: now.getDate(),
      hour: now.getHours(),
      minute: now.getMinutes(),
      second: now.getSeconds()
    };
  }
});

// Create file tool
tools.set('create_file', {
  name: 'create_file',
  description: 'Create a new file with content',
  category: 'system',
  input_schema: {
    type: 'object',
    properties: {
      filename: {
        name: 'filename',
        type: 'string',
        description: 'Name of the file to create',
        required: true
      },
      content: {
        name: 'content',
        type: 'string',
        description: 'Content to write to the file',
        required: true
      },
      type: {
        name: 'type',
        type: 'string',
        description: 'File type/extension',
        required: false,
        enum: ['txt', 'json', 'md', 'js', 'ts', 'html', 'css']
      }
    },
    required: ['filename', 'content']
  },
  handler: async (params: { filename: string; content: string; type?: string }) => {
    // In a real implementation, this would create a file
    // For now, we'll simulate it
    return {
      filename: params.filename,
      size: params.content.length,
      type: params.type || 'txt',
      created: new Date().toISOString(),
      message: `File "${params.filename}" created successfully (simulated)`
    };
  }
});

// Weather tool (simulated)
tools.set('get_weather', {
  name: 'get_weather',
  description: 'Get weather information for a location',
  category: 'web',
  input_schema: {
    type: 'object',
    properties: {
      location: {
        name: 'location',
        type: 'string',
        description: 'City name or coordinates',
        required: true
      },
      units: {
        name: 'units',
        type: 'string',
        description: 'Temperature units',
        required: false,
        enum: ['celsius', 'fahrenheit']
      }
    },
    required: ['location']
  },
  handler: async (params: { location: string; units?: string }) => {
    // Simulated weather data
    const temp = Math.floor(Math.random() * 30) + 10;
    const units = params.units || 'celsius';

    return {
      location: params.location,
      temperature: units === 'fahrenheit' ? Math.floor(temp * 9/5 + 32) : temp,
      units: units === 'fahrenheit' ? '°F' : '°C',
      condition: ['sunny', 'cloudy', 'rainy', 'partly cloudy'][Math.floor(Math.random() * 4)],
      humidity: Math.floor(Math.random() * 40) + 40,
      wind_speed: Math.floor(Math.random() * 20) + 5,
      timestamp: new Date().toISOString()
    };
  }
});

// Tool registry functions
export const toolRegistry = {
  // Get all available tools
  getAll(): Tool[] {
    return Array.from(tools.values());
  },

  // Get a specific tool
  get(name: string): Tool | undefined {
    return tools.get(name);
  },

  // Register a new tool
  register(tool: Tool): void {
    tools.set(tool.name, tool);
  },

  // Execute a tool
  async execute(name: string, params: any): Promise<any> {
    const tool = tools.get(name);
    if (!tool) {
      throw new Error(`Tool "${name}" not found`);
    }

    try {
      return await tool.handler(params);
    } catch (error: any) {
      throw new Error(`Tool execution failed: ${error.message}`);
    }
  },

  // Get tools formatted for Claude API
  getToolsForClaude(): any[] {
    return Array.from(tools.values()).map(tool => ({
      name: tool.name,
      description: tool.description,
      input_schema: tool.input_schema
    }));
  },

  // Get tools by category
  getByCategory(category: string): Tool[] {
    return Array.from(tools.values()).filter(t => t.category === category);
  }
};

export default toolRegistry;