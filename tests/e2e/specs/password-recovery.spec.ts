import { test, expect, type Page } from '@playwright/test';

const pendingKey = 'zelo_test_recovery_pending';
const passwordKey = 'zelo_test_recovery_password_hash';
const newPassword = 'Synthetic-password-123';

async function requestLink(page: Page) {
  await page.goto('/auth/forgot-password');
  await page.getByLabel('E-mail da conta').fill('admin@zelo.ai');
  await page.getByRole('button', { name: 'Solicitar link de recuperação', exact: true }).click();
  await expect(page.getByRole('alert', { name: 'Resultado da solicitação' })).toBeFocused();
  const link = page.getByRole('link', { name: 'Abrir link de teste local' });
  await expect(link).toBeVisible();
  const href = await link.getAttribute('href');
  expect(href).toMatch(/^\/auth\/reset-password\?code=test-recovery-/);
  return href!;
}

for (const viewport of [{ width: 1280, height: 900 }, { width: 375, height: 812 }]) {
  test(`recover synthetic password, reject old password and replay at ${viewport.width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize(viewport);
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('/login');
    await expect(page.getByTestId('login-email')).toBeEnabled();
    const recoveryLink = page.getByRole('link', { name: 'Esqueci minha senha' });
    await Promise.all([
      page.waitForURL(/\/auth\/forgot-password$/, { waitUntil: 'domcontentloaded' }),
      recoveryLink.click(),
    ]);
    await expect(page.getByRole('heading', { name: 'Recuperar senha', exact: true })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: testInfo.outputPath(`recovery-request-${viewport.width}.png`), fullPage: true });
    const href = await requestLink(page);
    await page.getByRole('link', { name: 'Abrir link de teste local' }).click();
    await expect(page.getByLabel('Nova senha', { exact: true })).toBeVisible();
    await expect(page).toHaveURL(/\/auth\/reset-password$/);
    await expect(page.locator('meta[name="referrer"]')).toHaveAttribute('content', 'no-referrer');
    await page.getByLabel('Nova senha', { exact: true }).fill(newPassword);
    await page.getByLabel('Repita a nova senha').fill('Different-password-123');
    await expect(page.getByText('As senhas não coincidem.', { exact: false })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Salvar nova senha' })).toBeDisabled();
    await page.getByLabel('Repita a nova senha').fill(newPassword);
    const save = page.getByRole('button', { name: 'Salvar nova senha' });
    await save.focus();
    await expect(save).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: testInfo.outputPath(`recovery-ready-${viewport.width}.png`), fullPage: true });
    await save.press('Enter');
    const result = page.getByRole('alert', { name: 'Resultado da alteração de senha' });
    await expect(result).toContainText('apenas na simulação local');
    await expect(result).toBeFocused();
    await expect(save).toBeDisabled();
    await page.screenshot({ path: testInfo.outputPath(`recovery-result-${viewport.width}.png`), fullPage: true });
    await page.getByRole('link', { name: 'Entrar com minha senha' }).click();
    await page.getByLabel('E-mail Corporativo', { exact: true }).fill('admin@zelo.ai');
    await page.getByLabel('Senha de Acesso', { exact: true }).fill('old-synthetic-password');
    await page.getByRole('button', { name: /Acessar|Entrar/i }).click();
    await expect(page.locator('#login-error-alert')).toContainText('Verifique suas credenciais');
    expect(await page.evaluate(() => localStorage.getItem('zelo_mock_session'))).toBeNull();
    await page.getByLabel('Senha de Acesso', { exact: true }).fill(newPassword);
    await page.getByRole('button', { name: /Acessar|Entrar/i }).click();
    // Both valid profile roles reach the dashboard; the user role carries its
    // own tenant in the URL. Never accept a different tenant or arbitrary query.
    await expect(page).toHaveURL(/\/dashboard(?:\?clientId=mock-client-123)?$/);
    await expect.poll(() => page.evaluate(() => localStorage.getItem('zelo_mock_session'))).toBe('true');
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('zelo_mock_user')!).id)).toBe('mock-user-123');
    await page.goto(href);
    await expect(page.getByRole('alert', { name: 'Link de recuperação inválido' })).toBeFocused();
    await expect(page.getByLabel('Nova senha', { exact: true })).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}

test('unknown account has generic acknowledgement, no delivery claim or fixture link', async ({ page }) => {
  await page.goto('/auth/forgot-password');
  await page.getByLabel('E-mail da conta').fill('unknown@example.test');
  await page.getByRole('button', { name: 'Solicitar link de recuperação', exact: true }).click();
  await expect(page.getByRole('alert', { name: 'Resultado da solicitação' })).toContainText('Nenhum e-mail foi enviado');
  await expect(page.getByRole('link', { name: 'Abrir link de teste local' })).toHaveCount(0);
  expect(await page.evaluate(key => localStorage.getItem(key), pendingKey)).toBeNull();
});

test('malformed, unknown and expired links never enable updates or replace panel identity', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/auth/forgot-password');
  const user = JSON.stringify({ id: 'mock-user-google', email: 'other@example.test' });
  await page.evaluate(value => {
    localStorage.setItem('zelo_mock_session', 'true');
    localStorage.setItem('zelo_mock_user', value);
  }, user);
  const href = await requestLink(page);
  await page.evaluate(key => {
    const pending = JSON.parse(localStorage.getItem(key)!);
    pending.expiresAt = 0;
    localStorage.setItem(key, JSON.stringify(pending));
  }, pendingKey);
  for (const path of [href, '/auth/reset-password', '/auth/reset-password?code=unknown', '/auth/reset-password?code=a&code=b', '/auth/reset-password?code=a#access_token=fake']) {
    await page.goto(path);
    await expect(page.getByRole('alert', { name: 'Link de recuperação inválido' })).toBeFocused();
    await expect(page.getByLabel('Nova senha', { exact: true })).toHaveCount(0);
    await expect(page).toHaveURL(/\/auth\/reset-password$/);
    expect(await page.evaluate(key => localStorage.getItem(key), passwordKey)).toBeNull();
    expect(await page.evaluate(() => localStorage.getItem('zelo_mock_user'))).toBe(user);
  }
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: testInfo.outputPath('recovery-invalid-mobile.png'), fullPage: true });
});

test('slow JavaScript keeps server-rendered request form disabled until hydration', async ({ page }) => {
  let release: () => void = () => {};
  const scriptsReady = new Promise<void>(resolve => { release = resolve; });
  await page.route(/\/_next\/.*\.js(?:\?.*)?$/, async route => { await scriptsReady; await route.continue(); });
  try {
    await page.goto('/auth/forgot-password', { waitUntil: 'commit' });
    await expect(page.getByRole('status')).toHaveText('Preparando formulário...');
    await expect(page.getByLabel('E-mail da conta')).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Solicitar link de recuperação', exact: true })).toBeDisabled();
  } finally { release(); }
  await expect(page.getByLabel('E-mail da conta')).toBeEnabled();
  await expect(page.getByRole('status')).toHaveCount(0);
  await page.getByLabel('E-mail da conta').fill('admin@zelo.ai');
  await page.getByRole('button', { name: 'Solicitar link de recuperação', exact: true }).click();
  await expect(page.getByRole('alert', { name: 'Resultado da solicitação' })).toBeFocused();
});

test('valid recovery keeps the other panel identity and exposes loading without duplicate update', async ({ page }) => {
  const href = await requestLink(page);
  const user = JSON.stringify({ id: 'mock-user-google', email: 'other@example.test' });
  await page.evaluate(value => {
    localStorage.setItem('zelo_mock_session', 'true');
    localStorage.setItem('zelo_mock_user', value);
  }, user);
  await page.goto(href);
  await page.getByLabel('Nova senha', { exact: true }).fill(newPassword);
  await page.getByLabel('Repita a nova senha').fill(newPassword);
  await page.evaluate(() => {
    const original = crypto.subtle.digest.bind(crypto.subtle);
    crypto.subtle.digest = async (...args) => {
      await new Promise<void>(resolve => Object.defineProperty(window, '__releaseRecoveryDigest', { value: resolve, configurable: true }));
      return original(...args);
    };
  });
  await page.getByRole('button', { name: 'Salvar nova senha' }).click();
  await expect(page.getByRole('button', { name: 'Alterando senha...' })).toBeDisabled();
  expect(await page.evaluate(key => localStorage.getItem(key), passwordKey)).toBeNull();
  await page.evaluate(() => { const release = Reflect.get(window, '__releaseRecoveryDigest'); if (typeof release === 'function') release(); });
  await expect(page.getByRole('alert', { name: 'Resultado da alteração de senha' })).toContainText('apenas na simulação local');
  expect(await page.evaluate(() => localStorage.getItem('zelo_mock_user'))).toBe(user);
  expect(await page.evaluate(() => localStorage.getItem('zelo_mock_session'))).toBe('true');
});

test('storage failure never reports request accepted; user input is preserved', async ({ page }) => {
  await page.goto('/auth/forgot-password');
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function(key, value) { if (key === 'zelo_test_recovery_pending') throw new DOMException('Fixture quota exceeded', 'QuotaExceededError'); return original.call(this, key, value); };
  });
  await page.getByLabel('E-mail da conta').fill('admin@zelo.ai');
  await page.getByRole('button', { name: 'Solicitar link de recuperação', exact: true }).click();
  await expect(page.getByRole('alert', { name: 'Resultado da solicitação' })).toContainText('Não foi possível confirmar');
  await expect(page.getByLabel('E-mail da conta')).toHaveValue('admin@zelo.ai');
  await expect(page.getByRole('link', { name: 'Abrir link de teste local' })).toHaveCount(0);
});

test('uncertain update is terminal and never reported as successful or retried', async ({ page }) => {
  await page.goto(await requestLink(page));
  await page.getByLabel('Nova senha', { exact: true }).fill(newPassword);
  await page.getByLabel('Repita a nova senha').fill(newPassword);
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function(key, value) { if (key === 'zelo_test_recovery_password_hash') throw new DOMException('Fixture quota exceeded', 'QuotaExceededError'); return original.call(this, key, value); };
  });
  await page.getByRole('button', { name: 'Salvar nova senha' }).click();
  await expect(page.getByRole('alert', { name: 'Resultado da alteração de senha' })).toContainText('A senha pode ter sido alterada');
  await expect(page.getByRole('button', { name: 'Salvar nova senha' })).toBeDisabled();
  expect(await page.evaluate(key => localStorage.getItem(key), passwordKey)).toBeNull();
});
