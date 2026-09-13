import { test, expect } from '@playwright/test';
import { NextRequest } from 'next/server';
import { POST as remindersPOST } from '../../src/app/api/cron/reminders/route';
import { processDlqItem } from '../../src/lib/dlq';
import { sendWhatsAppText } from '../../src/lib/whatsapp-notifier';
import { supabaseAdmin } from '../../src/lib/supabase-admin';

test.describe('Job delivery integrity', () => {
  test('WhatsApp transport distinguishes explicit simulation from real misconfiguration', async () => {
    const simulated = await sendWhatsAppText('5511999990000', 'fixture');
    expect(simulated.status).toBe('simulated');

    const previousTest = process.env.ZELO_TEST_MODE;
    const previousPublicTest = process.env.NEXT_PUBLIC_ZELO_TEST_MODE;
    process.env.ZELO_TEST_MODE = 'false';
    process.env.NEXT_PUBLIC_ZELO_TEST_MODE = 'false';
    try {
      const failed = await sendWhatsAppText('5511999990000', 'fixture');
      expect(failed.status).toBe('failed');
    } finally {
      process.env.ZELO_TEST_MODE = previousTest;
      process.env.NEXT_PUBLIC_ZELO_TEST_MODE = previousPublicTest;
    }
  });

  test('simulated reminder never marks sent and a repeated job cannot repeat the effect', async () => {
    const eventId = `reminder-event-${Date.now()}`;
    await supabaseAdmin.from('calendar_events').insert({
      id: eventId,
      client_id: 'mock-client-123',
      lead_name: 'Lead Fixture',
      lead_phone: '5511999990001',
      start_time: new Date(Date.now() + 24 * 60 * 60 * 1_000).toISOString(),
      end_time: new Date(Date.now() + 24.5 * 60 * 60 * 1_000).toISOString(),
      status: 'scheduled',
      reminder_sent_24h: false,
      reminder_sent_2h: false,
      clients: { id: 'mock-client-123', name: 'Minha Empresa', locale: 'pt-BR', timezone: 'America/Sao_Paulo', slug: 'zelo-demo' },
    });

    const request = new NextRequest('http://local/api/cron/reminders', {
      method: 'POST',
      headers: { authorization: `Bearer ${process.env.CRON_SECRET}` },
    });
    const first = await remindersPOST(request);
    const firstBody = await first.json();
    expect(first.status).toBe(200);
    expect(firstBody.processed_24h).toBe(0);
    expect(firstBody.simulated_24h).toBeGreaterThanOrEqual(1);

    const second = await remindersPOST(new NextRequest('http://local/api/cron/reminders', {
      method: 'POST',
      headers: { authorization: `Bearer ${process.env.CRON_SECRET}` },
    }));
    const secondBody = await second.json();
    expect(secondBody.simulated_24h).toBe(0);
    expect(secondBody.duplicates).toBeGreaterThanOrEqual(1);

    const { data: event } = await supabaseAdmin.from('calendar_events').select('*').eq('id', eventId).maybeSingle();
    expect(event.reminder_sent_24h).toBe(false);
    const { data: ledger } = await supabaseAdmin
      .from('outbound_delivery_effects')
      .select('*')
      .eq('object_id', eventId);
    expect(ledger).toHaveLength(1);
    expect(ledger[0].status).toBe('simulated');
  });

  test('high-risk DLQ channels fail closed for manual reconciliation', async () => {
    for (const channel of ['whatsapp', 'instagram', 'meta_lead_ads', 'google_lead_ads', 'mercadopago']) {
      const result = await processDlqItem({
        id: `dlq-${channel}`,
        client_id: 'mock-client-123',
        channel,
        payload: {},
        attempts: 1,
        status: 'pending',
      });
      expect(result.success).toBe(false);
      expect(result.error).toMatch(/manual|never replayed/i);
    }
  });
});
