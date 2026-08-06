import { test, expect } from '@playwright/test';
import { getPlanPermissions, Client } from '../../src/lib/plan-gates';

test.describe('Plan Gates Unit Tests (src/lib/plan-gates.ts)', () => {
  test('should return default enabled permissions when client is null or undefined', () => {
    const permNull = getPlanPermissions(null);
    expect(permNull.canUseWhatsAppBot).toBe(true);
    expect(permNull.canGenerateInstagramPosts).toBe(true);
    expect(permNull.canGenerateAds).toBe(true);
    expect(permNull.canGenerateHighResPNG).toBe(true);
    expect(permNull.defaultTrafficUrl).toBe('');

    const permUndefined = getPlanPermissions(undefined);
    expect(permUndefined.canUseWhatsAppBot).toBe(true);
    expect(permUndefined.canGenerateInstagramPosts).toBe(true);
    expect(permUndefined.canGenerateAds).toBe(true);
    expect(permUndefined.canGenerateHighResPNG).toBe(true);
    expect(permUndefined.defaultTrafficUrl).toBe('');
  });

  test('should evaluate permissions for Basic tier client', () => {
    const basicClient: Partial<Client> = {
      id: 'cli_1',
      name: 'Clínica Sorriso',
      slug: 'clinica-sorriso',
      active_tier: 'basic',
    };

    const perm = getPlanPermissions(basicClient);
    expect(perm.canUseWhatsAppBot).toBe(true);
    expect(perm.canGenerateInstagramPosts).toBe(true);
    expect(perm.canGenerateAds).toBe(false);
    expect(perm.canGenerateHighResPNG).toBe(true);
    expect(perm.defaultTrafficUrl).toBe('/lp/clinica-sorriso');
  });

  test('should evaluate permissions for Intermediate tier client', () => {
    const interClient: Partial<Client> = {
      id: 'cli_2',
      slug: 'estetica-vibe',
      active_tier: 'intermediate',
    };

    const perm = getPlanPermissions(interClient);
    expect(perm.canGenerateAds).toBe(true);

    const basicWithoutAddon = getPlanPermissions({
      id: 'cli_basic',
      active_tier: 'basic',
    });
    expect(basicWithoutAddon.canGenerateAds).toBe(false);

    const basicWithAddon = getPlanPermissions({
      id: 'cli_basic',
      active_tier: 'basic',
      has_traffic_addon: true,
    });
    expect(basicWithAddon.canGenerateAds).toBe(true);
  });

  test('should evaluate permissions for Premium tier client', () => {
    const premiumClient: Partial<Client> = {
      id: 'cli_3',
      slug: 'advocacia-silva',
      active_tier: 'premium',
    };

    const perm = getPlanPermissions(premiumClient);
    expect(perm.canUseWhatsAppBot).toBe(true);
    expect(perm.canGenerateInstagramPosts).toBe(true);
    expect(perm.canGenerateAds).toBe(true);
    expect(perm.canGenerateHighResPNG).toBe(true);
  });

  test('should evaluate permissions for Growth Media Ads tier client', () => {
    const growthClient: Partial<Client> = {
      id: 'cli_4',
      slug: 'growth-agency',
      active_tier: 'growth_media_ads',
    };

    const perm = getPlanPermissions(growthClient);
    expect(perm.canUseWhatsAppBot).toBe(false);
    expect(perm.canGenerateAds).toBe(true);
    expect(perm.canGenerateInstagramPosts).toBe(true);
  });

  test('should respect explicit has_whatsapp_bot override flags', () => {
    const clientDisabledBot: Partial<Client> = {
      id: 'cli_5',
      active_tier: 'premium',
      has_whatsapp_bot: false,
    };

    const perm = getPlanPermissions(clientDisabledBot);
    expect(perm.canUseWhatsAppBot).toBe(false);
  });

  test('should prioritize external_lp_url over slug for defaultTrafficUrl', () => {
    const clientWithExternalLp: Partial<Client> = {
      id: 'cli_6',
      slug: 'meu-consultorio',
      external_lp_url: '  https://consultorio.com.br/landing  ',
    };

    const perm = getPlanPermissions(clientWithExternalLp);
    expect(perm.defaultTrafficUrl).toBe('https://consultorio.com.br/landing');
  });

  test('should fallback to slug when external_lp_url is empty string or spaces', () => {
    const clientEmptyExternalLp: Partial<Client> = {
      id: 'cli_7',
      slug: 'meu-consultorio',
      external_lp_url: '   ',
    };

    const perm = getPlanPermissions(clientEmptyExternalLp);
    expect(perm.defaultTrafficUrl).toBe('/lp/meu-consultorio');
  });
});
