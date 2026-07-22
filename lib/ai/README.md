# Unified AI Service Layer

A comprehensive, reusable AI service layer for LegacyAI OS that provides a consistent interface for all AI operations across all apps.

## Features

- **Multi-provider support**: OpenAI, Anthropic, OpenRouter
- **Automatic provider fallback** on failure
- **Streaming support** for all methods
- **Token tracking** and cost estimation
- **Error handling** with automatic retries
- **Full TypeScript** type safety
- **Integration** with existing credit system
- **Simple API** for common AI tasks

## Quick Start

### Client-Side Usage (React Components)

```typescript
import { useAI } from '@/lib/ai/client';

function MyComponent() {
  const ai = useAI();

  const handleAnalyze = async () => {
    // Generate tags
    const result = await ai.analyze('Article about AI', 'tags', { count: 5 });
    if ('tags' in result) {
      console.log('Tags:', result.tags);
    }

    // Analyze sentiment
    const sentiment = await ai.analyze('I love this!', 'sentiment');
    if ('sentiment' in sentiment) {
      console.log('Sentiment:', sentiment.sentiment);
    }
  };

  return <button onClick={handleAnalyze}>Analyze</button>;
}
```

### Server-Side Usage (API Routes)

```typescript
import { UnifiedAIService } from '@/lib/ai/unified-service';

export async function POST(req: NextRequest) {
  const service = new UnifiedAIService({ userId: 'user-123' });

  const response = await service.chat([
    { role: 'user', content: 'Hello!' }
  ]);

  return Response.json({ message: response.content });
}
```

## Core Methods

### 1. Chat (Multi-turn Conversation)

Chat with AI using conversation history:

```typescript
const ai = useAI();

const response = await ai.chat([
  { role: 'system', content: 'You are a helpful assistant.' },
  { role: 'user', content: 'What is the capital of France?' }
], {
  model: 'openai/gpt-4o',
  temperature: 0.7,
  maxTokens: 500
});

console.log(response.content); // "The capital of France is Paris."
console.log(response.usage);   // Token usage
console.log(response.cost);    // Cost in credits
```

### 2. Complete (Single Prompt)

Simple completion for single prompts:

```typescript
const ai = useAI();

const response = await ai.complete(
  'Write a haiku about coding',
  { temperature: 0.9 }
);

console.log(response.content);
```

### 3. Analyze (Content Analysis)

Analyze content for sentiment, tags, entities, etc.:

```typescript
const ai = useAI();

// Generate tags
const tags = await ai.analyze('Article about AI and machine learning', 'tags', {
  count: 5,
  model: 'openai/gpt-4o-mini'
});
// Result: { tags: ['ai', 'machine-learning', 'technology', 'automation', 'future'] }

// Analyze sentiment
const sentiment = await ai.analyze('This is amazing!', 'sentiment');
// Result: { sentiment: 'positive', confidence: 0.95, explanation: '...' }

// Summarize content
const summary = await ai.analyze('Long article text...', 'summary', {
  maxLength: 100
});
// Result: { summary: '...', keyPoints: ['...', '...'] }

// Categorize content
const category = await ai.analyze('Article text...', 'categorize', {
  categories: ['Technology', 'Science', 'Business']
});
// Result: { category: 'Technology', confidence: 0.85 }

// Extract entities
const entities = await ai.analyze('John works at Google in NYC', 'entities');
// Result: { entities: [
//   { text: 'John', type: 'PERSON', confidence: 0.9 },
//   { text: 'Google', type: 'ORG', confidence: 0.95 },
//   { text: 'NYC', type: 'LOCATION', confidence: 0.85 }
// ]}

// Detect intent
const intent = await ai.analyze('Book a flight to Paris', 'intent');
// Result: { intent: 'book_flight', confidence: 0.9, parameters: { destination: 'Paris' } }

// Detect language
const language = await ai.analyze('Bonjour le monde', 'language');
// Result: { language: 'French', confidence: 0.98 }
```

### 4. Generate (Content Generation)

Generate various types of content:

