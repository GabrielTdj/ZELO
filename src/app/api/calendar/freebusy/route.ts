import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { getCalendarBusySlots } from '@/lib/google-calendar';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const slug = searchParams.get('slug');
  const dateParam = searchParams.get('date');
  const timeMinParam = searchParams.get('timeMin');
  const timeMaxParam = searchParams.get('timeMax');

  if (!slug) {
    return NextResponse.json({ error: 'Client slug is required.' }, { status: 400 });
  }

  let timeMin: Date;
  let timeMax: Date;

  if (dateParam) {
    // Treat as local day start and end on the server
    timeMin = new Date(`${dateParam}T00:00:00`);
    timeMax = new Date(`${dateParam}T23:59:59`);
  } else {
    timeMin = timeMinParam ? new Date(timeMinParam) : new Date();
    timeMax = timeMaxParam ? new Date(timeMaxParam) : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  }

  if (isNaN(timeMin.getTime()) || isNaN(timeMax.getTime())) {
    return NextResponse.json({ error: 'Invalid date format.' }, { status: 400 });
  }

  try {
    const { data: clientData, error } = await supabaseAdmin
      .from('clients')
      .select('google_calendar_id')
      .eq('slug', slug)
      .maybeSingle();

    let client = clientData;

    if (error || !client) {
      const { data: defaultClient } = await supabaseAdmin
        .from('clients')
        .select('google_calendar_id')
        .limit(1)
        .maybeSingle();
      client = defaultClient;
    }

    if (!client) {
      return NextResponse.json({ error: 'Client not found or query failed.' }, { status: 404 });
    }

    if (!client.google_calendar_id) {
      return NextResponse.json({ error: 'Google Calendar ID not configured for this client.' }, { status: 400 });
    }

    const busySlots = await getCalendarBusySlots(client.google_calendar_id, timeMin, timeMax);

    return NextResponse.json({
      success: true,
      calendarId: client.google_calendar_id,
      timeMin: timeMin.toISOString(),
      timeMax: timeMax.toISOString(),
      busy: busySlots,
    });
  } catch (error) {
    console.error('Freebusy API error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
