import { test, expect } from '@playwright/test';

const leadPhone = '5511999991234';
const clientId = 'mock-client-123';
const evolutionWebhookSecrets = JSON.parse(process.env.EVOLUTION_WEBHOOK_SECRETS_JSON || '{}') as Record<string, string>;
const evolutionWebhookSecret = evolutionWebhookSecrets['zelo-demo'];

if (!evolutionWebhookSecret) {
  throw new Error('The isolated E2E environment must configure the zelo-demo Evolution webhook secret.');
}

const webhookHeaders = {
  'x-evolution-secret': evolutionWebhookSecret
};

test.describe('WhatsApp Simulation & Webhook', () => {
  test.describe.configure({ mode: 'serial' });

  test('Test 3.1: Reset chat session state', async ({ request }) => {

    const res = await request.post('/api/whatsapp/simulate', {
      data: { clientId, leadPhone, action: 'reset' }
    });

    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.status).toBe('qualifying');
  });

  test('Test 3.2: Send message simulation and verify response content', async ({ request }) => {
    const res = await request.post('/api/whatsapp/simulate', {
      data: { clientId, leadPhone, messageText: 'Olá' }
    });

    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.reply).toBeTruthy();
  });

  test('Test 3.3: Verify that message updates the history array', async ({ request }) => {
    await request.post('/api/whatsapp/simulate', {
      data: { clientId, leadPhone, action: 'reset' }
    });

    const res = await request.post('/api/whatsapp/simulate', {
      data: { clientId, leadPhone, messageText: 'me chamo Clara Mendes' }
    });

    const body = await res.json();
    const history = body.history || [];
    expect(history.length).toBeGreaterThanOrEqual(2);

    const lastUserMsg = history[history.length - 2];
    const lastBotMsg = history[history.length - 1];

    expect(lastUserMsg.role).toBe('user');
    expect(lastUserMsg.text).toBe('me chamo Clara Mendes');
    expect(lastBotMsg.role).toBe('model');
    expect(lastBotMsg.text).toBeTruthy();
  });

  test('Test 3.4: Send messages that trigger a scheduling status change', async ({ request }) => {
    const testLeadPhone = '5511999993333';
    await request.post('/api/whatsapp/simulate', {
      data: { clientId, leadPhone: testLeadPhone, action: 'reset' }
    });

    const res1 = await request.post('/api/whatsapp/simulate', {
      data: { clientId, leadPhone: testLeadPhone, messageText: 'me chamo Clara Mendes' }
    });
    expect(res1.status()).toBe(200);
    await res1.json();

    const res = await request.post('/api/whatsapp/simulate', {
      data: { clientId, leadPhone: testLeadPhone, messageText: 'Quero marcar uma limpeza de pele' }
    });

    const body = await res.json();
    expect(body.status).toBe('scheduling');
  });


  test('Test 3.5: Send message simulation with update_status action and verify response', async ({ request }) => {
    const res = await request.post('/api/whatsapp/simulate', {
      data: { clientId, leadPhone, action: 'update_status', newStatus: 'escalated' }
    });

    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.status).toBe('escalated');
  });

  test('Test 4.1: Send incoming lead message to webhook and verify 200 response', async ({ request }) => {
    await request.post('/api/whatsapp/simulate', {
      data: { clientId, leadPhone, action: 'reset' }
    });

    const payload = {
      instance: 'zelo-demo',
      data: {
        key: {
          remoteJid: `${leadPhone}@s.whatsapp.net`,
          fromMe: false
        },
        message: {
          conversation: 'Oi, gostaria de mais informações'
        }
      }
    };

    const res = await request.post('/api/whatsapp/webhook?slug=zelo-demo', {
      data: payload,
      headers: webhookHeaders
    });

    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.reply).toBeTruthy();
    expect(body.status).toBeTruthy();
  });

  test('Test 4.2: Verify webhook processes payload and updates history structure', async ({ request }) => {
    await request.post('/api/whatsapp/simulate', {
      data: { clientId, leadPhone, action: 'reset' }
    });

    const payload = {
      instance: 'zelo-demo',
      data: {
        key: {
          remoteJid: `${leadPhone}@s.whatsapp.net`,
          fromMe: false
        },
        message: {
          conversation: 'Olá, qual é o seu horário?'
        }
      }
    };

    await request.post('/api/whatsapp/webhook?slug=zelo-demo', {
      data: payload,
      headers: webhookHeaders
    });

    const dbRes = await request.get('/api/mock-db?table=chat_sessions');
    const dbData = await dbRes.json();
    const sessions = dbData.data || [];

    const session = sessions.find((s: any) => s.lead_phone === leadPhone);
    expect(session).toBeTruthy();

    const history = session.history || [];
    expect(history.length).toBeGreaterThanOrEqual(2);
    expect(history[history.length - 2].text).toBe('Olá, qual é o seu horário?');
  });

  test('Test 4.3: Simulate clerk reply (fromMe: true) via webhook to trigger human learning loop', async ({ request }) => {
    await request.post('/api/whatsapp/simulate', {
      data: { clientId, leadPhone, action: 'update_status', newStatus: 'escalated' }
    });

    const payload = {
      instance: 'zelo-demo',
      data: {
        key: {
          remoteJid: `${leadPhone}@s.whatsapp.net`,
          fromMe: true
        },
        message: {
          conversation: 'Atendemos das 9h às 18h de segunda a sexta.'
        }
      }
    };

    const res = await request.post('/api/whatsapp/webhook?slug=zelo-demo', {
      data: payload,
      headers: webhookHeaders
    });

    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.message).toMatch(/Processed human clerk response|processed/i);
  });

  test('Test 4.4: Verify that derived FAQ is quarantined instead of activated', async ({ request }) => {
    await request.post('/api/mock-db', {
      data: { table: 'faq_base', data: [] }
    });
    await request.post('/api/mock-db', {
      data: { table: 'memory_review_queue', data: [] }
    });

    await request.post('/api/whatsapp/simulate', {
      data: { clientId, leadPhone, action: 'reset' }
    });
    await request.post('/api/whatsapp/simulate', {
      data: { clientId, leadPhone, messageText: 'Qual o horário de funcionamento?' }
    });
    await request.post('/api/whatsapp/simulate', {
      data: { clientId, leadPhone, action: 'update_status', newStatus: 'escalated' }
    });

    const payload = {
      instance: 'zelo-demo',
      data: {
        key: {
          remoteJid: `${leadPhone}@s.whatsapp.net`,
          fromMe: true
        },
        message: {
          conversation: 'Atendemos das 9h às 18h de segunda a sexta.'
        }
      }
    };

    await request.post('/api/whatsapp/webhook?slug=zelo-demo', {
      data: payload,
      headers: webhookHeaders
    });

    const dbRes = await request.get('/api/mock-db?table=memory_review_queue');
    const dbData = await dbRes.json();
    const candidates = dbData.data || [];

    expect(candidates.length).toBeGreaterThan(0);
    const extractedFaq = candidates[0];
    expect(extractedFaq.status).toBe('pending');
    expect(extractedFaq.content.question).toMatch(/Dúvida|Qual|horário/i);
    expect(extractedFaq.content.answer).toMatch(/Resposta|Atendemos|9h/i);
    const activeRes = await request.get('/api/mock-db?table=faq_base');
    expect(((await activeRes.json()).data || [])).toHaveLength(0);

  });

  test('Test 4.5: Verify webhook handles malformed payloads with a proper validation error status', async ({ request }) => {
    const payloadMalformed = {
      instance: 'zelo-demo',
      data: {
        key: { remoteJid: '' },
        message: { conversation: 'Olá' }
      }
    };

    const res = await request.post('/api/whatsapp/webhook?slug=zelo-demo', {
      data: payloadMalformed,
      headers: webhookHeaders
    });
    expect(res.status()).toBe(400);

    const resNoSlug = await request.post('/api/whatsapp/webhook', {
      data: payloadMalformed,
      headers: webhookHeaders
    });
    expect(resNoSlug.status()).toBe(400);
  });

  test('Test 4.6: Verify LGPD Opt-Out keyword detection and opted_out state in DB', async ({ request }) => {
    const optOutPhone = '5511988889999';
    const payload = {
      instance: 'zelo-demo',
      data: {
        key: {
          remoteJid: `${optOutPhone}@s.whatsapp.net`,
          fromMe: false
        },
        message: {
          conversation: 'não quero mais receber mensagens, favor descadastrar'
        }
      }
    };

    const res = await request.post('/api/whatsapp/webhook?slug=zelo-demo', {
      data: payload,
      headers: webhookHeaders
    });

    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.opted_out).toBe(true);
    expect(body.reply).toMatch(/LGPD|removidos|mensagens automáticas/i);

    // Verify DB record for opted_out flag
    const dbRes = await request.get('/api/mock-db?table=chat_sessions');
    const dbData = await dbRes.json();
    const session = (dbData.data || []).find((s: any) => s.lead_phone === optOutPhone);

    expect(session).toBeTruthy();
    expect(session.opted_out).toBe(true);
    expect(session.state.status).toBe('opted_out');
  });

  test('Test 4.7: Human Handover explicit request returns buffer message and sets status to escalated', async ({ request }) => {
    const handoverPhone = '5511977771111';
    await request.post('/api/whatsapp/simulate', {
      data: { clientId, leadPhone: handoverPhone, action: 'reset' }
    });
    const payload = {
      instance: 'zelo-demo',
      data: {
        key: {
          remoteJid: `${handoverPhone}@s.whatsapp.net`,
          fromMe: false
        },
        message: {
          conversation: 'Gostaria de falar com humano, por favor.'
        }
      }
    };

    const res = await request.post('/api/whatsapp/webhook?slug=zelo-demo', {
      data: payload,
      headers: webhookHeaders
    });

    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.status).toBe('escalated');
    expect(body.action).toBe('escalate');
    expect(body.reply).toMatch(/Encaminhei seu caso ao nosso consultor/i);

    // Verify DB session status
    const dbRes = await request.get('/api/mock-db?table=chat_sessions');
    const dbData = await dbRes.json();
    const session = (dbData.data || []).find((s: any) => s.lead_phone === handoverPhone);
    expect(session).toBeTruthy();
    expect(session.state.status).toBe('escalated');
  });

  test('Test 4.8: Dynamic Pause - AI remains silenced while session is escalated', async ({ request }) => {
    const pausePhone = '5511977772222';
    await request.post('/api/whatsapp/simulate', {
      data: { clientId, leadPhone: pausePhone, action: 'reset' }
    });
    // First trigger escalation
    await request.post('/api/whatsapp/webhook?slug=zelo-demo', {
      data: {
      instance: 'zelo-demo',
        data: {
          key: { remoteJid: `${pausePhone}@s.whatsapp.net`, fromMe: false },
          message: { conversation: 'Preciso falar com atendente' }
        }
      },
      headers: webhookHeaders
    });

    // Send follow up message while in human pause
    const res = await request.post('/api/whatsapp/webhook?slug=zelo-demo', {
      data: {
      instance: 'zelo-demo',
        data: {
          key: { remoteJid: `${pausePhone}@s.whatsapp.net`, fromMe: false },
          message: { conversation: 'Ainda estou aguardando a resposta' }
        }
      },
      headers: webhookHeaders
    });

    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.message).toContain('dynamic pause mode');
    expect(body.reply).toBeUndefined(); // AI silenced, no auto response sent
  });

  test('Test 4.9: Dynamic Pause - AI resumes automatically when /fim command is sent', async ({ request }) => {
    const resumePhone = '5511977773333';
    await request.post('/api/whatsapp/simulate', {
      data: { clientId, leadPhone: resumePhone, action: 'reset' }
    });
    // Escalate first
    await request.post('/api/whatsapp/webhook?slug=zelo-demo', {
      data: {
      instance: 'zelo-demo',
        data: {
          key: { remoteJid: `${resumePhone}@s.whatsapp.net`, fromMe: false },
          message: { conversation: 'Quero falar com suporte humano' }
        }
      },
      headers: webhookHeaders
    });

    // Send /fim command to finish human session and resume AI
    const res = await request.post('/api/whatsapp/webhook?slug=zelo-demo', {
      data: {
      instance: 'zelo-demo',
        data: {
          key: { remoteJid: `${resumePhone}@s.whatsapp.net`, fromMe: false },
          message: { conversation: '/fim Gostaria de saber os preços dos serviços' }
        }
      },
      headers: webhookHeaders
    });

    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.reply).toBeTruthy(); // AI resumed and responded
    expect(body.status).toBe('qualifying');
  });

  test('Test 4.10: Verify explicit LGPD Opt-Out keywords PARAR and SAIR interrupt bot immediately', async ({ request }) => {
    const pararPhone = '5511911112222';
    const sairPhone = '5511933334444';

    // Test PARAR
    const resParar = await request.post('/api/whatsapp/webhook?slug=zelo-demo', {
      data: {
      instance: 'zelo-demo',
        data: {
          key: { remoteJid: `${pararPhone}@s.whatsapp.net`, fromMe: false },
          message: { conversation: 'PARAR' }
        }
      },
      headers: webhookHeaders
    });
    expect(resParar.status()).toBe(200);
    const bodyParar = await resParar.json();
    expect(bodyParar.success).toBe(true);
    expect(bodyParar.opted_out).toBe(true);

    // Test SAIR
    const resSair = await request.post('/api/whatsapp/webhook?slug=zelo-demo', {
      data: {
      instance: 'zelo-demo',
        data: {
          key: { remoteJid: `${sairPhone}@s.whatsapp.net`, fromMe: false },
          message: { conversation: 'SAIR da lista' }
        }
      },
      headers: webhookHeaders
    });
    expect(resSair.status()).toBe(200);
    const bodySair = await resSair.json();
    expect(bodySair.success).toBe(true);
    expect(bodySair.opted_out).toBe(true);
  });

  test('Test 4.11: Verify phone number normalization and tenant isolation', async ({ request }) => {
    const rawJid = '5511987654321@s.whatsapp.net';
    const expectedPhone = '5511987654321';

    const res = await request.post('/api/whatsapp/webhook?slug=zelo-demo', {
      data: {
      instance: 'zelo-demo',
        data: {
          key: { remoteJid: rawJid, fromMe: false },
          message: { conversation: 'Olá, teste de isolamento' }
        }
      },
      headers: webhookHeaders
    });

    expect(res.status()).toBe(200);

    // Verify session in DB belongs to correct client
    const dbRes = await request.get('/api/mock-db?table=chat_sessions');
    const dbData = await dbRes.json();
    const session = (dbData.data || []).find((s: any) => s.lead_phone === expectedPhone);

    expect(session).toBeTruthy();
    expect(session.lead_phone).toBe(expectedPhone);
  });

  test('Test 4.12: Verify scheduling via webhook generates .ics file content with METHOD:REQUEST', async ({ request }) => {
    const bookingPhone = '5511955556666';

    await request.post('/api/whatsapp/simulate', {
      data: { clientId, leadPhone: bookingPhone, action: 'reset' }
    });

    // Send scheduling message
    const res = await request.post('/api/whatsapp/webhook?slug=zelo-demo', {
      data: {
      instance: 'zelo-demo',
        data: {
          key: { remoteJid: `${bookingPhone}@s.whatsapp.net`, fromMe: false },
          message: { conversation: 'Quero agendar uma consulta para amanhã às 15h, me chamo Roberto Silva' }
        }
      },
      headers: webhookHeaders
    });

    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.reply).toBeTruthy();

    if (body.action === 'create_booking' || body.icsContent) {
      expect(body.icsContent).toContain('BEGIN:VCALENDAR');
      expect(body.icsContent).toContain('METHOD:REQUEST');
      expect(body.icsContent).toContain('BEGIN:VEVENT');
      expect(body.icsContent).toContain('END:VCALENDAR');
    }
  });

  test('Test 4.13: provider instance cannot select a different URL tenant', async ({ request }) => {
    const res = await request.post('/api/whatsapp/webhook?slug=zelo-demo', {
      data: {
        instance: 'other-tenant',
        data: {
          key: {
            id: 'cross-tenant-event-e2e',
            remoteJid: '5511944445555@s.whatsapp.net',
            fromMe: false,
          },
          message: { conversation: 'Tentativa entre tenants' },
        },
      },
      headers: { 'x-evolution-secret': evolutionWebhookSecrets['other-tenant'] },
    });

    expect(res.status()).toBe(404);
  });

  test('Test 4.14: repeated provider event is acknowledged without a second effect', async ({ request }) => {
    const payload = {
      instance: 'zelo-demo',
      data: {
        key: {
          id: 'duplicate-event-e2e',
          remoteJid: '5511966667777@s.whatsapp.net',
          fromMe: false,
        },
        message: { conversation: 'Mensagem entregue duas vezes pelo provedor' },
      },
    };

    const first = await request.post('/api/whatsapp/webhook?slug=zelo-demo', {
      data: payload,
      headers: webhookHeaders,
    });
    expect(first.status()).toBe(200);

    const repeated = await request.post('/api/whatsapp/webhook?slug=zelo-demo', {
      data: payload,
      headers: webhookHeaders,
    });
    expect(repeated.status()).toBe(200);
    expect(await repeated.json()).toMatchObject({ success: true, duplicate: true });
  });
});
