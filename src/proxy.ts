import { NextRequest, NextResponse } from 'next/server';

/**
 * Zelo.AI Global Proxy — Deny-by-Default Edge Protection
 *
 * Ensures that all protected API routes and dashboard pages require
 * at minimum an auth header or session cookie before reaching the handler.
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

    if (!isPublicRoute && process.env.REAL_DB === 'true') {
      // Check for presence of auth credentials (header or cookie)
      const authHeader = request.headers.get('authorization');
      const hasSupabaseCookie = request.cookies.getAll().some(
        c => c.name.startsWith('sb-') && c.name.endsWith('-auth-token')
      );

      if (!authHeader && !hasSupabaseCookie) {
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
