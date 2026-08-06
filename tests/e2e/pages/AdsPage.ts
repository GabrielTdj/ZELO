import { Page, Locator, expect } from '@playwright/test';

export class AdsPage {
  readonly page: Page;
  readonly pageTitle: Locator;

  constructor(page: Page) {
    this.page = page;
    this.pageTitle = page.locator('h1');
  }

  async goto(clientId = 'mock-client-123') {
    await this.page.goto(`/dashboard/ads?clientId=${clientId}`, { waitUntil: 'domcontentloaded' });
  }

  async loginAndGoToAds(clientId = 'mock-client-123') {
    await this.page.goto('/login', { waitUntil: 'domcontentloaded' });
    await this.page.evaluate(() => {
      localStorage.setItem('zelo_mock_session', 'true');
    });
    await this.goto(clientId);
    await expect(this.pageTitle).toBeVisible();
  }

  async switchTab(tabText: string) {
    const tabBtn = this.page.locator('button', { hasText: tabText });
    await tabBtn.click();
  }
}
