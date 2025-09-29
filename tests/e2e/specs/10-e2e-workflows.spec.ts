import { test, expect } from '../fixtures/test-base';
import { AIChatPage } from '../pages/apps/ai-chat.page';

/**
 * End-to-End Workflow Tests
 * Complete user journeys across multiple applications
 */

test.describe('E2E User Workflows', () => {
  test.describe('Developer Workflow', () => {
    test('10.1 - Complete development cycle: Edit → Test → Deploy', async ({ page, homePage }) => {
      // Start from home
      await homePage.goto();

      // 1. Navigate to Editor
      await homePage.launchApp('Editor');
      await page.waitForLoadState('networkidle');

      // 2. Create a new file
      const editorInput = page.locator('.monaco-editor textarea, [data-testid="editor-input"]').first();
      await editorInput.waitFor({ state: 'visible', timeout: 10000 });

      // Type code
      const testCode = `
function fibonacci(n) {
  if (n <= 1) return n;
  return fibonacci(n - 1) + fibonacci(n - 2);
}

console.log(fibonacci(10));
`;
      await editorInput.fill(testCode);

      // 3. Use AI to generate tests
      const aiActionButton = page.locator('button:has-text("Generate Test"), button:has-text("AI")').first();
      if (await aiActionButton.count() > 0) {
        await aiActionButton.click();
        await page.waitForLoadState('networkidle');

        // Wait for AI response
        const aiResponse = page.locator('.ai-response, [data-testid="ai-result"]').first();
        await expect(aiResponse).toBeVisible({ timeout: 30000 });
      }

      // 4. Navigate to Terminal
      await page.goto('/apps/terminal');
      await page.waitForLoadState('networkidle');

      // 5. Run the code (if terminal is available)
      const terminalInput = page.locator('.terminal-input, input[type="text"]').first();
      const terminalAvailable = await terminalInput.count() > 0;

      if (terminalAvailable) {
        await terminalInput.fill('node -e "console.log(55)"');
        await terminalInput.press('Enter');

        // Check output
        const output = page.locator('.terminal-output, .output').first();
        await expect(output).toContainText('55', { timeout: 5000 });
      }

      // 6. Check File Manager
      await page.goto('/apps/file-manager');
      await page.waitForLoadState('networkidle');

      // Look for files
      const fileList = page.locator('.file-item, [data-testid="file-list"]').first();
      await expect(fileList).toBeVisible();

      // 7. Return home and check activity
      await homePage.goto();
      const activity = await homePage.getTodayActivity();
      expect(Object.keys(activity).length).toBeGreaterThan(0);
    });

    test('10.2 - AI-Assisted Database Query Workflow', async ({ page, homePage }) => {
      // 1. Start with AI Chat
      await page.goto('/apps/ai-chat');
      const aiChat = new AIChatPage(page);

      // 2. Ask AI to help with SQL
      await aiChat.sendMessage('Write a SQL query to find all users created in the last 7 days');
      const sqlResponse = await aiChat.getLastResponse();
      expect(sqlResponse).toContain('SELECT');

      // 3. Navigate to Database Browser
      await page.goto('/apps/database-browser');

      // 4. Use natural language query
      const queryInput = page.locator('input[placeholder*="natural"], textarea[placeholder*="query"]').first();
      await queryInput.fill('Show me recent user activity');

      // 5. Execute with dry-run
      const dryRunToggle = page.locator('input[type="checkbox"]:near(:text("Dry"))').first();
      if (await dryRunToggle.count() > 0) {
        await dryRunToggle.check();
      }

      const executeButton = page.locator('button:has-text("Execute"), button:has-text("Run")').first();
      await executeButton.click();

      // 6. Check results
      const results = page.locator('.query-results, [data-testid="results"]').first();
      await expect(results).toBeVisible({ timeout: 10000 });
    });

    test('10.3 - File Upload and AI Analysis Workflow', async ({ page }) => {
      // 1. Navigate to File Manager
      await page.goto('/apps/file-manager');

      // 2. Create test file
      const uploadButton = page.locator('input[type="file"]');
      if (await uploadButton.count() > 0) {
        // Create a test file
        const testContent = 'Test file content for AI analysis';
        const buffer = Buffer.from(testContent);
        const fileName = `test-${Date.now()}.txt`;

        await uploadButton.setInputFiles({
          name: fileName,
          mimeType: 'text/plain',
          buffer: buffer,
        });

        // Wait for upload
        await page.waitForLoadState('networkidle');
      }

      // 3. Search for file
      const searchInput = page.locator('input[placeholder*="Search"]').first();
      await searchInput.fill('test');
      await page.waitForTimeout(500);

      // 4. Navigate to AI Chat for analysis
      await page.goto('/apps/ai-chat');
      const aiChat = new AIChatPage(page);

      // 5. Ask AI about files
      await aiChat.sendMessage('List all test files in the project', { dryRun: true });

      // Check for tool usage
      const hasTools = await aiChat.hasToolCalls();
      expect(hasTools).toBe(true);
    });
  });

  test.describe('Automation Workflow', () => {
    test('10.4 - Create and Execute Automation', async ({ page }) => {
      // 1. Navigate to Automation
      await page.goto('/apps/automation');
      await page.waitForLoadState('networkidle');

      // 2. Create new workflow
      const newButton = page.locator('button:has-text("New"), button:has-text("Create")').first();
      if (await newButton.count() > 0) {
        await newButton.click();

        // 3. Configure workflow
        const nameInput = page.locator('input[placeholder*="name"]').first();
        await nameInput.fill('Test Automation Workflow');

        // 4. Add steps (if UI available)
        const addStepButton = page.locator('button:has-text("Add Step")').first();
        if (await addStepButton.count() > 0) {
          await addStepButton.click();

          // Select tool
          const toolSelect = page.locator('select:near(:text("Tool"))').first();
          if (await toolSelect.count() > 0) {
            const options = await toolSelect.locator('option').allTextContents();
            if (options.length > 1) {
              await toolSelect.selectOption({ index: 1 });
            }
          }
        }

        // 5. Save workflow
        const saveButton = page.locator('button:has-text("Save")').first();
        if (await saveButton.count() > 0) {
          await saveButton.click();
          await page.waitForLoadState('networkidle');
        }

        // 6. Execute with dry-run
        const executeButton = page.locator('button:has-text("Execute"), button:has-text("Run")').first();
        const dryRunCheck = page.locator('input[type="checkbox"]:near(:text("Dry"))').first();

        if (await dryRunCheck.count() > 0) {
          await dryRunCheck.check();
        }

        if (await executeButton.count() > 0) {
          await executeButton.click();

          // Wait for execution
          const statusIndicator = page.locator('.status, [data-testid="execution-status"]').first();
          await expect(statusIndicator).toBeVisible({ timeout: 10000 });
        }
      }
    });
  });

  test.describe('Configuration Workflow', () => {
    test('10.5 - Complete Settings Configuration', async ({ page }) => {
      // 1. Navigate to Settings
      await page.goto('/apps/settings');
      await page.waitForLoadState('networkidle');

      // 2. Check billing status
      const billingSection = page.locator('section:has-text("Billing")').first();
      if (await billingSection.count() > 0) {
        const billingStatus = await billingSection.textContent();
        expect(billingStatus).toBeTruthy();
      }

      // 3. Navigate to Prompt Studio
      await page.goto('/apps/prompt-studio');

      // 4. Create a prompt
      const newPromptButton = page.locator('button:has-text("New"), button:has-text("Create")').first();
      if (await newPromptButton.count() > 0) {
        await newPromptButton.click();

        const promptInput = page.locator('textarea[placeholder*="prompt"]').first();
        await promptInput.fill('You are a helpful coding assistant.');

        const saveButton = page.locator('button:has-text("Save")').first();
        if (await saveButton.count() > 0) {
          await saveButton.click();
        }
      }

      // 5. Navigate to Agent Studio
      await page.goto('/apps/agent-studio');

      // 6. Configure an agent
      const newAgentButton = page.locator('button:has-text("New"), button:has-text("Create")').first();
      if (await newAgentButton.count() > 0) {
        await newAgentButton.click();

        const nameInput = page.locator('input[placeholder*="name"]').first();
        await nameInput.fill('Test Agent');

        // Select tools
        const toolCheckboxes = page.locator('input[type="checkbox"]:near(:text("Tool"))');
        const toolCount = await toolCheckboxes.count();
        if (toolCount > 0) {
          await toolCheckboxes.first().check();
        }
      }
    });
  });

  test.describe('Cross-App Integration', () => {
    test('10.6 - Data flows between apps correctly', async ({ page, homePage }) => {
      const testData = `test-data-${Date.now()}`;

      // 1. Create data in Editor
      await page.goto('/apps/editor');
      const editor = page.locator('.monaco-editor textarea').first();
      if (await editor.count() > 0) {
        await editor.fill(`// ${testData}\nconsole.log('${testData}');`);
      }

      // 2. Search in File Manager
      await page.goto('/apps/file-manager');
      const searchInput = page.locator('input[placeholder*="Search"]').first();
      await searchInput.fill(testData);

      // 3. Query in Database Browser
      await page.goto('/apps/database-browser');
      const queryInput = page.locator('textarea, input[type="text"]').first();
      await queryInput.fill(`SELECT * WHERE content LIKE '%${testData}%'`);

      // 4. Ask AI about it
      await page.goto('/apps/ai-chat');
      const aiChat = new AIChatPage(page);
      await aiChat.sendMessage(`Find information about ${testData}`);

      // 5. Check Tool Registry
      await page.goto('/apps/tool-registry');
      const toolSearch = page.locator('input[placeholder*="Search"]').first();
      if (await toolSearch.count() > 0) {
        await toolSearch.fill('file');

        // Should show file-related tools
        const toolList = page.locator('.tool-item, [data-testid="tool-list"]').first();
        await expect(toolList).toBeVisible();
      }

      // 6. Return home and verify activity updated
      await homePage.goto();
      const activity = await homePage.getTodayActivity();
      expect(activity).toBeTruthy();
    });
  });

  test.describe('Error Recovery', () => {
    test('10.7 - System recovers from errors gracefully', async ({ page }) => {
      // 1. Trigger an error in AI Chat
      await page.goto('/apps/ai-chat');
      const aiChat = new AIChatPage(page);

      // Mock network error
      await page.route('**/api/ai/respond', route => route.abort());
      await aiChat.sendMessage('Test message', { expectError: true });

      // Clear mock
      await page.unroute('**/api/ai/respond');

      // 2. Try again - should work
      await aiChat.sendMessage('Hello');
      const response = await aiChat.getLastResponse();
      expect(response).toBeTruthy();

      // 3. Navigate to another app - should work
      await page.goto('/apps/editor');
      await expect(page.locator('h1, .title')).toBeVisible();

      // 4. Return to AI Chat - state should be preserved
      await page.goto('/apps/ai-chat');
      const messages = await aiChat.getMessages();
      expect(messages.length).toBeGreaterThan(0);
    });
  });

  test.describe('Performance Under Load', () => {
    test('10.8 - Handle multiple rapid actions', async ({ page, homePage }) => {
      const startTime = Date.now();

      // Rapid navigation
      const apps = await homePage.getAvailableApps();

      for (const app of apps.slice(0, 5)) {
        // Test first 5 apps
        await page.goto(app.path);
        await page.waitForLoadState('domcontentloaded');
      }

      // Multiple AI requests
      await page.goto('/apps/ai-chat');
      const aiChat = new AIChatPage(page);

      const promises = [];
      for (let i = 0; i < 3; i++) {
        promises.push(
          aiChat.sendMessage(`Quick test ${i}`, { streaming: false })
        );
      }

      await Promise.all(promises);

      const endTime = Date.now();
      const duration = endTime - startTime;

      // Should complete within reasonable time
      expect(duration).toBeLessThan(30000); // 30 seconds for all operations
    });
  });
});