import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { createCalendarEvent } from '@/lib/google-calendar';
import { createRateLimiter, sanitizePromptInput } from '@/lib/security';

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

    const slug = sanitizePromptInput(rawSlug);
    const name = sanitizePromptInput(rawName);
    const phone = sanitizePromptInput(rawPhone);
    const email = sanitizePromptInput(rawEmail);

    // 1. Fetch Client
    const { data: clientData, error: clientErr } = await supabaseAdmin
      .from('clients')
      .select('id, google_calendar_id, name')
      .eq('slug', slug)
      .maybeSingle();

    let client = clientData;

    if (clientErr || !client) {
      const { data: defaultClient } = await supabaseAdmin
        .from('clients')
        .select('id, google_calendar_id, name')
        .limit(1)
        .maybeSingle();
      client = defaultClient;
    }

    if (!client) {
      console.error('Error fetching client for booking:', clientErr);
      return NextResponse.json({ error: 'Client not found.' }, { status: 404 });
    }

    let googleEventId = null;

    // 2. Create Google Calendar Event
    if (client.google_calendar_id) {
      try {
        const details = {
          summary: `Agendamento - ${name}`,
          description: `Lead: ${name}\nWhatsApp: ${phone}\nEmail: ${email}`,
          startTime: new Date(slotStart),
          endTime: new Date(slotEnd),
          attendeeEmail: email,
        };

        const calendarEvent = await createCalendarEvent(client.google_calendar_id, details);
        googleEventId = calendarEvent.id;
      } catch (calErr) {
        console.error('Error inserting event into Google Calendar:', calErr);
        // Continue and save it locally even if Google Calendar fails, to be resilient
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
        status: 'scheduled',
      })
      .select()
      .single();

    if (dbErr || !dbEvent) {
      console.error('Error saving calendar event to DB:', dbErr);
      return NextResponse.json({ error: 'Failed to record booking in database.' }, { status: 500 });
    }

    // 4. Save/Update chat_session for lead attribution
    const { data: existingSession } = await supabaseAdmin
      .from('chat_sessions')
      .select('id')
      .eq('client_id', client.id)
      .eq('lead_phone', phone)
      .maybeSingle();

    if (existingSession) {
      await supabaseAdmin
        .from('chat_sessions')
        .update({
          utm_source: utm_source || undefined,
          utm_medium: utm_medium || undefined,
          utm_campaign: utm_campaign || undefined,
          fbclid: fbclid || undefined,
          gclid: gclid || undefined,
          state: { status: 'completed', leadName: name, attendeeEmail: email }
        })
        .eq('id', existingSession.id);
    } else {
      await supabaseAdmin
        .from('chat_sessions')
        .insert({
          client_id: client.id,
          lead_phone: phone,
          history: [{ role: 'user', text: `Agendamento realizado via Landing Page por ${name}` }],
          state: { status: 'completed', leadName: name, attendeeEmail: email },
          utm_source: utm_source || 'organic',
          utm_medium: utm_medium || 'landing_page',
          utm_campaign: utm_campaign || undefined,
          fbclid: fbclid || undefined,
          gclid: gclid || undefined,
        });
    }

    return NextResponse.json({
      success: true,
      booking: dbEvent,
    }, { status: 201 });

  } catch (error) {
    console.error('Calendar booking API error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
