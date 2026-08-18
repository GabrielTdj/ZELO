import { test, expect } from '@playwright/test';

test.describe('Mercado Pago Checkout & Plan Subscription Journey', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/checkout', { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator('[data-testid="checkout-total-price"]')).toBeVisible({ timeout: 20000 });
  });

  test('Test 1.1: Verify checkout page renders with header, plan selection, and order summary', async ({ page }) => {
    // Header & Brand
    const header = page.locator('header');
    await expect(header).toBeVisible({ timeout: 15000 });
    const backBtn = header.locator('a', { hasText: /Voltar|Back|Volver/i });
    await expect(backBtn).toBeVisible();

    // Title
    const title = page.locator('h1');
    await expect(title).toBeVisible();
    await expect(title).toContainText(/Assinatura|Subscription|Suscripción/i);

    // Summary Card
    const totalElement = page.locator('[data-testid="checkout-total-price"]');
    await expect(totalElement).toBeVisible();
  });

  test('Test 1.2: Verify selecting different plans updates active card and total price', async ({ page }) => {
    const totalElement = page.locator('[data-testid="checkout-total-price"]');
    await expect(totalElement).toContainText('399');

    // Click Basic Plan (R$ 199)
    const basicPlanCard = page.locator('[data-testid="plan-card-basic"]');
    await basicPlanCard.evaluate((el: HTMLElement) => el.click());
    await expect(totalElement).toContainText('199');

    // Click Premium Plan (R$ 799)
    const premiumPlanCard = page.locator('[data-testid="plan-card-premium"]');
    await premiumPlanCard.evaluate((el: HTMLElement) => el.click());
    await expect(totalElement).toContainText('799');
  });

  test('Test 1.3: Verify selecting add-on modules dynamically computes total', async ({ page }) => {
    // Start with Basic (R$ 199)
    const basicPlanCard = page.locator('[data-testid="plan-card-basic"]');
    await basicPlanCard.evaluate((el: HTMLElement) => el.click());

    const totalElement = page.locator('[data-testid="checkout-total-price"]');
    await expect(totalElement).toContainText('199');

    // Toggle WhatsApp Addon (+ R$ 99 -> R$ 298)
    const whatsappAddon = page.locator('[data-testid="addon-card-extra_whatsapp"]');
    await whatsappAddon.evaluate((el: HTMLElement) => el.click());
    await expect(totalElement).toContainText('298');

    // Toggle Extra User (+ R$ 49 -> R$ 347)
    const userAddon = page.locator('[data-testid="addon-card-extra_user"]');
    await userAddon.evaluate((el: HTMLElement) => el.click());
    await expect(totalElement).toContainText('347');
  });

  test('Test 1.4: Verify currency switcher converts amounts to USD and MXN', async ({ page }) => {
    // Switch to USD
    const usdBtn = page.locator('button[aria-label*="USD"]').first();
    await usdBtn.evaluate((el: HTMLElement) => el.click());
    const totalElement = page.locator('[data-testid="checkout-total-price"]');
    await expect(totalElement).toContainText('USD');

    // Switch to MXN
    const mxnBtn = page.locator('button[aria-label*="MXN"]').first();
    await mxnBtn.evaluate((el: HTMLElement) => el.click());
    await expect(totalElement).toContainText('MXN');
  });

  test('Test 1.5: Verify Mercado Pago preference creation endpoint via API', async ({ request }) => {
    const res = await request.post('/api/checkout/mercadopago', {
      data: {
        tier: 'premium',
        addons: ['extra_whatsapp', 'lp_addon'],
        currency: 'BRL'
      }
    });

    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.init_point).toContain('mercadopago.com');
    expect(body.amount).toBe(799 + 99 + 99); // 997
    expect(body.currency).toBe('BRL');
  });

  test('Test 1.6: Responsive Mobile Viewport (375x812) - Layout integrity and action button', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/checkout', { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => document.fonts.ready);

    const title = page.locator('h1');
    await expect(title).toBeVisible({ timeout: 15000 });

    const checkoutBtn = page.locator('[data-testid="checkout-submit-btn"]');
    await expect(checkoutBtn).toBeVisible();
    await expect(checkoutBtn).toBeEnabled();
  });
});
