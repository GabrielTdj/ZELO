import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { DashboardPage } from '../pages/DashboardPage';

test.describe('Infrastructure Sanity', () => {
  test('Should load the login page and verify components', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();

    await expect(loginPage.header).toContainText(/Bem-vindo|Welcome|Bienvenido|Zelo/i);
    await expect(loginPage.emailInput).toBeVisible();
    await expect(loginPage.passwordInput).toBeVisible();
    await expect(loginPage.submitButton).toBeVisible();
    await expect(loginPage.submitButton).toContainText(/Entrar|Sign In|Iniciar/i);
  });

  test('Should display an error message on invalid login credentials', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();

    await loginPage.fillCredentials('incorrect-user@zelo.ai', 'badpass');
    await loginPage.submit();

    await expect(loginPage.errorAlert).toBeVisible({ timeout: 15000 });
    const errorText = await loginPage.errorAlert.textContent();
    expect(errorText).toMatch(/Erro de Login|Erro de Processamento/);
  });

  test('Should login successfully with demo credentials and load dashboard', async ({ page }) => {
    const dashboardPage = new DashboardPage(page);
    await dashboardPage.loginAndGoToDashboard();
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(dashboardPage.clientHeading).toContainText('Visão Geral');
  });


});
