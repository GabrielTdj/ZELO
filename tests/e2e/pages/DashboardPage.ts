import { Page, Locator, expect } from '@playwright/test';
import { LoginPage } from './LoginPage';

export class DashboardPage {
  readonly page: Page;
  readonly clientHeading: Locator;
  readonly sidebar: Locator;
  readonly mobileMenuToggle: Locator;

  constructor(page: Page) {
    this.page = page;
    this.clientHeading = page.locator('main h1, h1').first();
    this.sidebar = page.locator('aside');
    this.mobileMenuToggle = page.locator('button.nav-menu, button[aria-label="Abrir menu"], button[aria-label="Fechar menu"], button[aria-label="Toggle menu"], button[aria-label="Menu"]').first();
  }

  async goto() {
    await this.page.goto('/dashboard?clientId=mock-client-123', { waitUntil: 'domcontentloaded' });
  }

  async setMockSession() {
    await this.page.evaluate(() => {
      localStorage.setItem('zelo_mock_session', 'true');
      localStorage.setItem('zelo_mock_user', JSON.stringify({ id: 'mock-user-123', email: 'admin@zelo.ai' }));
    });
  }

  async clearMockSession() {
    await this.page.evaluate(() => {
      localStorage.removeItem('zelo_mock_session');
      localStorage.removeItem('zelo_mock_user');
      localStorage.removeItem('zelo_mock_session_expires_at');
    });
  }

  async loginAndGoToDashboard() {
    // Seed from a neutral public page. /login redirects as soon as it sees an
    // authenticated session, which can race the explicit dashboard navigation
    // and leave a later assertion on the login page.
    await this.page.goto('/', { waitUntil: 'domcontentloaded' });
    await this.setMockSession();
    await this.goto();
    await this.page.evaluate(() => document.fonts.ready);
    await expect(this.clientHeading).toBeVisible({ timeout: 20000 });
  }

  async ensureMobileMenuOpen() {
    if (await this.mobileMenuToggle.isVisible()) {
      await this.mobileMenuToggle.click();
      await expect(this.sidebar).toBeVisible({ timeout: 5000 });
    }
  }

  async clickLogout() {
    await this.ensureMobileMenuOpen();
    const logoutBtn = this.page.locator('[data-testid="sidebar-logout-btn"], [data-testid="logout-button"], button[title="Sair da Conta"], button[title="Sair"], button:has-text("Sair")').first();
    await expect(logoutBtn).toBeVisible({ timeout: 10000 });
    await logoutBtn.evaluate((el: HTMLElement) => el.click());
  }

  async openChatSession(phoneOrName: string) {
    const leadBtn = this.page.locator('[data-testid="chat-session-item"], main button, main [role="button"], main div.cursor-pointer').filter({ hasText: phoneOrName }).first();
    await expect(leadBtn).toBeVisible({ timeout: 15000 });
    await leadBtn.click();
    await expect(this.page.locator('[data-testid="chat-history"], [data-testid="chat-message"], .wa-msg').first()).toBeVisible({ timeout: 15000 });
  }
}
