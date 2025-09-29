import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/**
 * Accessibility Tests
 * WCAG 2.1 AA compliance testing for all pages
 */

test.describe('Accessibility Compliance', () => {
  test.describe('Core Pages', () => {
    test('11.1 - Homepage accessibility', async ({ page }) => {
      await page.goto('/');

      const accessibilityScanResults = await new AxeBuilder({ page })
        .withTags(['wcag2aa', 'wcag21aa'])
        .analyze();

      expect(accessibilityScanResults.violations).toEqual([]);
    });

    test('11.2 - Navigation accessibility', async ({ page }) => {
      await page.goto('/');

      // Check navigation landmark
      const nav = page.locator('nav, [role="navigation"]');
      await expect(nav).toHaveAttribute('aria-label');

      // Check skip links
      const skipLink = page.locator('a[href="#main"], .skip-link').first();
      if (await skipLink.count() > 0) {
        await expect(skipLink).toBeVisible({ visible: false }); // Hidden but present
      }

      // Check focus indicators
      const firstLink = page.locator('a').first();
      await firstLink.focus();
      const outline = await firstLink.evaluate(el => {
        const styles = window.getComputedStyle(el);
        return styles.outline || styles.boxShadow;
      });
      expect(outline).not.toBe('none');
    });

    test('11.3 - AI Chat accessibility', async ({ page }) => {
      await page.goto('/apps/ai-chat');

      const results = await new AxeBuilder({ page })
        .withTags(['wcag2aa'])
        .exclude('.monaco-editor') // Exclude Monaco which has its own a11y
        .analyze();

      expect(results.violations).toEqual([]);

      // Check form labels
      const input = page.locator('textarea, input[type="text"]').first();
      const labelFor = await input.getAttribute('id');
      const label = page.locator(`label[for="${labelFor}"]`);
      const ariaLabel = await input.getAttribute('aria-label');

      expect((await label.count()) > 0 || ariaLabel).toBeTruthy();

      // Check message list ARIA
      const messageList = page.locator('[role="log"], [role="list"]').first();
      expect(await messageList.count()).toBeGreaterThan(0);
    });

    test('11.4 - Editor accessibility', async ({ page }) => {
      await page.goto('/apps/editor');

      // Monaco has built-in accessibility
      const editor = page.locator('.monaco-editor');
      await expect(editor).toHaveAttribute('role', 'application');

      // Check AI panel accessibility
      const aiPanel = page.locator('.ai-panel, [data-testid="ai-actions"]').first();
      if (await aiPanel.count() > 0) {
        const buttons = aiPanel.locator('button');
        const count = await buttons.count();

        for (let i = 0; i < count; i++) {
          const button = buttons.nth(i);
          const text = await button.textContent();
          const ariaLabel = await button.getAttribute('aria-label');
          expect(text || ariaLabel).toBeTruthy();
        }
      }
    });
  });

  test.describe('Keyboard Navigation', () => {
    test('11.5 - Tab navigation works correctly', async ({ page }) => {
      await page.goto('/');

      // Tab through interactive elements
      const interactiveElements = page.locator('a, button, input, select, textarea, [tabindex="0"]');
      const count = await interactiveElements.count();

      // Press tab and check focus moves
      let previousElement = null;
      for (let i = 0; i < Math.min(count, 10); i++) {
        await page.keyboard.press('Tab');
        const focusedElement = await page.evaluate(() => document.activeElement?.tagName);

        if (previousElement) {
          expect(focusedElement).not.toBe(previousElement);
        }
        previousElement = focusedElement;
      }
    });

    test('11.6 - Escape key closes modals', async ({ page }) => {
      await page.goto('/apps/ai-chat');

      // Look for any modal trigger
      const modalTrigger = page.locator('button:has-text("Settings"), button:has-text("Options")').first();
      if (await modalTrigger.count() > 0) {
        await modalTrigger.click();

        const modal = page.locator('[role="dialog"], .modal');
        await expect(modal).toBeVisible();

        // Press Escape
        await page.keyboard.press('Escape');
        await expect(modal).toBeHidden();
      }
    });

    test('11.7 - Enter key submits forms', async ({ page }) => {
      await page.goto('/apps/ai-chat');

      const input = page.locator('textarea, input[type="text"]').first();
      await input.fill('Test message');
      await input.press('Enter');

      // Check if form was submitted
      const messages = page.locator('.message, [data-testid="message"]');
      await expect(messages).toHaveCount(1, { timeout: 5000 });
    });
  });

  test.describe('Screen Reader Support', () => {
    test('11.8 - ARIA landmarks present', async ({ page }) => {
      await page.goto('/');

      const landmarks = {
        main: page.locator('main, [role="main"]'),
        navigation: page.locator('nav, [role="navigation"]'),
        banner: page.locator('header, [role="banner"]'),
        contentinfo: page.locator('footer, [role="contentinfo"]'),
      };

      for (const [name, locator] of Object.entries(landmarks)) {
        const count = await locator.count();
        expect(count).toBeGreaterThan(0);
      }
    });

    test('11.9 - Images have alt text', async ({ page }) => {
      await page.goto('/');

      const images = page.locator('img');
      const count = await images.count();

      for (let i = 0; i < count; i++) {
        const img = images.nth(i);
        const alt = await img.getAttribute('alt');
        const ariaLabel = await img.getAttribute('aria-label');
        const role = await img.getAttribute('role');

        // Either has alt text, aria-label, or role="presentation" for decorative
        expect(alt || ariaLabel || role === 'presentation').toBeTruthy();
      }
    });

    test('11.10 - Form fields have labels', async ({ page }) => {
      await page.goto('/apps/ai-chat');

      const formFields = page.locator('input:not([type="hidden"]), textarea, select');
      const count = await formFields.count();

      for (let i = 0; i < count; i++) {
        const field = formFields.nth(i);
        const id = await field.getAttribute('id');
        const ariaLabel = await field.getAttribute('aria-label');
        const ariaLabelledBy = await field.getAttribute('aria-labelledby');

        if (id) {
          const label = page.locator(`label[for="${id}"]`);
          const hasLabel = (await label.count()) > 0;
          expect(hasLabel || ariaLabel || ariaLabelledBy).toBeTruthy();
        } else {
          expect(ariaLabel || ariaLabelledBy).toBeTruthy();
        }
      }
    });
  });

  test.describe('Color Contrast', () => {
    test('11.11 - Text has sufficient contrast', async ({ page }) => {
      await page.goto('/');

      const results = await new AxeBuilder({ page })
        .withTags(['wcag2aa'])
        .withRules(['color-contrast'])
        .analyze();

      expect(results.violations).toEqual([]);
    });

    test('11.12 - Focus indicators visible', async ({ page }) => {
      await page.goto('/');

      // Check buttons
      const button = page.locator('button').first();
      await button.focus();

      const focusStyle = await button.evaluate(el => {
        const styles = window.getComputedStyle(el);
        return {
          outline: styles.outline,
          boxShadow: styles.boxShadow,
          border: styles.border,
        };
      });

      const hasFocusIndicator =
        focusStyle.outline !== 'none' ||
        focusStyle.boxShadow !== 'none' ||
        focusStyle.border !== 'none';

      expect(hasFocusIndicator).toBe(true);
    });
  });

  test.describe('Responsive Accessibility', () => {
    test('11.13 - Mobile view maintains accessibility', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 667 });
      await page.goto('/');

      const results = await new AxeBuilder({ page })
        .withTags(['wcag2aa'])
        .analyze();

      expect(results.violations).toEqual([]);

      // Check touch targets are large enough
      const buttons = page.locator('button, a');
      const count = await buttons.count();

      for (let i = 0; i < Math.min(count, 5); i++) {
        const button = buttons.nth(i);
        const box = await button.boundingBox();

        if (box) {
          // WCAG 2.1 requires 44x44 pixels minimum
          expect(box.width).toBeGreaterThanOrEqual(44);
          expect(box.height).toBeGreaterThanOrEqual(44);
        }
      }
    });
  });

  test.describe('Error Messaging', () => {
    test('11.14 - Error messages are accessible', async ({ page }) => {
      await page.goto('/apps/ai-chat');

      // Trigger an error
      await page.route('**/api/ai/respond', route => {
        route.fulfill({
          status: 400,
          body: JSON.stringify({ error: 'Test error' }),
        });
      });

      const input = page.locator('textarea').first();
      await input.fill('Test');
      await input.press('Enter');

      // Check error has proper ARIA
      const error = page.locator('[role="alert"], .error').first();
      await expect(error).toBeVisible();

      const ariaLive = await error.getAttribute('aria-live');
      expect(['polite', 'assertive']).toContain(ariaLive);
    });
  });
});