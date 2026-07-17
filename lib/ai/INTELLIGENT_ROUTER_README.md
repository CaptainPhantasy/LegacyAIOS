# Intelligent Router

**Created**: 2025-09-30
**Phase**: Phase 4 - Agent SDK Integration
**Status**: Complete

## Overview

The Intelligent Router is a sophisticated request analysis and routing system that automatically determines the best AI service (UnifiedAIService or AgentService) for handling incoming requests based on multiple factors including complexity, tool requirements, cost sensitivity, and workflow patterns.

## Architecture

### Components

1. **RequestAnalyzer** - Analyzes incoming requests to determine characteristics
2. **IntelligentRouter** - Main router class that routes requests to appropriate service
3. **Request Analysis** - Structured analysis result with routing recommendations

### Files

- `/lib/ai/intelligent-router.ts` - Main implementation
- `/lib/ai/__tests__/intelligent-router.test.ts` - Comprehensive test suite
- `/lib/agents/types.ts` - Type definitions (AIRequest, RequestAnalysis, RouterConfig)

## Routing Logic

### Decision Flow

```
Request → Analyze → Route Decision → Execute on Service
           ↓
    - Tool requirements
    - Multi-step detection
    - Cost sensitivity
    - Complexity analysis
    - Provider preference
```

### Routing Rules

The router decides between two services based on request characteristics:

#### Use **AgentService** when:
- Request explicitly includes tools
- Prompt contains tool-using keywords (file operations, terminal commands, etc.)
- Multi-step workflow detected
- Complex reasoning required with tools

#### Use **UnifiedAIService** when:
- Simple chat/query without tools
- Cost-sensitive operations (mini models, budget keywords)
- OpenRouter provider preferred
- Analysis tasks without tool requirements

## Request Analysis

### Analyzed Factors

1. **Tool Requirements**
   - Detects keywords like: "create file", "run command", "execute", "database query"
   - Checks for explicit tool array in request
   - Suggests appropriate tools based on prompt content

2. **Multi-Step Detection**
   - Keywords: "and then", "first", "second", "step by step"
   - Numbered steps (1., 2., 3.)
   - Bulleted lists (-, *)
   - Long conversation history (> 4 messages)

3. **Complexity Estimation**
   - **Simple**: Short prompts (< 50 chars), simple queries, no context
   - **Moderate**: Medium prompts, explanation requests, examples requested
   - **Complex**: Tool-using, multi-step, or long conversations

4. **Cost Sensitivity**
   - Economy models (mini, gpt-3.5, haiku)
   - Cost-related keywords (cheap, budget, economical)

5. **Provider Preference**
   - Detects OpenRouter model requests
   - Routes to UnifiedAIService for better OpenRouter integration

## Usage Examples

### Basic Routing

```typescript
import { IntelligentRouter } from '@/lib/ai/intelligent-router';

// Initialize router
const router = new IntelligentRouter({
  userId: 'user-123',
  providerConfig: {
    anthropicKey: 'sk-...',
    openaiKey: 'sk-...'
  }
});

// Route a simple query -> UnifiedAIService
const response1 = await router.route({
  prompt: 'What is the capital of France?'
});

// Route a tool-using task -> AgentService
const response2 = await router.route({
  prompt: 'Create a new file called hello.txt',
  tools: ['filesystem']
});

// Route a multi-step task -> AgentService
const response3 = await router.route({
  prompt: 'First create a file, then write some content, and finally save it'
});
```

### Request Analysis Only

```typescript
// Analyze without executing
const analysis = router.analyzeRequest({
  prompt: 'Create a new file called hello.txt'
});

console.log(analysis);
// {
//   requiresTools: true,
//   multiStep: false,
//   costSensitive: false,
//   preferOpenRouter: false,
//   estimatedCost: 150,
//   complexity: 'complex',
//   recommendedService: 'agent',
//   recommendedModel: 'claude-3-5-sonnet-20241022',
//   suggestedTools: ['filesystem'],
//   confidence: 0.85
// }
```

### Configuration

```typescript
// Configure router behavior
const router = new IntelligentRouter({
  userId: 'user-123',
  enabled: true,                    // Enable intelligent routing
  defaultService: 'unified',        // Fallback service
  confidenceThreshold: 0.7,         // Minimum confidence for routing
  enableCostRouting: true,          // Enable cost-based routing
  enableComplexityRouting: true,    // Enable complexity-based routing
  preferAgentForTools: true         // Prefer agent for tool tasks
});

// Update configuration at runtime
router.updateConfig({
  confidenceThreshold: 0.8
});
```

### Helper Function

```typescript
import { routeRequest } from '@/lib/ai/intelligent-router';

// One-shot routing
const response = await routeRequest(
  {
    prompt: 'Help me with something',
    tools: ['filesystem']
  },
  {
    userId: 'user-123',
    routerConfig: {
      confidenceThreshold: 0.75
    }
  }
);
```

## Tool Suggestions

The router can automatically suggest tools based on prompt content:

