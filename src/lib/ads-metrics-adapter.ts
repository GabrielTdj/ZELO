import { isSafeUrl } from './security';
import { isExplicitTestMode } from './runtime-mode';

export interface ExternalAdNetworkMetrics {
  provider: 'meta_ads' | 'google_ads';
  status: 'available' | 'simulated' | 'unavailable';
  impressions: number | null;
  clicks: number | null;
  spend: number | null;
  currency: string | null;
  reason?: string;
}

export async function fetchExternalAdNetworkMetrics(input: {
  metaAdAccountId?: string | null;
  googleCustomerId?: string | null;
  fetchImpl?: typeof fetch;
}): Promise<{ meta_ads: ExternalAdNetworkMetrics; google_ads: ExternalAdNetworkMetrics }> {
  const fetchFn = input.fetchImpl ?? fetch;

  if (isExplicitTestMode(process.env)) {
    return {
      meta_ads: {
        provider: 'meta_ads',
        status: 'simulated',
        impressions: null,
        clicks: null,
        spend: null,
        currency: null,
        reason: 'Modo de teste local: métricas externas de Meta Ads não consultadas.',
      },
      google_ads: {
        provider: 'google_ads',
        status: 'simulated',
        impressions: null,
        clicks: null,
        spend: null,
        currency: null,
        reason: 'Modo de teste local: métricas externas de Google Ads não consultadas.',
      },
    };
  }

  const realAdsEnabled = process.env.REAL_ADS_METRICS === 'true';

  // 1. Meta Marketing API adapter
  let metaMetrics: ExternalAdNetworkMetrics = {
    provider: 'meta_ads',
    status: 'unavailable',
    impressions: null,
    clicks: null,
    spend: null,
    currency: null,
    reason: 'Tokens/conta Meta Ads não configurados — nenhuma métrica inventada.',
  };

  const metaToken = (process.env.META_ADS_ACCESS_TOKEN || process.env.META_ACCESS_TOKEN || '').trim();
  const metaAccountId = (input.metaAdAccountId || process.env.META_AD_ACCOUNT_ID || '').trim().replace(/^act_/, '');
  if (realAdsEnabled && metaToken && !metaToken.includes('placeholder') && /^[0-9]{5,24}$/.test(metaAccountId)) {
    const endpoint = `https://graph.facebook.com/v19.0/act_${metaAccountId}/insights?fields=impressions,clicks,spend,account_currency&date_preset=last_30d`;
    if (isSafeUrl(endpoint).safe) {
      try {
        const res = await fetchFn(endpoint, {
          method: 'GET',
          headers: { Authorization: `Bearer ${metaToken}`, Accept: 'application/json' },
          redirect: 'error',
          signal: AbortSignal.timeout(8_000),
        });
        if (res.ok) {
          const json = (await res.json()) as { data?: Array<{ impressions?: string; clicks?: string; spend?: string; account_currency?: string }> };
          const row = json.data?.[0];
          if (row) {
            metaMetrics = {
              provider: 'meta_ads',
              status: 'available',
              impressions: Number(row.impressions ?? 0),
              clicks: Number(row.clicks ?? 0),
              spend: Number(row.spend ?? 0),
              currency: row.account_currency || 'BRL',
            };
          } else {
            metaMetrics = { ...metaMetrics, reason: 'Conta Meta Ads sem dados nos últimos 30 dias.' };
          }
        } else {
          metaMetrics = { ...metaMetrics, reason: `Meta Ads API indisponível (HTTP ${res.status}).` };
        }
      } catch {
        metaMetrics = { ...metaMetrics, reason: 'Falha de rede ao consultar Meta Ads API.' };
      }
    }
  }

  // 2. Google Ads API adapter
  let googleMetrics: ExternalAdNetworkMetrics = {
    provider: 'google_ads',
    status: 'unavailable',
    impressions: null,
    clicks: null,
    spend: null,
    currency: null,
    reason: 'Tokens/conta Google Ads não configurados — nenhuma métrica inventada.',
  };

  const googleDevToken = (process.env.GOOGLE_ADS_DEVELOPER_TOKEN || '').trim();
  const googleAccessToken = (process.env.GOOGLE_ADS_ACCESS_TOKEN || '').trim();
  const googleCustomerId = (input.googleCustomerId || process.env.GOOGLE_ADS_CUSTOMER_ID || '').replace(/\D/g, '');
  if (
    realAdsEnabled
    && googleDevToken && !googleDevToken.includes('placeholder')
    && googleAccessToken && !googleAccessToken.includes('placeholder')
    && /^[0-9]{7,12}$/.test(googleCustomerId)
  ) {
    const endpoint = `https://googleads.googleapis.com/v18/customers/${googleCustomerId}/googleAds:search`;
    if (isSafeUrl(endpoint).safe) {
      try {
        const res = await fetchFn(endpoint, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${googleAccessToken}`,
            'developer-token': googleDevToken,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            query: 'SELECT metrics.impressions, metrics.clicks, metrics.cost_micros, customer.currency_code FROM customer WHERE segments.date DURING LAST_30_DAYS',
          }),
          redirect: 'error',
          signal: AbortSignal.timeout(8_000),
        });
        if (res.ok) {
          const json = (await res.json()) as {
            results?: Array<{
              metrics?: { impressions?: string; clicks?: string; costMicros?: string };
              customer?: { currencyCode?: string };
            }>;
          };
          const row = json.results?.[0];
          if (row?.metrics) {
            googleMetrics = {
              provider: 'google_ads',
              status: 'available',
              impressions: Number(row.metrics.impressions ?? 0),
              clicks: Number(row.metrics.clicks ?? 0),
              spend: row.metrics.costMicros ? Number(row.metrics.costMicros) / 1_000_000 : 0,
              currency: row.customer?.currencyCode || 'BRL',
            };
          } else {
            googleMetrics = { ...googleMetrics, reason: 'Conta Google Ads sem métricas nos últimos 30 dias.' };
          }
        } else {
          googleMetrics = { ...googleMetrics, reason: `Google Ads API indisponível (HTTP ${res.status}).` };
        }
      } catch {
        googleMetrics = { ...googleMetrics, reason: 'Falha de rede ao consultar Google Ads API.' };
      }
    }
  }

  return { meta_ads: metaMetrics, google_ads: googleMetrics };
}
