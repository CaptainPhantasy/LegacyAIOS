import { test as base, expect } from '@playwright/test';
import { HomePage } from '../pages/home.page';
import { NavigationComponent } from '../pages/components/navigation.component';
import { AITestHelper } from '../utils/ai-test-helper';
import { DatabaseHelper } from '../utils/database-helper';

/**
 * Custom test fixtures for LegacyAI OS
 * Provides page objects and utilities for all tests
 */

// Define custom fixtures
type TestFixtures = {
  homePage: HomePage;
  navigation: NavigationComponent;
  aiHelper: AITestHelper;
  dbHelper: DatabaseHelper;
  testUser: {
    email: string;
    password: string;
    apiKeys: {
      openai?: string;
      openrouter?: string;
    };
  };
};

// Extend base test with our fixtures
export const test = base.extend<TestFixtures>({
  // Page Objects
  homePage: async ({ page }, use) => {
    const homePage = new HomePage(page);
    await use(homePage);
  },

  navigation: async ({ page }, use) => {
    const navigation = new NavigationComponent(page);
    await use(navigation);
  },

  // Test Helpers
  aiHelper: async ({ page }, use) => {
    const aiHelper = new AITestHelper(page);
    await use(aiHelper);
  },

  dbHelper: async ({ page }, use) => {
    const dbHelper = new DatabaseHelper();
    await use(dbHelper);
    // Cleanup after test
    await dbHelper.cleanup();
  },

  // Test User Configuration
  testUser: async ({}, use) => {
    const user = {
      email: process.env.TEST_USER_EMAIL || `test-${Date.now()}@legacyai.test`,
      password: process.env.TEST_USER_PASSWORD || 'TestPass123!@#',
      apiKeys: {
        openai: process.env.TEST_OPENAI_KEY,
        openrouter: process.env.TEST_OPENROUTER_KEY,
      },
    };
    await use(user);
  },
});

export { expect };

// Custom assertions
export const customExpect = {
  /**
   * Check if element has proper ARIA attributes
   */
  async toBeAccessible(locator: any) {
    const ariaLabel = await locator.getAttribute('aria-label');
    const ariaDescribedBy = await locator.getAttribute('aria-describedby');
    const role = await locator.getAttribute('role');

    return {
      pass: !!(ariaLabel || ariaDescribedBy || role),
      message: () => 'Element should have proper ARIA attributes',
    };
  },

  /**
   * Check if AI response contains expected content
   */
  async toContainAIResponse(text: string, expectedPatterns: string[]) {
    const hasAllPatterns = expectedPatterns.every(pattern =>
      text.toLowerCase().includes(pattern.toLowerCase())
    );

    return {
      pass: hasAllPatterns,
      message: () => `AI response should contain: ${expectedPatterns.join(', ')}`,
    };
  },

  /**
   * Check if credit balance changed
   */
  async creditBalanceChanged(before: number, after: number) {
    return {
      pass: before !== after,
      message: () => `Credit balance should change from ${before} to different value, but was ${after}`,
    };
  },
};