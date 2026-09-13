import { NextResponse } from 'next/server';
import { withApiErrorHandler } from '@/lib/api-error-handler';

export const dynamic = 'force-dynamic';

/**
 * Public shallow health check. Deep diagnostics belong to the authenticated
 * /api/sre/inspect route and must never run as a side effect of liveness.
 */
export const GET = withApiErrorHandler(async function GET() {
  return NextResponse.json(
    {
      status: 'ok',
      check: 'shallow',
      external_dependencies: 'not_checked',
      timestamp: new Date().toISOString(),
    },
    { status: 200, headers: { 'Cache-Control': 'no-store' } }
  );
}, { routeName: '/api/health' });
