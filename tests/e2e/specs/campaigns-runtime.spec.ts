import { expect, test } from '@playwright/test';
import { DashboardPage } from '../pages/DashboardPage';

test.describe('Campaigns browser runtime', () => {
  test('mobile campaign page renders without uncaught browser errors', async ({ page }) => {
    const browserErrors: string[] = [];
    page.on('pageerror', (error) => browserErrors.push(error.stack || error.message));

    await page.setViewportSize({ width: 375, height: 812 });
    const dashboard = new DashboardPage(page);
    // Seed the explicit test session from a neutral page. Seeding from /login
    // races that page's authenticated redirect with the campaign navigation.
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await dashboard.setMockSession();

    const response = await page.goto('/dashboard/campaigns?clientId=mock-client-123', {
      waitUntil: 'domcontentloaded',
    });
    expect(response?.status()).toBeLessThan(400);
    await expect(page.getByRole('heading', { name: /transmissões & disparos em massa/i })).toBeVisible();
    await page.waitForLoadState('networkidle');

    expect(browserErrors).toEqual([]);
  });
});
