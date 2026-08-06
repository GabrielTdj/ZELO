import { google } from 'googleapis';

const serviceAccountEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || '';
const privateKey = (process.env.GOOGLE_PRIVATE_KEY || '').replace(/\\n/g, '\n');

const SCOPES = ['https://www.googleapis.com/auth/calendar'];

export interface CalendarEventResponse {
  id: string;
  status: string;
  htmlLink?: string | null;
}

function getAuthClient() {
  if (!serviceAccountEmail || !privateKey) {
    console.warn('Warning: Google Calendar service account credentials are not configured.');
    return null;
  }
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
    return [];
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
  const auth = getAuthClient();
  if (!auth) {
    // Return mock ID for testing if not configured
    return { 
      id: 'mock-google-event-id-' + Date.now(), 
      status: 'confirmed',
      htmlLink: 'https://calendar.google.com'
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
      status: response.data.status || 'confirmed',
      htmlLink: response.data.htmlLink,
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
      status: 'confirmed',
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
      status: response.data.status || 'confirmed',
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
): Promise<boolean> {
  const auth = getAuthClient();
  if (!auth) return true;

  const calendar = google.calendar({ version: 'v3', auth });

  try {
    await calendar.events.delete({
      calendarId,
      eventId,
    });
    return true;
  } catch (error) {
    console.error('Error deleting calendar event:', error);
    return false;
  }
}

