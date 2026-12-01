import { test, expect, type APIRequestContext } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { COMPANY_PRIVACY_VERSION, COMPANY_TERMS_VERSION } from '../../../src/lib/company-provisioning-policy';

type Row = Record<string, unknown>;
let original: Record<string, Row[]>;
async function rows(request: APIRequestContext, table: string): Promise<Row[]> {
  const response = await request.get('/api/mock-db?table=' + table);
  expect(response.ok()).toBe(true);
  return (await response.json()).data;
}
async function replace(request: APIRequestContext, table: string, data: Row[]) {
  expect((await request.post('/api/mock-db', { data: { table, data } })).ok()).toBe(true);
}
const payload = () => ({ requestId: randomUUID(), name: 'Empresa local', slug: 'empresa-local', acceptTerms: true, termsVersion: COMPANY_TERMS_VERSION, privacyVersion: COMPANY_PRIVACY_VERSION });

test.beforeEach(async ({ request }) => {
  original = {};
  for (const table of ['clients', 'user_profiles', 'company_provisioning_requests']) original[table] = await rows(request, table);
  await replace(request, 'user_profiles', original.user_profiles.map(row => row.id === 'mock-user-123' ? { ...row, role: 'admin', client_id: null } : row));
  await replace(request, 'company_provisioning_requests', []);
});
test.afterEach(async ({ request }) => {
  for (const table of ['user_profiles', 'clients', 'company_provisioning_requests']) await replace(request, table, original[table]);
});

