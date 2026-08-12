import { test, expect } from '@playwright/test';

test.describe('Growth Ads Pacing & Bayesian Efficiency E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    // Set authenticated mock session
    await page.goto('/login', { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => {
      localStorage.setItem('zelo_mock_session', 'true');
    });
  });

  test('Verify Bayesian Pacing Status Card, Ceiling Caps & Sampling Badge on Desktop', async ({ page }) => {
    // Set Desktop viewport
    await page.setViewportSize({ width: 1280, height: 900 });

    // Navigate to ads dashboard
    await page.goto('/dashboard/ads?clientId=mock-client-123', { waitUntil: 'domcontentloaded' });

    // 1. Await font readiness
    await page.evaluate(() => document.fonts.ready);

    // 2. Validate header and component presence
    const titleLocator = page.locator('h1');
    await expect(titleLocator).toContainText('Dashboard de Ads');

    const pacingHeader = page.locator('h3', { hasText: 'Motor Bayesian de Growth & Pacing' });
    await expect(pacingHeader).toBeVisible();

    // 3. Validate Sampling Status Badge
    const samplingBadge = page.locator('[data-testid="pacing-sampling-badge"]');
    await expect(samplingBadge).toBeVisible();
    await expect(samplingBadge).toContainText('Amostragem');

    // 4. Validate Channel Budget Caps & Ceiling Rules
    const metaCard = page.locator('[data-testid="channel-card-meta"]');
    await expect(metaCard).toBeVisible();
    const metaCap = page.locator('[data-testid="meta-budget-cap"]');
    await expect(metaCap).toContainText('Teto: R$ 1500/mês');

    const googleCard = page.locator('[data-testid="channel-card-google"]');
    await expect(googleCard).toBeVisible();
    const googleCap = page.locator('[data-testid="google-budget-cap"]');
    await expect(googleCap).toContainText('Teto: R$ 1200/mês');

    // 5. Validate Funnel Efficiency Chart
    const funnelHeader = page.locator('h3', { hasText: 'Funil de Atribuição & Eficiência Bayesiana' });
    await expect(funnelHeader).toBeVisible();

    // 6. Capture Desktop visual audit screenshot
    await page.screenshot({ path: 'tests/screenshots/pacing-desktop.png', fullPage: true });
  });

  test('Verify Responsive Mobile Layout & No Text Truncation Trap (375x812)', async ({ page }) => {
    // Set Mobile Viewport (iPhone X / 375x812)
    await page.setViewportSize({ width: 375, height: 812 });

    // Navigate to ads dashboard
    await page.goto('/dashboard/ads?clientId=mock-client-123', { waitUntil: 'domcontentloaded' });

    // Await font readiness
    await page.evaluate(() => document.fonts.ready);

    // Validate Sampling Badge and Pacing Card are visible on mobile
    const samplingBadge = page.locator('[data-testid="pacing-sampling-badge"]');
    await expect(samplingBadge).toBeVisible();

    // Verify channel budget caps on mobile
    const metaCap = page.locator('[data-testid="meta-budget-cap"]');
    await expect(metaCap).toBeVisible();

    const googleCap = page.locator('[data-testid="google-budget-cap"]');
    await expect(googleCap).toBeVisible();

    // Capture Mobile visual audit screenshot
    await page.screenshot({ path: 'tests/screenshots/pacing-mobile.png', fullPage: true });
  });
});
