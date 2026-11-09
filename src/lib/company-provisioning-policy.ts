export const COMPANY_TERMS_VERSION = 'terms-2026-07-26-v1';
export const COMPANY_PRIVACY_VERSION = 'privacy-2026-07-26-v1';

export interface CompanyProvisioningInput {
  requestId: string;
  name: string;
  slug: string;
  acceptTerms: true;
  termsVersion: typeof COMPANY_TERMS_VERSION;
  privacyVersion: typeof COMPANY_PRIVACY_VERSION;
}

export function parseCompanyProvisioningInput(value: unknown): CompanyProvisioningInput | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const input = value as Record<string, unknown>;
  const keys = ['requestId', 'name', 'slug', 'acceptTerms', 'termsVersion', 'privacyVersion'];
  if (Object.keys(input).length !== keys.length || Object.keys(input).some(key => !keys.includes(key))) return null;
  if (typeof input.requestId !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(input.requestId)) return null;
  if (typeof input.name !== 'string' || input.name !== input.name.trim() || [...input.name].length < 2 || [...input.name].length > 120 || [...input.name].some(character => { const code = character.codePointAt(0)!; return code < 32 || (code >= 127 && code <= 159); })) return null;
  if (typeof input.slug !== 'string' || input.slug.length < 3 || input.slug.length > 63 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(input.slug)) return null;
  if (input.acceptTerms !== true || input.termsVersion !== COMPANY_TERMS_VERSION || input.privacyVersion !== COMPANY_PRIVACY_VERSION) return null;
  return { requestId: input.requestId.toLowerCase(), name: input.name, slug: input.slug, acceptTerms: true, termsVersion: COMPANY_TERMS_VERSION, privacyVersion: COMPANY_PRIVACY_VERSION };
}
