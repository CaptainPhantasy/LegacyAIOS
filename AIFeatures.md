# AI Features Implementation Guide - LegacyAI OS
*Comprehensive reference for Model Context Protocol (MCP) and OpenAI Tools Integration (2025)*

## Table of Contents
1. [Overview](#overview)
2. [Architecture](#architecture)
3. [Implementation Strategies](#implementation-strategies)
4. [Security & Best Practices](#security--best-practices)
5. [Production Deployment](#production-deployment)
6. [Code Examples](#code-examples)

---

## Overview

### What is Model Context Protocol (MCP)?
MCP is an **open-source standard** introduced by Anthropic (November 2024) and adopted by OpenAI, Google DeepMind, and others. It standardizes how AI systems connect to external data sources, tools, and services.

### Key Benefits
- **Universal Standard**: One protocol for all AI-to-data connections
- **Security**: Built-in consent and authentication mechanisms
- **Scalability**: From local prototypes to enterprise deployments
- **Flexibility**: Multiple transport mechanisms (stdio, HTTP, SSE, hosted)

### Current Adoption (2025)
- **ChatGPT**: Full MCP support in Enterprise, Education, and Team tiers
- **Claude**: Native MCP server connections in desktop app
- **Development Tools**: Zed, Replit, Codeium, Sourcegraph
- **Enterprise**: Block, Apollo, and other major companies

---

## Architecture

### Core Components

```
┌─────────┐       ┌─────────┐       ┌─────────┐
│   Host  │ ──▶   │  Client │ ──▶   │ Server  │
│  (App)  │       │  (MCP)  │       │ (Tools) │
└─────────┘       └─────────┘       └─────────┘
```

1. **MCP Hosts**: AI applications (ChatGPT, Claude, custom apps)
2. **MCP Clients**: Protocol clients maintaining 1:1 server connections
3. **MCP Servers**: Lightweight programs exposing tools/resources

### Transport Mechanisms

#### 1. Hosted MCP (Recommended for Production)
```python
# Runs entirely in OpenAI infrastructure
agent = Agent(
    tools=[
        HostedMCPTool(
            tool_config={
                "type": "mcp",
                "server_label": "production-tools",
                "server_url": "https://api.company.com/mcp"
            }
        )
    ]
)
```
**Pros**: No local execution, built-in scaling, simplified deployment
**Cons**: Requires OpenAI Responses API support

#### 2. Streamable HTTP
```python
# Direct network connection
from mcp_clients import MCPServerHTTP

mcp_server = MCPServerHTTP(
    url="https://api.internal.com/mcp",
    headers={"Authorization": f"Bearer {token}"},
    timeout=30,
    max_retries=3
)
```
**Pros**: Full control, custom headers, retry logic
**Cons**: Network management overhead

#### 3. Server-Sent Events (SSE)
```python
# Event-driven communication
from mcp_clients import MCPServerSSE

mcp_server = MCPServerSSE(
    url="https://events.company.com/mcp",
    headers={"API-Key": api_key}
)
```
**Pros**: Real-time updates, efficient for streaming
**Cons**: More complex error handling

#### 4. stdio (Subprocess)
```python
# Local process execution
from mcp_clients import MCPServerStdio

mcp_server = MCPServerStdio(
    executable="node",
    args=["./mcp-server.js"],
    env={"NODE_ENV": "production"}
)
```
**Pros**: Low overhead, great for prototypes
**Cons**: Local execution only, process management

### Message Protocol

MCP uses **JSON-RPC 2.0** with stateful connections:

```json
{
  "jsonrpc": "2.0",
  "method": "tools/call",
  "params": {
    "name": "calculate",
    "arguments": {
      "expression": "15 * 0.20"
    }
  },
  "id": 1
}
```

---

## Implementation Strategies

### For LegacyAI OS

#### Phase 1: Basic Tool Integration ✅
```typescript
// lib/tools/tool-registry-simple.ts
class ToolRegistry {
  private tools = new Map<string, Tool>();

  register(tool: Tool) {
    this.tools.set(tool.name, tool);
  }

  getToolsForOpenAI() {
    return Array.from(this.tools.values()).map(tool => ({
      type: 'function',
      function: {
        name: tool.name,
        description: tool.description,
        parameters: tool.parameters
      }
    }));
  }
}
```

#### Phase 2: MCP Server Implementation 🚧
```typescript
// lib/mcp/server.ts
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { WebSocketServerTransport } from '@modelcontextprotocol/sdk/server/websocket.js';

export class LegacyAIMCPServer {
  private server: Server;

  constructor() {
    this.server = new Server(
      {
        name: 'legacyai-mcp',
        version: '1.0.0',
      },
      {
        capabilities: {
          tools: {},      // Tool execution
          resources: {},  // File/data access
          prompts: {}     // Prompt templates
        }
      }
    );

    this.setupHandlers();
  }

  private setupHandlers() {
    // Tool listing
    this.server.setRequestHandler(ListToolsRequestSchema, async () => {
      return { tools: this.getAvailableTools() };
    });

    // Tool execution
    this.server.setRequestHandler(CallToolRequestSchema, async (req) => {
      return await this.executeTool(req.params);
    });
  }

  async start(port: number = 3848) {
    const transport = new WebSocketServerTransport();
    await transport.listen(port);
    await this.server.connect(transport);
    console.log(`MCP server running on ws://localhost:${port}`);
  }
}
```

#### Phase 3: OpenAI Integration
```typescript
// app/api/ai/chat-mcp/route.ts
export async function POST(req: NextRequest) {
  const { messages, tools_enabled } = await req.json();

  if (tools_enabled) {
    // Connect to MCP server
    const mcpClient = new MCPClient('ws://localhost:3848');
    const tools = await mcpClient.listTools();

    // Convert MCP tools to OpenAI format
    const openaiTools = tools.map(convertMCPToOpenAI);

    // Make OpenAI call with MCP tools
    const response = await openai.chat.completions.create({
      model: 'gpt-4-turbo-preview',
      messages,
      tools: openaiTools
    });

    // Execute tool calls via MCP
    if (response.choices[0].message.tool_calls) {
      for (const call of response.choices[0].message.tool_calls) {
        const result = await mcpClient.callTool(
          call.function.name,
          call.function.arguments
        );
        // Process result...
      }
    }
  }
}
```

### Tool Design Best Practices

#### 1. Focused Tools
```typescript
// ❌ Bad: Too broad
{
  name: "database",
  description: "Interact with database"
}

// ✅ Good: Specific purpose
{
  name: "get_user_by_email",
  description: "Retrieve user record by email address",
  parameters: {
    type: "object",
    properties: {
      email: { type: "string", format: "email" }
    },
    required: ["email"]
  }
}
```

#### 2. Tool Filtering for Performance
```typescript
// Limit tools to reduce token usage
const response = await fetch('/api/ai/chat', {
  body: JSON.stringify({
    messages,
    allowed_tools: ['calculate', 'get_weather'], // Only include needed tools
    max_tokens: 2000
  })
});
```

#### 3. Progressive Disclosure
```typescript
// Start with essential tools, add more based on context
const getToolsForContext = (context: string) => {
  const baseTools = ['help', 'search'];

  if (context.includes('math')) {
    return [...baseTools, 'calculator', 'graph_plotter'];
  }
  if (context.includes('code')) {
    return [...baseTools, 'run_code', 'explain_code'];
  }

  return baseTools;
};
```

---

## Security & Best Practices

### Critical Security Considerations

#### 1. Trust Only Known Sources
```typescript
// Whitelist trusted MCP servers
const TRUSTED_MCP_SERVERS = [
  'https://mcp.company.internal',
  'https://tools.legacyai.space'
];

if (!TRUSTED_MCP_SERVERS.includes(serverUrl)) {
  throw new Error('Untrusted MCP server');
}
```

#### 2. Implement Approval Workflows
```typescript
// Require user consent for sensitive operations
const executeTool = async (tool: string, params: any) => {
  if (SENSITIVE_TOOLS.includes(tool)) {
    const approved = await requestUserApproval(tool, params);
    if (!approved) {
      throw new Error('User denied tool execution');
    }
  }

  return await toolRegistry.execute(tool, params);
};
```

#### 3. Sanitize Tool Outputs
```typescript
// Prevent prompt injection via tool results
const sanitizeToolResult = (result: any): string => {
  const sanitized = JSON.stringify(result)
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  return sanitized;
};
```

#### 4. Implement Rate Limiting
```typescript
// Per-tool rate limiting
const rateLimits = {
  'database_query': { max: 10, window: 60 },  // 10 per minute
  'send_email': { max: 5, window: 300 },      // 5 per 5 minutes
  'api_call': { max: 100, window: 3600 }      // 100 per hour
};
```

### Known Security Issues (2025)
1. **Prompt Injection**: Tool outputs can manipulate model behavior
2. **Tool Permission Escalation**: Combined tools may exceed individual permissions
3. **Lookalike Tools**: Malicious tools masquerading as trusted ones

### Mitigation Strategies
```typescript
// Comprehensive security wrapper
class SecureMCPServer {
  constructor(
    private server: MCPServer,
    private config: SecurityConfig
  ) {}

  async callTool(name: string, params: any, userId: string) {
    // 1. Authentication
    if (!this.isAuthenticated(userId)) {
      throw new Error('Unauthorized');
    }

    // 2. Authorization
    if (!this.hasPermission(userId, name)) {
      throw new Error('Insufficient permissions');
    }

    // 3. Rate limiting
    if (!this.checkRateLimit(userId, name)) {
      throw new Error('Rate limit exceeded');
    }

    // 4. Input validation
    const validated = this.validateInput(name, params);

    // 5. Execution with timeout
    const result = await this.executeWithTimeout(
      () => this.server.callTool(name, validated),
      30000 // 30 second timeout
    );

    // 6. Output sanitization
    return this.sanitizeOutput(result);
  }
}
```

---

## Production Deployment

### Deployment Architecture

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│   Frontend   │────▶│   API Layer  │────▶│  MCP Server  │
│   (Next.js)  │     │  (Edge/Node) │     │  (WebSocket) │
└──────────────┘     └──────────────┘     └──────────────┘
                             │                      │
                             ▼                      ▼
                     ┌──────────────┐     ┌──────────────┐
                     │   OpenAI     │     │   Database   │
                     │     API      │     │   Storage    │
                     └──────────────┘     └──────────────┘
```

### Environment Configuration

```env
# Production settings
NODE_ENV=production
MCP_SERVER_URL=wss://mcp.legacyai.space
MCP_AUTH_TOKEN=${SECURE_TOKEN}

# OpenAI Configuration
OPENAI_API_KEY=${OPENAI_KEY}
OPENAI_MODEL=gpt-4-turbo-preview
OPENAI_MAX_TOKENS=4000
OPENAI_TEMPERATURE=0.7

# Security
MCP_TRUSTED_ORIGINS=https://legacyai.space,https://app.legacyai.space
MCP_RATE_LIMIT_WINDOW=60
MCP_RATE_LIMIT_MAX_REQUESTS=100

# Monitoring
TELEMETRY_ENABLED=true
LOG_LEVEL=info
SENTRY_DSN=${SENTRY_DSN}
```

### Scaling Considerations

#### 1. Use Hosted MCP for Scale
```typescript
// Scales automatically with OpenAI infrastructure
const tools = [
  new HostedMCPTool({
    server_url: 'https://api.legacyai.space/mcp',
    connector_id: process.env.CONNECTOR_ID,
    access_token: process.env.ACCESS_TOKEN
  })
];
```

#### 2. Implement Caching
```typescript
// Cache tool definitions and common results
import { Redis } from '@upstash/redis';

const redis = new Redis({
  url: process.env.REDIS_URL,
  token: process.env.REDIS_TOKEN
});

const getCachedTools = async () => {
  const cached = await redis.get('mcp:tools');
  if (cached) return cached;

  const tools = await mcpServer.listTools();
  await redis.set('mcp:tools', tools, { ex: 3600 }); // 1 hour cache

  return tools;
};
```

#### 3. Connection Pooling
```typescript
// Reuse MCP connections
class MCPConnectionPool {
  private connections = new Map<string, MCPClient>();

  async getConnection(serverUrl: string): Promise<MCPClient> {
    if (!this.connections.has(serverUrl)) {
      const client = new MCPClient(serverUrl);
      await client.connect();
      this.connections.set(serverUrl, client);
    }

    return this.connections.get(serverUrl)!;
  }

  async closeAll() {
    for (const client of this.connections.values()) {
      await client.disconnect();
    }
    this.connections.clear();
  }
}
```

### Monitoring & Observability

```typescript
// Comprehensive logging and metrics
import { trace, context } from '@opentelemetry/api';

const tracer = trace.getTracer('mcp-server');

const executeToolWithTelemetry = async (name: string, params: any) => {
  const span = tracer.startSpan('mcp.tool.execute', {
    attributes: {
      'tool.name': name,
      'tool.params': JSON.stringify(params)
    }
  });

  try {
    const startTime = Date.now();
    const result = await toolRegistry.execute(name, params);

    span.setAttributes({
      'tool.duration': Date.now() - startTime,
      'tool.success': true
    });

    return result;
  } catch (error) {
    span.recordException(error as Error);
    span.setAttributes({ 'tool.success': false });
    throw error;
  } finally {
    span.end();
  }
};
```

---

## Code Examples

### Complete Working Example: Calculator Tool

```typescript
// 1. Define the tool
const calculatorTool = {
  name: 'calculator',
  description: 'Perform mathematical calculations',
  parameters: {
    type: 'object',
    properties: {
      expression: {
        type: 'string',
        description: 'Mathematical expression (e.g., "2 + 2")'
      }
    },
    required: ['expression']
  },
  handler: async (params: { expression: string }) => {
    // Sanitize input
    const safe = params.expression.replace(/[^0-9+\-*/().\s]/g, '');

    try {
      // Execute safely
      const result = Function('"use strict"; return (' + safe + ')')();

      return {
        expression: params.expression,
        result,
        formatted: `${params.expression} = ${result}`
      };
    } catch (error) {
      return {
        error: 'Invalid expression',
        expression: params.expression
      };
    }
  }
};

// 2. Register with MCP
mcpServer.registerTool(calculatorTool);

// 3. Use in OpenAI call
const response = await openai.chat.completions.create({
  model: 'gpt-4-turbo-preview',
  messages: [
    { role: 'user', content: 'Calculate 15% tip on $80' }
  ],
  tools: [calculatorTool],
  tool_choice: 'auto'
});

// 4. Process tool call
if (response.choices[0].message.tool_calls) {
  const toolCall = response.choices[0].message.tool_calls[0];
  const result = await calculatorTool.handler(
    JSON.parse(toolCall.function.arguments)
  );

  // Send result back to model
  const finalResponse = await openai.chat.completions.create({
    model: 'gpt-4-turbo-preview',
    messages: [
      { role: 'user', content: 'Calculate 15% tip on $80' },
      response.choices[0].message,
      {
        role: 'tool',
        tool_call_id: toolCall.id,
        content: JSON.stringify(result)
      }
    ]
  });
}
```

### MCP Server with Multiple Tools

```typescript
// Complete MCP server implementation
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { WebSocketServerTransport } from '@modelcontextprotocol/sdk/server/websocket.js';

class ProductionMCPServer {
  private server: Server;
  private tools: Map<string, Tool> = new Map();

  constructor() {
    this.server = new Server(
      { name: 'production-mcp', version: '1.0.0' },
      { capabilities: { tools: {} } }
    );

    this.registerDefaultTools();
    this.setupHandlers();
  }

  private registerDefaultTools() {
    // Calculator
    this.tools.set('calculator', {
      name: 'calculator',
      description: 'Math calculations',
      parameters: { /* ... */ },
      handler: async (params) => { /* ... */ }
    });

    // Weather
    this.tools.set('weather', {
      name: 'weather',
      description: 'Get weather information',
      parameters: {
        type: 'object',
        properties: {
          location: { type: 'string' }
        },
        required: ['location']
      },
      handler: async ({ location }) => {
        // Call weather API
        const response = await fetch(
          `https://api.weather.com/v1/current?q=${location}`
        );
        return response.json();
      }
    });

    // Database query
    this.tools.set('query_database', {
      name: 'query_database',
      description: 'Query application database',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string' },
          params: { type: 'array' }
        },
        required: ['query']
      },
      handler: async ({ query, params }) => {
        // Execute safe, parameterized query
        const results = await db.query(query, params);
        return { count: results.length, data: results };
      }
    });
  }

  private setupHandlers() {
    // List available tools
    this.server.setRequestHandler('tools/list', async () => {
      return {
        tools: Array.from(this.tools.values()).map(t => ({
          name: t.name,
          description: t.description,
          inputSchema: t.parameters
        }))
      };
    });

    // Execute tool
    this.server.setRequestHandler('tools/call', async (request) => {
      const { name, arguments: args } = request.params;
      const tool = this.tools.get(name);

      if (!tool) {
        throw new Error(`Tool ${name} not found`);
      }

      try {
        const result = await tool.handler(args);
        return { content: [{ type: 'text', text: JSON.stringify(result) }] };
      } catch (error) {
        return {
          content: [{ type: 'text', text: `Error: ${error.message}` }],
          isError: true
        };
      }
    });
  }

  async start(port: number = 3848) {
    const transport = new WebSocketServerTransport();
    await transport.listen(port);
    await this.server.connect(transport);
    console.log(`MCP server running on ws://localhost:${port}`);
  }
}

