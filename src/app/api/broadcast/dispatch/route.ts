import { NextRequest, NextResponse } from 'next/server';
import { authorizeTenant, validateApiSession } from '@/lib/security';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { processCampaignDispatch } from '@/lib/broadcast';
import { normalizePhoneNumber } from '@/lib/phone-normalizer';

export async function POST(req: NextRequest) {
  const auth = await validateApiSession(req);
  if (!auth.authorized || !auth.profile) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
  }

  const tenant = authorizeTenant(auth.profile);
  if (!tenant.authorized) return NextResponse.json({ error: 'Cliente não encontrado' }, { status: 404 });
  const clientId = tenant.clientId;

  try {
    const body = await req.json();
    const { action, campaignId, name, templateText, delaySeconds, contacts } = body;

    // 1. CREATE CAMPAIGN
    if (action === 'create') {
      if (!name || !templateText || !Array.isArray(contacts) || contacts.length === 0) {
        return NextResponse.json(
          { error: 'Nome, mensagem do template e lista de contatos são obrigatórios.' },
          { status: 400 }
        );
      }

      const validPacingDelay = Math.max(1, Math.min(60, Number(delaySeconds) || 3));

      // Insert campaign
      const { data: campaign, error: campaignErr } = await supabaseAdmin
        .from('broadcast_campaigns')
        .insert({
          client_id: clientId,
          name: name.trim(),
          status: 'draft',
          template_text: templateText,
          total_contacts: contacts.length,
          sent_count: 0,
          failed_count: 0,
          delay_seconds: validPacingDelay,
          created_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (campaignErr || !campaign) {
        console.error('Erro ao criar campanha no Supabase:', campaignErr);
        return NextResponse.json({ error: 'Falha ao salvar a campanha no banco de dados.' }, { status: 500 });
      }

      // Insert campaign items
      const itemsToInsert = contacts.map((c: Record<string, unknown>) => {
        const rawPhone = String(c.phone || c.telefone || c.whatsapp || '');
        const phone = normalizePhoneNumber(rawPhone) || rawPhone;
        
        // Build variables JSON object from non-phone properties
        const variables: Record<string, string> = {};
        Object.keys(c).forEach((key) => {
          if (c[key] !== undefined && c[key] !== null) {
            variables[key] = String(c[key]);
          }
        });

        return {
          campaign_id: campaign.id,
          phone_number: phone,
          variables_json: variables,
          status: 'pending',
          created_at: new Date().toISOString(),
        };
      });

      const { error: itemsErr } = await supabaseAdmin
        .from('broadcast_items')
        .insert(itemsToInsert);

      if (itemsErr) {
        console.error('Erro ao inserir itens da campanha:', itemsErr);
        return NextResponse.json({ error: 'Falha ao importar contatos para a campanha.' }, { status: 500 });
      }

      return NextResponse.json({
        success: true,
        message: 'Campanha criada com sucesso!',
        campaign,
      });
    }

    // 2. DISPATCH QUEUE PROCESSING
    if (action === 'dispatch') {
      if (!campaignId) {
        return NextResponse.json({ error: 'ID da campanha é obrigatório.' }, { status: 400 });
      }

      // Trigger dispatch asynchronously
      const result = await processCampaignDispatch({
        campaignId,
        clientId,
        maxBatch: body.maxBatch || 100,
      });

      const status = result.failedCount > 0
        ? 'failed'
        : result.simulatedCount > 0
          ? 'simulated'
          : result.sentCount > 0
            ? 'delivered'
            : 'accepted';
      const message = status === 'simulated'
        ? 'Processamento concluído em simulação local; nenhuma mensagem foi enviada.'
        : status === 'delivered'
          ? (result.isCompleted ? 'Disparo concluído com entregas registradas.' : 'Lote processado com entregas registradas.')
          : status === 'failed'
            ? 'Processamento concluído com falhas registradas para revisão.'
            : 'Solicitação aceita; nenhum item foi processado neste lote.';

      return NextResponse.json({
        success: status !== 'failed',
        status,
        message,
        result,
      });
    }

    // 3. PAUSE CAMPAIGN
    if (action === 'pause') {
      if (!campaignId) {
        return NextResponse.json({ error: 'ID da campanha é obrigatório.' }, { status: 400 });
      }

      await supabaseAdmin
        .from('broadcast_campaigns')
        .update({ status: 'paused' })
        .eq('id', campaignId)
        .eq('client_id', clientId);

      return NextResponse.json({ success: true, message: 'Campanha pausada com sucesso.' });
    }

    // 4. RESUME CAMPAIGN
    if (action === 'resume') {
      if (!campaignId) {
        return NextResponse.json({ error: 'ID da campanha é obrigatório.' }, { status: 400 });
      }

      await supabaseAdmin
        .from('broadcast_campaigns')
        .update({ status: 'processing' })
        .eq('id', campaignId)
        .eq('client_id', clientId);

      // Trigger background execution
      processCampaignDispatch({ campaignId, clientId }).catch((err) =>
        console.error(`[Background Dispatch Error] Campaign ${campaignId}:`, err)
      );

      return NextResponse.json({ success: true, message: 'Campanha retomada com sucesso.' });
    }

    // 5. CANCEL CAMPAIGN
    if (action === 'cancel') {
      if (!campaignId) {
        return NextResponse.json({ error: 'ID da campanha é obrigatório.' }, { status: 400 });
      }

      await supabaseAdmin
        .from('broadcast_campaigns')
        .update({ status: 'failed' })
        .eq('id', campaignId)
        .eq('client_id', clientId);

      return NextResponse.json({ success: true, message: 'Campanha cancelada.' });
    }

    return NextResponse.json({ error: 'Ação inválida.' }, { status: 400 });
  } catch (err: unknown) {
    console.error('Erro na rota /api/broadcast/dispatch:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Erro interno no servidor de disparos.' },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  const auth = await validateApiSession(req);
  if (!auth.authorized || !auth.profile) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
  }

  const tenant = authorizeTenant(auth.profile);
  if (!tenant.authorized) return NextResponse.json({ error: 'Cliente não encontrado' }, { status: 404 });
  const clientId = tenant.clientId;
  const url = new URL(req.url);
  const campaignId = url.searchParams.get('campaignId');

  try {
    if (campaignId) {
      // Get single campaign with items
      const { data: campaign, error: campErr } = await supabaseAdmin
        .from('broadcast_campaigns')
        .select('*')
        .eq('id', campaignId)
        .eq('client_id', clientId)
        .single();

      if (campErr || !campaign) {
        return NextResponse.json({ error: 'Campanha não encontrada.' }, { status: 404 });
      }

      const { data: items } = await supabaseAdmin
        .from('broadcast_items')
        .select('*')
        .eq('campaign_id', campaignId)
        .order('created_at', { ascending: true });

      return NextResponse.json({ campaign, items: items || [] });
    }

    // Get list of campaigns for the client
    const { data: campaigns, error: listErr } = await supabaseAdmin
      .from('broadcast_campaigns')
      .select('*')
      .eq('client_id', clientId)
      .order('created_at', { ascending: false });

    if (listErr) {
      return NextResponse.json({ error: 'Erro ao listar campanhas.' }, { status: 500 });
    }

    return NextResponse.json({ campaigns: campaigns || [] });
  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Erro interno.' }, { status: 500 });
  }
}
