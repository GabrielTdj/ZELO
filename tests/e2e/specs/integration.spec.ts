import { test, expect } from '@playwright/test';

const leadPhone = '5511999998888';
const clientId = 'mock-client-123';
const slug = 'zelo-demo';
const evolutionWebhookSecrets = JSON.parse(process.env.EVOLUTION_WEBHOOK_SECRETS_JSON || '{}') as Record<string, string>;
const evolutionWebhookSecret = evolutionWebhookSecrets[slug];

if (!evolutionWebhookSecret) {
  throw new Error('The isolated E2E environment must configure the zelo-demo Evolution webhook secret.');
}

test.describe('Cross-Feature Integration Flow', () => {
  test.describe.configure({ mode: 'serial' });

  test('Test 9.1: Full Lead Booking Journey (Qualification, Scheduling, Google Calendar booking, DB Assertions)', async ({ request }) => {

    // 1. Reset simulation chat session
    let res = await request.post('/api/whatsapp/simulate', {
      data: { clientId, leadPhone, action: 'reset' }
    });
    expect(res.status()).toBe(200);

    // 2. Lead provides name
    res = await request.post('/api/whatsapp/simulate', {
      data: { clientId, leadPhone, messageText: 'Olá, me chamo Roberta Ramos' }
    });
    let body = await res.json();
    expect(body.reply).toContain('Roberta');

    // 3. Lead states reason for booking
    res = await request.post('/api/whatsapp/simulate', {
      data: { clientId, leadPhone, messageText: 'Quero fazer limpeza de pele' }
    });
    body = await res.json();
    expect(body.status).toBe('scheduling');
    expect(body.reply.length).toBeGreaterThan(10);


    // 4. Fetch available slots from API directly
    const fbRes = await request.get(`/api/calendar/freebusy?slug=${slug}`);
    expect(fbRes.status()).toBe(200);

    // 5. Lead chooses option 1
    res = await request.post('/api/whatsapp/simulate', {
      data: { clientId, leadPhone, messageText: 'Prefiro a opção 1' }
    });
    body = await res.json();
    expect(['completed', 'confirming']).toContain(body.status);
    expect(body.reply).toMatch(/agendei|confirmado|book|cita|horário|perfeito/i);

    // If status is confirming, provide lead email to finalize booking
    if (body.status === 'confirming') {
      res = await request.post('/api/whatsapp/simulate', {
        data: { clientId, leadPhone, messageText: 'roberta.ramos@email.com' }
      });
      body = await res.json();
      expect(body.status).toBe('completed');
    }

    // 6. Assert booking is stored in calendar_events table in mock DB
    const dbRes = await request.get('/api/mock-db?table=calendar_events');
    const dbData = await dbRes.json();
    const events = dbData.data || [];
    const booking = events.find((e: any) => e.lead_phone === leadPhone || e.lead_name === 'Roberta Ramos');
    expect(booking).toBeTruthy();
    expect(booking.status).toBe('simulated');
    expect(booking.start_time).toBeTruthy();
  });

  test('Test 9.2: Human resolution enters quarantine and is not auto-activated', async ({ request }) => {
    // 1. Reset state & Clear FAQ base
    await request.post('/api/whatsapp/simulate', {
      data: { clientId, leadPhone, action: 'reset' }
    });
    await request.post('/api/mock-db', {
      data: { table: 'faq_base', data: [] }
    });
    await request.post('/api/mock-db', { data: { table: 'memory_review_queue', data: [] } });

    // 2. Set status to escalated
    await request.post('/api/whatsapp/simulate', {
      data: { clientId, leadPhone, action: 'update_status', newStatus: 'escalated' }
    });

    // 3. User message in history
    await request.post('/api/whatsapp/simulate', {
      data: { clientId, leadPhone, messageText: 'Vocês aceitam Pix?' }
    });

    // Set status to escalated again
    await request.post('/api/whatsapp/simulate', {
      data: { clientId, leadPhone, action: 'update_status', newStatus: 'escalated' }
    });

    // Send clerk webhook reply
    const payload = {
      instance: 'zelo-demo',
      data: {
        key: {
          remoteJid: `${leadPhone}@s.whatsapp.net`,
          fromMe: true
        },
        message: {
          conversation: 'Sim, aceitamos Pix e Cartão de crédito.'
        }
      }
    };

    const webhookRes = await request.post(`/api/whatsapp/webhook?slug=${slug}`, {
      data: payload,
      headers: {
        'x-evolution-secret': evolutionWebhookSecret
      }
    });
    expect(webhookRes.status()).toBe(200);

    // 4. Assert FAQ was extracted into review quarantine, not the active FAQ base
    const dbRes = await request.get('/api/mock-db?table=memory_review_queue');
    const dbData = await dbRes.json();
    const candidates = dbData.data || [];
    expect(candidates.length).toBeGreaterThan(0);

    const faq = candidates[0];
    expect(faq.content.question.toLowerCase()).toContain('pix');
    expect(faq.content.answer).toContain('Pix e Cartão');
    expect(faq.status).toBe('pending');
    const activeFaqRes = await request.get('/api/mock-db?table=faq_base');
    expect(((await activeFaqRes.json()).data || [])).toHaveLength(0);

    // 5. Re-qualify session
    await request.post('/api/whatsapp/simulate', {
      data: { clientId, leadPhone, action: 'update_status', newStatus: 'qualifying' }
    });

    // 6. Ask again: pending memory must not be used as active knowledge or create a PIX effect.
    const res = await request.post('/api/whatsapp/simulate', {
      data: { clientId, leadPhone, messageText: 'Vocês aceitam Pix?' }
    });
    const body = await res.json();
    expect(body.status).toBe('escalated');
    expect(body.action).toBe('escalate');
  });

  test('Test 9.3: Marketing Content Lifecycle (Generate, Manual Update, No Invented Rule, Simulated Rendering Without Caching)', async ({ request }) => {
    // 1. Request new post generation
    let res = await request.post('/api/content/generate', {
      data: { clientId, postType: 'carousel' },
      timeout: 30000
    });

    expect(res.status()).toBe(200);
    let body = await res.json();
    const generatedPost = body.post;
    expect(generatedPost?.id).toBeTruthy();

    // Clear client rules to verify brand rule extraction
    const clientRes = await request.get('/api/mock-db?table=clients');
    const clientData = await clientRes.json();
    const clients = clientData.data || [];
    if (clients.length > 0) {
      clients[0].feedback_rules = [];
      await request.post('/api/mock-db', {
        data: { table: 'clients', data: clients }
      });
    }
    await request.post('/api/mock-db', { data: { table: 'memory_review_queue', data: [] } });

    // 2. Call update content API
    const editedDraft = {
      slides: [
        { slideNumber: 1, title: 'Cuide da sua pele no inverno', body: 'Dica científica importante' }
      ],
      caption: 'Legenda editada. Evite termos bobos e foque em evidências reais.'
    };

    res = await request.post('/api/content/update', {
      data: { postId: generatedPost.id, editedDraft }
    });
    expect(res.status()).toBe(200);

    // 3. No real model evidence exists in the local runner, so no rule is invented.
    const checkRes = await request.get('/api/mock-db?table=memory_review_queue');
    const checkData = await checkRes.json();
    const candidates = checkData.data || [];
    expect(candidates.some((candidate: any) => candidate.candidate_type === 'tone_rule')).toBe(false);

    // 4. Render slide and assert PNG response
    res = await request.get(`/api/content/render?postId=${generatedPost.id}&slideIndex=0`, {
      headers: { Accept: 'image/png' }
    });
    expect(res.status()).toBe(200);
    expect(res.headers()['content-type']).toContain('image/png');

    // 5. A simulated renderer response is explicit and must not be persisted
    // as if a real image had been rendered.
    expect(res.headers()['x-zelo-render-status']).toBe('simulated');
    const verifyRes = await request.get('/api/mock-db?table=instagram_posts');
    const verifyData = await verifyRes.json();
    const posts = verifyData.data || [];
    const post = posts.find((p: any) => p.id === generatedPost.id);
    expect(post).toBeTruthy();
    expect(post.content_draft.rendered_slides_status).toBe('simulated');
    expect(post.content_draft.rendered_slides).toBeUndefined();
  });

  test('Test 9.4: Observed Report Compilation (Database seeding, Cron trigger, no fabricated financials)', async ({ request }) => {
    // 1. Seed DB with specific appointments
    const currentEventsRes = await request.get('/api/mock-db?table=calendar_events');
    const currentEventsData = await currentEventsRes.json();
    const currentEvents = currentEventsData.data || [];

    const newEvents = [
      ...currentEvents,
      {
        id: 'integration-test-event-1',
        client_id: clientId,
        lead_name: 'Marcos Silva',
        lead_phone: '+55 11 99999-7777',
        start_time: new Date(Date.now() - 2 * 3600000).toISOString(),
        end_time: new Date(Date.now() - 1.5 * 3600000).toISOString(),
        status: 'scheduled',
        is_recovered: true,
        created_at: new Date().toISOString()
      }
    ];

    await request.post('/api/mock-db', {
      data: { table: 'calendar_events', data: newEvents }
    });

    // 2. Trigger report cron
    const cronSecret = process.env.CRON_SECRET || 'zelo_cron_secret_valida_123';
    const res = await request.get('/api/cron/report', {
      headers: { 'Authorization': `Bearer ${cronSecret}` }
    });
    expect(res.status()).toBe(200);

    const body = await res.json();
    expect(body.success).toBe(true);
    expect(Array.isArray(body.reports)).toBe(true);

    // 3. Find report for demo client
    const report = body.reports.find((r: any) => r.clientId === clientId);
    expect(report).toBeTruthy();

    // 4. Assert observed metrics and explicit financial evidence gap.
    const { metrics, financials } = report;
    expect(metrics.newAppointments).toBeGreaterThanOrEqual(1);
    expect(financials.status).toBe('not_calculated');
    expect(financials).not.toHaveProperty('estimatedRevenue');
    expect(report.delivery.status).toBe('not_requested');
  });
});
