import { expect, test } from '@playwright/test';

test.describe('public claim gates', () => {
  test('home exposes capability limits instead of unverified proof, pricing, or testimonials', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: /atendimento comercial com contexto, controle e estados verificáveis/i })).toBeVisible();
    await expect(page.locator('body')).toContainText('evidência local');
    await expect(page.locator('body')).not.toContainText(/\+?500 clientes|4\.9|12\.4x|840%|100% LGPD|R\$\s*199|depoimentos de clientes/i);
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

  test('checkout remains blocked while the commercial catalog is pending approval', async ({ page }, testInfo) => {
    await page.goto('/checkout', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: /contratação indisponível/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /pagar|assinar|comprar/i })).toHaveCount(0);
    await page.setViewportSize({ width: 375, height: 812 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    await page.screenshot({ path: testInfo.outputPath('checkout-mobile.png'), fullPage: true });
  });
});
