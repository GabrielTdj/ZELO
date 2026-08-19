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
        updated_at: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString()
      }
    ];

    await request.post('/api/mock-db', {
      data: { table: 'chat_sessions', data: sessions }
    });

    const res = await request.get('/api/cron/followup', { headers: authHeaders });
    expect(res.status()).toBe(200);

    const body = await res.json();
    expect(body.processedCount).toBe(1);
    expect(body.processed[0].phone).toBe('5511999994567');
  });

  test('Test 8.3: Verify followup cron creates follow-up messages', async ({ request }) => {
    const dbRes = await request.get('/api/mock-db?table=chat_sessions');
    const dbData = await dbRes.json();
    const sessions = dbData.data || [];

    const session = sessions.find((s: any) => s.id === 'mock-inactive-session-456');
    expect(session).toBeTruthy();
    expect(session.followup_status).toBe('sent');

    const history = session.history || [];
    expect(history.length).toBe(2);
    expect(history[1].role).toBe('model');
    expect(history[1].text).toContain('Olá! Percebi que nossa conversa');
  });

  test('Test 8.4: Run report cron and verify 200 status', async ({ request }) => {
    const res = await request.get('/api/cron/report', { headers: authHeaders });
    expect(res.status()).toBe(200);
  });

  test('Test 8.5: Verify report cron returns compiled ROI analysis and metrics count', async ({ request }) => {
    const res = await request.get('/api/cron/report', { headers: authHeaders });
    expect(res.status()).toBe(200);

    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.reportsCount).toBeGreaterThanOrEqual(1);

    const report = body.reports[0];
    expect(['Minha Empresa', 'Zelo Demo Client']).toContain(report.clientName);

    const metrics = report.metrics;
    expect(typeof metrics.newAppointments).toBe('number');
    expect(typeof metrics.chatsEngaged).toBe('number');
    expect(typeof metrics.postsCreated).toBe('number');

    const financials = report.financials;
    expect(typeof financials.estimatedRevenue).toBe('number');
    expect(typeof financials.operationalSavings).toBe('number');
    expect(typeof financials.netRoi).toBe('number');

    expect(report.aiInsights).toContain('Dica de Crescimento:');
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
    expect(body.processedCount).toBeGreaterThanOrEqual(1);

    const processedSession = body.processed.find((p: any) => p.phone === '5511988887890');
    expect(processedSession).toBeTruthy();
    expect(processedSession.message).toBeDefined();
    expect(typeof processedSession.message).toBe('string');
  });

  test('Test 8.8: Verify winback cron updates winback_status to winback_sent and prevents duplicate dispatches', async ({ request }) => {
    // Second run should process 0 sessions because winback_status is now winback_sent
    const res = await request.get('/api/cron/winback', { headers: authHeaders });
    expect(res.status()).toBe(200);

    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.processedCount).toBe(0);
  });
});
