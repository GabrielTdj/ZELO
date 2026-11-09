import { expect, test } from '@playwright/test';

test.describe('Checkout commercial gate', () => {
  test('catalog page discloses pending approval and exposes no purchase action or price', async ({ page }) => {
    await page.goto('/checkout', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: /contratação indisponível/i })).toBeVisible();
    await expect(page.getByText(/catálogo público de planos e preços ainda não possui aprovação comercial/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /pagar|assinar|comprar/i })).toHaveCount(0);
    await expect(page.locator('body')).not.toContainText(/R\$\s*\d|US\$\s*\d|MX\$\s*\d/i);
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

  test('mobile pending state has no horizontal overflow', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/checkout', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: /contratação indisponível/i })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  });
});
