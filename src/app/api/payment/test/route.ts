import { NextRequest, NextResponse } from 'next/server';
import { validateApiSession } from '@/lib/security';

export async function POST(req: NextRequest) {
  try {
    const { authorized } = await validateApiSession(req);
    if (!authorized) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    return NextResponse.json({
      success: false,
      status: 'manual_review',
      error: 'Teste de credencial desabilitado até existir cofre server-side e sandbox de provedor aprovados.',
    }, { status: 503 });
  } catch (error) {
    console.error('Error testing gateway connection:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Falha ao testar conexão' },
      { status: 500 }
    );
  }
}
