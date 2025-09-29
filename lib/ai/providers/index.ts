import { providerRegistry } from './adapter';
import { AnthropicAdapter } from './anthropic';
import { OpenRouterAdapter } from './openrouter';

// Register built-in adapters
providerRegistry.register(new AnthropicAdapter());
providerRegistry.register(new OpenRouterAdapter());

export { providerRegistry };
