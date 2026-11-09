'use strict';

/* eslint-disable @typescript-eslint/no-require-imports */

const path = require('node:path');

const REPOSITORY_ROOT = path.resolve(__dirname, '..');
const NETWORK_GUARD_PATH = path.join(__dirname, 'test-network-guard.cjs');
const ISOLATED_BUILD_MARKER = 'ZELO_ISOLATED_BUILD_MODE';

// Operating-system paths required by Node, Playwright and Chromium. Provider,
// database and application configuration is deliberately absent.
const SAFE_INHERITED_KEYS = Object.freeze([
  'ALLUSERSPROFILE',
  'APPDATA',
  'CI',
  'ComSpec',
  'CommonProgramFiles',
  'CommonProgramFiles(x86)',
  'CommonProgramW6432',
  'HOMEDRIVE',
  'HOMEPATH',
  'LOCALAPPDATA',
  'NUMBER_OF_PROCESSORS',
  'OS',
  'Path',
  'PATHEXT',
  'PLAYWRIGHT_BROWSERS_PATH',
  'PROCESSOR_ARCHITECTURE',
  'ProgramData',
  'ProgramFiles',
  'ProgramFiles(x86)',
  'ProgramW6432',
  'PUBLIC',
  'SystemDrive',
  'SystemRoot',
  'TEMP',
  'TMP',
  'TZ',
  'USERDOMAIN',
  'USERNAME',
  'USERPROFILE',
  'windir',
]);

const SAFE_PROCESS_OVERRIDE_KEYS = Object.freeze([
  'PORT',
  'ZELO_HARNESS_REPORT_PATH',
  'ZELO_NEXT_DIST_DIR',
  'ZELO_PLAYWRIGHT_NO_WEB_SERVER',
  'ZELO_PLAYWRIGHT_APP_DIR',
]);

// These are emitted by Next's dev CLI for its own forked server. They never enter
// the root isolated runner, and are copied only by the guarded child-process wrapper.
const NEXT_INTERNAL_CHILD_MARKERS = Object.freeze({
  NEXT_PRIVATE_WORKER: new Set(['1']),
  __NEXT_DEV_SERVER: new Set(['1']),
  TURBOPACK: new Set(['auto', '1']),
});

const SYNTHETIC_TEST_ENV = Object.freeze({
  NODE_ENV: 'test',
  ZELO_TEST_MODE: 'true',
  NEXT_PUBLIC_ZELO_TEST_MODE: 'true',
  NEXT_PUBLIC_ZELO_TEST_NETWORK_GUARD: '1',
  NEXT_PUBLIC_SUPABASE_URL: 'https://placeholder-supabase-url.supabase.co',
  NEXT_PUBLIC_SUPABASE_ANON_KEY: 'placeholder-anon-key',
  NEXT_PUBLIC_AUTH_SOCIAL_PROVIDERS: 'google,azure,apple',
  NEXT_FONT_GOOGLE_MOCKED_RESPONSES: path.join(REPOSITORY_ROOT, 'tests', 'fixtures', 'next-font-google-responses.cjs'),
  SUPABASE_SERVICE_ROLE_KEY: 'placeholder-service-role-key',
  CRON_SECRET: 'synthetic-cron-secret',
  EVOLUTION_WEBHOOK_SECRETS_JSON: '{"zelo-demo":"synthetic-evolution-secret","other-tenant":"synthetic-other-secret"}',
  GOOGLE_ADS_WEBHOOK_KEYS_JSON: '{"zelo-demo":"synthetic-google-ads-secret"}',
  META_APP_SECRET: 'synthetic-meta-app-secret',
  META_VERIFY_TOKEN: 'synthetic-meta-verify-token',
  MERCADOPAGO_WEBHOOK_SECRET: 'synthetic-mercadopago-webhook-secret',
  GEMINI_API_KEY: '',
  GOOGLE_GEN_AI_API_KEY: '',
  OPENROUTER_API_KEY: '',
  MERCADOPAGO_ACCESS_TOKEN: '',
  ASAAS_API_KEY: '',
  ASAAS_WEBHOOK_SECRET: '',
  EVOLUTION_API_URL: '',
  EVOLUTION_API_KEY: '',
  META_ACCESS_TOKEN: '',
  INSTAGRAM_ACCESS_TOKEN: '',
  INSTAGRAM_PAGE_ACCESS_TOKEN: '',
  GOOGLE_CLIENT_ID: '',
  GOOGLE_CLIENT_SECRET: '',
  GOOGLE_REFRESH_TOKEN: '',
  GOOGLE_CALENDAR_ID: '',
  GOOGLE_SERVICE_ACCOUNT_EMAIL: '',
  GOOGLE_PRIVATE_KEY: '',
  ADMIN_WHATSAPP_NUMBER: '',
  ENOTAS_API_KEY: '',
  NFEIO_API_KEY: '',
  REAL_DB: 'false',
  REAL_PAYMENTS: 'false',
  REAL_WHATSAPP: 'false',
});