```typescript
const ai = useAI();

// Generate summary
const summary = await ai.generate('summary', {
  context: 'Long article text...',
  length: 'short',
  tone: 'professional'
});

// Generate title
const title = await ai.generate('title', {
  context: 'Article content...',
  tone: 'catchy'
});

// Generate description
const description = await ai.generate('description', {
  context: 'Product details...',
  length: 'medium'
});

// Generate tags
const tags = await ai.generate('tags', {
  context: 'Content to tag...'
});

// Generate outline
const outline = await ai.generate('outline', {
  context: 'Topic: AI in Healthcare',
  tone: 'academic'
});

// Generate code
const code = await ai.generate('code', {
  context: 'Create a React component for a button with hover effect'
});

// Generate tests
const tests = await ai.generate('test', {
  context: 'function add(a, b) { return a + b; }'
});
```

### 5. Transform (Content Transformation)

Transform content in various ways:

```typescript
const ai = useAI();

// Simplify text
const simple = await ai.transform(
  'The utilization of sophisticated vernacular...',
  'simplify'
);

// Translate
const french = await ai.transform('Hello world', 'translate', {
  targetLanguage: 'French'
});
// Result: "Bonjour le monde"

// Expand text
const detailed = await ai.transform('Brief description', 'expand');

// Condense text
const concise = await ai.transform('Very long explanation...', 'condense');

// Rewrite
const rewritten = await ai.transform('Original text', 'rewrite');

// Make formal
const formal = await ai.transform('Hey dude!', 'formalize');
// Result: "Greetings,"

// Make casual
const casual = await ai.transform('Dear Sir or Madam,', 'casualize');
// Result: "Hi there!"

// Fix grammar
const fixed = await ai.transform('I has bad grammer', 'fix-grammar');
// Result: "I have bad grammar"

// Fix spelling only
const corrected = await ai.transform('I hav bad speling', 'fix-spelling');
// Result: "I have bad spelling"
```

### 6. Stream (Streaming Responses)

Stream AI responses with real-time callbacks:

```typescript
const ai = useAI();

await ai.stream(
  [{ role: 'user', content: 'Tell me a story about a robot' }],
  {
    model: 'anthropic/claude-3.5-sonnet',
    onChunk: (chunk) => {
      // Called for each chunk as it arrives
      process.stdout.write(chunk);
    },
    onComplete: (response) => {
      // Called when streaming completes
      console.log('\n\nDone!');
      console.log('Usage:', response.usage);
      console.log('Cost:', response.cost);
    },
    onError: (error) => {
      // Called if an error occurs
      console.error('Error:', error);
    }
  }
);
```

## Advanced Usage

### Custom Configuration

```typescript
import { UnifiedAIService } from '@/lib/ai/unified-service';

const service = new UnifiedAIService({
  defaultModel: 'anthropic/claude-3.5-sonnet',
  defaultTemperature: 0.8,
  defaultMaxTokens: 3000,
  enableRetries: true,
  maxRetries: 3,
  retryDelay: 1000,
  enableFallback: true,
  fallbackModel: 'openai/gpt-4o-mini',
  enableCostTracking: true,
  enableUsageLogging: true,
  userId: 'user-123',
  providerConfig: {
    anthropicKey: 'sk-...',
    openrouterKey: 'sk-...',
  }
});

const response = await service.chat([
  { role: 'user', content: 'Hello!' }
]);
```

### Structured Output (JSON Schema)

```typescript
const ai = useAI();

const schema = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    summary: { type: 'string' },
    tags: {
      type: 'array',
      items: { type: 'string' }
    },
    sentiment: {
      type: 'string',
      enum: ['positive', 'negative', 'neutral']
    }
  },
  required: ['title', 'summary', 'tags', 'sentiment']
};

const response = await ai.chat(
  [{ role: 'user', content: 'Analyze this article: ...' }],
  {
    responseFormat: 'json_schema',
    jsonSchema: schema
  }
);

const parsed = JSON.parse(response.content);
console.log(parsed.title);
console.log(parsed.tags);
```

### Error Handling

```typescript
import {
  AIServiceError,
  InsufficientCreditsError,
  ProviderError,
  RateLimitError,
  ValidationError
} from '@/lib/ai/types';

try {
  const response = await ai.chat([
    { role: 'user', content: 'Hello!' }
  ]);
} catch (error) {
  if (error instanceof InsufficientCreditsError) {
    console.error('Not enough credits!');
  } else if (error instanceof RateLimitError) {
    console.error('Rate limited, retry later');
  } else if (error instanceof ProviderError) {
    console.error('Provider error:', error.provider);
  } else if (error instanceof ValidationError) {
    console.error('Validation error:', error.message);
  }
}
```

