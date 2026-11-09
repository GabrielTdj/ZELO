import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { authorizeTenant, validateApiSession } from '@/lib/security';
import { runBrandAutoGrill } from '@/lib/ai-agent';
import { queueMemoryCandidate } from '@/lib/memory-quarantine';
import { pickEditableBrandIdentity } from '@/lib/brand-identity-policy';

export async function POST(request: NextRequest) {
  try {
    // 0. Session Auth Check
    const { authorized, profile } = await validateApiSession(request);
    if (!authorized || !profile) {
      return NextResponse.json({ error: 'Não autorizado. Faça login para continuar.' }, { status: 401 });
    }

    const body = await request.json();
    const { clientId, brandDescription } = body;

    if (!clientId) {
      return NextResponse.json({ error: 'ID do cliente é obrigatório.' }, { status: 400 });
    }
    const tenant = authorizeTenant(profile, clientId);
    if (!tenant.authorized) return NextResponse.json({ error: 'Cliente não encontrado.' }, { status: 404 });

    // 1. Fetch Client info
    const { data: client, error: clientErr } = await supabaseAdmin
      .from('clients')
      .select('*')
      .eq('id', tenant.clientId)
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

    // 3. Operator-provided description can be saved, but model output stays quarantined.
    const { error: updateErr } = await supabaseAdmin
      .from('clients')
      .update({
        brand_description: descriptionToUse,
      })
      .eq('id', client.id);

    if (updateErr) {
      console.error('Error updating brand_identity in database:', updateErr);
      return NextResponse.json({ error: 'Erro ao salvar inteligência de marca no banco.' }, { status: 500 });
    }

    const quarantine = await queueMemoryCandidate({
      clientId: client.id,
      type: 'brand_identity',
      source: 'brand_grill_model',
      content: {
        proposed: pickEditableBrandIdentity(brandIdentity),
        previous: pickEditableBrandIdentity(client.brand_identity),
      },
    });

    return NextResponse.json({
      success: false,
      clientName: client.name,
      brand_identity: brandIdentity,
      status: quarantine.status,
      requiresHumanReview: true,
      candidateHash: quarantine.candidateHash,
    }, { status: 202 });

  } catch (error) {
    console.error('Error in /api/brand/grill-me:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Erro interno ao processar Auto-Grill-Me.' },
      { status: 500 }
    );
  }
}
