import { expect, test } from '@playwright/test';
import { DashboardPage } from '../pages/DashboardPage';

test.describe('Checkout Mercado Pago flow', () => {
  test('checkout renders approved BRL catalog and preselects plan & addon from query params', async ({ page }) => {
    await page.goto('/checkout?plan=premium&addon=lp_addon', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: /escolha seu plano/i })).toBeVisible();
    await expect(page.getByTestId('plan-option-premium')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('addon-option-lp_addon')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('checkout-total-brl')).toContainText('R$ 898,00');
  });

  test('checkout UI creates explicit simulated Mercado Pago preference in local test mode', async ({ page }) => {
    const dashboard = new DashboardPage(page);
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await dashboard.setMockSession();

    await page.goto('/checkout?plan=basic', { waitUntil: 'domcontentloaded' });
    await page.getByTestId('addon-option-extra_user').click();
    await expect(page.getByTestId('checkout-total-brl')).toContainText('R$ 248,00');

    await page.getByTestId('checkout-submit-btn').click();
    await expect(page.getByTestId('checkout-simulated-result')).toBeVisible();
    await expect(page.getByTestId('checkout-simulated-result')).toContainText(/simulada/i);
  });

  test('explicit local test mode creates only a simulated preference from the canonical catalog', async ({ request }) => {
    const res = await request.post('/api/checkout/mercadopago', {
      data: { tier: 'premium', addons: ['extra_whatsapp', 'lp_addon'], currency: 'USD' },
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body).toMatchObject({ success: true, provider: 'mock', status: 'simulated', currency: 'BRL' });
    expect(body.amount).toBe(997);
  });

  test('unknown and duplicate catalog items are rejected', async ({ request }) => {
    const unknown = await request.post('/api/checkout/mercadopago', {
      data: { tier: 'basic', addons: ['unknown'] },
    });
    expect(unknown.status()).toBe(400);

    const duplicate = await request.post('/api/checkout/mercadopago', {
      data: { tier: 'basic', addons: ['extra_user', 'extra_user'] },
    });
    expect(duplicate.status()).toBe(400);
  });

  test('login preserves ?plan= query parameter across signup toggle and redirects to checkout', async ({ page }) => {
    await page.goto('/login?plan=premium', { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('login-selected-plan-badge')).toContainText('Plano Premium');
    await page.getByTestId('toggle-signup-btn').click();
    await expect(page).toHaveURL(/\/login\?signup=true&plan=premium/);
    await page.getByTestId('toggle-login-btn').click();
    await expect(page).toHaveURL(/\/login\?plan=premium/);

    await page.getByTestId('login-email').fill('admin@zelo.ai');
    await page.getByTestId('login-password').fill('any-password');
    await page.getByTestId('login-submit').click();
    await expect(page).toHaveURL(/\/checkout\?plan=premium/);
  });

  test('mobile checkout has no horizontal overflow', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/checkout?plan=intermediate', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: /escolha seu plano/i })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  });
});