for (const viewport of [{ width: 1280, height: 900 }, { width: 375, height: 812 }]) {
  test(`first company through dashboard and form at ${viewport.width}px`, async ({ page, request }, testInfo) => {
    test.slow(viewport.width === 1280, 'First run cold-compiles login, dashboard, admin, onboarding, and APIs sequentially on Next dev.');
    await page.setViewportSize(viewport);
    await page.goto('/login');
    await page.getByLabel(/E-mail/i).fill('admin@zelo.ai');
    await page.getByLabel(/Senha/i, { exact: true }).fill('any-password');
    await page.getByRole('button', { name: /Acessar|Entrar/i }).click();
    await expect(page.getByRole('heading', { name: 'Sua conta ainda não tem empresa' })).toBeVisible();
    await page.getByRole('link', { name: 'Cadastrar minha empresa' }).click();
    await expect(page.getByRole('heading', { name: 'Cadastre sua primeira empresa' })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await page.getByLabel('Nome da empresa', { exact: true }).fill('Empresa local');
    await page.getByLabel('Identificador da empresa').fill('empresa-local');
    const submit = page.getByRole('button', { name: 'Criar empresa e continuar' });
    await submit.click();
    expect(await rows(request, 'company_provisioning_requests')).toEqual([]);
    await page.getByRole('checkbox').check();
    await submit.focus();
    await expect(submit).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    const screenshotDirectory = path.resolve('artifacts', 'company-local', `${Date.now()}-${testInfo.workerIndex}-${viewport.width}`);
    fs.mkdirSync(screenshotDirectory, { recursive: true });
    await page.screenshot({ path: path.join(screenshotDirectory, 'company-form.png'), fullPage: true });
    await submit.press('Enter');
    await expect(page).toHaveURL(/\/dashboard\/onboarding\?clientId=[0-9a-f-]{36}/);
    await expect(page.getByTestId('onboarding-company-name-input')).toBeVisible();
    await expect(page.getByTestId('onboarding-company-name-input')).toHaveValue('Empresa local');
    await page.getByTestId('onboarding-step1-next-btn').click();
    await page.getByTestId('onboarding-offer-input').fill('Consultoria de teste');
    await page.getByTestId('onboarding-pain-input').fill('Organizar pedidos de informação');
    await page.getByTestId('onboarding-step2-next-btn').click();
    await page.getByTestId('onboarding-step3-next-btn').click(); // No provider connection.
    await page.getByTestId('onboarding-step4-next-btn').click();
    await page.getByTestId('onboarding-finish-btn').click();
    await expect(page.getByTestId('onboarding-success-card')).toContainText('Configuração salva');
    await expect(page.getByTestId('onboarding-success-card')).toContainText('Nenhum canal, plano ou envio foi ativado');
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await page.screenshot({ path: path.join(screenshotDirectory, 'configuration-saved.png'), fullPage: true });
    const receipts = await rows(request, 'company_provisioning_requests');
    expect(receipts).toHaveLength(1);
    expect(receipts[0]).toMatchObject({ actor_id: 'mock-user-123', terms_version: COMPANY_TERMS_VERSION, privacy_version: COMPANY_PRIVACY_VERSION });
    const company = (await rows(request, 'clients')).find(row => row.id === receipts[0].client_id);
    expect(company).toMatchObject({ active_tier: 'pending', has_whatsapp_bot: false, has_lp_addon: false, weekly_report_enabled: false });
    expect(company?.brand_identity).toMatchObject({ oferta_carro_chefe: 'Consultoria de teste' });
    await page.getByTestId('onboarding-dashboard-btn').click();
    await expect(page).toHaveURL(/\/dashboard\?clientId=/);
    await page.goto('/admin');
    await expect(page.getByRole('heading', { name: 'Sua empresa já está vinculada' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Criar empresa e continuar' })).toHaveCount(0);
  });
}

test('HTTP authorization, target injection and replay preserve fixture state', async ({ request }) => {
  const input = payload();
  expect((await request.post('/api/admin/companies', { headers: { 'x-zelo-test-user-id': '' }, data: input })).status()).toBe(401);
  expect((await request.post('/api/admin/companies', { data: { ...input, clientId: 'mock-client-456' } })).status()).toBe(400);
  await replace(request, 'user_profiles', original.user_profiles.map(row => row.id === 'mock-user-123' ? { ...row, role: 'user', client_id: null } : row));
  expect((await request.post('/api/admin/companies', { data: input })).status()).toBe(403);
  expect(await rows(request, 'company_provisioning_requests')).toEqual([]);
  expect(await rows(request, 'clients')).toEqual(original.clients);
  await replace(request, 'user_profiles', original.user_profiles.map(row => row.id === 'mock-user-123' ? { ...row, role: 'admin', client_id: null } : row));
  const first = await request.post('/api/admin/companies', { data: input });
  expect(first.status()).toBe(201);
  expect(await first.json()).toMatchObject({ mode: 'simulated', replayed: false });
  const replay = await request.post('/api/admin/companies', { data: input });
  expect(replay.status()).toBe(200);
  expect(await replay.json()).toMatchObject({ mode: 'simulated', replayed: true });
  expect((await request.post('/api/admin/companies', { data: { ...input, name: 'Changed' } })).status()).toBe(409);
  expect(await rows(request, 'company_provisioning_requests')).toHaveLength(1);
  expect(await rows(request, 'clients')).toHaveLength(original.clients.length + 1);
});

test('lost response can be retried with the same key without a second company', async ({ page, request }, testInfo) => {
  await page.goto('/login');
  await page.getByLabel(/E-mail/i).fill('admin@zelo.ai');
  await page.getByLabel(/Senha/i, { exact: true }).fill('any-password');
  await page.getByRole('button', { name: /Acessar|Entrar/i }).click();
  await page.getByRole('link', { name: 'Cadastrar minha empresa' }).click();
  await page.getByLabel('Nome da empresa', { exact: true }).fill('Empresa resposta perdida');
  await page.getByLabel('Identificador da empresa').fill('resposta-perdida');
  await page.getByRole('checkbox').check();
  const requests: string[] = [];
  await page.route('**/api/admin/companies', async route => {
    requests.push(route.request().postDataJSON().requestId);
    if (requests.length === 1) {
      // Use the isolated API context: browser route.fetch inherits Chromium's
      // dead proxy, whereas this fixture permits only the owned loopback port.
      const response = await request.post('/api/admin/companies', { data: route.request().postDataJSON() });
      expect(response.status()).toBe(201); // Persistence happened, but client did not receive it.
      await route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: 'Resposta não confirmada. Tente novamente com os mesmos dados.' }) });
    } else await route.continue();
  });
  await page.getByRole('button', { name: 'Criar empresa e continuar' }).click();
  await expect(page.locator('form').getByRole('alert')).toBeFocused();
  await expect(page.getByLabel('Nome da empresa', { exact: true })).toHaveValue('Empresa resposta perdida');
  const screenshotDirectory = path.resolve('artifacts', 'company-local', `${Date.now()}-${testInfo.workerIndex}-error`);
  fs.mkdirSync(screenshotDirectory, { recursive: true });
  await page.screenshot({ path: path.join(screenshotDirectory, 'retry-error.png'), fullPage: true });
  await page.getByRole('button', { name: 'Criar empresa e continuar' }).click();
  await expect(page).toHaveURL(/\/dashboard\/onboarding\?clientId=/);
  expect(requests).toHaveLength(2);
  expect(requests[0]).toBe(requests[1]);
  expect(await rows(request, 'company_provisioning_requests')).toHaveLength(1);
});
