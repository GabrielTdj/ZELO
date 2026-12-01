import { defineConfig, devices } from '@playwright/test';

// The helper is CommonJS so the same allowlist builder can bootstrap the
// JavaScript harness before TypeScript test modules are loaded.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { sanitizeCurrentProcessEnvironment, createIsolatedTestEnvironment } = require('./scripts/test-environment.cjs') as {
  sanitizeCurrentProcessEnvironment: (options?: { allowLoopbackPorts?: number[] }) => NodeJS.ProcessEnv;
  createIsolatedTestEnvironment: (options?: {
    allowLoopbackPorts?: number[];
    overrides?: Record<string, string | undefined>;
  }) => NodeJS.ProcessEnv;
};

const disableWebServer = process.env.ZELO_PLAYWRIGHT_NO_WEB_SERVER === '1';
// Only the isolated runner owns/creates this env-free application snapshot.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { validateAppDirectory } = require('./scripts/isolated-app-copy.cjs') as { validateAppDirectory: (candidate: string | undefined) => string };
const appDirectory = disableWebServer ? undefined : validateAppDirectory(process.env.ZELO_PLAYWRIGHT_APP_DIR);
const playwrightDistDir = process.env.ZELO_NEXT_DIST_DIR || `.next-playwright-${process.pid}`;
const allowedLoopbackPorts = disableWebServer ? [] : [3015];

// Delete inherited application/provider configuration before Playwright loads
// tests. Only OS paths plus synthetic values and explicit loopback ports remain.
sanitizeCurrentProcessEnvironment({ allowLoopbackPorts: allowedLoopbackPorts });

export default defineConfig({
  tsconfig: './tsconfig.playwright.json',
  testDir: './tests',
  testMatch: ['**/*.spec.ts', '**/*.test.ts'],
  timeout: 60000,
  expect: {
    timeout: 30000,
  },
  fullyParallel: false,
  workers: 1, // Sequential execution to maintain deterministic state in mock DB
  forbidOnly: !!process.env.CI,
  retries: 1,

  reporter: [
    ['html', { open: 'never' }],
    ['list']
  ],
  use: {
    baseURL: 'http://127.0.0.1:3015',
    extraHTTPHeaders: {
      'x-zelo-test-user-id': 'mock-user-123',
    },
    actionTimeout: 30000,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    viewport: { width: 1280, height: 800 },
    serviceWorkers: 'block',
    launchOptions: {
      args: [
        '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1',
        // Playwright appends <-loopback> after proxy.bypass. Reapply the same
        // exact rule afterwards so Chromium does not proxy the healthcheck port.
        '--proxy-bypass-list=<-loopback>;127.0.0.1:3015',
      ],
      // Browser-only: `use.proxy` is also inherited by APIRequestContext.
      // Keep the exact port bypass so browser traffic cannot reach other local ports.
      proxy: {
        server: 'http://127.0.0.1:9',
        bypass: '127.0.0.1:3015',
      },
    },
    contextOptions: {
      reducedMotion: 'reduce',
    },
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: disableWebServer ? undefined : {
    // Invoke the installed CLI directly. On Windows, the extra npx/cmd wrapper
    // can outlive Playwright and leave Next's start-server child on port 3015.
    command: 'node --max-old-space-size=4096 ./node_modules/next/dist/bin/next dev --webpack -H 127.0.0.1 -p 3015',
    cwd: appDirectory,
    url: 'http://127.0.0.1:3015/api/healthz',
    reuseExistingServer: false,
    timeout: 120000,
    env: createIsolatedTestEnvironment({
      allowLoopbackPorts: [3015],
      overrides: { ZELO_NEXT_DIST_DIR: playwrightDistDir },
    }),
  },
});
