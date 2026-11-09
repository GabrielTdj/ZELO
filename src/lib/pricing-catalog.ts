export const PRICING_CATALOG_VERSION = 'legacy-local-v1';

export type SupportedBillingCurrency = 'BRL' | 'USD' | 'MXN';
export type PricingPlanId = 'basic' | 'intermediate' | 'premium' | 'growth_media_ads';
export type PricingAddonId = 'extra_user' | 'extra_whatsapp' | 'lp_addon' | 'traffic_addon';

type LocalizedPrice = Readonly<Record<'brl' | 'usd' | 'mxn', number>>;

export const PRICING_CATALOG = {
  status: 'pending_approval',
  plans: {
    basic: { brl: 199, usd: 39, mxn: 699, name: 'Plano Básico' },
    intermediate: { brl: 399, usd: 79, mxn: 1399, name: 'Plano Intermediário' },
    premium: { brl: 799, usd: 159, mxn: 2799, name: 'Plano Premium' },
    growth_media_ads: { brl: 299, usd: 59, mxn: 1049, name: 'Plano Growth Mídia Paga' },
  },
  addons: {
    extra_user: { brl: 49, usd: 10, mxn: 179 },
    extra_whatsapp: { brl: 99, usd: 20, mxn: 349 },
    lp_addon: { brl: 99, usd: 20, mxn: 349 },
    traffic_addon: { brl: 99, usd: 20, mxn: 349 },
  },
} as const;

export function isPricingPlanId(value: unknown): value is PricingPlanId {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(PRICING_CATALOG.plans, value);
}

export function isPricingAddonId(value: unknown): value is PricingAddonId {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(PRICING_CATALOG.addons, value);
}

export function resolveCatalogPrice(price: LocalizedPrice, currency: SupportedBillingCurrency): number {
  if (currency === 'USD') return price.usd;
  if (currency === 'MXN') return price.mxn;
  return price.brl;
}

export function isPricingCatalogApproved(env: Record<string, string | undefined> = process.env): boolean {
  return env.APPROVED_PRICING_CATALOG_VERSION === PRICING_CATALOG_VERSION;
}
