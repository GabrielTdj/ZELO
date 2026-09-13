import { safeHttpRequest } from './safe-http';

export const SANDBOX_CONFIRMATION = 'SANDBOX_ONLY_READONLY_V1';

export type SandboxProvider =
  | 'asaas'
  | 'mercadopago'
  | 'meta'
  | 'evolution'
  | 'google-calendar'
  | 'gemini';

type SandboxEnv = Record<string, string | undefined>;

type ProbeHttpResponse = {
  status: number;
  headers: Record<string, string | string[] | undefined>;
  body: Buffer;
  finalUrl: string;
};

export type SandboxRequest = (input: {
  url: string;
  method: 'GET';
  headers: Record<string, string>;
  timeoutMs: number;
  maxResponseBytes: number;
  maxRedirects: number;
}) => Promise<ProbeHttpResponse>;

type ResponseValidation = { valid: true; evidence: string } | { valid: false; reason: string };

export interface SandboxProbe {
  provider: Exclude<SandboxProvider, 'gemini'>;
  method: 'GET';
  url: string;
  headers: Record<string, string>;
  expectedHost: string;
  validateResponse: (payload: unknown) => ResponseValidation;
}

export type SandboxGateResult =
  | { ready: true; probe: SandboxProbe }
  | { ready: false; provider: SandboxProvider; reasons: string[] };

export type SandboxExecutionResult = {
  provider: SandboxProvider;
  status: 'passed' | 'failed';
  evidence?: string;
  httpStatus?: number;
  reason?: string;
};

function present(value: string | undefined): value is string {
  if (!value || !value.trim()) return false;
  const normalized = value.toLowerCase();
  return !normalized.includes('placeholder') && !normalized.includes('replace_with');
}

function isDigits(value: string | undefined): value is string {
  return Boolean(value && /^\d+$/.test(value));
}

function parseJson(body: Buffer): unknown {
  if (body.length === 0) throw new Error('empty-json-response');
  return JSON.parse(body.toString('utf8')) as unknown;
}

