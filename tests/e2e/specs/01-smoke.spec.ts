import { test, expect } from '../fixtures/test-base';

/**
 * Smoke Tests - Basic functionality verification
 * These tests run first to ensure the system is operational
 */

test.describe('Smoke Tests - Critical Path Verification', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('01.1 - Application loads successfully', async ({ page, homePage }) => {
    // Check page loaded
    await expect(page).toHaveTitle(/LegacyAI/i);

    // Check critical elements present
    await expect(page.locator('h1')).toBeVisible();

    // Check no critical errors
    const hasError = await homePage.hasError();
    expect(hasError).toBe(false);

    // Take baseline screenshot
    await expect(page).toHaveScreenshot('homepage-loaded.png', {
      fullPage: true,
      maxDiffPixels: 100,
    });
  });

  test('01.2 - Navigation is visible and functional', async ({ page, navigation }) => {
    // Check navigation exists
    const navElement = page.locator('nav, [role="navigation"]').first();
    await expect(navElement).toBeVisible();

    // Count available navigation items
    const navItems = navElement.locator('a[href^="/apps/"]');
    const itemCount = await navItems.count();
    expect(itemCount).toBeGreaterThanOrEqual(8); // At least 8 core apps

    // Test navigation click
    await navItems.first().click();
    await page.waitForLoadState('networkidle');

    // Verify navigation occurred
    const url = page.url();
    expect(url).toContain('/apps/');
  });

  test('01.3 - Dashboard widgets load correctly', async ({ homePage }) => {
    // Check credit status widget
    await expect(homePage.creditStatusWidget).toBeVisible();
    const creditInfo = await homePage.getCreditInfo();
    expect(creditInfo.balance).toBeGreaterThanOrEqual(0);
    expect(['healthy', 'warning', 'critical']).toContain(creditInfo.status);

    // Check activity widget
    await expect(homePage.activityWidget).toBeVisible();
    const activity = await homePage.getTodayActivity();
    expect(activity).toHaveProperty('ai_requests');

    // Check system status
    await expect(homePage.systemStatusWidget).toBeVisible();
    const status = await homePage.getSystemStatus();
    expect(Object.keys(status).length).toBeGreaterThan(0);
  });

  test('01.4 - All core apps are accessible', async ({ homePage, page }) => {
    const apps = await homePage.getAvailableApps();

    // Check minimum app count
    expect(apps.length).toBeGreaterThanOrEqual(8);

    // Required apps
    const requiredApps = [
      'AI Chat',
      'Terminal',
      'Editor',
      'File Manager',
      'Database Browser',
      'Settings',
    ];

    for (const requiredApp of requiredApps) {
      const app = apps.find(a => a.name.includes(requiredApp));
      expect(app).toBeDefined();

      // Verify app is not disabled
      expect(app?.status).not.toBe('disabled');

      // Test navigation to app
      await page.goto(app!.path);
      await page.waitForLoadState('networkidle');

      // Check no errors on app page
      const errorCount = await page.locator('.error, [role="alert"]').count();
      expect(errorCount).toBe(0);

      // Return to home
      await page.goto('/');
    }
  });

  test('01.5 - API endpoints are responding', async ({ page }) => {
    const apiEndpoints = [
      '/api/ai/respond',
      '/api/files/list',
      '/api/db/query',
      '/api/tools/list',
      '/api/workflows',
    ];

    for (const endpoint of apiEndpoints) {
      const response = await page.request.get(endpoint, {
        failOnStatusCode: false,
      });

      // Should return 401 (unauthorized) or 200, not 500 or 404
      expect([200, 401, 405]).toContain(response.status());
    }
  });

  test('01.6 - WebContainer terminal check', async ({ page }) => {
    await page.goto('/apps/terminal');
    await page.waitForLoadState('networkidle');

    // Check for WebContainer initialization
    const terminalElement = page.locator('#terminal, .terminal-container, [data-testid="terminal"]').first();
    await expect(terminalElement).toBeVisible({ timeout: 10000 });

    // Check for WebContainer error message if not supported
    const errorMessage = page.locator('text=/WebContainer.*not.*available/i');
    const hasError = await errorMessage.count() > 0;

    if (!hasError) {
      // Terminal should be ready
      const inputElement = page.locator('input[type="text"], .terminal-input').first();
      await expect(inputElement).toBeVisible();
    }
  });

  test('01.7 - Responsive design check', async ({ page }) => {
    // Desktop view
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/');
    await expect(page.locator('.hidden.md\\:block, .hidden.lg\\:block').first()).toBeVisible();

    // Mobile view
    await page.setViewportSize({ width: 375, height: 667 });
    await page.waitForTimeout(500);

    // Check mobile menu or responsive elements
    const mobileMenu = page.locator('[data-testid="mobile-menu"], .md\\:hidden').first();
    const mobileMenuCount = await mobileMenu.count();
    expect(mobileMenuCount).toBeGreaterThan(0);
  });

  test('01.8 - Dark mode is active', async ({ page }) => {
    // Check for dark mode classes
    const htmlElement = page.locator('html');
    const htmlClass = await htmlElement.getAttribute('class');

    const bodyElement = page.locator('body');
    const bodyClass = await bodyElement.getAttribute('class');

    const hasDarkMode =
      htmlClass?.includes('dark') ||
      bodyClass?.includes('dark') ||
      bodyClass?.includes('bg-gray-900') ||
      bodyClass?.includes('bg-slate-950');

    expect(hasDarkMode).toBe(true);
  });

  test('01.9 - No console errors', async ({ page }) => {
    const consoleErrors: string[] = [];

    page.on('console', msg => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });

    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Navigate through a few apps
    await page.goto('/apps/ai-chat');
    await page.goto('/apps/editor');
    await page.goto('/apps/settings');

    // Filter out acceptable errors (like failed API calls due to no auth)
    const criticalErrors = consoleErrors.filter(error =>
      !error.includes('401') &&
      !error.includes('Unauthorized') &&
      !error.includes('Failed to fetch')
    );

    expect(criticalErrors).toHaveLength(0);
  });

  test('01.10 - Performance metrics acceptable', async ({ page, homePage }) => {
    await page.goto('/');

    const metrics = await homePage.measurePerformance();

    // Performance thresholds
    expect(metrics.domContentLoaded).toBeLessThan(3000);
    expect(metrics.loadComplete).toBeLessThan(5000);
    expect(metrics.firstContentfulPaint).toBeLessThan(2000);
  });
});