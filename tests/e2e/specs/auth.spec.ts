import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { DashboardPage } from '../pages/DashboardPage';

test.describe('User Authentication & Session Management', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login', { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => {
      localStorage.removeItem('zelo_mock_session');
      localStorage.removeItem('zelo_mock_user');
    });
  });

  test('Test 1.1: Verify login page renders form inputs and button', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();

    await expect(loginPage.header).toHaveText('ZELO.AI');
    await expect(loginPage.emailInput).toBeVisible();
    await expect(loginPage.passwordInput).toBeVisible();
    await expect(loginPage.submitButton).toBeVisible();
    await expect(loginPage.submitButton).toContainText('Acessar Conta');
  });

  test('Test 1.2: Verify login with invalid credentials shows an error', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();

    await loginPage.fillCredentials('wrong@zelo.ai', 'wrongpassword');
    await loginPage.submit();

    await expect(loginPage.errorAlert).toBeVisible();
    const errorText = await loginPage.errorAlert.textContent();
    expect(errorText).toMatch(/Erro de Login|Erro de Processamento/);
  });

  test('Test 1.3: Verify login with empty fields handles gracefully', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();

    await loginPage.bypassHtmlValidationAndSubmit();

    await expect(loginPage.errorAlert).not.toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });

  test('Test 1.4: Verify login with valid demo credentials redirects to /dashboard', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const dashboardPage = new DashboardPage(page);

    await loginPage.goto();
    await loginPage.fillCredentials('admin@zelo.ai', 'any-password');
    await loginPage.submit();

    await expect(page).toHaveURL(/\/dashboard/);
    await expect(dashboardPage.clientHeading).toBeVisible();
  });

  test('Test 1.5: Verify session persistence in localStorage (zelo_mock_session)', async ({ page }) => {
    const dashboardPage = new DashboardPage(page);

    await dashboardPage.loginAndGoToDashboard();

    const isSessionSet = await page.evaluate(() => localStorage.getItem('zelo_mock_session') === 'true');
    expect(isSessionSet).toBe(true);

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/\/dashboard/);
  });

  test('Test 1.6: Verify logout clears session and redirects to /login', async ({ page }) => {
    const dashboardPage = new DashboardPage(page);
    const loginPage = new LoginPage(page);

    await dashboardPage.loginAndGoToDashboard();
    await dashboardPage.clickLogout();

    await expect(page).toHaveURL(/\/login/);
    await expect(loginPage.emailInput).toBeVisible();

    const isSessionCleared = await page.evaluate(() => localStorage.getItem('zelo_mock_session') === null);
    expect(isSessionCleared).toBe(true);
  });
});
