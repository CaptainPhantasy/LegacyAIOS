import { Page } from '@playwright/test';

export class AITestHelper {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  async mockAIResponse(response: any) {
    await this.page.route('**/api/ai/respond', route => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(response),
      });
    });
  }

  async waitForAIResponse(timeout: number = 30000) {
    return await this.page.waitForResponse(
      response => response.url().includes('/api/ai/respond'),
      { timeout }
    );
  }

  async extractToolCalls(response: any) {
    const body = await response.json();
    return body.toolCalls || [];
  }
}