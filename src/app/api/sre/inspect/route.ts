import { NextRequest, NextResponse } from 'next/server';
import { withApiErrorHandler } from '@/lib/api-error-handler';
import { runSreInspection } from '@/lib/sre-engine';
import { validateApiSession } from '@/lib/security';

export const dynamic = 'force-dynamic';

/**
 * POST /api/sre/inspect
 * Protected API endpoint to trigger full SRE diagnostic inspection and continuous learning auto-heal loop.
 */
export const POST = withApiErrorHandler(async function POST(request: NextRequest) {
  const authHeader = request.headers.get('Authorization');
  const cronSecret = process.env.CRON_SECRET || 'development-secret';

  // Allow authorization via Bearer CRON_SECRET or validated API session
  if (authHeader !== `Bearer ${cronSecret}`) {
    const sessionAuth = await validateApiSession(request);
    if (!sessionAuth.authorized) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }
  }

  const sreResult = await runSreInspection();

  return NextResponse.json({
    success: true,
    timestamp: new Date().toISOString(),
    status: sreResult.status,
    auto_healed_count: sreResult.autoHealedCount,
    total_incidents_processed: sreResult.diagnostics.length,
    diagnostics: sreResult.diagnostics,
  });
}, { routeName: '/api/sre/inspect' });

/**
 * GET /api/sre/inspect
 * Lightweight status check for SRE engine.
 */
export const GET = withApiErrorHandler(async function GET(request: NextRequest) {
  const sessionAuth = await validateApiSession(request);
  if (!sessionAuth.authorized) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
  }

  const sreResult = await runSreInspection();
  return NextResponse.json({
    success: true,
    timestamp: new Date().toISOString(),
    diagnostics: sreResult.diagnostics,
  });
}, { routeName: '/api/sre/inspect' });