| Prompt Keywords | Suggested Tool |
|----------------|----------------|
| file, folder, read, write, create, delete | `filesystem` |
| execute, run, terminal, bash, shell | `webcontainer` |
| database, query, insert, update, delete | `datastore` |
| app, launch, open, close, window | `appcontrol` |
| analyze, analysis, examine, review | `analysis` |

## Model Recommendations

The router suggests optimal models based on service and complexity:

| Service | Complexity | Model |
|---------|-----------|-------|
| Agent | Any | `claude-3-5-sonnet-20241022` |
| Unified | Simple | `openai/gpt-4o-mini` |
| Unified | Moderate | `openai/gpt-4o` |
| Unified | Complex | `anthropic/claude-3.5-sonnet` |

User-specified models always take precedence.

## Confidence Scoring

Confidence indicates how certain the router is about its routing decision:

- **0.95**: Explicit tool array provided
- **0.90**: Both tools and multi-step detected
- **0.85**: Clear tool or multi-step indicators
- **0.75**: Simple queries with clear intent
- **0.65**: Moderate complexity
- **0.70**: Complex without clear indicators

If confidence < threshold (default 0.7), router falls back to default service.

## Cost Estimation

The router estimates cost in credits before execution:

```typescript
const analysis = router.analyzeRequest({
  prompt: 'A very long prompt...',
  messages: [/* conversation history */]
});

console.log(analysis.estimatedCost); // e.g., 250 credits
```

Cost calculation:
1. Counts tokens in prompt + message history (≈ length/4)
2. Estimates output tokens (from options.maxTokens or default 2000)
3. Applies model-specific rates
4. Converts to credits (1 credit = $0.001)

## Error Handling

### Automatic Fallback

If primary service fails, router automatically falls back to alternative:

```typescript
try {
  // Try AgentService
  return await this.executeOnAgentService(request);
} catch (error) {
  // Fallback to UnifiedAIService
  console.log('Falling back to UnifiedAIService');
  return await this.executeOnUnifiedService(request);
}
```

### Low Confidence Handling

When confidence < threshold, uses default service:

```typescript
if (analysis.confidence < this.config.confidenceThreshold) {
  console.warn('Low confidence, using default service');
  return this.executeOnDefaultService(request);
}
```

## Integration Points

### UnifiedAIService
- Simple chat operations
- Cost-sensitive queries
- OpenRouter provider
- Analysis tasks

### AgentService
- Tool-using tasks
- Multi-step workflows
- Code operations
- Complex reasoning with tools

### Existing Systems
- Credits system: Checks and debits credits
- Provider config: Fetches API keys from `/api/config`
- Cost tracking: Uses `/lib/ai/costs.ts` for estimation

## Testing

Comprehensive test suite with 39 test cases covering:

- Tool requirement detection
- Multi-step workflow detection
- Complexity estimation
- Cost sensitivity detection
- Provider preference detection
- Tool suggestion
- Model recommendation
- Cost estimation
- Confidence calculation
- Service routing logic

Run tests:
```bash
npm test -- lib/ai/__tests__/intelligent-router.test.ts
```

## Performance

- Analysis is fast (< 1ms for most requests)
- No external API calls during analysis
- Minimal overhead before routing
- Caching via service singletons

## Future Enhancements

Potential improvements:

1. **Learning**: Track routing success/failure to improve decisions
2. **User Preferences**: Learn per-user routing preferences
3. **Dynamic Thresholds**: Adjust confidence thresholds based on historical accuracy
4. **Cost Optimization**: Route to cheapest viable service
5. **Load Balancing**: Distribute requests across services based on load
6. **A/B Testing**: Compare routing strategies
7. **Analytics**: Track routing patterns and costs

## Examples by Use Case

### Code Tasks
```typescript
// Routes to AgentService (requires tools)
await router.route({
  prompt: 'Refactor this code to use async/await',
  tools: ['filesystem', 'analysis']
});
```

### Simple Queries
```typescript
// Routes to UnifiedAIService (simple, no tools)
await router.route({
  prompt: 'What is TypeScript?'
});
```

### Cost-Sensitive
```typescript
// Routes to UnifiedAIService with mini model
await router.route({
  prompt: 'Give me a cheap summary of this article',
  model: 'openai/gpt-4o-mini'
});
```

### Multi-Step Workflows
```typescript
// Routes to AgentService (multi-step)
await router.route({
  prompt: 'First analyze the code, then suggest improvements, finally implement them'
});
```

### Complex Analysis
```typescript
// Routes based on complexity and tools
await router.route({
  prompt: 'Analyze this codebase and find performance bottlenecks',
  tools: ['filesystem', 'analysis']
});
```

## Summary

The Intelligent Router provides:

✅ Automatic service selection
✅ Cost optimization
✅ Complexity-based routing
✅ Tool requirement detection
✅ Multi-step workflow support
✅ Fallback strategies
✅ Confidence scoring
✅ Cost estimation
✅ Full type safety
✅ Comprehensive testing

It seamlessly integrates the new AgentService with the existing UnifiedAIService, providing an optimal experience without requiring manual service selection.
