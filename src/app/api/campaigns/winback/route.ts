import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { validateApiSession, sanitizePromptInput } from '@/lib/security';
import { withApiErrorHandler } from '@/lib/api-error-handler';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { sendWhatsAppText } from '@/lib/whatsapp-notifier';

const apiKey = process.env.GEMINI_API_KEY || '';
const genAI = new GoogleGenerativeAI(apiKey || 'placeholder-gemini-key');

/**
 * GET /api/campaigns/winback
 * List leads eligible for Winback broadcast (>14 days inactive, opted_out = false, no active booking)
 */
export const GET = withApiErrorHandler(async function GET(request: NextRequest) {
  const { authorized, profile } = await validateApiSession(request);
  if (!authorized || !profile) {
    return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });
  }

  const clientId = profile.client_id;
  if (!clientId) {
    return NextResponse.json({ error: 'Client ID ausente.' }, { status: 400 });
  }

  const fourteenDaysAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString();

  // Fetch non-opted-out chat sessions for this client
  const { data: sessions, error: sessionErr } = await supabaseAdmin
    .from('chat_sessions')
    .select('*')
    .eq('client_id', clientId)
    .eq('opted_out', false)
    .lt('last_message_at', fourteenDaysAgo);

  if (sessionErr) {
    return NextResponse.json({ error: 'Erro ao buscar sessões para Winback.' }, { status: 500 });
  }

  // Fetch active calendar bookings to exclude booked leads
  const { data: bookings } = await supabaseAdmin
    .from('calendar_events')
    .select('lead_phone, status')
    .eq('client_id', clientId)
    .eq('status', 'scheduled');

  const bookedPhones = new Set((bookings || []).map((b: { lead_phone: string }) => b.lead_phone));

  const eligibleLeads = (sessions || [])
    .filter((s: { opted_out?: boolean; lead_phone?: string; winback_status?: string }) => !s.opted_out && Boolean(s.lead_phone) && !bookedPhones.has(s.lead_phone!) && s.winback_status !== 'winback_sent')
    .map((s: { id: string; lead_phone: string; channel?: string; last_message_at?: string; winback_status?: string; state?: { leadName?: string; status?: string } }) => ({
      sessionId: s.id,
      leadPhone: s.lead_phone,
      leadName: s.state?.leadName || 'Lead',
      channel: s.channel,
      lastMessageAt: s.last_message_at,
      status: s.state?.status || 'qualifying',
      winbackStatus: s.winback_status || 'none',
    }));

  return NextResponse.json({
    success: true,
    totalEligible: eligibleLeads.length,
    eligibleLeads,
  }, { status: 200 });
}, { routeName: '/api/campaigns/winback' });

/**
 * POST /api/campaigns/winback
 * Trigger manual Winback broadcast to selected leads or all eligible leads
 */
export const POST = withApiErrorHandler(async function POST(request: NextRequest) {
  const { authorized, profile } = await validateApiSession(request);
  if (!authorized || !profile) {
    return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });
  }

  const clientId = profile.client_id;
  if (!clientId) {
    return NextResponse.json({ error: 'Client ID ausente.' }, { status: 400 });
  }

  const { data: client } = await supabaseAdmin
    .from('clients')
    .select('*')
    .eq('id', clientId)
    .single();

  if (!client) {
    return NextResponse.json({ error: 'Cliente não encontrado.' }, { status: 404 });
  }

  const body = await request.json().catch(() => ({}));
  const targetSessionIds: string[] = Array.isArray(body.sessionIds) ? body.sessionIds : [];

  const fourteenDaysAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString();

  let query = supabaseAdmin
    .from('chat_sessions')
    .select('*')
    .eq('client_id', clientId)
    .eq('opted_out', false)
    .lt('last_message_at', fourteenDaysAgo);

  if (targetSessionIds.length > 0) {
    query = query.in('id', targetSessionIds);
  }

  const { data: sessions, error } = await query;
  if (error || !sessions) {
    return NextResponse.json({ error: 'Falha ao buscar sessões elegíveis.' }, { status: 500 });
  }

  const { data: bookings } = await supabaseAdmin
    .from('calendar_events')
    .select('lead_phone')
    .eq('client_id', clientId)
    .eq('status', 'scheduled');

  const bookedPhones = new Set(
    (bookings || [])
      .map((b: { lead_phone: string | null }) => b.lead_phone)
      .filter((phone: string | null): phone is string => Boolean(phone))
  );

  const dispatched = [];

  for (const session of sessions) {
    // LGPD Guard Check
    if (session.opted_out || bookedPhones.has(session.lead_phone)) {
      continue;
    }

    const history = session.history || [];
    const safeLeadName = sanitizePromptInput(session.state?.leadName || 'Cliente');
    const safeTone = sanitizePromptInput(client.brand_identity?.toneOfVoice || 'amigável e profissional');

    let winbackMsg = `Olá ${safeLeadName}! Como vão os cuidados? Temos novos horários de atendimento com a ${client.name} disponíveis essa semana!`;

    if (apiKey) {
      try {
        const model = genAI.getGenerativeModel({
          model: 'gemini-2.5-flash-lite',
          generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 300 }
        });

        const prompt = `Você é o assistente virtual da empresa ${client.name}.
Descrição: ${client.brand_description || 'Serviços de qualidade'}
Tom de voz: ${safeTone}
Nome do lead: ${safeLeadName}

Escreva uma mensagem de reativação (winback) amigável de 2 a 3 frases para o WhatsApp convidando o lead a agendar uma avaliação.

Retorne JSON: { "message": "texto da mensagem" }`;

        const response = await model.generateContent(prompt);
        const parsed = JSON.parse(response.response.text().trim());
        if (parsed.message) winbackMsg = parsed.message;
      } catch (err) {
        console.error('[Winback Campaign] Gemini generation fallback:', err);
      }
    }

    // Dispatch via WhatsApp with pacing
    await new Promise(res => setTimeout(res, 2500));
    await sendWhatsAppText(session.lead_phone, winbackMsg);

    const updatedHistory = [...history, { role: 'model', text: winbackMsg }];
    await supabaseAdmin
      .from('chat_sessions')
      .update({
        history: updatedHistory,
        state: { ...(session.state || {}), status: 'winback_sent', winback_status: 'sent' },
        winback_status: 'winback_sent',
        updated_at: new Date().toISOString()
      })
      .eq('id', session.id);

    dispatched.push({ sessionId: session.id, phone: session.lead_phone, message: winbackMsg });
  }

  return NextResponse.json({
    success: true,
    dispatchedCount: dispatched.length,
    dispatched,
  }, { status: 200 });
}, { routeName: '/api/campaigns/winback' });
