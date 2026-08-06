import { NextRequest, NextResponse } from 'next/server';
import { validateApiSession, isSafeUrl } from '@/lib/security';
import { supabaseAdmin } from '@/lib/supabase';

const evolutionUrl = process.env.EVOLUTION_API_URL || '';
const evolutionApiKey = process.env.EVOLUTION_API_KEY || '';

export async function GET(request: NextRequest) {
  try {
    const { authorized, profile } = await validateApiSession(request);
    if (!authorized || !profile) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const clientId = searchParams.get('clientId');

    if (!clientId) {
      return NextResponse.json({ error: 'Client ID é obrigatório' }, { status: 400 });
    }

    // Verify client exists
    const { data: client, error: clientErr } = await supabaseAdmin
      .from('clients')
      .select('id, name, slug')
      .eq('id', clientId)
      .single();

    if (clientErr || !client) {
      return NextResponse.json({ error: 'Cliente não encontrado' }, { status: 404 });
    }

    const instanceName = client.slug || `zelo_${client.id.substring(0, 8)}`;

    // If Evolution API credentials are provided, attempt to connect/fetch QR Code
    if (evolutionUrl && evolutionApiKey) {
      const targetUrl = `${evolutionUrl}/instance/connect/${instanceName}`;
      const ssrfCheck = isSafeUrl(targetUrl);

      if (ssrfCheck.safe) {
        try {
          const response = await fetch(targetUrl, {
            headers: {
              'apikey': evolutionApiKey,
              'Content-Type': 'application/json'
            },
            signal: AbortSignal.timeout(8000)
          });

          if (response.ok) {
            const data = await response.json();
            // Evolution API returns base64 string or qr code object
            return NextResponse.json({
              connected: data.instance?.state === 'open',
              qrcode: data.base64 || data.qrcode?.base64 || null,
              instance: instanceName,
              status: data.instance?.state || 'connecting'
            });
          }
        } catch (err) {
          console.warn('[Evolution QR] Connection error with Evolution API server:', err);
        }
      }
    }

    // Fallback response for development/demo mode when Evolution API is offline or not configured
    return NextResponse.json({
      connected: false,
      qrcode: null,
      instance: instanceName,
      status: 'demo_ready',
      message: 'Modo de teste/demonstração. Instância pronta para vincular credenciais da Evolution API em produção.'
    });

  } catch (error) {
    console.error('[Evolution QR] Route error:', error);
    return NextResponse.json({ error: 'Erro interno ao buscar QR Code do WhatsApp' }, { status: 500 });
  }
}