// Start the server
const mcpServer = new ProductionMCPServer();
await mcpServer.start();
```

---

## Next Steps for LegacyAI OS

### Immediate Actions
1. ✅ Basic OpenAI tool calling (completed)
2. 🚧 Implement WebSocket MCP server
3. 📋 Add tool approval UI
4. 📋 Create tool management dashboard

### Medium-term Goals
1. 📋 Implement hosted MCP for production
2. 📋 Add connector support (GitHub, Slack, etc.)
3. 📋 Build tool marketplace
4. 📋 Implement usage analytics

### Long-term Vision
1. 📋 Multi-agent orchestration
2. 📋 Custom MCP server SDK for developers
3. 📋 Enterprise security features
4. 📋 Global tool registry

---

## Resources & References

### Official Documentation
- [OpenAI Agents SDK MCP Guide](https://openai.github.io/openai-agents-python/mcp/)
- [Model Context Protocol Spec](https://modelcontextprotocol.io/specification)
- [Anthropic MCP Announcement](https://www.anthropic.com/news/model-context-protocol)

### SDKs & Libraries
- TypeScript: `@modelcontextprotocol/sdk`
- Python: `openai-agents[mcp]`
- Reference Servers: [GitHub MCP Servers](https://github.com/modelcontextprotocol/servers)

### Community Resources
- [MCP Collection](https://www.mcp-collection.com/)
- [OpenAI Cookbook MCP Examples](https://cookbook.openai.com/examples/mcp/)

### Security Resources
- [MCP Security Best Practices](https://modelcontextprotocol.io/security)
- [OWASP AI Security Guidelines](https://owasp.org/www-project-machine-learning-security/)

---

*Last Updated: September 2025*
*Version: 1.0.0*