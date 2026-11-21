import { expect, request as playwrightRequest, test, type APIRequestContext, type BrowserContext } from '@playwright/test';
import { spawnSync } from 'node:child_process';
import http from 'node:http';
import net from 'node:net';
import { Worker } from 'node:worker_threads';
import { authorizeTenant } from '../../src/lib/security';
import {
  hasRealSupabaseAdminConfig,
  hasRealSupabasePublicConfig,
  isExplicitTestMode,
  isPilotMode,
  resolveDataRuntimeMode,
  resolveTestRuntimeBoundary,
} from '../../src/lib/runtime-mode';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { createIsolatedBuildEnvironment, createIsolatedTestEnvironment } = require('../../scripts/test-environment.cjs') as {
  createIsolatedBuildEnvironment: (options: {
    source?: Record<string, string | undefined>;
    includeNextInternalMarkers?: boolean;
  }) => NodeJS.ProcessEnv;
  createIsolatedTestEnvironment: (options?: {
    source?: Record<string, string | undefined>;
    allowLoopbackPorts?: number[];
    includeNextInternalMarkers?: boolean;
  }) => NodeJS.ProcessEnv;
};

// The module is preloaded before Playwright imports this test.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { allowLoopbackPort } = require('../../scripts/test-network-guard.cjs') as {
  allowLoopbackPort: (port: number) => void;
};

async function closeServer(server: http.Server) {
  if (!server.listening) return;
  await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
}

