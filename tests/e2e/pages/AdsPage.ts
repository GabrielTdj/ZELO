import { Page, Locator, expect } from '@playwright/test';

export class AdsPage {
  readonly page: Page;
  readonly pageTitle: Locator;

  constructor(page: Page) {
    this.page = page;
    this.pageTitle = page.locator('main h1, h1').first();
  }

  async goto(clientId = 'mock-client-123') {
    await this.page.goto(`/dashboard/ads?clientId=${clientId}`, { waitUntil: 'domcontentloaded' });
    await this.page.evaluate(() => document.fonts.ready);
  }

  async loginAndGoToAds(clientId = 'mock-client-123') {
    await this.page.goto('/login', { waitUntil: 'domcontentloaded' });
    await this.page.evaluate(() => {
      localStorage.setItem('zelo_mock_session', 'true');
      localStorage.setItem('zelo_mock_user', JSON.stringify({ id: 'mock-user-123', email: 'admin@zelo.ai' }));
    });
    await this.goto(clientId);
    await expect(this.pageTitle).toBeVisible({ timeout: 20000 });
  }

  async switchTab(tabKey: string) {
    const selector = (tabKey === 'Links UTM' || tabKey === 'utm')
      ? '[data-testid="tab-utm"]'
      : (tabKey === 'Atribuição ROI' || tabKey === 'roi')
      ? '[data-testid="tab-roi"]'
      : '[data-testid="tab-generator"]';
    const btn = this.page.locator(selector);
    await expect(btn).toBeVisible({ timeout: 15000 });
    await btn.evaluate((el: HTMLElement) => el.click());
  }
}
