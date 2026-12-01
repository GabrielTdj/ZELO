import * as Sentry from '@sentry/nextjs';
import { sanitizeData, sanitizeText } from './src/lib/sentry-scrubber';

const SENTRY_DSN = process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN || '';
const isSentryConfigured = Boolean(
  SENTRY_DSN &&
  !SENTRY_DSN.includes('placeholder') &&
  process.env.ZELO_TEST_MODE !== 'true',
);

Sentry.init({
  dsn: isSentryConfigured ? SENTRY_DSN : undefined,
  enabled: isSentryConfigured,
  tracesSampleRate: 0.2,
  debug: false,
  sendDefaultPii: false,
  beforeSend(event) {
    if (event.user) {
      delete event.user.email;
      delete event.user.ip_address;
      delete event.user.username;
    }
    if (event.request?.headers) {
      const sanitizedHeaders = sanitizeData(event.request.headers);
      delete sanitizedHeaders.authorization;
      delete sanitizedHeaders.cookie;
      event.request.headers = sanitizedHeaders;
    }
    if (event.extra) {
      event.extra = sanitizeData(event.extra);
    }
    if (event.breadcrumbs) {
      event.breadcrumbs = event.breadcrumbs.map((b) => ({
        ...b,
        message: b.message ? sanitizeText(b.message) : b.message,
      }));
    }
    if (event.exception?.values) {
      event.exception.values = event.exception.values.map((val) => ({
        ...val,
        value: val.value ? sanitizeText(val.value) : val.value,
      }));
    }
    return event;
  },
});
