import { NextRequest, NextResponse } from 'next/server';
import { withApiErrorHandler } from '@/lib/api-error-handler';
import { runSreInspection } from '@/lib/sre-engine';
import { redactObject, validateApiSession, validateCronSecret } from '@/lib/security';

export const dynamic = 'force-dynamic';

/**
 * POST /api/sre/inspect
 * Protected, analysis-only SRE inspection. This route never replays DLQ items,
 * changes incident state or sends notifications.
 */
export const POST = withApiErrorHandler(async function POST(request: NextRequest) {
  const hasCronAuthorization = Boolean(process.env.CRON_SECRET) && validateCronSecret(request);
  if (!hasCronAuthorization) {
    const sessionAuth = await validateApiSession(request);
    if (!sessionAuth.authorized) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }
    if (sessionAuth.profile?.role !== 'admin') {
      return NextResponse.json({ error: 'Acesso administrativo necessário' }, { status: 403 });
    }
  }

  const sreResult = await runSreInspection();

  return NextResponse.json({
    success: true,
    timestamp: new Date().toISOString(),
    status: sreResult.status,
    mode: sreResult.mode,
    mutations_applied: sreResult.mutationsApplied,
    total_pending_analyzed: sreResult.diagnostics.length,
    diagnostics: redactObject(sreResult.diagnostics),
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
  if (sessionAuth.profile?.role !== 'admin') {
    return NextResponse.json({ error: 'Acesso administrativo necessário' }, { status: 403 });
  }

  const sreResult = await runSreInspection();
  return NextResponse.json({
    success: true,
    timestamp: new Date().toISOString(),
    mode: sreResult.mode,
    mutations_applied: sreResult.mutationsApplied,
    diagnostics: redactObject(sreResult.diagnostics),
  });
}, { routeName: '/api/sre/inspect' });
