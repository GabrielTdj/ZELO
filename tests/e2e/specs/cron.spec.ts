import { test, expect } from '@playwright/test';

const cronSecret = process.env.CRON_SECRET || 'placeholder-cron-secret';
const authHeaders = {
  'Authorization': `Bearer ${cronSecret}`
};

test.describe('Automated Cron Jobs', () => {
  test('Test 8.1: Run followup cron and verify 200 status', async ({ request }) => {
    const res = await request.get('/api/cron/followup', { headers: authHeaders });
    expect(res.status()).toBe(200);
  });

  test('Test 8.2: Verify followup cron checks inactive chat sessions', async ({ request }) => {
    const sessions = [
      {
        id: 'mock-inactive-session-456',
        client_id: 'mock-client-123',
        lead_phone: '5511999994567',
        history: [
          { role: 'user', text: 'Quero agendar' }
        ],
        state: { status: 'qualifying' },
        last_interaction_by: 'user',
        last_message_at: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
        followup_status: 'none',
        followup_count: 0,
        opted_out: false,
        clients: { id: 'mock-client-123', name: 'Minha Empresa', slug: 'zelo-demo' },
        updated_at: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString()
      }
    ];

    await request.post('/api/mock-db', {
      data: { table: 'chat_sessions', data: sessions }
    });

    const res = await request.get('/api/cron/followup', { headers: authHeaders });
    expect(res.status()).toBe(200);

    const body = await res.json();
    expect(body.processedCount).toBe(0);
    expect(body.simulatedCount).toBe(1);
    expect(body.simulated[0].sessionId).toBe('mock-inactive-session-456');
  });

  test('Test 8.3: Verify simulated followup does not create delivered business state', async ({ request }) => {
    const dbRes = await request.get('/api/mock-db?table=chat_sessions');
    const dbData = await dbRes.json();
    const sessions = dbData.data || [];

    const session = sessions.find((s: any) => s.id === 'mock-inactive-session-456');
    expect(session).toBeTruthy();
    expect(session.followup_status).toBe('none');

    const history = session.history || [];
    expect(history.length).toBe(1);

    const ledgerRes = await request.get('/api/mock-db?table=outbound_delivery_effects');
    const ledger = (await ledgerRes.json()).data || [];
    expect(ledger.some((entry: any) => entry.object_id === session.id && entry.status === 'simulated')).toBe(true);
  });

  test('Test 8.4: Run report cron and verify 200 status', async ({ request }) => {
    const res = await request.get('/api/cron/report', { headers: authHeaders });
    expect(res.status()).toBe(200);
  });

  test('Test 8.5: Verify report cron returns observed counts without fabricated financials or delivery', async ({ request }) => {
    const res = await request.get('/api/cron/report', { headers: authHeaders });
    expect(res.status()).toBe(200);

    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.reportsCount).toBeGreaterThanOrEqual(1);

    const report = body.reports[0];
    expect(report.clientId).toBe('mock-client-123');
    expect(report.evidence).toBe('observed_database_counts');
    expect(report).not.toHaveProperty('clientName');

    const metrics = report.metrics;
    expect(typeof metrics.newAppointments).toBe('number');
    expect(typeof metrics.chatsEngaged).toBe('number');
    expect(typeof metrics.postsCreated).toBe('number');

    const financials = report.financials;
    expect(financials).toEqual({
      status: 'not_calculated',
      reason: 'Fórmula, parâmetros e catálogo ainda não possuem evidência/aprovação suficientes.',
    });
    expect(report.delivery.status).toBe('not_requested');
    expect(report).not.toHaveProperty('aiInsights');
  });

  test('Test 8.6: Run winback cron and verify 200 status', async ({ request }) => {
    const res = await request.get('/api/cron/winback', { headers: authHeaders });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(typeof body.processedCount).toBe('number');
  });

  test('Test 8.7: Verify winback cron processes no_show and >14d stagnant sessions', async ({ request }) => {
    const testSessions = [
      {
        id: 'mock-winback-session-789',
        client_id: 'mock-client-123',
        lead_phone: '5511988887890',
        history: [
          { role: 'user', text: 'Gostaria de saber o preço' },
          { role: 'model', text: 'A consulta custa R$ 200' }
        ],
        state: { status: 'qualifying', leadName: 'Luciana Mello' },
        winback_status: 'none',
        opted_out: false,
        clients: { id: 'mock-client-123', name: 'Minha Empresa', slug: 'zelo-demo', feedback_rules: [] },
        last_interaction_by: 'model',
        last_message_at: new Date(Date.now() - 15 * 24 * 3600000).toISOString(),
        updated_at: new Date(Date.now() - 15 * 24 * 3600000).toISOString()
      }
    ];

    await request.post('/api/mock-db', {
      data: { table: 'chat_sessions', data: testSessions }
    });

    const res = await request.get('/api/cron/winback', { headers: authHeaders });
    expect(res.status()).toBe(200);

    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.processedCount).toBe(0);
    expect(body.simulatedCount).toBeGreaterThanOrEqual(1);

    const processedSession = body.simulated.find((p: any) => p.sessionId === 'mock-winback-session-789');
    expect(processedSession).toBeTruthy();
    expect(processedSession.message).toBeDefined();
    expect(typeof processedSession.message).toBe('string');
  });

  test('Test 8.8: Verify winback ledger prevents a repeated simulated dispatch without claiming sent', async ({ request }) => {
    const res = await request.get('/api/cron/winback', { headers: authHeaders });
    expect(res.status()).toBe(200);

    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.processedCount).toBe(0);
    expect(body.skippedCount).toBeGreaterThanOrEqual(1);

    const dbRes = await request.get('/api/mock-db?table=chat_sessions');
    const sessions = (await dbRes.json()).data || [];
    expect(sessions.find((s: any) => s.id === 'mock-winback-session-789')?.winback_status).toBe('none');
  });
});
