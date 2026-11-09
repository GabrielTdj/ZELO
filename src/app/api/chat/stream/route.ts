import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { authorizeTenant, validateApiSession } from '@/lib/security';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  // 0. Session Auth Check
  const { authorized, profile } = await validateApiSession(request);
  if (!authorized || !profile) {
    return NextResponse.json({ error: 'Não autorizado. Faça login para continuar.' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const clientId = searchParams.get('clientId');

  if (!clientId) {
    return NextResponse.json({ error: 'clientId query parameter is required.' }, { status: 400 });
  }
  const tenant = authorizeTenant(profile, clientId);
  if (!tenant.authorized) return NextResponse.json({ error: 'Client not found.' }, { status: 404 });

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      let isAborted = false;
      let lastSerialized = '';

      const fetchAndPushSessions = async () => {
        if (isAborted) return;
        try {
          const { data: sessionData, error } = await supabaseAdmin
            .from('chat_sessions')
            .select('*')
            .eq('client_id', tenant.clientId)
            .order('last_message_at', { ascending: false });

          if (!error && sessionData) {
            const currentSerialized = JSON.stringify(sessionData);
            if (currentSerialized !== lastSerialized) {
              lastSerialized = currentSerialized;
              controller.enqueue(encoder.encode(`data: ${currentSerialized}\n\n`));
            }
          }
        } catch (err) {
          console.error('[SSE Stream Error]:', err);
        }
      };

      // Push initial data immediately
      await fetchAndPushSessions();

      // Set up polling interval every 2 seconds
      const intervalId = setInterval(fetchAndPushSessions, 2000);

      request.signal.addEventListener('abort', () => {
        isAborted = true;
        clearInterval(intervalId);
        try {
          controller.close();
        } catch {
          // Stream already closed
        }
      });
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}
