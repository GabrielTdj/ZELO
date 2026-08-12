import { test, expect } from '@playwright/test';
import { generateIcsContent, createCalendarEvent } from '../../src/lib/google-calendar';

test.describe('Google Calendar & iCal Unit Tests (src/lib/google-calendar.ts)', () => {
  test('should generate valid iCal (.ics) string containing METHOD:REQUEST', () => {
    const startTime = new Date('2026-08-10T14:00:00Z');
    const endTime = new Date('2026-08-10T15:00:00Z');
    const summary = 'Consulta de Avaliação - Roberto Silva';
    const description = 'Briefing do lead:\nTelefone: 5511999998888\nScore: quente';
    const attendeeEmail = 'roberto@example.com';

    const ics = generateIcsContent({
      summary,
      description,
      startTime,
      endTime,
      attendeeEmail,
      organizerEmail: 'suporte@zelo.ai',
    });

    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('VERSION:2.0');
    expect(ics).toContain('METHOD:REQUEST');
    expect(ics).toContain('BEGIN:VEVENT');
    expect(ics).toContain('SUMMARY:Consulta de Avaliação - Roberto Silva');
    expect(ics).toContain('ATTENDEE;CUTYPE=INDIVIDUAL;ROLE=REQ-PARTICIPANT;PARTSTAT=ACCEPTED;CN=Lead:mailto:roberto@example.com');
    expect(ics).toContain('ORGANIZER;CN=Zelo.AI:mailto:suporte@zelo.ai');
    expect(ics).toContain('STATUS:CONFIRMED');
    expect(ics).toContain('END:VEVENT');
    expect(ics).toContain('END:VCALENDAR');
  });

  test('createCalendarEvent should return icsContent with METHOD:REQUEST in mock/fallback mode', async () => {
    const res = await createCalendarEvent('primary', {
      summary: 'Reunião Inicial',
      description: 'Descrição de teste',
      startTime: new Date('2026-08-11T10:00:00Z'),
      endTime: new Date('2026-08-11T11:00:00Z'),
      attendeeEmail: 'lead@example.com',
    });

    expect(res.id).toBeTruthy();
    expect(res.status).toBe('confirmed');
    expect(res.icsContent).toBeDefined();
    expect(res.icsContent).toContain('METHOD:REQUEST');
    expect(res.icsContent).toContain('BEGIN:VCALENDAR');
  });
});
