import { defineConfig, devices } from '@playwright/test';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '.env.local') });

// Enforce mock environment for deterministic E2E testing unless REAL_DB is explicitly set
if (!process.env.REAL_DB) {
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://placeholder-supabase-url.supabase.co';
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'placeholder-anon-key';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'placeholder-service-role-key';
}

if (!process.env.CRON_SECRET) {
  process.env.CRON_SECRET = 'zelo_cron_secret_test';
}

export default defineConfig({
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
    baseURL: 'http://127.0.0.1:3005',
    actionTimeout: 30000,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    viewport: { width: 1280, height: 800 },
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
  webServer: {
    command: 'npx next dev -H 127.0.0.1 -p 3005',
    url: 'http://127.0.0.1:3005',
    reuseExistingServer: true,
    timeout: 120000,
    env: {
      ...process.env,
      NODE_OPTIONS: '--max-old-space-size=4096',
      NEXT_PUBLIC_SUPABASE_URL: process.env.REAL_DB ? process.env.NEXT_PUBLIC_SUPABASE_URL : 'https://placeholder-supabase-url.supabase.co',
      NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.REAL_DB ? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY : 'placeholder-anon-key',
      SUPABASE_SERVICE_ROLE_KEY: process.env.REAL_DB ? process.env.SUPABASE_SERVICE_ROLE_KEY : 'placeholder-service-role-key',
      NEXT_PUBLIC_REAL_DB: process.env.REAL_DB ? 'true' : '',
      GEMINI_API_KEY: process.env.REAL_AI ? process.env.GEMINI_API_KEY : 'placeholder-gemini-key',
      OPENROUTER_API_KEY: process.env.REAL_AI ? process.env.OPENROUTER_API_KEY : '',
    },
  },
});
