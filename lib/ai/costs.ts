export const COST_PER_TOKEN: Record<string, { input: number; output: number }> = {
  // Anthropic
  'anthropic/claude-3.5-sonnet': { input: 0.000003, output: 0.000015 },
  'anthropic/claude-3-opus': { input: 0.000015, output: 0.000075 },
  
  // OpenAI
  'openai/gpt-4o': { input: 0.0000025, output: 0.00001 },
  'openai/gpt-4o-mini': { input: 0.00000015, output: 0.0000006 },
  
  // Default
  'default': { input: 0.000001, output: 0.000002 }
};

export function estimateCost(
  model: string,
  usage?: { prompt_tokens?: number; completion_tokens?: number }
): number {
  if (!usage) return 0;
  
  const rates = COST_PER_TOKEN[model] || COST_PER_TOKEN['default'];
  const inputCost = (usage.prompt_tokens || 0) * rates.input;
  const outputCost = (usage.completion_tokens || 0) * rates.output;
  
  return Math.round((inputCost + outputCost) * 1000000) / 1000000;
}

// Map to credits (1 credit = $0.001)
export function estimateCredits(model: string, tokensIn: number, tokensOutCap: number) {
  const usage = { 
    prompt_tokens: tokensIn, 
    completion_tokens: tokensOutCap 
  };
  const cost = estimateCost(model, usage);
  return Math.ceil(cost * 1000);
}
