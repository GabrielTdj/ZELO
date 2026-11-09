import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { LoginPage } from '../pages/LoginPage';
import { DashboardPage } from '../pages/DashboardPage';

for (const viewport of [{ width: 1280, height: 900 }, { width: 375, height: 812 }]) {
  test(`login hydration protects input and actions at ${viewport.width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize(viewport);
    let release: () => void = () => {};
    const ready = new Promise<void>(resolve => { release = resolve; });
    await page.route(/\/_next\/.*\.js(?:\?.*)?$/, async route => { await ready; await route.continue(); });
    try {
      await page.goto('/login', { waitUntil: 'commit' });
      await expect(page.getByTestId('login-email')).toBeVisible();
      for (const id of ['login-email', 'login-password', 'login-submit', 'social-login-google', 'toggle-other-providers-btn', 'toggle-signup-btn']) {
        expect(await page.getByTestId(id).isDisabled(), `${id} must not accept pre-hydration input`).toBe(true);
      }
      await expect(page.getByRole('status')).toHaveText('Preparando acesso...');
      expect(await page.evaluate(() => localStorage.getItem('zelo_mock_session'))).toBeNull();
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: testInfo.outputPath(`login-preparing-${viewport.width}.png`), fullPage: true });
    } finally { release(); }
    await expect(page.getByTestId('login-email')).toBeEnabled();
    await expect(page.getByRole('status')).toHaveCount(0);
    await page.getByTestId('login-email').fill('admin@zelo.ai');
    await page.getByTestId('login-password').fill('local-fixture-only');
    await page.getByTestId('toggle-other-providers-btn').click();
    await expect(page.getByTestId('social-login-microsoft')).toBeVisible();
    await expect(page.getByTestId('login-email')).toHaveValue('admin@zelo.ai');
    await page.getByTestId('toggle-signup-btn').click();
    await expect(page).toHaveURL(/signup=true/);
    await expect(page.getByTestId('signup-email')).toHaveValue('admin@zelo.ai');
    await page.getByTestId('toggle-login-btn').click();
    await expect(page.getByTestId('login-email')).toHaveValue('admin@zelo.ai');
    await page.getByTestId('login-submit').focus();
    await expect(page.getByTestId('login-submit')).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: testInfo.outputPath(`login-ready-${viewport.width}.png`), fullPage: true });
    await page.getByTestId('login-submit').press('Enter');
    await expect(page).toHaveURL(/\/dashboard(?:\?clientId=mock-client-123)?$/);
  });
}

test.describe('User Authentication & Session Management', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login', { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => {
      localStorage.removeItem('zelo_mock_session');
      localStorage.removeItem('zelo_mock_user');
      localStorage.removeItem('zelo_mock_session_expires_at');
    });
  });

  test('Test 1.1: Verify login page renders form inputs, localized heading and submit button', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();

    await expect(loginPage.header).toContainText(/Bem-vindo|Welcome|Bienvenido|Zelo/i);
    await expect(loginPage.emailInput).toBeVisible();
    await expect(loginPage.passwordInput).toBeVisible();
    await expect(loginPage.submitButton).toBeVisible();
    await expect(loginPage.submitButton).toContainText(/Entrar|Acessar|Sign In|Iniciar/i);
  });

  test('Test 1.2: Verify login with invalid credentials shows an error', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();

    await loginPage.fillCredentials('wrong@zelo.ai', 'wrongpassword');
    await loginPage.submit();

    await expect(loginPage.errorAlert).toBeVisible({ timeout: 15000 });
    const errorText = await loginPage.errorAlert.textContent();
    expect(errorText).toMatch(/Erro de Login|Erro de Processamento|Credenciais/i);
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

    await expect(page).toHaveURL(/\/dashboard/, { timeout: 20000 });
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

  test('expired browser session is rejected and cleared before dashboard access', async ({ page }) => {
    const dashboardPage = new DashboardPage(page);
    await dashboardPage.loginAndGoToDashboard();
    await page.evaluate(() => localStorage.setItem('zelo_mock_session_expires_at', String(Math.floor(Date.now() / 1000) - 1)));
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login/);
    await expect.poll(() => page.evaluate(() => localStorage.getItem('zelo_mock_session'))).toBeNull();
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

  test('Test 1.7: Verify sign up toggle and terms acceptance flow', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();

    const toggleBtn = page.locator('[data-testid="toggle-signup-btn"], button:has-text("Cadastrar"), button:has-text("Crear"), button:has-text("Get started")').first();
    await expect(toggleBtn).toBeVisible({ timeout: 10000 });
    await toggleBtn.click();

    // Verify registration mode is active
    await expect(page).toHaveURL(/signup=true/);
    await expect(page.locator('[data-testid="signup-submit"]')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('[data-testid="signup-email"]')).toBeVisible();

    // Verify checkbox for terms is present
    const termsCheckbox = page.locator('[data-testid="signup-terms"], input[type="checkbox"]').first();
    await expect(termsCheckbox).toBeVisible();
  });

  test('Test 1.8: Responsive Mobile Viewport (375x812) - Login Form & Navigation', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    const loginPage = new LoginPage(page);
    await loginPage.goto();

    await expect(loginPage.emailInput).toBeVisible();
    await expect(loginPage.submitButton).toBeVisible();

    // Back to home link is visible and accessible
    const backBtn = page.locator('header a[href="/"]').first();
    await expect(backBtn).toBeVisible();
  });

  test('Test 1.9: Verify Google primary social login button, expandable dropdown, and legal notice', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();

    // Verify Google button is prominently rendered
    const googleBtn = page.locator('[data-testid="social-login-google"]');
    await expect(googleBtn).toBeVisible({ timeout: 10000 });
    await expect(googleBtn).toContainText(/Google/i);

    // Verify dropdown toggle exists
    const toggleProvidersBtn = page.locator('[data-testid="toggle-other-providers-btn"]');
    await expect(toggleProvidersBtn).toBeVisible();

    // Microsoft and Apple should be hidden initially
    const msBtn = page.locator('[data-testid="social-login-microsoft"]');
    const appleBtn = page.locator('[data-testid="social-login-apple"]');
    await expect(msBtn).not.toBeVisible();
    await expect(appleBtn).not.toBeVisible();

    // Click dropdown toggle
    await toggleProvidersBtn.click();

    // Secondary buttons should now be visible
    await expect(msBtn).toBeVisible({ timeout: 5000 });
    await expect(appleBtn).toBeVisible({ timeout: 5000 });

    // Verify legal compliance links
    const termsLink = page.locator('a[href="/termos"]').first();
    const privacyLink = page.locator('a[href="/privacidade"]').first();
    await expect(termsLink).toBeVisible();
    await expect(privacyLink).toBeVisible();
  });

  test('Test 1.10: Verify Social Google OAuth login flow and session creation', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const dashboardPage = new DashboardPage(page);
    await loginPage.goto();

    const googleBtn = page.locator('[data-testid="social-login-google"]');
    await expect(googleBtn).toBeVisible();
    await googleBtn.click();

    // Wait for redirect to /dashboard and client heading to be visible
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 20000 });
    await expect(dashboardPage.clientHeading).toBeVisible({ timeout: 20000 });

    const isSessionSet = await page.evaluate(() => localStorage.getItem('zelo_mock_session') === 'true');
    expect(isSessionSet).toBe(true);
  });

  test('OAuth initiation does not create a session before the callback', async ({ page }) => {
    await page.route('**/auth/callback?**', route => route.fulfill({ status: 200, contentType: 'text/html', body: '<h1>Callback paused by local test</h1>' }));
    await page.getByTestId('social-login-google').click();
    await expect(page.getByRole('heading', { name: 'Callback paused by local test' })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('zelo_mock_session'))).toBeNull();
  });

  test('unknown callback code fails closed and removes callback parameters from the address', async ({ page }) => {
    await page.goto('/auth/callback?code=unissued-local-code&next=https://evil.test');
    await expect(page.getByRole('heading', { name: 'Não foi possível concluir o acesso' })).toBeVisible();
    await expect(page).toHaveURL(/\/auth\/callback$/);
    expect(await page.evaluate(() => localStorage.getItem('zelo_mock_session'))).toBeNull();
    await expect(page.getByRole('link', { name: 'Voltar ao login' })).toBeVisible();
  });

  test('provider error details are not rendered or retained in the URL', async ({ page }) => {
    await page.goto('/auth/callback?error=access_denied&error_description=DO_NOT_EXPOSE_FIXTURE');
    await expect(page.getByRole('main').getByRole('alert')).toContainText('O provedor não concluiu');
    await expect(page.locator('body')).not.toContainText('DO_NOT_EXPOSE_FIXTURE');
    await expect(page).toHaveURL(/\/auth\/callback$/);
  });

  test('OAuth callback does not provision a missing profile or fabricate consent', async ({ page }) => {
    const profileWrites: string[] = [];
    // The browser mock reads this HTTP endpoint before its localStorage cache.
    // Override that boundary, not only the cache, without mutating shared fixtures.
    await page.route('**/api/mock-db?table=user_profiles', route => route.fulfill({ json: { data: [] } }));
    page.on('request', request => {
      if (new URL(request.url()).pathname === '/api/mock-db' && request.method() !== 'GET') profileWrites.push(request.method());
    });
    await page.evaluate(() => localStorage.setItem('zelo_mock_db_user_profiles', '[]'));
    await page.getByTestId('social-login-google').click();
    await expect(page.getByRole('main').getByRole('alert')).toContainText('perfil de acesso');
    const state = await page.evaluate(() => ({ profiles: localStorage.getItem('zelo_mock_db_user_profiles'), session: localStorage.getItem('zelo_mock_session') }));
    expect(state).toEqual({ profiles: '[]', session: null });
    expect(profileWrites).toEqual([]);
  });

  test('callback rejects replay without granting a new session', async ({ page }) => {
    let callbackPath = '';
    page.on('request', request => {
      const url = new URL(request.url());
      if (url.pathname === '/auth/callback' && url.searchParams.has('code')) callbackPath = `${url.pathname}${url.search}`;
    });
    await page.getByTestId('social-login-google').click();
    await expect(page).toHaveURL(/\/dashboard/);
    expect(callbackPath).toContain('code=');
    await page.evaluate(() => { localStorage.removeItem('zelo_mock_session'); localStorage.removeItem('zelo_mock_user'); });
    await page.goto(callbackPath);
    await expect(page.getByRole('main').getByRole('alert')).toContainText('código pode ter expirado');
    expect(await page.evaluate(() => localStorage.getItem('zelo_mock_session'))).toBeNull();
  });

  test('password login with a missing profile does not redirect or retain the new session', async ({ page }) => {
    await page.route('**/api/mock-db?table=user_profiles', route => route.fulfill({ json: { data: [] } }));
    await page.getByTestId('login-email').fill('admin@zelo.ai');
    await page.getByTestId('login-password').fill('local-fixture-only');
    await page.getByTestId('login-submit').click();
    await expect(page.locator('#login-error-alert')).toContainText('Perfil de acesso indisponível');
    await expect(page).toHaveURL(/\/login$/);
    expect(await page.evaluate(() => localStorage.getItem('zelo_mock_session'))).toBeNull();
  });

  test('email enrollment does not provision a profile, fabricate consent or claim company creation', async ({ page }) => {
    const writes: string[] = [];
    page.on('request', request => {
      if (new URL(request.url()).pathname === '/api/mock-db' && request.method() !== 'GET') writes.push(request.method());
    });
    const before = await page.evaluate(() => localStorage.getItem('zelo_mock_db_user_profiles'));
    await page.getByTestId('toggle-signup-btn').click();
    await page.getByTestId('signup-email').fill('new-local-fixture@example.test');
    await page.getByTestId('signup-password').fill('local-fixture-only');
    await page.getByTestId('signup-terms').check();
    await page.getByTestId('signup-submit').click();
    await expect(page.locator('#login-success-alert')).toContainText('depende da configuração do seu perfil');
    expect(writes).toEqual([]);
    expect(await page.evaluate(() => localStorage.getItem('zelo_mock_db_user_profiles'))).toBe(before);
    expect(await page.evaluate(() => localStorage.getItem('zelo_mock_session'))).toBeNull();
  });

  test('malformed percent input in login error does not crash the form', async ({ page }) => {
    await page.goto('/login?error=%E0%A4%A');
    await expect(page.getByTestId('login-email')).toBeVisible();
    await expect(page.locator('#login-error-alert')).toBeVisible();
  });

  for (const viewport of [{ width: 1280, height: 900 }, { width: 375, height: 812 }]) {
    test(`OAuth recovery and login visual states ${viewport.width}x${viewport.height}`, async ({ page }, testInfo) => {
      const evidenceDirectory = path.join(process.cwd(), 'artifacts', 'oauth-local', `${Date.now()}-${testInfo.workerIndex}-${viewport.width}`);
      fs.mkdirSync(evidenceDirectory, { recursive: true });
      await page.setViewportSize(viewport);
      await page.goto('/auth/callback?code=invalid-visual-fixture');
      await expect(page.getByRole('main').getByRole('alert')).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      await expect(page.getByRole('heading', { name: 'Não foi possível concluir o acesso' })).toBeFocused();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      await page.screenshot({ path: path.join(evidenceDirectory, `callback-${viewport.width}.png`), fullPage: true });
      await page.keyboard.press('Tab');
      await expect(page.getByRole('link', { name: 'Voltar ao login' })).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(page.getByTestId('login-email')).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      await page.screenshot({ path: path.join(evidenceDirectory, `login-${viewport.width}.png`), fullPage: true });
      await page.getByTestId('toggle-signup-btn').click();
      const enrollmentHeading = page.getByRole('heading', { name: 'Solicite uma conta' });
      await expect(enrollmentHeading).toBeFocused();
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
      await page.evaluate(() => document.fonts.ready);
      const headingBox = await enrollmentHeading.boundingBox();
      const headerBox = await page.getByRole('banner').boundingBox();
      expect(headingBox).not.toBeNull();
      expect(headerBox).not.toBeNull();
      expect(headingBox!.y).toBeGreaterThanOrEqual(headerBox!.y + headerBox!.height);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      await page.screenshot({ path: path.join(evidenceDirectory, `enrollment-${viewport.width}.png`), fullPage: true });
      console.log(`Auth visual evidence: ${evidenceDirectory}`);
    });
  }
});
