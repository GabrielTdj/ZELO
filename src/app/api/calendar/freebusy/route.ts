import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { getCalendarBusySlots } from '@/lib/google-calendar';
import { isExplicitTestMode } from '@/lib/runtime-mode';
import { createRateLimiter } from '@/lib/security';

export const dynamic = 'force-dynamic';

const freebusyLimiter = createRateLimiter(30, 60_000);

function zonedLocalToUtc(date: string, endOfDay: boolean, timezone: string): Date {
  const [year, month, day] = date.split('-').map(Number);
  const hour = endOfDay ? 23 : 0;
  const minute = endOfDay ? 59 : 0;
  const second = endOfDay ? 59 : 0;
  const guess = new Date(Date.UTC(year, month - 1, day, hour, minute, second));
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric',
    hour12: false,
  });
  const parts = Object.fromEntries(formatter.formatToParts(guess).map((part) => [part.type, part.value]));
  const represented = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day), Number(parts.hour === '24' ? '00' : parts.hour), Number(parts.minute), Number(parts.second));
  const target = Date.UTC(year, month - 1, day, hour, minute, second);
  return new Date(guess.getTime() + target - represented);
}

export async function GET(request: NextRequest) {
  const clientIp = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'anonymous';
  const rateCheck = freebusyLimiter.check(clientIp);
  if (!rateCheck.allowed) {
    return NextResponse.json(
      { error: 'Muitas consultas de disponibilidade. Tente novamente em alguns momentos.' },
      { status: 429, headers: { 'Retry-After': String(Math.ceil((rateCheck.retryAfterMs || 60_000) / 1_000)) } }
    );
  }

  const { searchParams } = new URL(request.url);
  const slug = searchParams.get('slug');
  const dateParam = searchParams.get('date');
  const timeMinParam = searchParams.get('timeMin');
  const timeMaxParam = searchParams.get('timeMax');

  if (!slug || !/^[a-z0-9-]{1,80}$/i.test(slug)) {
    return NextResponse.json({ error: 'Client slug is required.' }, { status: 400 });
  }
  if (dateParam && !/^\d{4}-\d{2}-\d{2}$/.test(dateParam)) {
    return NextResponse.json({ error: 'Invalid date format.' }, { status: 400 });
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
      .select('google_calendar_id, timezone')
      .eq('slug', slug)
      .maybeSingle();

    if (error || !clientData) {
      return NextResponse.json({ error: 'Client not found.' }, { status: 404 });
    }

    if (!clientData.google_calendar_id) {
      return NextResponse.json({ error: 'Google Calendar ID not configured for this client.' }, { status: 400 });
    }

    if (dateParam) {
      const timezone = clientData.timezone;
      if (typeof timezone !== 'string' || !Intl.supportedValuesOf('timeZone').includes(timezone)) {
        return NextResponse.json({ error: 'Client timezone is not configured.' }, { status: 503 });
      }
      timeMin = zonedLocalToUtc(dateParam, false, timezone);
      timeMax = zonedLocalToUtc(dateParam, true, timezone);
    }
    if (timeMax <= timeMin || timeMax.getTime() - timeMin.getTime() > 31 * 24 * 60 * 60 * 1_000) {
      return NextResponse.json({ error: 'Invalid or excessive time range.' }, { status: 400 });
    }

    if (isExplicitTestMode(process.env)) {
      return NextResponse.json({ success: false, status: 'simulated', busy: [] }, { status: 200 });
    }

    const busySlots = await getCalendarBusySlots(clientData.google_calendar_id, timeMin, timeMax);

    return NextResponse.json({
      success: true,
      status: 'delivered',
      timeMin: timeMin.toISOString(),
      timeMax: timeMax.toISOString(),
      busy: busySlots,
    });
  } catch (error) {
    console.error('Freebusy API error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
