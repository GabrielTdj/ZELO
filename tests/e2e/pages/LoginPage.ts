import { Page, Locator, expect } from '@playwright/test';

export class LoginPage {
  readonly page: Page;
  readonly header: Locator;
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly submitButton: Locator;
  readonly errorAlert: Locator;

  constructor(page: Page) {
    this.page = page;
    this.header = page.locator('h1');
    this.emailInput = page.locator('input[type="email"]');
    this.passwordInput = page.locator('input[type="password"]');
    // Support both button[type="submit"] and data-testid for determinism
    this.submitButton = page.locator('[data-testid="login-submit"], button[type="submit"]').first();
    // data-testid takes priority; falls back to id-based selector set in the component
    this.errorAlert = page.locator('[data-testid="login-error-alert"], #login-error-alert').first();
  }

  async goto() {
    await this.page.goto('/login', { waitUntil: 'domcontentloaded' });
    // Readiness is the form's observable state, not background network silence.
    // Next development traffic may remain active after the form is usable.
    await this.page.evaluate(() => document.fonts.ready);
    // Visibility alone does not prove hydration: SSR can already be visible.
    await expect(this.emailInput).toBeVisible({ timeout: 15000 });
    // The application keeps inputs/actions disabled until React is ready.
    await expect(this.emailInput).toBeEnabled();
    await expect(this.submitButton).toBeEnabled({ timeout: 10000 });
  }

  async fillCredentials(email: string, pass: string) {
    await this.emailInput.click();
    await this.emailInput.fill('');
    await this.emailInput.pressSequentially(email, { delay: 30 });
    await this.passwordInput.click();
    await this.passwordInput.fill('');
    await this.passwordInput.pressSequentially(pass, { delay: 30 });
  }

  async submit() {
    await expect(this.submitButton).toBeEnabled();
    await this.submitButton.click();
  }

  async bypassHtmlValidationAndSubmit() {
    await this.submitButton.evaluate((button: HTMLButtonElement) => {
      const form = button.form;
      if (!form) throw new Error('Login submit button is not attached to a form.');
      form.dispatchEvent(new SubmitEvent('submit', {
        bubbles: true,
        cancelable: true,
        submitter: button,
      }));
    });
  }

  async loginAsDemo() {
    await this.goto();
    await this.fillCredentials('admin@zelo.ai', 'admin123');
    await this.submit();
    await expect(this.page).toHaveURL(/\/dashboard/, { timeout: 30000 });
  }
}