function readCaseInsensitive(source, wantedKey) {
  const actualKey = Object.keys(source).find((key) => key.toLowerCase() === wantedKey.toLowerCase());
  return actualKey ? source[actualKey] : undefined;
}

function normalizeLoopbackPorts(ports) {
  return [...new Set(ports.map(Number))]
    .filter((port) => Number.isInteger(port) && port > 0 && port <= 65535)
    .sort((a, b) => a - b);
}

function createIsolatedTestEnvironment(options = {}) {
  const source = options.source || process.env;
  const result = {};

  for (const key of SAFE_INHERITED_KEYS) {
    const value = readCaseInsensitive(source, key);
    if (value !== undefined) result[key] = value;
  }

  Object.assign(result, SYNTHETIC_TEST_ENV);

  for (const key of SAFE_PROCESS_OVERRIDE_KEYS) {
    const value = readCaseInsensitive(source, key);
    if (value !== undefined) result[key] = value;
  }

  if (options.includeNextInternalMarkers === true) {
    for (const [key, allowedValues] of Object.entries(NEXT_INTERNAL_CHILD_MARKERS)) {
      const value = readCaseInsensitive(source, key);
      if (value !== undefined && allowedValues.has(value)) result[key] = value;
    }
  }

  const ports = normalizeLoopbackPorts(options.allowLoopbackPorts || []);
  result.ZELO_TEST_NETWORK_GUARD = '1';
  result.ZELO_TEST_NETWORK_ALLOWLIST = ports.map((port) => `127.0.0.1:${port}`).join(',');
  result.NODE_OPTIONS = `--max-old-space-size=4096 --require=${NETWORK_GUARD_PATH.replace(/\\/g, '/')}`;

  if (options.overrides) {
    for (const [key, value] of Object.entries(options.overrides)) {
      if (!SAFE_PROCESS_OVERRIDE_KEYS.includes(key)) {
        throw new Error(`Unsafe isolated-test environment override: ${key}`);
      }
      if (value === undefined) delete result[key];
      else result[key] = String(value);
    }
  }

  return result;
}

function createIsolatedBuildEnvironment(options = {}) {
  const result = createIsolatedTestEnvironment({
    source: options.source || process.env,
    includeNextInternalMarkers: options.includeNextInternalMarkers === true,
  });
  result.NODE_ENV = 'production';
  result.ZELO_TEST_MODE = 'false';
  result.NEXT_PUBLIC_ZELO_TEST_MODE = 'false';
  result.NEXT_PUBLIC_AUTH_SOCIAL_PROVIDERS = '';
  result[ISOLATED_BUILD_MARKER] = '1';
  result.NEXT_TELEMETRY_DISABLED = '1';
  return result;
}

function sanitizeCurrentProcessEnvironment(options = {}) {
  const isolated = createIsolatedTestEnvironment(options);
  for (const key of Object.keys(process.env)) delete process.env[key];
  Object.assign(process.env, isolated);
  return isolated;
}

module.exports = {
  ISOLATED_BUILD_MARKER,
  NETWORK_GUARD_PATH,
  REPOSITORY_ROOT,
  createIsolatedBuildEnvironment,
  createIsolatedTestEnvironment,
  sanitizeCurrentProcessEnvironment,
};