## Real-World Examples

### Example 1: Notes App AI Features

```typescript
import { useAI } from '@/lib/ai/client';

function NotesApp() {
  const ai = useAI();
  const [note, setNote] = useState('');

  const generateSummary = async () => {
    const result = await ai.analyze(note, 'summary', {
      maxLength: 100,
      model: 'openai/gpt-4o-mini'
    });

    if ('summary' in result) {
      alert(`Summary:\n\n${result.summary}`);
    }
  };

  const suggestTags = async () => {
    const result = await ai.analyze(note, 'tags', {
      count: 5,
      model: 'openai/gpt-4o-mini'
    });

    if ('tags' in result) {
      setNoteTags(result.tags);
    }
  };

  const expandNote = async () => {
    const expanded = await ai.transform(note, 'expand', {
      model: 'openai/gpt-4o'
    });
    setNote(expanded);
  };

  return (
    <div>
      <textarea value={note} onChange={(e) => setNote(e.target.value)} />
      <button onClick={generateSummary}>Summarize</button>
      <button onClick={suggestTags}>Suggest Tags</button>
      <button onClick={expandNote}>Expand</button>
    </div>
  );
}
```

### Example 2: Email App AI Features

```typescript
import { useAI } from '@/lib/ai/client';

function EmailApp() {
  const ai = useAI();
  const [email, setEmail] = useState('');

  const generateReply = async () => {
    const reply = await ai.generate('content', {
      context: `Generate a professional reply to this email:\n\n${email}`,
      length: 'medium',
      tone: 'professional'
    });

    setDraftReply(reply);
  };

  const categorizeEmail = async () => {
    const result = await ai.analyze(email, 'categorize', {
      categories: ['Work', 'Personal', 'Newsletter', 'Spam'],
      model: 'openai/gpt-4o-mini'
    });

    if ('category' in result) {
      moveToFolder(result.category);
    }
  };

  const analyzeSentiment = async () => {
    const result = await ai.analyze(email, 'sentiment');

    if ('sentiment' in result && result.sentiment === 'negative') {
      showWarning('This email appears negative. Review before sending.');
    }
  };

  return (
    <div>
      <div>{email}</div>
      <button onClick={generateReply}>Smart Reply</button>
      <button onClick={categorizeEmail}>Auto-categorize</button>
      <button onClick={analyzeSentiment}>Check Sentiment</button>
    </div>
  );
}
```

### Example 3: Chat App with Streaming

```typescript
import { useAI } from '@/lib/ai/client';

function ChatApp() {
  const ai = useAI();
  const [messages, setMessages] = useState([]);
  const [currentResponse, setCurrentResponse] = useState('');

  const sendMessage = async (userMessage: string) => {
    const newMessages = [
      ...messages,
      { role: 'user' as const, content: userMessage }
    ];
    setMessages(newMessages);
    setCurrentResponse('');

    await ai.stream(newMessages, {
      model: 'anthropic/claude-3.5-sonnet',
      onChunk: (chunk) => {
        setCurrentResponse(prev => prev + chunk);
      },
      onComplete: (response) => {
        setMessages([
          ...newMessages,
          { role: 'assistant', content: response.content }
        ]);
        setCurrentResponse('');
      },
      onError: (error) => {
        console.error('Streaming error:', error);
      }
    });
  };

  return (
    <div>
      {messages.map((msg, i) => (
        <div key={i}>{msg.content}</div>
      ))}
      {currentResponse && <div>{currentResponse}</div>}
      <input onSubmit={(e) => sendMessage(e.target.value)} />
    </div>
  );
}
```

### Example 4: Code Editor AI Features

