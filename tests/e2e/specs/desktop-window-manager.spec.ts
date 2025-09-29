import type { Page, Locator } from '@playwright/test';
import { test, expect } from '../fixtures/test-base';

type AppExpectation = {
  title: string;
  verify: (page: Page) => Promise<void>;
};

const APP_EXPECTATIONS: AppExpectation[] = [
  {
    title: 'AI Chat',
    verify: async (page) => {
      await expect(page.getByPlaceholder('Ask about data, generate code, or orchestrate tools')).toBeVisible();
    },
  },
  {
    title: 'Agent Studio',
    verify: async (page) => {
      await expect(page.getByText('Agent Roster', { exact: true })).toBeVisible();
    },
  },
  {
    title: 'Automation',
    verify: async (page) => {
      await expect(page.getByText('Automation Canvas', { exact: true })).toBeVisible();
    },
  },
  {
    title: 'Database Browser',
    verify: async (page) => {
      await expect(page.getByRole('heading', { name: 'Database Browser' })).toBeVisible();
    },
  },
  {
    title: 'Code Editor',
    verify: async (page) => {
      await expect(page.getByRole('button', { name: 'Explain Code' })).toBeVisible();
    },
  },
  {
    title: 'File Manager',
    verify: async (page) => {
      await expect(page.getByRole('heading', { name: 'File Manager' })).toBeVisible();
    },
  },
  {
    title: 'Prompt Studio',
    verify: async (page) => {
      await expect(page.getByText('Prompt Library', { exact: true })).toBeVisible();
    },
  },
  {
    title: 'Workspace Settings',
    verify: async (page) => {
      await expect(page.getByRole('heading', { name: 'Workspace Settings' })).toBeVisible();
    },
  },
  {
    title: 'System Preferences',
    verify: async (page) => {
      await expect(page.getByRole('heading', { name: 'System Preferences' })).toBeVisible();
    },
  },
  {
    title: 'Terminal',
    verify: async (page) => {
      await expect(page.getByText('WebContainer Engine', { exact: false })).toBeVisible();
    },
  },
  {
    title: 'Tool Registry',
    verify: async (page) => {
      await expect(page.getByText('Tool Registry', { exact: true })).toBeVisible();
    },
  },
];

async function openAppWindow(page: Page, title: string): Promise<Locator> {
  const dockButton = page.locator(`button[title="${title}"]`).first();
  await dockButton.waitFor({ state: 'visible' });
  await dockButton.click();

  const windowTitleBar = page.locator('.desktop-window-title').filter({ hasText: title }).first();
  await expect(windowTitleBar).toBeVisible();
  return windowTitleBar;
}

async function closeWindow(windowTitleBar: Locator) {
  const closeButton = windowTitleBar.locator('button[aria-label="Close window"]').first();
  await closeButton.click();
}

test.describe('Desktop window integrations', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.desktop-window-title')).toBeVisible();
  });

  for (const app of APP_EXPECTATIONS) {
    test(`launches ${app.title} via dock and renders key surface`, async ({ page }) => {
      const titleBar = await openAppWindow(page, app.title);
      await app.verify(page);
      await closeWindow(titleBar);
    });
  }
});
