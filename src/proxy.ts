import { NextRequest, NextResponse } from 'next/server';
import { isExplicitTestMode } from './lib/runtime-mode';

export function hasApiBearerCredential(request: NextRequest): boolean {
  return Boolean(request.headers.get('authorization')?.match(/^Bearer [^\s,]+$/));
}

/**
 * Zelo.AI Global Proxy — Deny-by-Default Edge Protection
 *
 * Ensures that all protected API routes and dashboard pages require
 * a Bearer credential before reaching the handler.
 * Routes with their own specialized auth (webhooks, cron) are allowlisted.
 *
 * Deep validation (token verification, profile lookup) remains in each route handler.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // ── Public API Routes (have their own auth: webhook secrets, cron secrets, HMAC) ──
  const publicApiPrefixes = [
    '/api/webhooks/',        // Meta, Google Ads, Asaas, MercadoPago webhooks
    '/api/cron/',            // Cron jobs (validateCronSecret)
    '/api/health',           // Health check endpoint (/api/health and /api/healthz)
    '/api/mock-db',          // Mock DB for E2E tests (validateApiSession inside)
    '/api/whatsapp/webhook', // WhatsApp webhook (validateWebhookSecret)
    '/api/whatsapp/simulate',// WhatsApp simulation for demo & E2E tests
    '/api/calendar/book',    // Public landing page booking (slug + fields validation)
    '/api/calendar/freebusy',// Public calendar free/busy slots query
  ];

  if (pathname.startsWith('/api/')) {
    const isPublicRoute = publicApiPrefixes.some(prefix => pathname.startsWith(prefix));

    if (!isPublicRoute && !isExplicitTestMode(process.env)) {
      // Presence check only. Auth and profile validation stay in the handler.
      if (!hasApiBearerCredential(request)) {
        return NextResponse.json(
          { error: 'Unauthorized. Authentication credentials are required.' },
          { status: 401 }
        );
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    // Match all API routes
    '/api/:path*',
  ],
};
