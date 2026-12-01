import { NextRequest, NextResponse } from 'next/server';
import { authorizeTenant, validateApiSession, isSafeUrl } from '@/lib/security';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { isExplicitTestMode, isPilotMode } from '@/lib/runtime-mode';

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

    const tenant = authorizeTenant(profile, clientId);
    if (!tenant.authorized) {
      return NextResponse.json({ error: 'Cliente não encontrado' }, { status: 404 });
    }

    // Verify client exists
    const { data: client, error: clientErr } = await supabaseAdmin
      .from('clients')
      .select('id, name, slug')
      .eq('id', tenant.clientId)
      .single();

    if (clientErr || !client) {
      return NextResponse.json({ error: 'Cliente não encontrado' }, { status: 404 });
    }

    const instanceName = client.slug || `zelo_${client.id.substring(0, 8)}`;

    if (!evolutionUrl || !evolutionApiKey || evolutionUrl.includes('placeholder')) {
      return NextResponse.json(
        { error: 'Integração WhatsApp não configurada para consulta.', status: 'unavailable' },
        { status: 503 },
      );
    }

    if (isExplicitTestMode(process.env)) {
      return NextResponse.json({
        connected: false,
        qrcode: null,
        instance: instanceName,
        status: 'simulated',
        simulated: true,
      });
    }

    const isRealAllowed = process.env.REAL_WHATSAPP === 'true' || isPilotMode(process.env);
    if (!isRealAllowed) {
      return NextResponse.json(
        { error: 'Integração WhatsApp em modo seguro (REAL_WHATSAPP desabilitado).', status: 'unavailable' },
        { status: 503 },
      );
    }

    const targetUrl = `${evolutionUrl.replace(/\/+$/, '')}/instance/connect/${instanceName}`;
    const ssrfCheck = isSafeUrl(targetUrl);
    if (!ssrfCheck.safe) {
      return NextResponse.json({ error: 'Endpoint do provedor bloqueado pela política de rede.' }, { status: 502 });
    }

    try {
      const response = await fetch(targetUrl, {
        headers: {
          'apikey': evolutionApiKey,
          'Content-Type': 'application/json'
        },
        redirect: 'error',
        signal: AbortSignal.timeout(8000)
      });

      if (!response.ok) {
        return NextResponse.json({ error: 'Provedor WhatsApp indisponível para consulta.' }, { status: 502 });
      }

      const data = await response.json();
      // Evolution API returns base64 string or qr code object.
      return NextResponse.json({
        connected: data.instance?.state === 'open',
        qrcode: data.base64 || data.qrcode?.base64 || null,
        instance: instanceName,
        status: data.instance?.state || 'connecting'
      });
    } catch (err) {
      console.warn('[Evolution QR] Connection error with Evolution API server:', err);
      return NextResponse.json({ error: 'Provedor WhatsApp indisponível para consulta.' }, { status: 502 });
    }

  } catch (error) {
    console.error('[Evolution QR] Route error:', error);
    return NextResponse.json({ error: 'Erro interno ao buscar QR Code do WhatsApp' }, { status: 500 });
  }
}
