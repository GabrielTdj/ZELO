import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { sendWhatsAppText, sendWhatsAppButtons } from '@/lib/whatsapp-notifier';
import { normalizePhoneNumber } from '@/lib/phone-normalizer';
import { validateCronSecret } from '@/lib/security';
import { withApiErrorHandler } from '@/lib/api-error-handler';
import { claimDeliveryEffect, finishDeliveryEffect } from '@/lib/delivery-ledger';

/**
 * Anti-No-Show Cron Route (/api/cron/reminders)
 * A cadência é uma decisão externa pendente. O handler é seguro para chamadas atrasadas/repetidas.
 * Protegido por CRON_SECRET via validateCronSecret() centralizado.
 */
export const POST = withApiErrorHandler(async function POST(request: NextRequest) {
  // 1. Validar autenticação do Cron (centralizado em security.ts)
  if (!validateCronSecret(request)) {
    return NextResponse.json({ error: 'Não autorizado. Segredo do Cron inválido.' }, { status: 401 });
  }

  const now = new Date();
  let processed24h = 0;
  let processed2h = 0;
  let simulated24h = 0;
  let simulated2h = 0;
  let failed = 0;
  let duplicates = 0;

  // 2. Processar Lembretes T-24h (Janela entre 23h e 25h no futuro)
  const in23h = new Date(now.getTime() + 23 * 60 * 60 * 1000).toISOString();
  const in25h = new Date(now.getTime() + 25 * 60 * 60 * 1000).toISOString();

  const { data: events24h, error: err24h } = await supabaseAdmin
    .from('calendar_events')
    .select('*, clients(id, name, locale, timezone, slug)')
    .eq('status', 'scheduled')
    .eq('reminder_sent_24h', false)
    .gte('start_time', in23h)
    .lte('start_time', in25h);

  if (err24h) {
    console.error('Erro ao buscar eventos T-24h:', err24h);
  } else if (events24h && events24h.length > 0) {
    for (const event of events24h) {
      if (!event.lead_phone) continue;

      const normalizedPhone = normalizePhoneNumber(event.lead_phone);
      if (!normalizedPhone) {
        failed++;
        continue;
      }
      const clientData = Array.isArray(event.clients) ? event.clients[0] : event.clients;
      const clientName = clientData?.name || 'nossa clínica/empresa';
      const startTime = new Date(event.start_time);
      const timeStr = startTime.toLocaleTimeString(clientData?.locale || 'pt-BR', {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: clientData?.timezone || 'UTC',
      });

      const message = `Olá, *${event.lead_name}*! Tudo bem? 🌸\n\nPassando para confirmar seu horário agendado na *${clientName}*:\n🗓 *Amanhã*\n⏰ *${timeStr}*\n\nPor favor, confirme sua presença escolhendo uma das opções abaixo:`;
      const buttons = ['✅ Confirmar', '🔄 Reagendar', '❌ Cancelar'];

      const claim = await claimDeliveryEffect({
        clientId: event.client_id,
        effectType: 'reminder_24h',
        objectId: event.id,
        channel: 'whatsapp',
      });
      if (!claim.claimed) {
        duplicates++;
        continue;
      }
      const result = await sendWhatsAppButtons(normalizedPhone, message, buttons, 'Lembrete de Agendamento', undefined, clientData?.slug);
      if (result.status === 'delivered') {
        const { error: updateError } = await supabaseAdmin
          .from('calendar_events')
          .update({ reminder_sent_24h: true })
          .eq('id', event.id);
        if (updateError) {
          await finishDeliveryEffect({ id: claim.id, clientId: event.client_id, status: 'manual_review', error: 'Delivery succeeded but reminder flag update failed.' });
          failed++;
        } else {
          await finishDeliveryEffect({ id: claim.id, clientId: event.client_id, status: 'delivered' });
          processed24h++;
        }
      } else {
        await finishDeliveryEffect({ id: claim.id, clientId: event.client_id, status: result.status, error: result.status === 'failed' ? result.error : undefined });
        if (result.status === 'simulated') simulated24h++; else failed++;
      }
    }
  }

  // 3. Processar Lembretes T-2h (Janela entre 1.5h e 2.5h no futuro)
  const in1h30 = new Date(now.getTime() + 90 * 60 * 1000).toISOString();
  const in2h30 = new Date(now.getTime() + 150 * 60 * 1000).toISOString();

  const { data: events2h, error: err2h } = await supabaseAdmin
    .from('calendar_events')
    .select('*, clients(id, name, locale, timezone, slug)')
    .eq('status', 'scheduled')
    .eq('reminder_sent_2h', false)
    .gte('start_time', in1h30)
    .lte('start_time', in2h30);

  if (err2h) {
    console.error('Erro ao buscar eventos T-2h:', err2h);
  } else if (events2h && events2h.length > 0) {
    for (const event of events2h) {
      if (!event.lead_phone) continue;

      const normalizedPhone = normalizePhoneNumber(event.lead_phone);
      if (!normalizedPhone) {
        failed++;
        continue;
      }
      const clientData = Array.isArray(event.clients) ? event.clients[0] : event.clients;
      const clientName = clientData?.name || 'nossa empresa';
      const startTime = new Date(event.start_time);
      const timeStr = startTime.toLocaleTimeString(clientData?.locale || 'pt-BR', {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: clientData?.timezone || 'UTC',
      });

      const message = `🔔 *Lembrete: Seu horário na ${clientName} é daqui a 2 horas!* (${timeStr})\n\nOlá, *${event.lead_name}*! Nossa equipe já está pronta para receber você.\n\n📍 *Dica de Deslocamento:* Verifique o trânsito da sua rota com antecedência para garantir sua pontualidade.\n\nCaso tenha algum imprevisto, avise diretamente por aqui!`;

      const claim = await claimDeliveryEffect({
        clientId: event.client_id,
        effectType: 'reminder_2h',
        objectId: event.id,
        channel: 'whatsapp',
      });
      if (!claim.claimed) {
        duplicates++;
        continue;
      }
      const result = await sendWhatsAppText(normalizedPhone, message, clientData?.slug);
      if (result.status === 'delivered') {
        const { error: updateError } = await supabaseAdmin
          .from('calendar_events')
          .update({ reminder_sent_2h: true })
          .eq('id', event.id);
        if (updateError) {
          await finishDeliveryEffect({ id: claim.id, clientId: event.client_id, status: 'manual_review', error: 'Delivery succeeded but reminder flag update failed.' });
          failed++;
        } else {
          await finishDeliveryEffect({ id: claim.id, clientId: event.client_id, status: 'delivered' });
          processed2h++;
        }
      } else {
        await finishDeliveryEffect({ id: claim.id, clientId: event.client_id, status: result.status, error: result.status === 'failed' ? result.error : undefined });
        if (result.status === 'simulated') simulated2h++; else failed++;
      }
    }
  }

  return NextResponse.json({
    success: true,
    processed_24h: processed24h,
    processed_2h: processed2h,
    simulated_24h: simulated24h,
    simulated_2h: simulated2h,
    failed,
    duplicates,
    timestamp: now.toISOString(),
  });
});

export const GET = POST;
