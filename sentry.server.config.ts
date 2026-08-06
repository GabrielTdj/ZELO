import * as Sentry from '@sentry/nextjs';
import { sanitizeData, sanitizeText } from './src/lib/sentry-scrubber';

const SENTRY_DSN = process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN || 'https://placeholder@sentry.io/0';

Sentry.init({
  dsn: SENTRY_DSN,
  tracesSampleRate: 1.0,
  debug: false,
  beforeSend(event) {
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
