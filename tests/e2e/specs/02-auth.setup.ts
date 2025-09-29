import { test as setup, expect } from '@playwright/test';

/**
 * Authentication setup - runs once before all tests
 * Creates authenticated state that other tests can use
 */

const authFile = 'tests/e2e/.auth/user.json';

setup('authenticate', async ({ page, request }) => {
  // Try to use existing auth if available
  const testEmail = process.env.TEST_USER_EMAIL || `test-${Date.now()}@legacyai.test`;
  const testPassword = process.env.TEST_USER_PASSWORD || 'TestPass123!@#';

  console.log(`Setting up authentication for user: ${testEmail}`);

  await page.goto('/');

  // Check if already logged in
  const signOutButton = page.locator('button:has-text("Sign Out")');
  const isLoggedIn = await signOutButton.count() > 0;

  if (!isLoggedIn) {
    // Look for sign in button/link
    const signInButton = page.locator('button:has-text("Sign In"), a:has-text("Sign In"), button:has-text("Login")').first();

    if (await signInButton.count() > 0) {
      await signInButton.click();
      await page.waitForLoadState('networkidle');

      // Fill in credentials
      await page.fill('input[type="email"], input[name="email"]', testEmail);
      await page.fill('input[type="password"], input[name="password"]', testPassword);

      // Submit form
      const submitButton = page.locator('button[type="submit"], button:has-text("Sign In"), button:has-text("Login")').first();
      await submitButton.click();

      // Wait for redirect
      await page.waitForNavigation({ timeout: 10000 }).catch(() => {});
    } else {
      // If no sign in button, might be using Supabase Auth UI
      // Try direct API authentication
      const response = await request.post('/api/auth/signin', {
        data: {
          email: testEmail,
          password: testPassword,
        },
      });

      if (response.ok()) {
        const data = await response.json();
        if (data.access_token) {
          // Set the auth token
          await page.evaluate((token) => {
            localStorage.setItem('supabase.auth.token', JSON.stringify(token));
          }, data);

          // Reload to apply auth
          await page.reload();
        }
      }
    }
  }

  // Verify authentication successful
  await page.goto('/');
  const userIndicator = page.locator('button:has-text("Sign Out"), [data-testid="user-menu"], .user-email').first();
  await expect(userIndicator).toBeVisible({ timeout: 10000 });

  // Save storage state
  await page.context().storageState({ path: authFile });
  console.log('Authentication state saved successfully');
});