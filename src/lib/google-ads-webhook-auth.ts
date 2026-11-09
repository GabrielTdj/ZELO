import { timingSafeEqualText } from './security';

export type GoogleAdsWebhookAuthResult =
  | { authorized: true }
  | { authorized: false; reason: 'misconfigured' | 'invalid_request' | 'unauthorized' };

type Environment = Record<string, string | undefined>;

/**
 * Binds the public routing slug to a server-held per-tenant webhook key.
 * Google includes google_key in the POST body but does not sign the URL, so
 * neither value can select a tenant independently.
 */
export function validateGoogleAdsWebhookKey(input: {
  slug: string | null;
  incomingKey: string | null;
  env?: Environment;
}): GoogleAdsWebhookAuthResult {
  const env = input.env || process.env;
  const rawMap = env.GOOGLE_ADS_WEBHOOK_KEYS_JSON;
  if (!rawMap) return { authorized: false, reason: 'misconfigured' };
  if (!input.slug || !/^[a-z0-9](?:[a-z0-9-]{0,62})$/.test(input.slug) || !input.incomingKey) {
    return { authorized: false, reason: 'invalid_request' };
  }

  let configuredKeys: unknown;
  try {
    configuredKeys = JSON.parse(rawMap);
  } catch {
    return { authorized: false, reason: 'misconfigured' };
  }
  if (!configuredKeys || Array.isArray(configuredKeys) || typeof configuredKeys !== 'object') {
    return { authorized: false, reason: 'misconfigured' };
  }

  const expectedKey = (configuredKeys as Record<string, unknown>)[input.slug];
  if (typeof expectedKey !== 'string' || expectedKey.length < 16) {
    return { authorized: false, reason: 'unauthorized' };
  }
  return timingSafeEqualText(input.incomingKey, expectedKey)
    ? { authorized: true }
    : { authorized: false, reason: 'unauthorized' };
}
