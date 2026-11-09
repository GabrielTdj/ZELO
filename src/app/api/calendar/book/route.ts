import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { createRateLimiter, sanitizePromptInput } from '@/lib/security';
import crypto from 'crypto';
import { claimAgentActionEffect, finishAgentActionEffect } from '@/lib/agent-action-ledger';

export const dynamic = 'force-dynamic';

const bookingLimiter = createRateLimiter(10, 60_000); // 10 requests per minute per IP

export async function POST(request: NextRequest) {
  try {
    const clientIp = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'anonymous';
    const rateCheck = bookingLimiter.check(clientIp);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { error: 'Muitas tentativas de agendamento. Tente novamente em alguns momentos.' },
        { status: 429, headers: { 'Retry-After': String(Math.ceil((rateCheck.retryAfterMs || 60000) / 1000)) } }
      );
    }

    const body = await request.json();
    const rawSlug = body.slug;
    const rawName = body.name;
    const rawPhone = body.phone;
    const rawEmail = body.email;
    const { slotStart, slotEnd, utm_source, utm_medium, utm_campaign, fbclid, gclid } = body;

    if (!rawSlug || !rawName || !rawPhone || !rawEmail || !slotStart || !slotEnd) {
      return NextResponse.json({ error: 'All fields (slug, name, phone, email, slotStart, slotEnd) are required.' }, { status: 400 });
    }

    const slug = sanitizePromptInput(String(rawSlug)).trim();
    const name = sanitizePromptInput(String(rawName)).trim();
    const phone = String(rawPhone).replace(/\D/g, '');
    const email = String(rawEmail).trim().toLowerCase();
    if (!/^[a-z0-9-]{1,80}$/i.test(slug) || !name || name.length > 100
      || phone.length < 10 || phone.length > 15
      || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Dados de contato inválidos.' }, { status: 400 });
    }

    // 1. Fetch Client
    const { data: clientData, error: clientErr } = await supabaseAdmin
      .from('clients')
      .select('id, google_calendar_id, name')
      .eq('slug', slug)
      .maybeSingle();

    if (clientErr || !clientData) {
      console.error('Error fetching client for booking:', clientErr);
      return NextResponse.json({ error: 'Client not found.' }, { status: 404 });
    }
    const client = clientData;

    const start = new Date(slotStart);
    const end = new Date(slotEnd);
    const durationMs = end.getTime() - start.getTime();
    if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime())
      || start.getTime() <= Date.now() || start.getTime() > Date.now() + 90 * 24 * 60 * 60 * 1_000
      || durationMs < 15 * 60 * 1_000 || durationMs > 4 * 60 * 60 * 1_000) {
      return NextResponse.json({ error: 'Intervalo de agendamento inválido.' }, { status: 400 });
    }
    const { data: conflicts, error: conflictError } = await supabaseAdmin
      .from('calendar_events')
      .select('id')
      .eq('client_id', client.id)
      .eq('status', 'scheduled')
      .lt('start_time', end.toISOString())
      .gt('end_time', start.toISOString());
    if (conflictError) return NextResponse.json({ error: 'Falha ao validar disponibilidade.' }, { status: 503 });
    if (conflicts && conflicts.length > 0) return NextResponse.json({ error: 'Horário indisponível.' }, { status: 409 });

    const actionKey = crypto.createHash('sha256')
      .update(`public-booking|${client.id}|${start.toISOString()}|${end.toISOString()}`)
      .digest('hex');
    const actionClaim = await claimAgentActionEffect({ clientId: client.id, actionKey, actionType: 'create_booking' });
    if (!actionClaim.claimed) {
      return NextResponse.json({ error: actionClaim.disposition === 'duplicate' ? 'Horário já processado.' : 'Horário exige reconciliação manual.' }, { status: 409 });
    }

    let googleEventId = null;
    let bookingStatus: 'pending_provider' | 'simulated' | 'scheduled' = 'pending_provider';

    // 2. Create Google Calendar Event
    if (client.google_calendar_id) {
      try {
        const { createCalendarEvent } = await import('@/lib/google-calendar');
        const details = {
          summary: `Agendamento - ${name}`,
          description: `Lead: ${name}\nWhatsApp: ${phone}\nEmail: ${email}`,
          startTime: start,
          endTime: end,
          attendeeEmail: email,
        };

        const calendarEvent = await createCalendarEvent(client.google_calendar_id, details);
        googleEventId = calendarEvent.id;
        bookingStatus = calendarEvent.status === 'delivered' ? 'scheduled' : 'simulated';
      } catch (calErr) {
        console.error('Error inserting event into Google Calendar:', calErr);
        bookingStatus = 'pending_provider';
      }
    }

    // 3. Save to database (calendar_events)
    const { data: dbEvent, error: dbErr } = await supabaseAdmin
      .from('calendar_events')
      .insert({
        client_id: client.id,
        lead_name: name,
        lead_phone: phone,
        start_time: slotStart,
        end_time: slotEnd,
        google_event_id: googleEventId,
        status: bookingStatus,
      })
      .select()
      .single();

    if (dbErr || !dbEvent) {
      console.error('Error saving calendar event to DB:', dbErr);
      await finishAgentActionEffect({ clientId: client.id, id: actionClaim.id, status: 'manual_review', error: dbErr });
      return NextResponse.json({ error: 'Failed to record booking in database.' }, { status: 500 });
    }

    // 4. Save/Update chat_session for lead attribution
    const { data: existingSession, error: sessionLookupError } = await supabaseAdmin
      .from('chat_sessions')
      .select('id')
      .eq('client_id', client.id)
      .eq('lead_phone', phone)
      .maybeSingle();

    let attributionError: unknown = sessionLookupError;
    if (sessionLookupError) {
      // The booking is already persisted; do not guess whether to insert or update attribution.
    } else if (existingSession) {
      const { error: updateSessionError } = await supabaseAdmin
        .from('chat_sessions')
        .update({
          utm_source: typeof utm_source === 'string' ? sanitizePromptInput(utm_source).slice(0, 100) : undefined,
          utm_medium: typeof utm_medium === 'string' ? sanitizePromptInput(utm_medium).slice(0, 100) : undefined,
          utm_campaign: typeof utm_campaign === 'string' ? sanitizePromptInput(utm_campaign).slice(0, 200) : undefined,
          fbclid: typeof fbclid === 'string' ? sanitizePromptInput(fbclid).slice(0, 500) : undefined,
          gclid: typeof gclid === 'string' ? sanitizePromptInput(gclid).slice(0, 500) : undefined,
          state: { status: bookingStatus === 'scheduled' ? 'completed' : bookingStatus, leadName: name, attendeeEmail: email }
        })
        .eq('id', existingSession.id);
      attributionError = updateSessionError;
    } else {
      const { error: insertSessionError } = await supabaseAdmin
        .from('chat_sessions')
        .insert({
          client_id: client.id,
          lead_phone: phone,
          history: [{ role: 'user', text: `Solicitação de agendamento via Landing Page por ${name} (${bookingStatus})` }],
          state: { status: bookingStatus === 'scheduled' ? 'completed' : bookingStatus, leadName: name, attendeeEmail: email },
          utm_source: typeof utm_source === 'string' && utm_source ? sanitizePromptInput(utm_source).slice(0, 100) : 'organic',
          utm_medium: typeof utm_medium === 'string' && utm_medium ? sanitizePromptInput(utm_medium).slice(0, 100) : 'landing_page',
          utm_campaign: typeof utm_campaign === 'string' ? sanitizePromptInput(utm_campaign).slice(0, 200) : undefined,
          fbclid: typeof fbclid === 'string' ? sanitizePromptInput(fbclid).slice(0, 500) : undefined,
          gclid: typeof gclid === 'string' ? sanitizePromptInput(gclid).slice(0, 500) : undefined,
        });
      attributionError = insertSessionError;
    }

    if (attributionError) {
      await finishAgentActionEffect({ clientId: client.id, id: actionClaim.id, status: 'manual_review', error: attributionError });
      return NextResponse.json({
        success: false,
        partial: true,
        status: bookingStatus,
        booking: dbEvent,
        error: 'Agendamento registrado, mas a atribuição do lead exige reconciliação manual.',
      }, { status: 207 });
    }

    await finishAgentActionEffect({
      clientId: client.id,
      id: actionClaim.id,
      status: bookingStatus === 'scheduled' ? 'completed' : bookingStatus === 'simulated' ? 'simulated' : 'manual_review',
    });

    return NextResponse.json({
      success: bookingStatus === 'scheduled',
      status: bookingStatus,
      booking: dbEvent,
    }, { status: bookingStatus === 'scheduled' ? 201 : 202 });

  } catch (error) {
    console.error('Calendar booking API error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
