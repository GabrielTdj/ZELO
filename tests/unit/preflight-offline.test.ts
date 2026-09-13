import { expect, test } from '@playwright/test';
import {
  inspectPreflightEnvironment,
  maskSecret,
  runPreflightChecks,
} from '../../scripts/preflight-check';

test.describe('offline preflight boundary', () => {
  test('never exposes a configured secret prefix, suffix or length', () => {
    const secret = 'super-sensitive-value-123456789';
    const masked = maskSecret(secret);
    expect(masked).toBe('(configurado; valor oculto)');
    expect(masked).not.toContain(secret.slice(0, 4));
    expect(masked).not.toContain(secret.slice(-4));
  });

  test('does not call network while inspecting configured values', async () => {
    const originalFetch = global.fetch;
    let calls = 0;
    global.fetch = (async () => {
      calls += 1;
      throw new Error('network must remain disabled');
    }) as typeof fetch;

    try {
      const result = await runPreflightChecks({
        GEMINI_API_KEY: 'configured-but-never-called',
        NEXT_PUBLIC_APP_URL: 'http://127.0.0.1:3005',
      });
      expect(calls).toBe(0);
      expect(result.results.find((item) => item.variable === 'GEMINI_API_KEY')?.message)
        .toContain('não foram testados');
    } finally {
      global.fetch = originalFetch;
    }
  });

  test('reports missing and placeholder values as unverified, not healthy', () => {
    const results = inspectPreflightEnvironment({
      GEMINI_API_KEY: 'placeholder-gemini-api-key',
    });
    const gemini = results.find((item) => item.variable === 'GEMINI_API_KEY');
    expect(gemini?.status).toBe('AVISO');
    expect(gemini?.maskedValue).toBe('(placeholder)');
  });

  test('fails malformed configured values without echoing them', () => {
    const malformed = 'file:///private/key';
    const results = inspectPreflightEnvironment({ NEXT_PUBLIC_APP_URL: malformed });
    const appUrl = results.find((item) => item.variable === 'NEXT_PUBLIC_APP_URL');
    expect(appUrl?.status).toBe('FALHA');
    expect(JSON.stringify(appUrl)).not.toContain(malformed);
  });
});
