import { test, expect } from '@playwright/test';

const slug = 'zelo-demo';

test.describe('Calendar Booking', () => {
  test('Test 7.1: Query free/busy slots and verify busy list format', async ({ request }) => {
    const res = await request.get(`/api/calendar/freebusy?slug=${slug}`);

    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(Array.isArray(body.busy)).toBe(true);
  });

  test('Test 7.2: Verify unconfigured calendar slug returns empty array', async ({ request }) => {
    const res = await request.get(`/api/calendar/freebusy?slug=${slug}`);

    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.busy).toHaveLength(0);
  });

  test('Test 7.3: Book a time slot and verify 200/201 response', async ({ request }) => {
    const start = new Date();
    start.setDate(start.getDate() + 2);
    start.setHours(10, 0, 0, 0);
    const end = new Date(start);
    end.setHours(11, 0, 0, 0);

    const res = await request.post('/api/calendar/book', {
      data: {
        slug,
        name: 'Lucas Nogueira',
        phone: '+55 11 98888-8888',
        email: 'lucas@gmail.com',
        slotStart: start.toISOString(),
        slotEnd: end.toISOString()
      }
    });

    expect([200, 201]).toContain(res.status());
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.booking).toBeTruthy();
  });

  test('Test 7.4: Verify booking creates record in database', async ({ request }) => {
    const start = new Date();
    start.setDate(start.getDate() + 3);
    start.setHours(15, 0, 0, 0);
    const end = new Date(start);
    end.setHours(16, 0, 0, 0);

    const res = await request.post('/api/calendar/book', {
      data: {
        slug,
        name: 'Marina Silva',
        phone: '+55 11 97777-7777',
        email: 'marina@gmail.com',
        slotStart: start.toISOString(),
        slotEnd: end.toISOString()
      }
    });

    const body = await res.json();
    const bookingId = body.booking?.id;
    expect(bookingId).toBeTruthy();

    const dbRes = await request.get('/api/mock-db?table=calendar_events');
    const dbData = await dbRes.json();
    const storedEvents = dbData.data || [];

    const found = storedEvents.find((e: any) => e.id === bookingId);
    expect(found).toBeTruthy();
    expect(found.lead_name).toBe('Marina Silva');
    expect(found.lead_phone).toBe('+55 11 97777-7777');
  });

  test('Test 7.5: Verify booking with missing/invalid parameters returns error', async ({ request }) => {
    const res = await request.post('/api/calendar/book', {
      data: {
        slug,
        name: 'Incompleto',
        slotStart: new Date().toISOString(),
        slotEnd: new Date().toISOString()
      }
    });

    expect(res.status()).toBe(400);
  });
});
