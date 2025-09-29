import { Page, Locator } from '@playwright/test';
import { BasePage } from './base.page';

/**
 * Home/Dashboard Page Object
 */
export class HomePage extends BasePage {
  readonly creditStatusWidget: Locator;
  readonly activityWidget: Locator;
  readonly systemStatusWidget: Locator;
  readonly appGrid: Locator;
  readonly ledgerSection: Locator;

  constructor(page: Page) {
    super(page);

    // Dashboard widgets
    this.creditStatusWidget = page.locator('section').filter({ hasText: 'Credit Status' });
    this.activityWidget = page.locator('section').filter({ hasText: "Today's Activity" });
    this.systemStatusWidget = page.locator('section').filter({ hasText: 'Live System Status' });

    // App grid
    this.appGrid = page.locator('section').filter({ hasText: 'Workspace Apps' });

    // Ledger
    this.ledgerSection = page.locator('section').filter({ hasText: 'Credits Ledger' });
  }

  /**
   * Get list of all available apps
   */
  async getAvailableApps(): Promise<Array<{ name: string; status: string; path: string }>> {
    const apps = [];
    const appCards = this.appGrid.locator('a[href^="/apps/"]');
    const count = await appCards.count();

    for (let i = 0; i < count; i++) {
      const card = appCards.nth(i);
      const name = await card.locator('.font-semibold').first().textContent();
      const status = await card.locator('[class*="uppercase"]').textContent();
      const path = await card.getAttribute('href');

      if (name && path) {
        apps.push({
          name: name.trim(),
          status: status?.trim().toLowerCase() || 'unknown',
          path,
        });
      }
    }

    return apps;
  }

  /**
   * Launch an app by name
   */
  async launchApp(appName: string) {
    const appLink = this.appGrid.locator(`a:has-text("${appName}")`).first();
    await appLink.click();
    await this.waitForPageLoad();
  }

  /**
   * Get current credit balance from widget
   */
  async getCreditInfo() {
    const balanceText = await this.creditStatusWidget.locator('.text-3xl').textContent();
    const statusBadge = await this.creditStatusWidget.locator('[class*="uppercase"]').textContent();

    const balance = parseInt(balanceText?.match(/(\d+)/)?.[1] || '0');
    const status = statusBadge?.trim().toLowerCase() || 'unknown';

    return { balance, status };
  }

  /**
   * Get today's activity stats
   */
  async getTodayActivity() {
    const stats: any = {};
    const rows = this.activityWidget.locator('.flex.items-center.justify-between');
    const count = await rows.count();

    for (let i = 0; i < count; i++) {
      const row = rows.nth(i);
      const label = await row.locator('span').first().textContent();
      const value = await row.locator('span').last().textContent();

      if (label && value) {
        const key = label.toLowerCase().replace(/\s+/g, '_');
        stats[key] = value.trim();
      }
    }

    return stats;
  }

  /**
   * Check system status indicators
   */
  async getSystemStatus() {
    const statuses: any = {};
    const indicators = this.systemStatusWidget.locator('.flex.items-center.gap-2');
    const count = await indicators.count();

    for (let i = 0; i < count; i++) {
      const indicator = indicators.nth(i);
      const text = await indicator.textContent();
      const hasGreenDot = await indicator.locator('.bg-emerald-300').count() > 0;

      if (text) {
        statuses[text.trim()] = hasGreenDot ? 'healthy' : 'unhealthy';
      }
    }

    return statuses;
  }

  /**
   * Get recent ledger entries
   */
  async getLedgerEntries() {
    const entries = [];
    const rows = this.ledgerSection.locator('tbody tr');
    const count = await rows.count();

    for (let i = 0; i < Math.min(count, 5); i++) {
      const row = rows.nth(i);
      const cells = row.locator('td');

      const when = await cells.nth(0).textContent();
      const reason = await cells.nth(1).textContent();
      const credits = await cells.nth(2).textContent();

      if (when && reason && credits) {
        entries.push({
          when: when.trim(),
          reason: reason.trim(),
          credits: credits.trim(),
        });
      }
    }

    return entries;
  }

  /**
   * Check if billing is enabled
   */
  async isBillingEnabled() {
    const billingButton = this.page.locator('text="Manage Billing"');
    const buttonCount = await billingButton.count();

    if (buttonCount === 0) return false;

    // Click and check for disabled message
    await billingButton.click();
    const disabledMessage = await this.page.locator('text=/billing.*disabled/i').count();

    return disabledMessage === 0;
  }
}