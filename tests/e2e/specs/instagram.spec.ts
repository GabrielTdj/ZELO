import { test, expect } from '@playwright/test';
import crypto from 'crypto';

const senderIgsid = 'igsid_user_9999';
const expectedChallenge = 'test_challenge_98765';
function requireTestSecret(name: 'META_APP_SECRET' | 'META_VERIFY_TOKEN'): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`The isolated E2E environment must configure ${name}.`);
  }
  return value;
}
const metaSecret = requireTestSecret('META_APP_SECRET');
const metaVerifyToken = requireTestSecret('META_VERIFY_TOKEN');

function signedRequest(payload: unknown) {
  const rawBody = JSON.stringify(payload);
  const signature = crypto.createHmac('sha256', metaSecret).update(rawBody).digest('hex');
  return {
    data: rawBody,
    headers: {
      'content-type': 'application/json',
      'x-hub-signature-256': `sha256=${signature}`,
    },
  };
}

test.describe('Instagram DM Webhook & Integration', () => {
  test.describe.configure({ mode: 'serial' });

  test('Test 1.1: Verify Instagram GET Webhook handshake with valid verify token', async ({ request }) => {
    const res = await request.get(`/api/webhooks/instagram?hub.mode=subscribe&hub.verify_token=${encodeURIComponent(metaVerifyToken)}&hub.challenge=${expectedChallenge}`);

    expect(res.status()).toBe(200);
    const bodyText = await res.text();
    expect(bodyText).toBe(expectedChallenge);
  });

  test('Test 1.2: Verify Instagram GET Webhook handshake rejection with invalid token', async ({ request }) => {
    const res = await request.get(`/api/webhooks/instagram?hub.mode=subscribe&hub.verify_token=invalid_token_123&hub.challenge=${expectedChallenge}`);

    expect(res.status()).toBe(403);
  });

  test('Test 1.3: Send incoming Instagram DM message via POST webhook', async ({ request }) => {
    const payload = {
      object: 'instagram',
      entry: [
        {
          id: '178414000000000',
          time: Math.floor(Date.now() / 1000),
          messaging: [
            {
              sender: { id: senderIgsid },
              recipient: { id: '178414000000000' },
              timestamp: Math.floor(Date.now() / 1000),
              message: {
                mid: 'm_test_123',
                text: 'Olá, gostaria de saber quais serviços vocês oferecem no Instagram!'
              }
            }
          ]
        }
      ]
    };

    const res = await request.post('/api/webhooks/instagram', {
      ...signedRequest(payload),
    });

    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.reply).toBeTruthy();
    expect(body.status).toBeTruthy();
  });

  test('Test 1.4: Verify Instagram session is created with channel instagram in DB', async ({ request }) => {
    const dbRes = await request.get('/api/mock-db?table=chat_sessions');
    expect(dbRes.status()).toBe(200);

    const dbData = await dbRes.json();
    const sessions = dbData.data || [];

    const igSession = sessions.find((s: any) => s.lead_phone === senderIgsid && s.channel === 'instagram');
    expect(igSession).toBeTruthy();
    expect(igSession.channel).toBe('instagram');
    expect(igSession.history.length).toBeGreaterThanOrEqual(2);

    const lastUserMsg = igSession.history[igSession.history.length - 2];
    expect(lastUserMsg.role).toBe('user');
    expect(lastUserMsg.text).toContain('serviços vocês oferecem');
  });

  test('Test 1.5: Verify LGPD opt-out via Instagram DM', async ({ request }) => {
    const optOutIgsid = 'igsid_user_optout';
    const payload = {
      object: 'instagram',
      entry: [
        {
          id: '178414000000000',
          time: Math.floor(Date.now() / 1000),
          messaging: [
            {
              sender: { id: optOutIgsid },
              recipient: { id: '178414000000000' },
              timestamp: Math.floor(Date.now() / 1000),
              message: {
                mid: 'm_test_optout',
                text: 'não quero mais receber mensagens, favor descadastrar'
              }
            }
          ]
        }
      ]
    };

    const res = await request.post('/api/webhooks/instagram', {
      ...signedRequest(payload),
    });

    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.opted_out).toBe(true);
    expect(body.reply).toMatch(/descadastro foi realizado com sucesso/i);

    // Verify database record
    const dbRes = await request.get('/api/mock-db?table=chat_sessions');
    const dbData = await dbRes.json();
    const session = (dbData.data || []).find((s: any) => s.lead_phone === optOutIgsid && s.channel === 'instagram');

    expect(session).toBeTruthy();
    expect(session.opted_out).toBe(true);
    expect(session.channel).toBe('instagram');
  });
});
