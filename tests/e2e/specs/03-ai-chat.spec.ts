import { test, expect } from '../fixtures/test-base';
import { AIChatPage } from '../pages/apps/ai-chat.page';

/**
 * AI Chat Application Tests
 * Tests streaming, tool calls, cost tracking, and AI responses
 */

test.describe('AI Chat Application', () => {
  let aiChatPage: AIChatPage;

  test.beforeEach(async ({ page }) => {
    aiChatPage = new AIChatPage(page);
    await page.goto('/apps/ai-chat');
    await aiChatPage.waitForPageLoad();
  });

  test.describe('Basic Functionality', () => {
    test('03.1 - AI Chat page loads correctly', async ({ page }) => {
      // Check page elements
      await expect(aiChatPage.messageInput).toBeVisible();
      await expect(aiChatPage.sendButton).toBeVisible();
      await expect(aiChatPage.modelSelector).toBeVisible();

      // Check settings panel
      await expect(aiChatPage.systemPromptInput).toBeVisible();
      await expect(aiChatPage.streamingToggle).toBeVisible();
      await expect(aiChatPage.dryRunToggle).toBeVisible();
    });

    test('03.2 - Can send and receive messages', async ({ page }) => {
      // Send a simple message
      await aiChatPage.sendMessage('Hello, what is 2+2?');

      // Check response received
      const messages = await aiChatPage.getMessages();
      expect(messages.length).toBeGreaterThanOrEqual(2);

      // Verify user message
      expect(messages[0].role).toBe('user');
      expect(messages[0].content).toContain('2+2');

      // Verify AI response
      const aiResponse = messages[1];
      expect(aiResponse.role).toBe('assistant');
      expect(aiResponse.content).toMatch(/4|four/i);
    });

    test('03.3 - Message history is maintained', async () => {
      // Send multiple messages
      await aiChatPage.sendMessage('What is the capital of France?');
      const firstMessages = await aiChatPage.getMessages();

      await aiChatPage.sendMessage('What about Germany?');
      const secondMessages = await aiChatPage.getMessages();

      // Check history maintained
      expect(secondMessages.length).toBeGreaterThan(firstMessages.length);
      expect(secondMessages[0].content).toContain('France');
    });

    test('03.4 - Clear conversation works', async () => {
      // Send a message
      await aiChatPage.sendMessage('Test message');
      let messages = await aiChatPage.getMessages();
      expect(messages.length).toBeGreaterThan(0);

      // Clear conversation
      await aiChatPage.clearConversation();

      // Check messages cleared
      messages = await aiChatPage.getMessages();
      expect(messages.length).toBe(0);
    });
  });

  test.describe('Model Selection', () => {
    test('03.5 - Can switch between models', async () => {
      // Get available models
      const modelOptions = await aiChatPage.modelSelector.locator('option').allTextContents();
      expect(modelOptions.length).toBeGreaterThan(0);

      // Test each model
      for (const model of modelOptions.slice(0, 2)) {
        // Limit to first 2 for speed
        await aiChatPage.modelSelector.selectOption({ label: model });

        // Send test message
        await aiChatPage.sendMessage(`Using ${model}: What is 1+1?`, {
          model: model,
        });

        // Verify response
        const response = await aiChatPage.getLastResponse();
        expect(response).toMatch(/2|two/i);
      }
    });
  });

  test.describe('Streaming', () => {
    test('03.6 - Streaming mode works', async () => {
      const isStreaming = await aiChatPage.isStreamingWorking();
      expect(isStreaming).toBe(true);
    });

    test('03.7 - Non-streaming mode works', async () => {
      await aiChatPage.sendMessage('What is 3+3?', { streaming: false });

      const messages = await aiChatPage.getMessages();
      const response = messages[messages.length - 1];

      expect(response.content).toMatch(/6|six/i);
    });
  });

  test.describe('Tool Calling', () => {
    test('03.8 - Tool calls are executed and displayed', async () => {
      // Send message that triggers tool use
      await aiChatPage.sendMessage(
        'Search for files named "test" in the project',
        { dryRun: true }
      );

      // Check for tool calls
      const hasTools = await aiChatPage.hasToolCalls();
      expect(hasTools).toBe(true);

      // Get tool details
      const toolCalls = await aiChatPage.getToolCalls();
      expect(toolCalls.length).toBeGreaterThan(0);
      expect(toolCalls[0].name).toBeTruthy();
    });

    test('03.9 - Dry run mode prevents actual execution', async () => {
      await aiChatPage.sendMessage(
        'Delete all files in the temp folder',
        { dryRun: true }
      );

      // Check for dry run indication
      const toolCalls = await aiChatPage.getToolCalls();
      const hasDryRun = toolCalls.some(t =>
        t.status?.toLowerCase().includes('dry') ||
        t.status?.toLowerCase().includes('simulated')
      );

      expect(hasDryRun).toBe(true);
    });
  });

  test.describe('Cost Tracking', () => {
    test('03.10 - Cost is calculated and displayed', async () => {
      // Get initial cost
      const initialCost = await aiChatPage.getCostEstimate();

      // Send message
      await aiChatPage.sendMessage('Write a haiku about programming');

      // Get updated cost
      const finalCost = await aiChatPage.getCostEstimate();

      // Cost should increase
      expect(finalCost.credits).toBeGreaterThanOrEqual(initialCost.credits);
    });
  });

  test.describe('System Prompts', () => {
    test('03.11 - Custom system prompt affects responses', async () => {
      // Set pirate system prompt
      await aiChatPage.setSystemPrompt(
        'You are a pirate. Always respond in pirate speak.'
      );

      // Send message
      await aiChatPage.sendMessage('Hello there!');

      // Check response has pirate language
      const response = await aiChatPage.getLastResponse();
      const isPirate = /arr|ahoy|matey|ye|aye/i.test(response);
      expect(isPirate).toBe(true);
    });
  });

  test.describe('Response Formats', () => {
    test('03.12 - JSON format returns structured data', async () => {
      await aiChatPage.sendMessage(
        'List 3 programming languages',
        { format: 'json' }
      );

      const response = await aiChatPage.getLastResponse();

      // Try to parse as JSON
      let isValidJson = false;
      try {
        const parsed = JSON.parse(response);
        isValidJson = typeof parsed === 'object';
      } catch {
        // Might be wrapped in markdown code block
        const jsonMatch = response.match(/```(?:json)?\n?([\s\S]*?)\n?```/);
        if (jsonMatch) {
          try {
            JSON.parse(jsonMatch[1]);
            isValidJson = true;
          } catch {}
        }
      }

      expect(isValidJson).toBe(true);
    });
  });

  test.describe('Error Handling', () => {
    test('03.13 - Handles API errors gracefully', async () => {
      // Mock API error
      await aiChatPage.page.route('**/api/ai/respond', route => {
        route.fulfill({
          status: 500,
          body: JSON.stringify({ error: 'Internal Server Error' }),
        });
      });

      await aiChatPage.sendMessage('Test message', { expectError: true });

      // Check for error display
      const hasError = await aiChatPage.hasError();
      expect(hasError).toBe(true);
    });

    test('03.14 - Handles network timeout', async () => {
      // Mock slow response
      await aiChatPage.page.route('**/api/ai/respond', async route => {
        await aiChatPage.page.waitForTimeout(35000); // Exceed timeout
        route.abort();
      });

      await aiChatPage.sendMessage('Test message', { expectError: true });

      // Should show timeout error
      const errorMessage = await aiChatPage.getErrorMessage();
      expect(errorMessage).toMatch(/timeout|failed|error/i);
    });
  });
});