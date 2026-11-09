import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import {
  SANDBOX_CONFIRMATION,
  buildSandboxProbe,
  executeSandboxProbe,
  type SandboxRequest,
} from '../../src/lib/provider-sandbox';

const globalGate = { ZELO_SANDBOX_CONFIRM: SANDBOX_CONFIRMATION };

function response(url: string, payload: unknown, status = 200) {
  return {
    status,
    headers: { 'content-type': 'application/json' },
    body: Buffer.from(JSON.stringify(payload)),
    finalUrl: url,
  };
}

test.describe('provider sandbox gate', () => {
  test('keeps the committed sandbox example non-executable', () => {
    const example = dotenv.parse(fs.readFileSync(path.resolve(process.cwd(), '.env.sandbox.example')));
    for (const provider of ['asaas', 'mercadopago', 'meta', 'evolution', 'google-calendar'] as const) {
      expect(buildSandboxProbe(provider, example).ready).toBe(false);
    }
  });

  test('blocks every probe without the global sandbox confirmation', () => {
    const result = buildSandboxProbe('asaas', {
      ASAAS_SANDBOX_ATTESTATION: 'DEDICATED_ASAAS_SANDBOX',
      ASAAS_SANDBOX_API_KEY: '$aact_hmlg_secret',
    });
    expect(result.ready).toBe(false);
    if (!result.ready) expect(result.reasons.join(' ')).toContain('ZELO_SANDBOX_CONFIRM');
  });

  test('blocks all probes in a production process', () => {
    const result = buildSandboxProbe('asaas', {
      ...globalGate,
      NODE_ENV: 'production',
      ASAAS_SANDBOX_ATTESTATION: 'DEDICATED_ASAAS_SANDBOX',
      ASAAS_SANDBOX_API_KEY: '$aact_hmlg_secret',
    });
    expect(result.ready).toBe(false);
    if (!result.ready) expect(result.reasons.join(' ')).toContain('production');
  });

  test('rejects an Asaas production-key form', () => {
    const result = buildSandboxProbe('asaas', {
      ...globalGate,
      ASAAS_SANDBOX_ATTESTATION: 'DEDICATED_ASAAS_SANDBOX',
      ASAAS_SANDBOX_API_KEY: '$aact_prod_secret',
    });
    expect(result.ready).toBe(false);
    if (!result.ready) expect(result.reasons.join(' ')).toContain('$aact_hmlg_');
  });

  test('builds a PII-minimized Asaas GET restricted to the dedicated sandbox host', async () => {
    const result = buildSandboxProbe('asaas', {
      ...globalGate,
      ASAAS_SANDBOX_ATTESTATION: 'DEDICATED_ASAAS_SANDBOX',
      ASAAS_SANDBOX_API_KEY: '$aact_hmlg_secret',
    });
    expect(result.ready).toBe(true);
    if (result.ready) {
      expect(result.probe.method).toBe('GET');
      expect(result.probe.expectedHost).toBe('api-sandbox.asaas.com');
      expect(new URL(result.probe.url).pathname).toBe('/v3/finance/balance');
      expect(result.probe.url).not.toContain('$aact_hmlg_secret');
      const executed = await executeSandboxProbe(
        result.probe,
        async (input) => response(input.url, { balance: 0 }),
      );
      expect(executed.status).toBe('passed');
      const wrongContract = await executeSandboxProbe(
        result.probe,
        async (input) => response(input.url, { data: [] }),
      );
      expect(wrongContract.status).toBe('failed');
    }
  });

  test('does not treat APP_USR form as proof of Mercado Pago test credentials', () => {
    const result = buildSandboxProbe('mercadopago', {
      ...globalGate,
      MERCADOPAGO_SANDBOX_ACCESS_TOKEN: 'APP_USR-secret',
      MERCADOPAGO_SANDBOX_TEST_USER_ID: '12345',
    });
    expect(result.ready).toBe(false);
    if (!result.ready) expect(result.reasons.join(' ')).toContain('Test Credentials');
  });

  test('matches the attested Mercado Pago test seller and redacts the result', async () => {
    const secret = 'APP_USR-secret-value';
    const gate = buildSandboxProbe('mercadopago', {
      ...globalGate,
      MERCADOPAGO_SANDBOX_ATTESTATION: 'TEST_CREDENTIALS_PANEL_AND_TEST_SELLER',
      MERCADOPAGO_SANDBOX_ACCESS_TOKEN: secret,
      MERCADOPAGO_SANDBOX_TEST_USER_ID: '12345',
    });
    expect(gate.ready).toBe(true);
    if (!gate.ready) return;

    const request: SandboxRequest = async (input) => {
      expect(input.method).toBe('GET');
      expect(input.maxRedirects).toBe(0);
      expect(input.headers.authorization).toBe(`Bearer ${secret}`);
      return response(input.url, { id: 12345 });
    };
    const result = await executeSandboxProbe(gate.probe, request);
    expect(result.status).toBe('passed');
    expect(JSON.stringify(result)).not.toContain(secret);
    expect(JSON.stringify(result)).not.toContain('12345');
  });

  test('rejects a Mercado Pago seller identity mismatch', async () => {
    const gate = buildSandboxProbe('mercadopago', {
      ...globalGate,
      MERCADOPAGO_SANDBOX_ATTESTATION: 'TEST_CREDENTIALS_PANEL_AND_TEST_SELLER',
      MERCADOPAGO_SANDBOX_ACCESS_TOKEN: 'APP_USR-secret',
      MERCADOPAGO_SANDBOX_TEST_USER_ID: '12345',
    });
    expect(gate.ready).toBe(true);
    if (!gate.ready) return;
    const result = await executeSandboxProbe(gate.probe, async (input) => response(input.url, { id: 99999 }));
    expect(result.status).toBe('failed');
    expect(result.reason).toContain('did not match');
  });

  test('requires explicit Meta version and matching test phone asset', async () => {
    const invalid = buildSandboxProbe('meta', {
      ...globalGate,
      META_SANDBOX_ATTESTATION: 'DEVELOPER_TEST_WABA',
      META_SANDBOX_ACCESS_TOKEN: 'meta-secret',
      META_SANDBOX_GRAPH_VERSION: 'latest',
      META_SANDBOX_WABA_ID: '1000',
      META_SANDBOX_PHONE_NUMBER_ID: '2000',
    });
    expect(invalid.ready).toBe(false);

    const gate = buildSandboxProbe('meta', {
      ...globalGate,
      META_SANDBOX_ATTESTATION: 'DEVELOPER_TEST_WABA',
      META_SANDBOX_ACCESS_TOKEN: 'meta-secret',
      META_SANDBOX_GRAPH_VERSION: 'v99.0',
      META_SANDBOX_WABA_ID: '1000',
      META_SANDBOX_PHONE_NUMBER_ID: '2000',
    });
    expect(gate.ready).toBe(true);
    if (!gate.ready) return;
    const result = await executeSandboxProbe(gate.probe, async (input) => response(input.url, { data: [{ id: '2000' }] }));
    expect(result.status).toBe('passed');
  });

  test('binds Evolution URL to the separately attested host and instance', async () => {
    const mismatch = buildSandboxProbe('evolution', {
      ...globalGate,
      EVOLUTION_SANDBOX_ATTESTATION: 'DEDICATED_TEST_INSTANCE',
      EVOLUTION_SANDBOX_URL: 'https://prod.example.com',
      EVOLUTION_SANDBOX_EXPECTED_HOST: 'sandbox.example.com',
      EVOLUTION_SANDBOX_API_KEY: 'evolution-secret',
      EVOLUTION_SANDBOX_INSTANCE_NAME: 'zelo-test',
    });
    expect(mismatch.ready).toBe(false);

    const gate = buildSandboxProbe('evolution', {
      ...globalGate,
      EVOLUTION_SANDBOX_ATTESTATION: 'DEDICATED_TEST_INSTANCE',
      EVOLUTION_SANDBOX_URL: 'https://sandbox.example.com',
      EVOLUTION_SANDBOX_EXPECTED_HOST: 'sandbox.example.com',
      EVOLUTION_SANDBOX_API_KEY: 'evolution-secret',
      EVOLUTION_SANDBOX_INSTANCE_NAME: 'zelo-test',
    });
    expect(gate.ready).toBe(true);
    if (!gate.ready) return;
    const result = await executeSandboxProbe(gate.probe, async (input) => response(input.url, {
      instance: { instanceName: 'zelo-test', state: 'close' },
    }));
    expect(result.status).toBe('passed');
  });

  test('accepts only metadata for the attested dedicated Google calendar', async () => {
    const gate = buildSandboxProbe('google-calendar', {
      ...globalGate,
      GOOGLE_CALENDAR_SANDBOX_ATTESTATION: 'DEDICATED_TEST_CALENDAR',
      GOOGLE_CALENDAR_SANDBOX_ACCESS_TOKEN: 'short-lived-readonly-token',
      GOOGLE_CALENDAR_SANDBOX_CALENDAR_ID: 'test-calendar@example.test',
    });
    expect(gate.ready).toBe(true);
    if (!gate.ready) return;
    const result = await executeSandboxProbe(gate.probe, async (input) => response(input.url, {
      id: 'test-calendar@example.test',
    }));
    expect(result.status).toBe('passed');
  });

  test('blocks Gemini because models.list is a live API, not a sandbox', () => {
    const result = buildSandboxProbe('gemini', globalGate);
    expect(result.ready).toBe(false);
    if (!result.ready) expect(result.reasons.join(' ')).toContain('no isolated sandbox');
  });

  test('rejects redirects and invalid responses through the execution boundary', async () => {
    const gate = buildSandboxProbe('asaas', {
      ...globalGate,
      ASAAS_SANDBOX_ATTESTATION: 'DEDICATED_ASAAS_SANDBOX',
      ASAAS_SANDBOX_API_KEY: '$aact_hmlg_secret',
    });
    expect(gate.ready).toBe(true);
    if (!gate.ready) return;

    const redirected = await executeSandboxProbe(gate.probe, async (input) => ({
      ...response(input.url, { data: [] }),
      finalUrl: 'https://api.asaas.com/v3/customers',
    }));
    expect(redirected.status).toBe('failed');
    expect(redirected.reason).toContain('redirected');

    const invalidJson = await executeSandboxProbe(gate.probe, async (input) => ({
      ...response(input.url, {}),
      body: Buffer.from('not-json'),
    }));
    expect(invalidJson.status).toBe('failed');
  });
});
