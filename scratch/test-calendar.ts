// Test script for Google Calendar integration
// Run with: npx tsx scratch/test-calendar.ts

import * as dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

import { getCalendarBusySlots, createCalendarEvent } from '../src/lib/google-calendar';

async function testCalendar() {
  console.log('--- STARTING GOOGLE CALENDAR TEST ---');

  const testCalendarId = process.env.GOOGLE_CALENDAR_ID || 'primary';
  const now = new Date();
  const timeMin = new Date(now);
  const timeMax = new Date(now);
  timeMax.setDate(timeMax.getDate() + 3); // check next 3 days

  console.log(`\n1. Fetching busy slots for calendar ID: "${testCalendarId}"...`);
  const busySlots = await getCalendarBusySlots(testCalendarId, timeMin, timeMax);
  console.log('Busy Slots found:', busySlots);

  console.log('\n2. Creating a mock appointment...');
  const start = new Date(now);
  start.setDate(start.getDate() + 1); // tomorrow
  start.setHours(14, 0, 0, 0); // 14:00
  
  const end = new Date(start);
  end.setHours(15, 0, 0, 0); // 15:00

  try {
    const event = await createCalendarEvent(testCalendarId, {
      summary: 'Avaliação Estética - Lead Teste',
      description: 'Consulta agendada via script de teste local.',
      startTime: start,
      endTime: end,
    });
    console.log('✅ Event Created Successfully! Google Event ID:', event.id);
  } catch (error) {
    console.error('❌ Failed to create calendar event:', error);
  }

  console.log('\n--- GOOGLE CALENDAR TEST COMPLETED ---');
}

testCalendar().catch(console.error);
