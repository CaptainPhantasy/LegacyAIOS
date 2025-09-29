import OpenAI from 'openai';

export interface AIProviderAdapter {
  name: string;
  createClient(config: any): OpenAI;
  supportsModel(model: string): boolean;
}

export class ProviderRegistry {
  private adapters: Map<string, AIProviderAdapter> = new Map();

  register(adapter: AIProviderAdapter) {
    this.adapters.set(adapter.name, adapter);
  }

  getAdapterForModel(model: string): AIProviderAdapter | null {
    for (const adapter of Array.from(this.adapters.values())) {
      if (adapter.supportsModel(model)) {
        return adapter;
      }
    }
    return null;
  }

  getAllAdapters(): AIProviderAdapter[] {
    return Array.from(this.adapters.values());
  }
}

export const providerRegistry = new ProviderRegistry();
