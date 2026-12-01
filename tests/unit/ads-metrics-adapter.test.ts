import { expect, test } from '@playwright/test';
import { fetchExternalAdNetworkMetrics } from '../../src/lib/ads-metrics-adapter';

function withRealRuntime<T>(callback: () => Promise<T>): Promise<T> {
  const env = process.env as Record<string, string | undefined>;
  const previous = {
    NODE_ENV: env.NODE_ENV,
    ZELO_TEST_MODE: env.ZELO_TEST_MODE,
    NEXT_PUBLIC_ZELO_TEST_MODE: env.NEXT_PUBLIC_ZELO_TEST_MODE,
    REAL_ADS_METRICS: env.REAL_ADS_METRICS,
    META_ADS_ACCESS_TOKEN: env.META_ADS_ACCESS_TOKEN,
    META_AD_ACCOUNT_ID: env.META_AD_ACCOUNT_ID,
    GOOGLE_ADS_DEVELOPER_TOKEN: env.GOOGLE_ADS_DEVELOPER_TOKEN,
    GOOGLE_ADS_ACCESS_TOKEN: env.GOOGLE_ADS_ACCESS_TOKEN,
    GOOGLE_ADS_CUSTOMER_ID: env.GOOGLE_ADS_CUSTOMER_ID,
  };
  env.NODE_ENV = 'development';
  env.ZELO_TEST_MODE = 'false';
  env.NEXT_PUBLIC_ZELO_TEST_MODE = 'false';
  delete env.REAL_ADS_METRICS;
  delete env.META_ADS_ACCESS_TOKEN;
  delete env.META_AD_ACCOUNT_ID;
  delete env.GOOGLE_ADS_DEVELOPER_TOKEN;
  delete env.GOOGLE_ADS_ACCESS_TOKEN;
  delete env.GOOGLE_ADS_CUSTOMER_ID;

  return callback().finally(() => {
    for (const [k, v] of Object.entries(previous)) {
      if (v === undefined) delete env[k];
      else env[k] = v;
    }
  });
}

test.describe('Ads metrics adapter (fail-closed without fabricated metrics)', () => {
  test('returns explicit simulated state during isolated tests', async () => {
    const result = await fetchExternalAdNetworkMetrics({
      metaAdAccountId: '1234567890',
      googleCustomerId: '1234567890',
    });
    expect(result.meta_ads.status).toBe('simulated');
    expect(result.meta_ads.impressions).toBeNull();
    expect(result.google_ads.status).toBe('simulated');
    expect(result.google_ads.spend).toBeNull();
  });

  test('fails closed as unavailable with null metrics outside test mode when tokens or flag are absent', async () => {
    const result = await withRealRuntime(() =>
      fetchExternalAdNetworkMetrics({
        metaAdAccountId: '1234567890',
        googleCustomerId: '1234567890',
      }),
    );
    expect(result.meta_ads.status).toBe('unavailable');
    expect(result.meta_ads.impressions).toBeNull();
    expect(result.meta_ads.clicks).toBeNull();
    expect(result.meta_ads.spend).toBeNull();
    expect(result.google_ads.status).toBe('unavailable');
    expect(result.google_ads.impressions).toBeNull();
  });

  test('parses real Meta & Google Ads metrics when REAL_ADS_METRICS=true and tokens are provided via injected fetch', async () => {
    const result = await withRealRuntime(async () => {
      process.env.REAL_ADS_METRICS = 'true';
      process.env.META_ADS_ACCESS_TOKEN = 'valid-meta-ads-token-123456';
      process.env.GOOGLE_ADS_DEVELOPER_TOKEN = 'valid-dev-token-123456';
      process.env.GOOGLE_ADS_ACCESS_TOKEN = 'valid-oauth-token-123456';

      return fetchExternalAdNetworkMetrics({
        metaAdAccountId: '1234567890',
        googleCustomerId: '987-654-3210',
        fetchImpl: (async (url: string | URL | Request) => {
          const href = String(url);
          if (href.includes('graph.facebook.com')) {
            return new Response(
              JSON.stringify({
                data: [{ impressions: '1200', clicks: '48', spend: '150.50', account_currency: 'BRL' }],
              }),
              { status: 200, headers: { 'Content-Type': 'application/json' } },
            );
          }
          return new Response(
            JSON.stringify({
              results: [
                { metrics: { impressions: '800', clicks: '32', costMicros: '95000000' } },
              ],
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }) as typeof fetch,
      });
    });

    expect(result.meta_ads.status).toBe('available');
    expect(result.meta_ads.impressions).toBe(1200);
    expect(result.meta_ads.clicks).toBe(48);
    expect(result.meta_ads.spend).toBe(150.5);
    expect(result.google_ads.status).toBe('available');
    expect(result.google_ads.impressions).toBe(800);
    expect(result.google_ads.clicks).toBe(32);
    expect(result.google_ads.spend).toBe(95);
  });
});
