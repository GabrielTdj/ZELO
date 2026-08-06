import { NextRequest, NextResponse } from 'next/server';
import { validateApiSession, isSafeUrl } from '@/lib/security';

export async function POST(req: NextRequest) {
  try {
    const { authorized } = await validateApiSession(req);
    if (!authorized) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    const body = await req.json();
    const { gateway, apiKey } = body;

    if (!gateway || !apiKey) {
      return NextResponse.json({ error: 'Gateway e Chave de API são obrigatórios.' }, { status: 400 });
    }

    // Mock key bypass for testing
    if (apiKey.startsWith('TEST-') || apiKey === 'placeholder-key') {
      return NextResponse.json({
        success: true,
        message: `Modo de teste: Conexão simulada com sucesso para ${gateway.toUpperCase()}!`,
      });
    }

    if (gateway === 'mercadopago') {
      const targetUrl = 'https://api.mercadopago.com/v1/payment_methods';
      const safeCheck = isSafeUrl(targetUrl);
      if (!safeCheck.safe) {
        return NextResponse.json({ error: safeCheck.reason }, { status: 400 });
      }

      const res = await fetch(targetUrl, {
        headers: {
          'Authorization': `Bearer ${apiKey}`,
        },
      });

      if (!res.ok) {
        const errText = await res.text();
        return NextResponse.json({ error: `Mercado Pago recusou o token (${res.status}): ${errText}` }, { status: 400 });
      }

      return NextResponse.json({
        success: true,
        message: 'Conexão com Mercado Pago estabelecida com sucesso!',
      });
    }

    if (gateway === 'asaas') {
      const targetUrl = 'https://www.asaas.com/api/v3/finance/getCurrentBalance';
      const safeCheck = isSafeUrl(targetUrl);
      if (!safeCheck.safe) {
        return NextResponse.json({ error: safeCheck.reason }, { status: 400 });
      }

      const res = await fetch(targetUrl, {
        headers: {
          'access_token': apiKey,
        },
      });

      if (!res.ok) {
        const errText = await res.text();
        return NextResponse.json({ error: `Asaas recusou a chave de API (${res.status}): ${errText}` }, { status: 400 });
      }

      return NextResponse.json({
        success: true,
        message: 'Conexão com Asaas estabelecida com sucesso!',
      });
    }

    return NextResponse.json({ error: 'Gateway inválido.' }, { status: 400 });
  } catch (error) {
    console.error('Error testing gateway connection:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Falha ao testar conexão' },
      { status: 500 }
    );
  }
}