function objectValue(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function requireGlobalGate(provider: SandboxProvider, env: SandboxEnv): string[] {
  const reasons: string[] = [];
  if (env.ZELO_SANDBOX_CONFIRM !== SANDBOX_CONFIRMATION) {
    reasons.push(`ZELO_SANDBOX_CONFIRM must equal ${SANDBOX_CONFIRMATION}.`);
  }
  if (env.NODE_ENV === 'production' || env.VERCEL_ENV === 'production') {
    reasons.push('Sandbox probes are blocked when NODE_ENV or VERCEL_ENV is production.');
  }
  if (!provider) reasons.push('A provider must be selected explicitly.');
  return reasons;
}

function fixedProbe(
  provider: SandboxProbe['provider'],
  url: string,
  headers: Record<string, string>,
  validateResponse: SandboxProbe['validateResponse'],
): SandboxProbe {
  const parsed = new URL(url);
  if (parsed.protocol !== 'https:' || parsed.port || parsed.username || parsed.password) {
    throw new Error('Sandbox probe URL must use HTTPS on the default port without embedded credentials.');
  }
  return {
    provider,
    method: 'GET',
    url: parsed.toString(),
    headers,
    expectedHost: parsed.hostname.toLowerCase(),
    validateResponse,
  };
}

export function buildSandboxProbe(provider: SandboxProvider, env: SandboxEnv): SandboxGateResult {
  const reasons = requireGlobalGate(provider, env);

  if (provider === 'gemini') {
    reasons.push('Gemini has no isolated sandbox contract; live model API probes remain blocked.');
    return { ready: false, provider, reasons };
  }

  if (provider === 'asaas') {
    const key = env.ASAAS_SANDBOX_API_KEY;
    if (env.ASAAS_SANDBOX_ATTESTATION !== 'DEDICATED_ASAAS_SANDBOX') {
      reasons.push('ASAAS_SANDBOX_ATTESTATION must identify a dedicated Asaas Sandbox account.');
    }
    if (!present(key) || !key.startsWith('$aact_hmlg_')) {
      reasons.push('ASAAS_SANDBOX_API_KEY must use the documented $aact_hmlg_ sandbox prefix.');
    }
    if (reasons.length > 0 || !key) return { ready: false, provider, reasons };

    return {
      ready: true,
      probe: fixedProbe(
        provider,
        'https://api-sandbox.asaas.com/v3/finance/balance',
        {
          accept: 'application/json',
          'content-type': 'application/json',
          'user-agent': 'ZeloAI-Sandbox-Contract/1.0',
          access_token: key,
        },
        (payload) => {
          const record = objectValue(payload);
          return record && typeof record.balance === 'number' && Number.isFinite(record.balance)
            ? { valid: true, evidence: 'authenticated_readonly_balance_contract' }
            : { valid: false, reason: 'Asaas response did not match the documented account-balance contract.' };
        },
      ),
    };
  }

  if (provider === 'mercadopago') {
    const token = env.MERCADOPAGO_SANDBOX_ACCESS_TOKEN;
    const expectedUserId = env.MERCADOPAGO_SANDBOX_TEST_USER_ID;
    if (env.MERCADOPAGO_SANDBOX_ATTESTATION !== 'TEST_CREDENTIALS_PANEL_AND_TEST_SELLER') {
      reasons.push('Mercado Pago requires explicit attestation from the Test Credentials panel and a test seller.');
    }
    if (!present(token) || !token.startsWith('APP_USR-')) {
      reasons.push('MERCADOPAGO_SANDBOX_ACCESS_TOKEN must have the documented APP_USR- form.');
    }
    if (!isDigits(expectedUserId)) {
      reasons.push('MERCADOPAGO_SANDBOX_TEST_USER_ID must be the numeric test-seller ID.');
    }
    if (reasons.length > 0 || !token || !expectedUserId) return { ready: false, provider, reasons };

    return {
      ready: true,
      probe: fixedProbe(
        provider,
        'https://api.mercadolibre.com/users/me',
        { accept: 'application/json', authorization: `Bearer ${token}` },
        (payload) => {
          const record = objectValue(payload);
          return record && String(record.id) === expectedUserId
            ? { valid: true, evidence: 'attested_test_seller_identity_matched' }
            : { valid: false, reason: 'Authenticated seller ID did not match the attested test seller.' };
        },
      ),
    };
  }

  if (provider === 'meta') {
    const token = env.META_SANDBOX_ACCESS_TOKEN;
    const version = env.META_SANDBOX_GRAPH_VERSION;
    const wabaId = env.META_SANDBOX_WABA_ID;
    const phoneNumberId = env.META_SANDBOX_PHONE_NUMBER_ID;
    if (env.META_SANDBOX_ATTESTATION !== 'DEVELOPER_TEST_WABA') {
      reasons.push('META_SANDBOX_ATTESTATION must identify Developer test WABA assets.');
    }
    if (!present(token)) reasons.push('META_SANDBOX_ACCESS_TOKEN is required.');
    if (!version || !/^v\d{1,2}\.\d+$/.test(version)) {
      reasons.push('META_SANDBOX_GRAPH_VERSION must be explicit (for example vXX.0).');
    }
    if (!isDigits(wabaId)) reasons.push('META_SANDBOX_WABA_ID must be numeric.');
    if (!isDigits(phoneNumberId)) reasons.push('META_SANDBOX_PHONE_NUMBER_ID must be numeric.');
    if (reasons.length > 0 || !token || !version || !wabaId || !phoneNumberId) {
      return { ready: false, provider, reasons };
    }

    return {
      ready: true,
      probe: fixedProbe(
        provider,
        `https://graph.facebook.com/${version}/${wabaId}/phone_numbers?fields=id&limit=100`,
        { accept: 'application/json', authorization: `Bearer ${token}` },
        (payload) => {
          const record = objectValue(payload);
          const data = record?.data;
          const matched = Array.isArray(data) && data.some((entry) => objectValue(entry)?.id === phoneNumberId);
          return matched
            ? { valid: true, evidence: 'attested_test_phone_belongs_to_waba' }
            : { valid: false, reason: 'Configured test phone number was not returned for the attested WABA.' };
        },
      ),
    };
  }

  if (provider === 'evolution') {
    const rawUrl = env.EVOLUTION_SANDBOX_URL;
    const key = env.EVOLUTION_SANDBOX_API_KEY;
    const instance = env.EVOLUTION_SANDBOX_INSTANCE_NAME;
    const expectedHost = env.EVOLUTION_SANDBOX_EXPECTED_HOST?.toLowerCase();
    if (env.EVOLUTION_SANDBOX_ATTESTATION !== 'DEDICATED_TEST_INSTANCE') {
      reasons.push('EVOLUTION_SANDBOX_ATTESTATION must identify a dedicated test instance.');
    }
    if (!present(rawUrl)) reasons.push('EVOLUTION_SANDBOX_URL is required.');
    if (!present(key)) reasons.push('EVOLUTION_SANDBOX_API_KEY is required.');
    if (!instance || !/^[A-Za-z0-9._-]{1,80}$/.test(instance)) {
      reasons.push('EVOLUTION_SANDBOX_INSTANCE_NAME has an invalid format.');
    }
    if (!expectedHost || !/^[a-z0-9.-]+$/.test(expectedHost)) {
      reasons.push('EVOLUTION_SANDBOX_EXPECTED_HOST is required.');
    }

    let baseUrl: URL | null = null;
    if (rawUrl) {
      try {
        baseUrl = new URL(rawUrl);
        if (baseUrl.protocol !== 'https:' || baseUrl.port || baseUrl.username || baseUrl.password || baseUrl.search || baseUrl.hash) {
          reasons.push('Evolution sandbox URL must use HTTPS on port 443 without credentials, query or fragment.');
        }
        if (expectedHost && baseUrl.hostname.toLowerCase() !== expectedHost) {
          reasons.push('Evolution sandbox URL host does not match EVOLUTION_SANDBOX_EXPECTED_HOST.');
        }
      } catch {
        reasons.push('EVOLUTION_SANDBOX_URL is not a valid URL.');
      }
    }
    if (reasons.length > 0 || !baseUrl || !key || !instance) return { ready: false, provider, reasons };

    const probeUrl = new URL(`/instance/connectionState/${encodeURIComponent(instance)}`, baseUrl);
    return {
      ready: true,
      probe: fixedProbe(
        provider,
        probeUrl.toString(),
        { accept: 'application/json', apikey: key },
        (payload) => {
          const record = objectValue(payload);
          const instanceRecord = objectValue(record?.instance);
          return instanceRecord?.instanceName === instance
            ? { valid: true, evidence: 'dedicated_instance_identity_and_state_contract' }
            : { valid: false, reason: 'Evolution response did not match the dedicated test instance.' };
        },
      ),
    };
  }

  const token = env.GOOGLE_CALENDAR_SANDBOX_ACCESS_TOKEN;
  const calendarId = env.GOOGLE_CALENDAR_SANDBOX_CALENDAR_ID;
  if (env.GOOGLE_CALENDAR_SANDBOX_ATTESTATION !== 'DEDICATED_TEST_CALENDAR') {
    reasons.push('Google Calendar requires attestation for a dedicated test calendar.');
  }
  if (!present(token)) reasons.push('GOOGLE_CALENDAR_SANDBOX_ACCESS_TOKEN is required.');
  if (!present(calendarId) || calendarId.length > 254 || /\s/.test(calendarId)) {
    reasons.push('GOOGLE_CALENDAR_SANDBOX_CALENDAR_ID has an invalid format.');
  }
  if (reasons.length > 0 || !token || !calendarId) return { ready: false, provider, reasons };

  return {
    ready: true,
    probe: fixedProbe(
      provider,
      `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}`,
      { accept: 'application/json', authorization: `Bearer ${token}` },
      (payload) => {
        const record = objectValue(payload);
        return record?.id === calendarId
          ? { valid: true, evidence: 'dedicated_calendar_readonly_metadata_contract' }
          : { valid: false, reason: 'Calendar metadata did not match the dedicated test calendar.' };
      },
    ),
  };
}

export async function executeSandboxProbe(
  probe: SandboxProbe,
  request: SandboxRequest = safeHttpRequest,
): Promise<SandboxExecutionResult> {
  try {
    if (probe.method !== 'GET') {
      return { provider: probe.provider, status: 'failed', reason: 'Only read-only GET probes are allowed.' };
    }
    const target = new URL(probe.url);
    if (target.hostname.toLowerCase() !== probe.expectedHost) {
      return { provider: probe.provider, status: 'failed', reason: 'Probe host differs from its allowlisted host.' };
    }

    const response = await request({
      url: probe.url,
      method: 'GET',
      headers: probe.headers,
      timeoutMs: 5_000,
      maxResponseBytes: 128_000,
      maxRedirects: 0,
    });
    const finalHost = new URL(response.finalUrl).hostname.toLowerCase();
    if (finalHost !== probe.expectedHost) {
      return { provider: probe.provider, status: 'failed', reason: 'Provider redirected outside the allowlisted host.' };
    }
    if (response.status < 200 || response.status >= 300) {
      return {
        provider: probe.provider,
        status: 'failed',
        httpStatus: response.status,
        reason: 'Provider rejected the read-only sandbox probe.',
      };
    }

    const validation = probe.validateResponse(parseJson(response.body));
    return validation.valid
      ? { provider: probe.provider, status: 'passed', httpStatus: response.status, evidence: validation.evidence }
      : { provider: probe.provider, status: 'failed', httpStatus: response.status, reason: validation.reason };
  } catch {
    return { provider: probe.provider, status: 'failed', reason: 'Sandbox probe failed without exposing provider response or credentials.' };
  }
}
