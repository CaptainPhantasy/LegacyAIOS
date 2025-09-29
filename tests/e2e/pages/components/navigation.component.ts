import { Page, Locator } from '@playwright/test';

export class NavigationComponent {
  readonly page: Page;
  readonly nav: Locator;
  readonly appLinks: Locator;
  readonly userMenu: Locator;
  readonly signOutButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.nav = page.locator('nav, [role="navigation"]').first();
    this.appLinks = this.nav.locator('a[href^="/apps/"]');
    this.userMenu = page.locator('[data-testid="user-menu"], button:has-text("Sign Out")').first();
    this.signOutButton = page.locator('button:has-text("Sign Out")');
  }

  async navigateToApp(appName: string) {
    const link = this.appLinks.filter({ hasText: appName }).first();
    await link.click();
    await this.page.waitForLoadState('networkidle');
  }

  async getAppLinks() {
    return await this.appLinks.allTextContents();
  }

  async signOut() {
    await this.signOutButton.click();
  }
}