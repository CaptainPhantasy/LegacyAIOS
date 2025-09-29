import OpenAI from 'openai';
import { AIProviderAdapter } from './adapter';

export class AnthropicAdapter implements AIProviderAdapter {
  name = 'anthropic';

  createClient(config: { apiKey: string }) {
    return new OpenAI({
      baseURL: 'https://api.anthropic.com',
      apiKey: config.apiKey
    });
  }

  supportsModel(model: string): boolean {
    return model.startsWith('anthropic/');
  }
}
