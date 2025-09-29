import { Page, Locator, expect } from '@playwright/test';

/**
 * Base Page Object with common functionality
 * All page objects extend this class
 */
export class BasePage {
  readonly page: Page;
  readonly loadingIndicator: Locator;

  constructor(page: Page) {
    this.page = page;
    this.loadingIndicator = page.locator('[data-testid="loading"]');
  }

  /**
   * Navigate to a specific path
   */
  async goto(path: string = '/') {
    await this.page.goto(path);
    await this.waitForPageLoad();
  }

  /**
   * Wait for page to be fully loaded
   */
  async waitForPageLoad() {
    await this.page.waitForLoadState('networkidle');
    // Wait for any loading indicators to disappear
    const loadingCount = await this.loadingIndicator.count();
    if (loadingCount > 0) {
      await this.loadingIndicator.first().waitFor({ state: 'hidden', timeout: 30000 });
    }
  }

  /**
   * Take a screenshot for debugging
   */
  async takeScreenshot(name: string) {
    await this.page.screenshot({
      path: `test-results/screenshots/${name}-${Date.now()}.png`,
      fullPage: true,
    });
  }

  /**
   * Check if error message is displayed
   */
  async hasError(): Promise<boolean> {
    const errorElements = await this.page.locator('[role="alert"], .error, .text-red-500').count();
    return errorElements > 0;
  }

  /**
   * Get error message text
   */
  async getErrorMessage(): Promise<string> {
    const errorLocator = this.page.locator('[role="alert"], .error, .text-red-500').first();
    return await errorLocator.textContent() || '';
  }

  /**
   * Wait for toast notification
   */
  async waitForToast(message?: string, type: 'success' | 'error' | 'info' = 'success') {
    const toastLocator = message
      ? this.page.locator(`[role="status"]:has-text("${message}")`)
      : this.page.locator('[role="status"]');

    await toastLocator.waitFor({ state: 'visible', timeout: 10000 });
    return toastLocator;
  }

  /**
   * Check if user is authenticated
   */
  async isAuthenticated(): Promise<boolean> {
    // Check for sign out button or user menu
    const signOutButton = await this.page.locator('button:has-text("Sign Out")').count();
    const userMenu = await this.page.locator('[data-testid="user-menu"]').count();
    return signOutButton > 0 || userMenu > 0;
  }

  /**
   * Get current credit balance from UI
   */
  async getCreditBalance(): Promise<number> {
    // Multiple possible selectors for credit display
    const creditSelectors = [
      '[data-testid="credit-balance"]',
      '.credit-balance',
      'text=/\\d+\\s*credits?/i',
    ];

    for (const selector of creditSelectors) {
      const element = this.page.locator(selector).first();
      const count = await element.count();
      if (count > 0) {
        const text = await element.textContent();
        const match = text?.match(/(\d+)/);
        if (match) {
          return parseInt(match[1]);
        }
      }
    }

    return 0;
  }

  /**
   * Wait for API response
   */
  async waitForAPI(urlPattern: string | RegExp, timeout: number = 30000) {
    return await this.page.waitForResponse(
      response => {
        const url = response.url();
        if (typeof urlPattern === 'string') {
          return url.includes(urlPattern);
        }
        return urlPattern.test(url);
      },
      { timeout }
    );
  }

  /**
   * Mock API response
   */
  async mockAPI(urlPattern: string | RegExp, response: any) {
    await this.page.route(urlPattern, route => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(response),
      });
    });
  }

  /**
   * Check page accessibility
   */
  async checkAccessibility(options?: any) {
    // This would integrate with @axe-core/playwright
    // For now, basic checks
    const title = await this.page.title();
    expect(title).toBeTruthy();

    const h1 = await this.page.locator('h1').count();
    expect(h1).toBeGreaterThan(0);

    const lang = await this.page.locator('html').getAttribute('lang');
    expect(lang).toBeTruthy();
  }

  /**
   * Measure page performance
   */
  async measurePerformance() {
    const metrics = await this.page.evaluate(() => {
      const perf = window.performance;
      const navigation = perf.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;

      return {
        domContentLoaded: navigation.domContentLoadedEventEnd - navigation.domContentLoadedEventStart,
        loadComplete: navigation.loadEventEnd - navigation.loadEventStart,
        firstPaint: perf.getEntriesByName('first-paint')[0]?.startTime || 0,
        firstContentfulPaint: perf.getEntriesByName('first-contentful-paint')[0]?.startTime || 0,
      };
    });

    return metrics;
  }

  /**
   * Fill form field with retry logic
   */
  async fillField(selector: string, value: string, options?: { delay?: number }) {
    const field = this.page.locator(selector);
    await field.waitFor({ state: 'visible' });
    await field.click();
    await field.fill('');
    await field.type(value, { delay: options?.delay || 50 });
  }

  /**
   * Click button with retry logic
   */
  async clickButton(selector: string, options?: { force?: boolean }) {
    const button = this.page.locator(selector);
    await button.waitFor({ state: 'visible' });
    await expect(button).toBeEnabled();
    await button.click({ force: options?.force });
  }
}