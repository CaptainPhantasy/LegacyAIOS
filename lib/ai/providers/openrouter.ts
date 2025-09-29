import OpenAI from 'openai';
import { AIProviderAdapter } from './adapter';

export class OpenRouterAdapter implements AIProviderAdapter {
  name = 'openrouter';

  createClient(config: { apiKey: string; baseURL: string }) {
    return new OpenAI({
      baseURL: config.baseURL,
      apiKey: config.apiKey
    });
  }

  supportsModel(model: string): boolean {
    // OpenRouter can handle any model not handled by specific adapters
    return !model.startsWith('anthropic/');
  }
}
