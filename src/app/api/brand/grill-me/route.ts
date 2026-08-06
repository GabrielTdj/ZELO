import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { validateApiSession } from '@/lib/security';
import { runBrandAutoGrill } from '@/lib/ai-agent';

export async function POST(request: NextRequest) {
  try {
    // 0. Session Auth Check
    const { authorized } = await validateApiSession(request);
    if (!authorized) {
      return NextResponse.json({ error: 'Não autorizado. Faça login para continuar.' }, { status: 401 });
    }

    const body = await request.json();
    const { clientId, brandDescription } = body;

    if (!clientId) {
      return NextResponse.json({ error: 'ID do cliente é obrigatório.' }, { status: 400 });
    }

    // 1. Fetch Client info
    const { data: client, error: clientErr } = await supabaseAdmin
      .from('clients')
      .select('*')
      .eq('id', clientId)
      .single();

    if (clientErr || !client) {
      console.error('Error fetching client for brand auto-grill:', clientErr);
      return NextResponse.json({ error: 'Cliente não encontrado.' }, { status: 404 });
    }

    const descriptionToUse = brandDescription || client.brand_description || client.name;

    // 2. Run AI Auto-Grill-Me engine
    const brandIdentity = await runBrandAutoGrill({
      name: client.name,
      brand_description: descriptionToUse,
      locale: client.locale || 'pt-BR'
    });

    // 3. Save to Supabase DB clients table
    const { error: updateErr } = await supabaseAdmin
      .from('clients')
      .update({
        brand_description: descriptionToUse,
        brand_identity: brandIdentity as unknown as Record<string, unknown>
      })
      .eq('id', client.id);

    if (updateErr) {
      console.error('Error updating brand_identity in database:', updateErr);
      return NextResponse.json({ error: 'Erro ao salvar inteligência de marca no banco.' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      clientName: client.name,
      brand_identity: brandIdentity
    }, { status: 200 });

  } catch (error) {
    console.error('Error in /api/brand/grill-me:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Erro interno ao processar Auto-Grill-Me.' },
      { status: 500 }
    );
  }
}
