import { google } from 'googleapis';
import { isExplicitTestMode } from './runtime-mode';

const serviceAccountEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || '';
const privateKey = (process.env.GOOGLE_PRIVATE_KEY || '').replace(/\\n/g, '\n');

const SCOPES = ['https://www.googleapis.com/auth/calendar'];

export interface CalendarEventResponse {
  id: string;
  status: 'simulated' | 'delivered';
  htmlLink?: string | null;
  icsContent?: string;
}

/**
 * Generates an iCal (.ics) string with METHOD:REQUEST for cross-platform calendar synchronization (iOS, Android, Outlook, Google).
 */
export function generateIcsContent(details: {
  summary: string;
  description: string;
  startTime: Date;
  endTime: Date;
  organizerEmail?: string;
  attendeeEmail?: string;
  location?: string;
  eventId?: string;
}): string {
  const formatDate = (date: Date) => {
    const d = new Date(date);
    return d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  };

  const now = formatDate(new Date());
  const start = formatDate(details.startTime);
  const end = formatDate(details.endTime);
  const uid = details.eventId ? `zelo-${details.eventId}@zelo.ai` : `zelo-${Date.now()}-${Math.random().toString(36).substring(2, 7)}@zelo.ai`;
  const cleanSummary = details.summary.replace(/\n/g, ' ');
  const cleanDescription = details.description.replace(/\r?\n/g, '\\n');

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Zelo.AI//Calendar Sync//PT',
    'CALSCALE:GREGORIAN',
    'METHOD:REQUEST',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${now}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${cleanSummary}`,
    `DESCRIPTION:${cleanDescription}`,
    'STATUS:CONFIRMED',
    'SEQUENCE:0',
  ];

  if (details.organizerEmail) {
    lines.push(`ORGANIZER;CN=Zelo.AI:mailto:${details.organizerEmail}`);
  }
  if (details.attendeeEmail) {
    lines.push(`ATTENDEE;CUTYPE=INDIVIDUAL;ROLE=REQ-PARTICIPANT;PARTSTAT=ACCEPTED;CN=Lead:mailto:${details.attendeeEmail}`);
  }
  if (details.location) {
    lines.push(`LOCATION:${details.location.replace(/\n/g, ' ')}`);
  }

  lines.push('END:VEVENT');
  lines.push('END:VCALENDAR');

  return lines.join('\r\n');
}

function getAuthClient() {
  if (isExplicitTestMode(process.env)) return null;
  if (!serviceAccountEmail || !privateKey) throw new Error('Google Calendar is not configured.');
  return new google.auth.JWT({
    email: serviceAccountEmail,
    key: privateKey,
    scopes: SCOPES,
  });
}

/**
 * Checks busy slots for a client's calendar within a time range.
 */
export async function getCalendarBusySlots(
  calendarId: string,
  timeMin: Date,
  timeMax: Date
): Promise<{ start: string; end: string }[]> {
  const auth = getAuthClient();
  if (!auth) return [];

  const calendar = google.calendar({ version: 'v3', auth });

  try {
    const response = await calendar.freebusy.query({
      requestBody: {
        timeMin: timeMin.toISOString(),
        timeMax: timeMax.toISOString(),
        items: [{ id: calendarId }],
      },
    });

    const busySlots = response.data.calendars?.[calendarId]?.busy || [];
    return busySlots.map((slot) => ({
      start: slot.start || '',
      end: slot.end || '',
    }));
  } catch (error) {
    console.error('Error fetching freebusy data:', error);
    throw error;
  }
}

/**
 * Inserts a new event into the Google Calendar.
 */
export async function createCalendarEvent(
  calendarId: string,
  details: {
    summary: string;
    description: string;
    startTime: Date;
    endTime: Date;
    attendeeEmail?: string;
  }
): Promise<CalendarEventResponse> {
  const icsContent = generateIcsContent({
    summary: details.summary,
    description: details.description,
    startTime: details.startTime,
    endTime: details.endTime,
    attendeeEmail: details.attendeeEmail,
  });

  const auth = getAuthClient();
  if (!auth) {
    // Explicit local test mode only. Callers must not treat this as provider delivery.
    return { 
      id: 'mock-google-event-id-' + Date.now(), 
      status: 'simulated',
      htmlLink: 'https://calendar.google.com',
      icsContent,
    };
  }

  const calendar = google.calendar({ version: 'v3', auth });

  try {
    const response = await calendar.events.insert({
      calendarId,
      requestBody: {
        summary: details.summary,
        description: details.description,
        start: {
          dateTime: details.startTime.toISOString(),
        },
        end: {
          dateTime: details.endTime.toISOString(),
        },
        attendees: details.attendeeEmail ? [{ email: details.attendeeEmail }] : [],
      },
    });

    return {
      id: response.data.id || '',
      status: 'delivered',
      htmlLink: response.data.htmlLink,
      icsContent,
    };
  } catch (error) {
    console.error('Error creating calendar event:', error);
    throw error;
  }
}

/**
 * Updates an existing event in Google Calendar.
 */
export async function updateCalendarEvent(
  calendarId: string,
  eventId: string,
  details: {
    summary?: string;
    description?: string;
    startTime: Date;
    endTime: Date;
    attendeeEmail?: string;
  }
): Promise<CalendarEventResponse> {
  const auth = getAuthClient();
  if (!auth) {
    return {
      id: eventId,
      status: 'simulated',
      htmlLink: 'https://calendar.google.com',
    };
  }

  const calendar = google.calendar({ version: 'v3', auth });

  try {
    const response = await calendar.events.patch({
      calendarId,
      eventId,
      requestBody: {
        ...(details.summary ? { summary: details.summary } : {}),
        ...(details.description ? { description: details.description } : {}),
        start: { dateTime: details.startTime.toISOString() },
        end: { dateTime: details.endTime.toISOString() },
        ...(details.attendeeEmail ? { attendees: [{ email: details.attendeeEmail }] } : {}),
      },
    });

    return {
      id: response.data.id || eventId,
      status: 'delivered',
      htmlLink: response.data.htmlLink,
    };
  } catch (error) {
    console.error('Error updating calendar event:', error);
    throw error;
  }
}

/**
 * Deletes or cancels an event in Google Calendar.
 */
export async function deleteCalendarEvent(
  calendarId: string,
  eventId: string
): Promise<{ status: 'simulated' | 'delivered' | 'failed'; error?: string }> {
  const auth = getAuthClient();
  if (!auth) return { status: 'simulated' };

  const calendar = google.calendar({ version: 'v3', auth });

  try {
    await calendar.events.delete({
      calendarId,
      eventId,
    });
    return { status: 'delivered' };
  } catch (error) {
    console.error('Error deleting calendar event:', error);
    return { status: 'failed', error: error instanceof Error ? error.message : 'Calendar deletion failed.' };
  }
}
