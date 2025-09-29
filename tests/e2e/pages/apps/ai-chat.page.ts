import { Page, Locator } from '@playwright/test';
import { BasePage } from '../base.page';

/**
 * AI Chat Application Page Object
 */
export class AIChatPage extends BasePage {
  readonly messageInput: Locator;
  readonly sendButton: Locator;
  readonly messageList: Locator;
  readonly modelSelector: Locator;
  readonly systemPromptInput: Locator;
  readonly streamingToggle: Locator;
  readonly dryRunToggle: Locator;
  readonly formatSelector: Locator;
  readonly costDisplay: Locator;
  readonly toolCallDisplay: Locator;
  readonly clearButton: Locator;

  constructor(page: Page) {
    super(page);

    // Input controls
    this.messageInput = page.locator('textarea[placeholder*="Type your message"]');
    this.sendButton = page.locator('button:has-text("Send")');
    this.clearButton = page.locator('button:has-text("Clear")');

    // Message display
    this.messageList = page.locator('[data-testid="message-list"], .space-y-4').first();

    // Settings controls
    this.modelSelector = page.locator('select:near(:text("Model"))');
    this.systemPromptInput = page.locator('textarea[placeholder*="system prompt"]');
    this.streamingToggle = page.locator('input[type="checkbox"]:near(:text("Streaming"))');
    this.dryRunToggle = page.locator('input[type="checkbox"]:near(:text("Dry"))');
    this.formatSelector = page.locator('select:near(:text("Format"))');

    // Analytics
    this.costDisplay = page.locator('[data-testid="cost-display"], :text("Cost:")');
    this.toolCallDisplay = page.locator('[data-testid="tool-calls"], .tool-call-card');
  }

  /**
   * Send a message to the AI
   */
  async sendMessage(message: string, options?: {
    model?: string;
    streaming?: boolean;
    dryRun?: boolean;
    format?: 'text' | 'json';
    expectError?: boolean;
  }) {
    // Configure settings if provided
    if (options?.model) {
      await this.modelSelector.selectOption(options.model);
    }

    if (options?.streaming !== undefined) {
      const isChecked = await this.streamingToggle.isChecked();
      if (isChecked !== options.streaming) {
        await this.streamingToggle.click();
      }
    }

    if (options?.dryRun !== undefined) {
      const isChecked = await this.dryRunToggle.isChecked();
      if (isChecked !== options.dryRun) {
        await this.dryRunToggle.click();
      }
    }

    if (options?.format) {
      await this.formatSelector.selectOption(options.format);
    }

    // Type and send message
    await this.messageInput.fill(message);
    await this.sendButton.click();

    // Wait for response
    if (!options?.expectError) {
      await this.waitForResponse();
    }
  }

  /**
   * Wait for AI response to complete
   */
  async waitForResponse(timeout: number = 30000) {
    // Wait for loading indicator to appear and disappear
    const loadingIndicator = this.page.locator('[data-testid="loading"], .animate-pulse').first();

    try {
      await loadingIndicator.waitFor({ state: 'visible', timeout: 5000 });
      await loadingIndicator.waitFor({ state: 'hidden', timeout });
    } catch {
      // Loading might be too fast to catch
    }

    // Wait for new message to appear
    await this.page.waitForTimeout(500);
  }

  /**
   * Get all messages in the conversation
   */
  async getMessages(): Promise<Array<{
    role: 'user' | 'assistant' | 'tool';
    content: string;
    toolCalls?: any[];
    cost?: number;
  }>> {
    const messages = [];
    const messageElements = this.messageList.locator('.message, [data-testid^="message-"]');
    const count = await messageElements.count();

    for (let i = 0; i < count; i++) {
      const element = messageElements.nth(i);
      const roleClass = await element.getAttribute('class');
      const content = await element.locator('.message-content, .prose').first().textContent();

      // Determine role from class or position
      let role: 'user' | 'assistant' | 'tool' = 'user';
      if (roleClass?.includes('assistant') || roleClass?.includes('ai')) {
        role = 'assistant';
      } else if (roleClass?.includes('tool')) {
        role = 'tool';
      } else if (i % 2 === 1) {
        role = 'assistant'; // Alternating pattern fallback
      }

      // Check for tool calls
      const toolCallElements = element.locator('.tool-call, [data-testid="tool-call"]');
      const toolCalls = [];
      const toolCount = await toolCallElements.count();

      for (let j = 0; j < toolCount; j++) {
        const toolCall = toolCallElements.nth(j);
        const name = await toolCall.locator('.tool-name').textContent();
        const status = await toolCall.locator('.tool-status').textContent();
        toolCalls.push({ name, status });
      }

      // Check for cost display
      const costElement = element.locator('.cost, [data-testid="message-cost"]');
      let cost = 0;
      if (await costElement.count() > 0) {
        const costText = await costElement.textContent();
        const match = costText?.match(/([\d.]+)/);
        if (match) {
          cost = parseFloat(match[1]);
        }
      }

      if (content) {
        messages.push({
          role,
          content: content.trim(),
          toolCalls: toolCalls.length > 0 ? toolCalls : undefined,
          cost: cost > 0 ? cost : undefined,
        });
      }
    }

    return messages;
  }

  /**
   * Get the last AI response
   */
  async getLastResponse(): Promise<string> {
    const messages = await this.getMessages();
    const assistantMessages = messages.filter(m => m.role === 'assistant');
    return assistantMessages[assistantMessages.length - 1]?.content || '';
  }

  /**
   * Check if tool calls were made
   */
  async hasToolCalls(): Promise<boolean> {
    const toolCallCount = await this.toolCallDisplay.count();
    return toolCallCount > 0;
  }

  /**
   * Get tool call details
   */
  async getToolCalls() {
    const toolCalls = [];
    const elements = this.toolCallDisplay;
    const count = await elements.count();

    for (let i = 0; i < count; i++) {
      const element = elements.nth(i);
      const name = await element.locator('.tool-name, h4').textContent();
      const status = await element.locator('.tool-status, .badge').textContent();
      const args = await element.locator('.tool-args, pre').textContent();

      toolCalls.push({
        name: name?.trim(),
        status: status?.trim(),
        arguments: args ? JSON.parse(args) : null,
      });
    }

    return toolCalls;
  }

  /**
   * Get current cost estimate
   */
  async getCostEstimate(): Promise<{ credits: number; usd: number }> {
    const costText = await this.costDisplay.textContent();
    const credits = parseInt(costText?.match(/(\d+)\s*credits/i)?.[1] || '0');
    const usd = parseFloat(costText?.match(/\$?([\d.]+)/)?.[1] || '0');

    return { credits, usd };
  }

  /**
   * Clear the conversation
   */
  async clearConversation() {
    await this.clearButton.click();
    await this.page.waitForTimeout(500);
  }

  /**
   * Set system prompt
   */
  async setSystemPrompt(prompt: string) {
    await this.systemPromptInput.fill(prompt);
  }

  /**
   * Check if streaming is working
   */
  async isStreamingWorking(): Promise<boolean> {
    // Send a message with streaming enabled
    await this.sendMessage('Count from 1 to 5 slowly', { streaming: true });

    // Check if we see partial content appearing
    let previousContent = '';
    let changesDetected = 0;

    for (let i = 0; i < 5; i++) {
      await this.page.waitForTimeout(500);
      const currentContent = await this.getLastResponse();

      if (currentContent !== previousContent && previousContent !== '') {
        changesDetected++;
      }
      previousContent = currentContent;
    }

    return changesDetected > 2; // Should see multiple updates if streaming
  }
}