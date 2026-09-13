import { test, expect } from '@playwright/test';

test.describe('Growth Ads evidence and pacing gate', () => {
  test.beforeEach(async ({ page }) => {
    // Set authenticated mock session
    await page.goto('/login', { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => {
      localStorage.setItem('zelo_mock_session', 'true');
    });
  });

  test('desktop shows pacing disabled and no fabricated budget or return metrics', async ({ page }, testInfo) => {
    // Set Desktop viewport
    await page.setViewportSize({ width: 1280, height: 900 });

    // Navigate to ads dashboard
    await page.goto('/dashboard/ads?clientId=mock-client-123', { waitUntil: 'domcontentloaded' });

    // 1. Await font readiness
    await page.evaluate(() => document.fonts.ready);

    // 2. Validate header and component presence
    const titleLocator = page.locator('h1');
    await expect(titleLocator).toContainText('Dashboard de Ads');

    const pacingHeader = page.locator('h3', { hasText: 'Pacing automático desativado' });
    await expect(pacingHeader).toBeVisible();

    // 3. Validate Sampling Status Badge
    const samplingBadge = page.locator('[data-testid="pacing-sampling-badge"]');
    await expect(samplingBadge).toBeVisible();
    await expect(samplingBadge).toContainText('conversas atribuídas');

    // 4. Validate observed-only funnel and absence of fabricated FinOps figures.
    const funnelHeader = page.locator('h3', { hasText: 'Funil observado por UTM' });
    await expect(funnelHeader).toBeVisible();
    await expect(page.locator('body')).not.toContainText(/ROAS Global|R\$ 1\.500|R\$ 1\.200|12\.4x|840%/i);

    // 6. Capture Desktop visual audit screenshot
    await page.screenshot({ path: testInfo.outputPath('pacing-desktop.png'), fullPage: true });
  });

  test('mobile keeps the evidence gate visible without horizontal overflow', async ({ page }, testInfo) => {
    // Set Mobile Viewport (iPhone X / 375x812)
    await page.setViewportSize({ width: 375, height: 812 });

    // Navigate to ads dashboard
    await page.goto('/dashboard/ads?clientId=mock-client-123', { waitUntil: 'domcontentloaded' });

    // Await font readiness
    await page.evaluate(() => document.fonts.ready);

    // Validate Sampling Badge and Pacing Card are visible on mobile
    const samplingBadge = page.locator('[data-testid="pacing-sampling-badge"]');
    await expect(samplingBadge).toBeVisible();

    await expect(page.locator('h3', { hasText: 'Pacing automático desativado' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);

    // Capture Mobile visual audit screenshot
    await page.screenshot({ path: testInfo.outputPath('pacing-mobile.png'), fullPage: true });
  });
});