test.describe('runtime and tenant boundaries', () => {
  test('missing configuration is misconfigured, never implicit test mode', () => {
    expect(resolveDataRuntimeMode({ NODE_ENV: 'development' })).toBe('misconfigured');
    expect(resolveDataRuntimeMode({ NODE_ENV: 'preview', REAL_DB: 'false' })).toBe('misconfigured');
  });

  test('test mode requires an explicit flag and is disabled in production', () => {
    const isolated = { NODE_ENV: 'test', ZELO_TEST_MODE: 'true', ZELO_TEST_NETWORK_GUARD: '1' };
    expect(isExplicitTestMode(isolated)).toBe(true);
    expect(resolveTestRuntimeBoundary({ NODE_ENV: 'test', ZELO_TEST_MODE: 'true' })).toBe('unsafe');
    expect(resolveDataRuntimeMode({ NODE_ENV: 'production', ZELO_TEST_MODE: 'true', ZELO_TEST_NETWORK_GUARD: '1' })).toBe('misconfigured');
    expect(resolveDataRuntimeMode({ NODE_ENV: 'production', NEXT_PUBLIC_ZELO_TEST_MODE: 'true' })).toBe('misconfigured');
  });

  test('pilot mode lifts boundary selectively for evolution and evaluates real supabase config', () => {
    expect(isPilotMode({ ZELO_PILOT_MODE: 'true' })).toBe(true);
    expect(isPilotMode({ NEXT_PUBLIC_ZELO_PILOT_MODE: 'true' })).toBe(true);
    expect(isPilotMode({ ZELO_PILOT_MODE: 'false' })).toBe(false);
    expect(isPilotMode({})).toBe(false);

    const pilotIsolatedEnv = {
      NODE_ENV: 'test',
      ZELO_PILOT_MODE: 'true',
      ZELO_TEST_MODE: 'true',
      ZELO_TEST_NETWORK_GUARD: '1',
    };

    // Evolution provider boundary is relaxed in pilot mode
    expect(resolveTestRuntimeBoundary(pilotIsolatedEnv, 'evolution')).toBe('not-requested');
    expect(resolveTestRuntimeBoundary(pilotIsolatedEnv, { provider: 'evolution' })).toBe('not-requested');

    // Other providers remain network-isolated
    expect(resolveTestRuntimeBoundary(pilotIsolatedEnv, 'fiscal')).toBe('isolated');
    expect(resolveTestRuntimeBoundary(pilotIsolatedEnv)).toBe('isolated');

    // DataRuntimeMode evaluates to 'pilot' when Supabase is configured
    const realSupabase = {
      ZELO_PILOT_MODE: 'true',
      NEXT_PUBLIC_SUPABASE_URL: 'https://example-pilot-project.supabase.co',
      NEXT_PUBLIC_SUPABASE_ANON_KEY: 'example-pilot-anon-key',
    };
    expect(resolveDataRuntimeMode(realSupabase)).toBe('pilot');

    const misconfiguredSupabase = {
      ZELO_PILOT_MODE: 'true',
      NEXT_PUBLIC_SUPABASE_URL: 'https://placeholder-url.supabase.co',
      NEXT_PUBLIC_SUPABASE_ANON_KEY: 'placeholder-anon-key',
    };
    expect(resolveDataRuntimeMode(misconfiguredSupabase)).toBe('misconfigured');
  });

  test('valid Next internal markers reach only the guarded fork without inheriting external configuration', () => {
    const childEnvironment = createIsolatedTestEnvironment({
      source: {
        NEXT_PRIVATE_WORKER: '1',
        __NEXT_DEV_SERVER: '1',
        TURBOPACK: 'auto',
        ZELO_NEXT_DIST_DIR: '.next-playwright-contract',
        REAL_DB: 'true',
        REAL_PAYMENTS: 'true',
        GEMINI_API_KEY: 'external-secret-must-not-propagate',
      },
      allowLoopbackPorts: [3015],
      includeNextInternalMarkers: true,
    });

    expect(childEnvironment.NEXT_PRIVATE_WORKER).toBe('1');
    expect(childEnvironment.__NEXT_DEV_SERVER).toBe('1');
    expect(childEnvironment.TURBOPACK).toBe('auto');
    expect(childEnvironment.ZELO_NEXT_DIST_DIR).toBe('.next-playwright-contract');
    expect(childEnvironment.ZELO_TEST_NETWORK_ALLOWLIST).toBe('127.0.0.1:3015');
    expect(childEnvironment.REAL_DB).toBe('false');
    expect(childEnvironment.REAL_PAYMENTS).toBe('false');
    expect(childEnvironment.NEXT_PUBLIC_AUTH_SOCIAL_PROVIDERS).toBe('google,azure,apple');
    expect(childEnvironment).not.toHaveProperty('GEMINI_API_KEY', 'external-secret-must-not-propagate');
  });

  test('absent or invalid Next markers do not enable child development mode', () => {
    const absent = createIsolatedTestEnvironment({ source: {}, includeNextInternalMarkers: true });
    const invalid = createIsolatedTestEnvironment({
      source: { NEXT_PRIVATE_WORKER: 'true', __NEXT_DEV_SERVER: 'true', TURBOPACK: 'enabled' },
      includeNextInternalMarkers: true,
    });
    const root = createIsolatedTestEnvironment({
      source: { NEXT_PRIVATE_WORKER: '1', __NEXT_DEV_SERVER: '1', TURBOPACK: '1' },
    });

    for (const environment of [absent, invalid, root]) {
      expect(environment).not.toHaveProperty('NEXT_PRIVATE_WORKER');
      expect(environment).not.toHaveProperty('__NEXT_DEV_SERVER');
      expect(environment).not.toHaveProperty('TURBOPACK');
    }
  });

  test('isolated build environment is production-mode, offline and never mock-enabled', () => {
    const buildEnvironment = createIsolatedBuildEnvironment({
      source: {
        REAL_DB: 'true',
        GEMINI_API_KEY: 'external-secret-must-not-propagate',
      },
    });

    expect(buildEnvironment.NODE_ENV).toBe('production');
    expect(buildEnvironment.ZELO_TEST_MODE).toBe('false');
    expect(buildEnvironment.NEXT_PUBLIC_ZELO_TEST_MODE).toBe('false');
    expect(buildEnvironment.NEXT_PUBLIC_AUTH_SOCIAL_PROVIDERS).toBe('');
    expect(buildEnvironment.ZELO_ISOLATED_BUILD_MODE).toBe('1');
    expect(buildEnvironment.ZELO_TEST_NETWORK_GUARD).toBe('1');
    expect(buildEnvironment.REAL_DB).toBe('false');
    expect(buildEnvironment).not.toHaveProperty('GEMINI_API_KEY', 'external-secret-must-not-propagate');
    expect(isExplicitTestMode(buildEnvironment)).toBe(false);
    expect(resolveDataRuntimeMode(buildEnvironment)).toBe('misconfigured');
  });

  test('guarded child preserves isolated production build mode without external configuration', () => {
    const buildEnvironment = createIsolatedBuildEnvironment({
      source: { GEMINI_API_KEY: 'external-secret-must-not-propagate' },
    });
    const child = spawnSync(
      process.execPath,
      ['-e', "process.stdout.write(JSON.stringify({ nodeEnv: process.env.NODE_ENV, testMode: process.env.ZELO_TEST_MODE, buildMode: process.env.ZELO_ISOLATED_BUILD_MODE, secret: process.env.GEMINI_API_KEY }))"],
      { encoding: 'utf8', env: buildEnvironment, windowsHide: true },
    );

    expect(child.status).toBe(0);
    expect(JSON.parse(child.stdout)).toEqual({
      nodeEnv: 'production',
      testMode: 'false',
      buildMode: '1',
      secret: '',
    });
  });

  test('node transports block external destinations before connect and allow one explicit loopback port', async () => {
    expect(() => http.get('http://203.0.113.10/provider')).toThrow(/ZELO_TEST_NETWORK_BLOCKED/);
    expect(() => net.connect({ host: '203.0.113.10', port: 443 })).toThrow(/ZELO_TEST_NETWORK_BLOCKED/);
    await expect(Promise.resolve().then(() => fetch('https://provider.example.invalid'))).rejects.toMatchObject({
      code: 'ZELO_TEST_NETWORK_BLOCKED',
    });

    const server = http.createServer((_request, response) => response.end('loopback-ok'));
    await new Promise<void>((resolve, reject) => {
      server.once('error', reject);
      server.listen(0, '127.0.0.1', resolve);
    });
    try {
      const address = server.address();
      expect(address && typeof address === 'object').toBeTruthy();
      const port = typeof address === 'object' && address ? address.port : 0;
      allowLoopbackPort(port);
      const response = await fetch(`http://127.0.0.1:${port}/allowed`);
      expect(await response.text()).toBe('loopback-ok');
    } finally {
      await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    }
  });

  test('child processes and workers inherit the same network block', async () => {
    const child = spawnSync(process.execPath, ['-e', "require('node:https').get('https://provider.example.invalid')"], {
      encoding: 'utf8',
      windowsHide: true,
    });
    expect(child.status).not.toBe(0);
    expect(`${child.stdout}${child.stderr}`).toContain('ZELO_TEST_NETWORK_BLOCKED');

    const workerCode = `
      const { parentPort } = require('node:worker_threads');
      try {
        require('node:net').connect({ host: '203.0.113.10', port: 443 });
        parentPort.postMessage('escaped');
      } catch (error) {
        parentPort.postMessage(error && error.code);
      }
    `;
    const workerResult = await new Promise<string>((resolve, reject) => {
      const worker = new Worker(workerCode, { eval: true });
      worker.once('message', resolve);
      worker.once('error', reject);
    });
    expect(workerResult).toBe('ZELO_TEST_NETWORK_BLOCKED');
  });

  test('browser traffic uses an exact loopback bypass and cannot contact an external address', async ({ browser }) => {
    const server = http.createServer((_request, response) => response.end('<title>isolated-local</title>'));
    await new Promise<void>((resolve, reject) => {
      server.once('error', reject);
      server.listen(0, '127.0.0.1', resolve);
    });
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;
    allowLoopbackPort(port);
    const context = await browser.newContext({
      proxy: { server: 'http://127.0.0.1:9', bypass: `127.0.0.1:${port}` },
      serviceWorkers: 'block',
    });
    try {
      const page = await context.newPage();
      await page.goto(`http://127.0.0.1:${port}/allowed`);
      await expect(page).toHaveTitle('isolated-local');
      await expect(page.goto('http://203.0.113.10/provider', { timeout: 3_000 })).rejects.toThrow();
    } finally {
      await context.close();
      await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    }
  });

  test('shared browser proxy never reaches API contexts or anonymous identities', async ({ request, browser }) => {
    const observed: Array<{ pathname: string; identity?: string; cookie?: string }> = [];
    let blockedHits = 0;
    const blockedServer = http.createServer((_request, response) => {
      blockedHits += 1;
      response.end('must-not-reach');
    });
    const primaryServer = http.createServer((incoming, response) => {
      observed.push({
        pathname: new URL(incoming.url || '/', 'http://127.0.0.1').pathname,
        identity: incoming.headers['x-zelo-test-user-id'] as string | undefined,
        cookie: incoming.headers.cookie,
      });
      if (incoming.url === '/redirect') {
        response.writeHead(302, { Location: `http://127.0.0.1:${blockedPort}/must-not-reach` });
        response.end();
        return;
      }
      response.setHeader('content-type', 'text/html');
      response.end('<title>isolated-local</title>');
    });
    let blockedPort = 0;
    let tenantB: APIRequestContext | undefined;
    let anonymous: APIRequestContext | undefined;
    let blockedContext: APIRequestContext | undefined;
    let browserContext: BrowserContext | undefined;
    try {
      await new Promise<void>((resolve, reject) => {
        blockedServer.once('error', reject);
        blockedServer.listen(0, '127.0.0.1', resolve);
      });
      const blockedAddress = blockedServer.address();
      expect(blockedAddress && typeof blockedAddress === 'object').toBeTruthy();
      blockedPort = typeof blockedAddress === 'object' && blockedAddress ? blockedAddress.port : 0;

      await new Promise<void>((resolve, reject) => {
        primaryServer.once('error', reject);
        primaryServer.listen(3015, '127.0.0.1', resolve);
      });
      allowLoopbackPort(3015);

      await request.get('/owner');
      tenantB = await playwrightRequest.newContext({
        baseURL: 'http://127.0.0.1:3015',
        extraHTTPHeaders: { 'x-zelo-test-user-id': 'mock-user-tenant-b' },
      });
      await tenantB.get('/tenant-b');
      anonymous = await playwrightRequest.newContext({
        baseURL: 'http://127.0.0.1:3015',
        extraHTTPHeaders: {},
        storageState: { cookies: [], origins: [] },
      });
      await anonymous.get('/anonymous');

      const byPath = new Map(observed.map((entry) => [entry.pathname, entry]));
      expect(byPath.get('/owner')?.identity).toBe('mock-user-123');
      expect(byPath.get('/tenant-b')?.identity).toBe('mock-user-tenant-b');
      expect(byPath.get('/anonymous')?.identity).toBeUndefined();
      expect(byPath.get('/anonymous')?.cookie).toBeUndefined();

      blockedContext = await playwrightRequest.newContext({ baseURL: `http://127.0.0.1:${blockedPort}` });
      await expect(blockedContext.get('/must-not-reach')).rejects.toThrow('ZELO_TEST_NETWORK_BLOCKED');
      await expect(request.get('/redirect')).rejects.toThrow('ZELO_TEST_NETWORK_BLOCKED');
      expect(blockedHits).toBe(0);

      browserContext = await browser.newContext();
      const page = await browserContext.newPage();
      await page.goto('http://127.0.0.1:3015/browser');
      await expect(page).toHaveTitle('isolated-local');
      await expect(page.goto(`http://127.0.0.1:${blockedPort}/must-not-reach`, { timeout: 3_000 })).rejects.toThrow();
      expect(blockedHits).toBe(0);
    } finally {
      await browserContext?.close();
      await blockedContext?.dispose();
      await anonymous?.dispose();
      await tenantB?.dispose();
      await closeServer(primaryServer);
      await closeServer(blockedServer);
    }
  });

  test('placeholder Supabase values cannot qualify as real configuration', () => {
    const placeholders = {
      NEXT_PUBLIC_SUPABASE_URL: 'https://placeholder-supabase-url.supabase.co',
      NEXT_PUBLIC_SUPABASE_ANON_KEY: 'placeholder-anon-key',
      SUPABASE_SERVICE_ROLE_KEY: 'placeholder-service-role-key',
    };
    expect(hasRealSupabasePublicConfig(placeholders)).toBe(false);
    expect(hasRealSupabaseAdminConfig(placeholders)).toBe(false);
  });

  test('real public and admin capabilities are evaluated separately', () => {
    const publicOnly = {
      NEXT_PUBLIC_SUPABASE_URL: 'https://tenant-ref.supabase.co',
      NEXT_PUBLIC_SUPABASE_ANON_KEY: 'anon-real-looking',
    };
    expect(hasRealSupabasePublicConfig(publicOnly)).toBe(true);
    expect(hasRealSupabaseAdminConfig(publicOnly)).toBe(false);
    expect(hasRealSupabaseAdminConfig({ ...publicOnly, SUPABASE_SECRET_KEY: 'server-secret' })).toBe(true);
  });

  test('tenant authorization rejects anonymous, unbound, and cross-tenant identities', () => {
    expect(authorizeTenant(null, 'tenant-a')).toEqual({ authorized: false, reason: 'missing_profile_tenant' });
    expect(authorizeTenant({ id: 'u0', role: 'admin', client_id: null }, 'tenant-a')).toEqual({
      authorized: false,
      reason: 'missing_profile_tenant',
    });
    expect(authorizeTenant({ id: 'u1', role: 'admin', client_id: 'tenant-a' }, 'tenant-b')).toEqual({
      authorized: false,
      reason: 'tenant_mismatch',
    });
    expect(authorizeTenant({ id: 'u1', role: 'admin', client_id: 'tenant-a' }, 'tenant-a')).toEqual({
      authorized: true,
      clientId: 'tenant-a',
    });
  });
});
