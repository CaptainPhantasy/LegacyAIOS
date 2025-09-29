// Simplified Tool Registry for OpenAI
// Uses OpenAI-compatible function calling format

export interface Tool {
  name: string;
  description: string;
  parameters: {
    type: 'object';
    properties: Record<string, any>;
    required?: string[];
  };
  handler: (params: any) => Promise<any>;
}

class ToolRegistry {
  private tools = new Map<string, Tool>();

  constructor() {
    this.registerBuiltInTools();
  }

  private registerBuiltInTools() {
    // Calculator tool
    this.register({
      name: 'calculator',
      description: 'Perform mathematical calculations',
      parameters: {
        type: 'object',
        properties: {
          expression: {
            type: 'string',
            description: 'Mathematical expression to evaluate (e.g., "2 + 2 * 3")'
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

    // Get current time tool
    this.register({
      name: 'get_current_time',
      description: 'Get the current date and time',
      parameters: {
        type: 'object',
        properties: {
          timezone: {
            type: 'string',
            description: 'Timezone (e.g., "UTC", "America/New_York")',
            enum: ['UTC', 'America/New_York', 'America/Los_Angeles', 'Europe/London', 'Asia/Tokyo']
          }
        }
      },
      handler: async (params: { timezone?: string }) => {
        const now = new Date();
        const timezone = params.timezone || 'UTC';

        const options: Intl.DateTimeFormatOptions = {
          timeZone: timezone,
          dateStyle: 'full',
          timeStyle: 'long'
        };

        return {
          iso: now.toISOString(),
          formatted: now.toLocaleString('en-US', options),
          timezone,
          timestamp: now.getTime()
        };
      }
    });

    // Simple web search simulation
    this.register({
      name: 'web_search',
      description: 'Search the web for information',
      parameters: {
        type: 'object',
        properties: {
          query: {
            type: 'string',
            description: 'Search query'
          },
          limit: {
            type: 'number',
            description: 'Maximum number of results',
            minimum: 1,
            maximum: 10,
            default: 5
          }
        },
        required: ['query']
      },
      handler: async (params: { query: string; limit?: number }) => {
        // Simulated search results
        const limit = params.limit || 5;
        const results = [];

        for (let i = 1; i <= Math.min(limit, 3); i++) {
          results.push({
            title: `Result ${i} for: ${params.query}`,
            url: `https://example.com/result${i}`,
            snippet: `This is simulated result ${i} for your search about "${params.query}". In production, this would fetch real web results.`
          });
        }

        return {
          query: params.query,
          count: results.length,
          results
        };
      }
    });

    // Get weather (simulated)
    this.register({
      name: 'get_weather',
      description: 'Get current weather for a location',
      parameters: {
        type: 'object',
        properties: {
          location: {
            type: 'string',
            description: 'City name or location'
          },
          units: {
            type: 'string',
            description: 'Temperature units',
            enum: ['celsius', 'fahrenheit'],
            default: 'celsius'
          }
        },
        required: ['location']
      },
      handler: async (params: { location: string; units?: string }) => {
        // Simulated weather data
        const temp = Math.floor(Math.random() * 30) + 10;
        const units = params.units || 'celsius';
        const tempF = units === 'fahrenheit' ? Math.floor(temp * 9/5 + 32) : temp;

        return {
          location: params.location,
          temperature: units === 'fahrenheit' ? tempF : temp,
          units: units === 'fahrenheit' ? '°F' : '°C',
          conditions: ['Sunny', 'Cloudy', 'Partly Cloudy', 'Rainy'][Math.floor(Math.random() * 4)],
          humidity: Math.floor(Math.random() * 40) + 40,
          wind_speed: Math.floor(Math.random() * 20) + 5,
          description: `Current weather in ${params.location}`
        };
      }
    });
  }

  register(tool: Tool) {
    this.tools.set(tool.name, tool);
  }

  getTools(): Tool[] {
    return Array.from(this.tools.values());
  }

  getToolsForOpenAI() {
    return this.getTools().map(tool => ({
      type: 'function' as const,
      function: {
        name: tool.name,
        description: tool.description,
        parameters: tool.parameters
      }
    }));
  }

  async execute(name: string, params: any): Promise<any> {
    const tool = this.tools.get(name);
    if (!tool) {
      throw new Error(`Tool ${name} not found`);
    }
    return tool.handler(params);
  }
}

const toolRegistry = new ToolRegistry();
export default toolRegistry;