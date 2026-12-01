import type { Instrumentation } from 'next';

function shouldEnableSentry(): boolean {
  if (process.env.ZELO_TEST_MODE === 'true') {
    return false;
  }
  const dsn = process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN || '';
  return Boolean(dsn && !dsn.includes('placeholder'));
}

export async function register() {
  if (!shouldEnableSentry()) {
    return;
  }

  if (process.env.NEXT_RUNTIME === 'nodejs') {
    await import('../sentry.server.config');
  }

  if (process.env.NEXT_RUNTIME === 'edge') {
    await import('../sentry.edge.config');
  }
}

export const onRequestError: Instrumentation.onRequestError = async (...args) => {
  if (!shouldEnableSentry()) {
    return;
  }
  const Sentry = await import('@sentry/nextjs');
  return Sentry.captureRequestError(...args);
};
