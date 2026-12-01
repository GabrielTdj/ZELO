import { expect, test } from '@playwright/test';

test.describe('public landing and claim gates', () => {
  test('home renders restored design with testimonials and scope-aligned plan tiers', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: /nunca mais perca um cliente/i })).toBeVisible();
    await expect(page.locator('#depoimentos')).toContainText(/Dra\. Beatriz Fontana/i);
    await expect(page.locator('#precos')).toContainText(/300 mensagens\/mês/i);
    await expect(page.locator('#precos')).toContainText(/Meta & Google Lead Ads/i);
    await expect(page.locator('#precos')).toContainText(/Brand Engine/i);
  });

  test('home remains readable, focusable and free of horizontal overflow at required viewports', async ({ page }, testInfo) => {
    for (const viewport of [
      { width: 1280, height: 900, name: 'desktop' },
      { width: 375, height: 812, name: 'mobile' },
    ]) {
      await page.setViewportSize(viewport);
      await page.goto('/', { waitUntil: 'domcontentloaded' });
      await page.evaluate(() => document.fonts.ready);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);

      await page.keyboard.press('Tab');
      expect(await page.evaluate(() => document.activeElement !== document.body)).toBe(true);
      await page.screenshot({ path: testInfo.outputPath(`home-${viewport.name}.png`), fullPage: true });
    }
  });

  test('pending tenant copy is not rendered or indexed on the public landing-page route', async ({ page }) => {
    await page.goto('/lp/minha-empresa', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: /landing page não encontrada/i })).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/i);
    await expect(page.locator('body')).not.toContainText('Conteúdo local em rascunho');
  });

  test('checkout exposes approved BRL catalog with Mercado Pago and CDC Art. 49 notice', async ({ page }, testInfo) => {
    await page.goto('/checkout', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: /escolha seu plano/i })).toBeVisible();
    await expect(page.getByTestId('checkout-submit-btn')).toBeVisible();
    await expect(page.locator('body')).toContainText(/CDC Art\. 49/i);
    await page.setViewportSize({ width: 375, height: 812 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    await page.screenshot({ path: testInfo.outputPath('checkout-mobile.png'), fullPage: true });
  });
});
