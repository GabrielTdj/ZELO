import type { NextConfig } from "next";

const requestedTestDistDir = process.env.ZELO_TEST_MODE === 'true'
  ? process.env.ZELO_NEXT_DIST_DIR
  : undefined;

if (requestedTestDistDir && !/^\.next-[a-z0-9-]+$/.test(requestedTestDistDir)) {
  throw new Error('ZELO_NEXT_DIST_DIR must be a repository-local .next-* test directory.');
}

const nextConfig: NextConfig = {
  distDir: requestedTestDistDir || '.next',
  serverExternalPackages: ['googleapis'],
  typescript: requestedTestDistDir
    ? { tsconfigPath: 'tsconfig.next-test.json' }
    : undefined,
  allowedDevOrigins: ['127.0.0.1', 'localhost', '127.0.0.1:3000', 'localhost:3000', '127.0.0.1:3005', 'localhost:3005'],

  // Security Headers (CSP, HSTS, X-Frame-Options, etc.)
  async headers() {
    return [
      {
        // Apply security headers to all routes
        source: '/(.*)',
        headers: [
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(self), interest-cohort=()',
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com",
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
              "font-src 'self' https://fonts.gstatic.com data:",
              "img-src 'self' blob: data: https://*.supabase.co",
              "connect-src 'self' https://*.supabase.co https://generativelanguage.googleapis.com https://openrouter.ai wss://*.supabase.co https://*.ingest.sentry.io",
              "frame-src 'self'",
              "object-src 'none'",
              "base-uri 'self'",
              "form-action 'self'",
            ].join('; '),
          },
        ],
      },
    ];
  },
};

export default nextConfig;
