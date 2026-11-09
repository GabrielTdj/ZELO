import { expect, test } from '@playwright/test';

test.describe('analytics evidence boundaries', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login', { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => localStorage.setItem('zelo_mock_session', 'true'));
  });

  test('desktop reports observed session states without autonomy or benchmark claims', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/dashboard/analytics?clientId=mock-client-123', { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => document.fonts.ready);

    await expect(page.getByRole('heading', { name: /funil comparativo de canais/i })).toBeVisible();
    await expect(page.locator('body')).toContainText('Status observado');
    await expect(page.locator('body')).not.toContainText(/Agendamento Autônomo|Conv\. Autônoma|IA Direta|exceção 5-10%|Evolution API Engine/i);
    await page.screenshot({ path: testInfo.outputPath('analytics-desktop.png'), fullPage: true });
  });

  test('mobile keeps observed metrics readable without horizontal overflow', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/dashboard/analytics?clientId=mock-client-123', { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => document.fonts.ready);

    await expect(page.getByRole('heading', { name: /funil comparativo de canais/i })).toBeVisible();
    const overflow = await page.evaluate(() => {
      const viewportWidth = document.documentElement.clientWidth;
      const hasOverflow = document.documentElement.scrollWidth > viewportWidth;
      const offenders = !hasOverflow ? [] : Array.from(document.querySelectorAll<HTMLElement>('body *'))
        .map((element) => {
          const rect = element.getBoundingClientRect();
          return {
            tag: element.tagName,
            className: element.className,
            text: element.innerText?.slice(0, 80),
            left: rect.left,
            right: rect.right,
            width: rect.width,
          };
        })
        .filter((item) => item.right > viewportWidth + 1 || item.left < -1)
        .slice(0, 12);
      return { hasOverflow, offenders };
    });
    expect(overflow.hasOverflow, JSON.stringify(overflow.offenders, null, 2)).toBe(false);
    await page.screenshot({ path: testInfo.outputPath('analytics-mobile.png'), fullPage: true });
  });
});
