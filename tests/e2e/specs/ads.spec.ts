import { test, expect } from '@playwright/test';
import { AdsPage } from '../pages/AdsPage';

test.describe('Paid Ads & Lead Attribution Module', () => {
  test('Test 7.1: Verify /dashboard/ads page loads for unlocked client', async ({ page }) => {
    const adsPage = new AdsPage(page);
    await adsPage.loginAndGoToAds('mock-client-123');

    await expect(adsPage.pageTitle).toContainText('Dashboard de Ads');
  });

  test('Test 7.2: Verify /api/ads/generate endpoint returns ad variations', async ({ request }) => {
    const res = await request.post('/api/ads/generate', {
      data: {
        clientId: 'mock-client-123',
        campaignObjective: 'Agendamentos WhatsApp'
      }
    });

    expect(res.status()).toBe(200);
    const data = await res.json();
    expect(data.success).toBe(true);
    expect(Array.isArray(data.variations)).toBe(true);
    expect(data.variations.length).toBeGreaterThanOrEqual(1);
  });

  test('Test 7.3: Verify switching tabs (UTM Links and observed attribution)', async ({ page }) => {
    const adsPage = new AdsPage(page);
    await adsPage.loginAndGoToAds('mock-client-123');

    // Click UTM Links tab
    await adsPage.switchTab('Links UTM');
    await expect(page.locator('body')).toContainText('UTM');

    // Click ROI Panel tab
    await adsPage.switchTab('roi');
    await expect(page.locator('body')).toContainText('Contagens observadas');
  });
});