```typescript
import { useAI } from '@/lib/ai/client';

function CodeEditor() {
  const ai = useAI();
  const [code, setCode] = useState('');

  const explainCode = async () => {
    const explanation = await ai.complete(
      `Explain this code in simple terms:\n\n${code}`,
      { model: 'openai/gpt-4o' }
    );

    showModal(explanation.content);
  };

  const generateTests = async () => {
    const tests = await ai.generate('test', {
      context: code,
      model: 'openai/gpt-4o'
    });

    insertTestsIntoEditor(tests);
  };

  const fixCode = async () => {
    const fixed = await ai.complete(
      `Fix any errors in this code and explain what was wrong:\n\n${code}`,
      { model: 'openai/gpt-4o', maxTokens: 2000 }
    );

    setCode(fixed.content);
  };

  const improveCode = async () => {
    const improved = await ai.complete(
      `Refactor this code to be more efficient and follow best practices:\n\n${code}`,
      { model: 'openai/gpt-4o', maxTokens: 2000 }
    );

    setCode(improved.content);
  };

  return (
    <div>
      <textarea value={code} onChange={(e) => setCode(e.target.value)} />
      <button onClick={explainCode}>Explain</button>
      <button onClick={generateTests}>Generate Tests</button>
      <button onClick={fixCode}>Fix Errors</button>
      <button onClick={improveCode}>Improve</button>
    </div>
  );
}
```

## Type Definitions

All types are fully documented in `/lib/ai/types.ts`:

- `AIMessage` - Message in a conversation
- `AIResponse` - AI response with metadata
- `ChatOptions` - Options for chat operations
- `CompleteOptions` - Options for completion operations
- `AnalyzeOptions` - Options for analysis operations
- `GenerateOptions` - Options for generation operations
- `TransformOptions` - Options for transformation operations
- `StreamOptions` - Options for streaming operations
- `AnalysisType` - Types of analysis (sentiment, tags, summary, etc.)
- `GenerationType` - Types of generation (summary, code, etc.)
- `TransformationType` - Types of transformation (rewrite, translate, etc.)
- Error types: `AIServiceError`, `InsufficientCreditsError`, `ProviderError`, `RateLimitError`, `ValidationError`

## Architecture

### Files

- `/lib/ai/types.ts` - TypeScript type definitions
- `/lib/ai/unified-service.ts` - Core service implementation
- `/lib/ai/client.ts` - Client-side wrapper
- `/lib/ai/providers/` - Provider adapters (OpenAI, Anthropic, OpenRouter)
- `/lib/ai/costs.ts` - Cost estimation utilities

### Integration Points

The service integrates with:

- **Existing API**: Uses `/api/ai/respond` endpoint
- **Provider Registry**: Multi-provider support via `/lib/ai/providers`
- **Cost System**: Token tracking via `/lib/ai/costs`
- **Billing System**: Credit checking via `/lib/billing`
- **Config System**: API key management via `/lib/config`

## Best Practices

1. **Always handle errors**: Use try/catch blocks and handle specific error types
2. **Use appropriate models**: Fast models (gpt-4o-mini) for simple tasks, powerful models (claude-3.5-sonnet) for complex tasks
3. **Optimize token usage**: Use shorter prompts and lower maxTokens for cost efficiency
4. **Cache results**: Cache AI results to avoid redundant API calls
5. **Stream when possible**: Use streaming for better UX in chat interfaces
6. **Type safety**: Leverage TypeScript types for better development experience
7. **Test in dry-run mode**: Use `dryRun: true` to test without executing

## Troubleshooting

### "No API keys configured"
- Go to Settings app and configure your API keys
- Ensure keys are saved and not expired

### "Insufficient credits"
- Purchase more credits or adjust billing settings
- Check credit balance in Settings

### "Rate limit exceeded"
- Wait for the retry-after period
- Consider using fallback models
- Implement request queuing

### "Failed to parse analysis result"
- The AI may have returned non-JSON output
- Try with a different model
- Add more specific instructions in the prompt

## Performance Tips

1. **Use gpt-4o-mini for simple tasks**: 15x cheaper than GPT-4
2. **Batch operations**: Combine multiple requests when possible
3. **Stream for chat**: Better UX and perceived performance
4. **Cache frequently used results**: Avoid redundant API calls
5. **Set appropriate maxTokens**: Don't request more than needed
6. **Use fallback models**: Automatically switch to faster/cheaper models on failure

## Future Enhancements

- [ ] RAG (Retrieval-Augmented Generation) support
- [ ] Function calling with tool execution
- [ ] Image analysis and generation
- [ ] Voice input/output
- [ ] Multi-modal support
- [ ] Batch processing API
- [ ] Usage analytics dashboard
- [ ] A/B testing framework for prompts
- [ ] Caching layer for common requests
- [ ] WebSocket streaming for real-time updates
