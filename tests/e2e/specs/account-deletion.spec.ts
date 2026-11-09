import { test, expect, type APIRequestContext, type Page } from '@playwright/test';
import { ACCOUNT_DELETION_CONFIRMATION } from '../../../src/lib/account-deletion-contract';

type Row = Record<string, unknown>;
const observer = { 'x-zelo-test-user-id': 'mock-user-google' };
const confirmationHeader = { 'x-zelo-account-deletion-confirmation': ACCOUNT_DELETION_CONFIRMATION };
let original: Record<string, Row[]>;
const tables = ['user_profiles', 'company_provisioning_requests', 'clients'];
async function rows(request: APIRequestContext, table: string): Promise<Row[]> {
  const response = await request.get('/api/mock-db?table=' + table, { headers: observer });
  expect(response.ok()).toBe(true);
  return (await response.json()).data;
}
async function replace(request: APIRequestContext, table: string, data: Row[]) {
  expect((await request.post('/api/mock-db', { headers: observer, data: { table, data } })).ok()).toBe(true);
}
async function enterAccount(page: Page) {
  await page.goto('/login');
  await page.getByLabel(/E-mail/i).fill('admin@zelo.ai');
  await page.getByLabel('Senha de Acesso', { exact: true }).fill('local-test-only');
  await page.getByRole('button', { name: /Acessar|Entrar/i }).click();
  await expect(page.getByRole('heading', { name: 'Sua conta ainda não tem empresa' })).toBeVisible();
  await page.getByRole('link', { name: 'Minha conta', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Minha conta', exact: true })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}
test.beforeEach(async ({ request }) => {
  original = {};
  for (const table of tables) original[table] = await rows(request, table);
  await replace(request, 'user_profiles', original.user_profiles.map(row => row.id === 'mock-user-123' ? { ...row, client_id: null } : row));
  await replace(request, 'company_provisioning_requests', [{ request_id: 'own', actor_id: 'mock-user-123' }, { request_id: 'other', actor_id: 'mock-user-google' }]);
});
test.afterEach(async ({ request }) => {
  for (const table of tables) if (original?.[table]) await replace(request, table, original[table]);
});

for (const viewport of [{ width: 1280, height: 900 }, { width: 375, height: 812 }]) {
  test(`own account flow without company, keyboard confirmation and truthful simulation at ${viewport.width}px`, async ({ page, request }, testInfo) => {
    await page.setViewportSize(viewport);
    const pageErrors: string[] = [];
    page.on('pageerror', error => pageErrors.push(error.message));
    await enterAccount(page);
    const button = page.getByRole('button', { name: 'Excluir minha conta', exact: true });
    await expect(button).toBeDisabled();
    await page.getByLabel('Digite EXCLUIR para confirmar').fill('EXCLUIR');
    await expect(button).toBeDisabled();
    await page.getByRole('checkbox').check();
    await button.focus();
    await expect(button).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: testInfo.outputPath(`account-${viewport.width}.png`), fullPage: true });
    await button.press('Enter');
    await expect(page.getByRole('heading', { name: 'Exclusão simulada' })).toBeVisible();
    await expect(page.getByRole('alert', { name: 'Exclusão simulada' })).toBeFocused();
    await expect(page.getByRole('alert', { name: 'Exclusão simulada' })).toContainText('Nenhuma conta real');
    await expect(button).toBeDisabled();
    await page.screenshot({ path: testInfo.outputPath(`account-result-${viewport.width}.png`), fullPage: true });
    expect((await rows(request, 'user_profiles')).some(row => row.id === 'mock-user-123')).toBe(false);
    expect((await rows(request, 'user_profiles')).filter(row => row.id !== 'mock-user-123')).toEqual(original.user_profiles.filter(row => row.id !== 'mock-user-123'));
    expect(await rows(request, 'company_provisioning_requests')).toEqual([{ request_id: 'other', actor_id: 'mock-user-google' }]);
    expect(await rows(request, 'clients')).toEqual(original.clients);
    expect((await request.delete('/api/user/delete', { headers: confirmationHeader })).status()).toBe(401);
    await expect.poll(() => page.evaluate(() => localStorage.getItem('zelo_mock_session'))).not.toBe('true');
    expect(pageErrors).toEqual([]);
  });
}

test('HTTP negatives preserve both tenants and require exact own-account confirmation', async ({ request }) => {
  const before = await rows(request, 'user_profiles');
  for (const userId of ['', 'nonexistent-user']) {
    expect((await request.delete('/api/user/delete', { headers: { ...confirmationHeader, 'x-zelo-test-user-id': userId } })).status()).toBe(401);
  }
  expect((await request.delete('/api/user/delete')).status()).toBe(409);
  expect((await request.delete('/api/user/delete?userId=mock-user-google', { headers: confirmationHeader })).status()).toBe(400);
  expect((await request.delete('/api/user/delete?clientId=mock-client-456', { headers: confirmationHeader })).status()).toBe(400);
  expect((await request.delete('/api/user/delete', { headers: confirmationHeader, data: { userId: 'mock-user-google' } })).status()).toBe(400);
  expect(await rows(request, 'user_profiles')).toEqual(before);
  expect(await rows(request, 'clients')).toEqual(original.clients);
  expect(await rows(request, 'company_provisioning_requests')).toHaveLength(2);
});

for (const status of ['failed', 'indeterminate', 'partial'] as const) {
  test(`UI exposes ${status}, no false success or automatic retry`, async ({ page, request }, testInfo) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await enterAccount(page);
    let requests = 0;
    let release: () => void = () => {};
    const pending = new Promise<void>(resolve => { release = resolve; });
    await page.route('**/api/user/delete', async route => {
      requests++;
      expect(route.request().method()).toBe('DELETE');
      expect(route.request().headers()['x-zelo-account-deletion-confirmation']).toBe(ACCOUNT_DELETION_CONFIRMATION);
      expect(route.request().postData()).toBeNull();
      await pending;
      await route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ status, scope: 'own_account_v1', success: false, stages: { auth: status === 'partial' ? 'absent' : 'unknown', profile: 'unknown', consentReceipt: 'unknown' } }) });
    });
    await page.getByRole('checkbox').check();
    await page.getByLabel('Digite EXCLUIR para confirmar').fill('EXCLUIR');
    await page.getByRole('button', { name: 'Excluir minha conta', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Verificando exclusão...' })).toBeDisabled();
    await expect.poll(() => requests).toBe(1);
    release();
    const title = { failed: 'Exclusão não concluída', indeterminate: 'Resultado não confirmado', partial: 'Limpeza pendente de revisão' }[status];
    await expect(page.getByRole('heading', { name: title })).toBeVisible();
    await expect(page.getByRole('alert', { name: title })).toBeFocused();
    await expect(page.getByRole('heading', { name: 'Conta excluída', exact: true })).toHaveCount(0);
    await expect(page.getByLabel('Digite EXCLUIR para confirmar')).toHaveValue('');
    if (status !== 'failed') await expect(page.getByLabel('Digite EXCLUIR para confirmar')).toBeDisabled();
    await page.screenshot({ path: testInfo.outputPath(`account-${status}-375.png`), fullPage: true });
    expect(requests).toBe(1);
    expect(await rows(request, 'company_provisioning_requests')).toHaveLength(2); // Response fixture, no real handler effect.
  });
}
