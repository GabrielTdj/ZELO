import crypto from 'crypto';

const PAYMENT_ID_PATTERN = /^\d{1,32}$/;
const CURRENCY_PATTERN = /^[A-Z]{3}$/;
const CHECKOUT_REFERENCE_PATTERN = /^zelo:([0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/i;
const MAX_PROVIDER_RESPONSE_BYTES = 1_000_000;

export interface MercadoPagoSignatureInput {
  xSignature: string | null;
  xRequestId: string | null;
  dataId: string | null;
  secret: string | undefined;
  nowMs?: number;
  toleranceMs?: number;
}

export type MercadoPagoSignatureResult =
  | { valid: true; timestampMs: number }
  | { valid: false; reason: 'missing_configuration' | 'missing_component' | 'invalid_timestamp' | 'stale' | 'mismatch' };

function safeHexEqual(actual: string, expected: string): boolean {
  if (!/^[0-9a-f]{64}$/i.test(actual) || !/^[0-9a-f]{64}$/i.test(expected)) return false;
  const actualBuffer = Buffer.from(actual, 'hex');
  const expectedBuffer = Buffer.from(expected, 'hex');
  return actualBuffer.length === expectedBuffer.length && crypto.timingSafeEqual(actualBuffer, expectedBuffer);
}

/** Implements Mercado Pago's documented HMAC manifest and adds a bounded replay window. */
export function validateMercadoPagoSignature(input: MercadoPagoSignatureInput): MercadoPagoSignatureResult {
  if (!input.secret) return { valid: false, reason: 'missing_configuration' };
  if (!input.xSignature || !input.xRequestId || !input.dataId) return { valid: false, reason: 'missing_component' };

  const parts = new Map<string, string>();
  for (const rawPart of input.xSignature.split(',')) {
    const separator = rawPart.indexOf('=');
    if (separator <= 0) continue;
    parts.set(rawPart.slice(0, separator).trim(), rawPart.slice(separator + 1).trim());
  }
  const ts = parts.get('ts');
  const signature = parts.get('v1');
  if (!ts || !signature || !/^\d{10,13}$/.test(ts)) return { valid: false, reason: 'invalid_timestamp' };

  const timestampNumber = Number(ts);
  const timestampMs = timestampNumber < 10_000_000_000 ? timestampNumber * 1000 : timestampNumber;
  if (!Number.isSafeInteger(timestampMs)) return { valid: false, reason: 'invalid_timestamp' };

  const nowMs = input.nowMs ?? Date.now();
  const toleranceMs = input.toleranceMs ?? 5 * 60_000;
  if (Math.abs(nowMs - timestampMs) > toleranceMs) return { valid: false, reason: 'stale' };

  const normalizedDataId = /[a-z]/i.test(input.dataId) ? input.dataId.toLowerCase() : input.dataId;
  const manifest = `id:${normalizedDataId};request-id:${input.xRequestId};ts:${ts};`;
  const expected = crypto.createHmac('sha256', input.secret).update(manifest).digest('hex');
  return safeHexEqual(signature, expected)
    ? { valid: true, timestampMs }
    : { valid: false, reason: 'mismatch' };
}

export interface MercadoPagoPayment {
  id: string;
  status: 'approved' | 'rejected' | 'cancelled' | 'pending' | 'in_process' | 'refunded' | 'charged_back';
  statusDetail?: string;
  transactionAmount: number;
  currencyId: string;
  externalReference: string;
  payer: {
    email?: string;
    name?: string;
    taxId?: string;
    phone?: string;
  };
}

export async function fetchMercadoPagoPayment(
  paymentId: string,
  accessToken: string | undefined,
  fetchImpl: typeof fetch = fetch,
): Promise<MercadoPagoPayment> {
  if (!PAYMENT_ID_PATTERN.test(paymentId)) throw new Error('Invalid Mercado Pago payment ID.');
  if (!accessToken || accessToken.startsWith('placeholder-')) throw new Error('Mercado Pago access token is not configured.');

  const response = await fetchImpl(`https://api.mercadopago.com/v1/payments/${paymentId}`, {
    method: 'GET',
    headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/json' },
    redirect: 'error',
    signal: AbortSignal.timeout(8_000),
  });
  if (!response.ok) throw new Error(`Mercado Pago reconciliation failed with status ${response.status}.`);
  const declaredLength = Number(response.headers.get('content-length') || 0);
  if (declaredLength > MAX_PROVIDER_RESPONSE_BYTES) throw new Error('Mercado Pago response exceeded size limit.');
  const text = await response.text();
  if (Buffer.byteLength(text, 'utf8') > MAX_PROVIDER_RESPONSE_BYTES) throw new Error('Mercado Pago response exceeded size limit.');

  let raw: Record<string, unknown>;
  try {
    raw = JSON.parse(text) as Record<string, unknown>;
  } catch {
    throw new Error('Mercado Pago returned invalid JSON.');
  }

  const id = String(raw.id ?? '');
  const status = String(raw.status ?? '');
  const transactionAmount = Number(raw.transaction_amount);
  const currencyId = String(raw.currency_id ?? '').toUpperCase();
  const externalReference = String(raw.external_reference ?? '');
  const allowedStatuses = new Set(['approved', 'rejected', 'cancelled', 'pending', 'in_process', 'refunded', 'charged_back']);
  if (id !== paymentId || !allowedStatuses.has(status) || !Number.isFinite(transactionAmount) || transactionAmount <= 0) {
    throw new Error('Mercado Pago payment response failed semantic validation.');
  }
  if (!CURRENCY_PATTERN.test(currencyId) || externalReference.length < 1 || externalReference.length > 128) {
    throw new Error('Mercado Pago payment reference or currency is invalid.');
  }

  const payer = raw.payer && typeof raw.payer === 'object' ? raw.payer as Record<string, unknown> : {};
  const identification = payer.identification && typeof payer.identification === 'object'
    ? payer.identification as Record<string, unknown>
    : {};
  const phoneObject = payer.phone && typeof payer.phone === 'object' ? payer.phone as Record<string, unknown> : {};
  return {
    id,
    status: status as MercadoPagoPayment['status'],
    statusDetail: typeof raw.status_detail === 'string' ? raw.status_detail : undefined,
    transactionAmount,
    currencyId,
    externalReference,
    payer: {
      email: typeof payer.email === 'string' ? payer.email : undefined,
      name: typeof payer.first_name === 'string'
        ? `${payer.first_name}${typeof payer.last_name === 'string' ? ` ${payer.last_name}` : ''}`.trim()
        : undefined,
      taxId: typeof identification.number === 'string' ? identification.number : undefined,
      phone: typeof phoneObject.number === 'string' ? phoneObject.number : undefined,
    },
  };
}

export function parseCheckoutIntentReference(reference: string): string | null {
  return reference.match(CHECKOUT_REFERENCE_PATTERN)?.[1] ?? null;
}

export function buildPaymentEventKey(payment: MercadoPagoPayment): string {
  return `payment:${payment.id}:${payment.status}`;
}

export interface MercadoPagoEventClaimRecord {
  id: string;
  status: string;
}

export type MercadoPagoEventClaim =
  | { claimed: true; record: MercadoPagoEventClaimRecord }
  | { claimed: false; record: MercadoPagoEventClaimRecord; disposition: 'duplicate' | 'manual_review' };

/**
 * Shared claim algorithm used by the route. The database UNIQUE(provider,event_key)
 * remains the concurrency boundary; the second lookup handles a raced insert.
 */
export async function claimMercadoPagoEvent(dependencies: {
  find: () => Promise<MercadoPagoEventClaimRecord | null>;
  create: () => Promise<MercadoPagoEventClaimRecord>;
}): Promise<MercadoPagoEventClaim> {
  const existing = await dependencies.find();
  if (existing) {
    return {
      claimed: false,
      record: existing,
      disposition: existing.status === 'completed' ? 'duplicate' : 'manual_review',
    };
  }

  try {
    return { claimed: true, record: await dependencies.create() };
  } catch (error) {
    const raced = await dependencies.find();
    if (raced) {
      return {
        claimed: false,
        record: raced,
        disposition: raced.status === 'completed' ? 'duplicate' : 'manual_review',
      };
    }
    throw error;
  }
}
