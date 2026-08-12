import { test, expect } from '@playwright/test';
import { notifyAdmin, adminNotifier } from '../../src/lib/admin-notifier';

test.describe('Admin Notifier Utility Unit Tests (src/lib/admin-notifier.ts)', () => {
  const originalEnv = process.env;

  test.beforeEach(() => {
    process.env = { ...originalEnv };
    delete process.env.ADMIN_NOTIFIER_WEBHOOK_URL;
    delete process.env.ADMIN_NOTIFICATION_WEBHOOK_URL;
    delete process.env.ADMIN_PHONE_NUMBER;
  });

  test.afterAll(() => {
    process.env = originalEnv;
  });

  test('should return skipped: true gracefully if no webhook URL or phone number is configured', async () => {
    const result = await notifyAdmin({
      leadPhone: '+5511999999999',
      triggerReason: 'hot_lead',
    });

    expect(result.success).toBe(true);
    expect(result.skipped).toBe(true);
    expect(result.reason).toContain('No admin notification webhook URL or phone number configured');
  });

  test('should block unsafe webhook URLs (SSRF protection) and not throw exceptions', async () => {
    process.env.ADMIN_NOTIFIER_WEBHOOK_URL = 'http://127.0.0.1/webhook';

    const result = await notifyAdmin({
      leadPhone: '+5511999999999',
      triggerReason: 'escalated',
    });

    expect(result.success).toBe(false);
    expect(result.error).toContain('SSRF protection blocked URL');
  });

  test('should format and dispatch payload to valid webhook URL using ADMIN_NOTIFIER_WEBHOOK_URL', async () => {
    let capturedUrl = '';
    let capturedOptions: any = null;

    process.env.ADMIN_NOTIFIER_WEBHOOK_URL = 'https://discord.com/api/webhooks/p0-channel';

    const originalFetch = global.fetch;
    global.fetch = (async (url: string, options?: any) => {
      capturedUrl = url;
      capturedOptions = options;
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }) as any;

    try {
      const result = await notifyAdmin({
        clientName: 'Clínica Exemplo',
        leadName: 'Maria Silva',
        leadPhone: '+5511988887777',
        channel: 'whatsapp',
        reason: 'Solicitação de agendamento VIP',
        triggerReason: 'escalated',
        sessionId: 'session-uuid-123',
      });

      expect(result.success).toBe(true);
      expect(result.webhookSent).toBe(true);
      expect(capturedUrl).toBe('https://discord.com/api/webhooks/p0-channel');

      const payload = JSON.parse(capturedOptions.body);
      expect(payload.event).toBe('escalated');
      expect(payload.priority).toBe('P0');
      expect(payload.title).toContain('P0 CRÍTICO');
      expect(payload.clientName).toBe('Clínica Exemplo');
      expect(payload.leadName).toBe('Maria Silva');
      expect(payload.leadPhone).toBe('+5511988887777');
      expect(payload.dashboardUrl).toContain('session-uuid-123');
      expect(payload.embeds).toBeDefined();
      expect(payload.embeds[0].color).toBe(16711680); // Red color for P0
      expect(payload.attachments).toBeDefined();
      expect(payload.attachments[0].color).toBe('#EF4444');
    } finally {
      global.fetch = originalFetch;
    }
  });

  test('should format P0 DLQ exhaustion alert correctly and redact credentials', async () => {
    let capturedOptions: any = null;

    process.env.ADMIN_NOTIFIER_WEBHOOK_URL = 'https://hooks.slack.com/services/test/p0-dlq';

    const originalFetch = global.fetch;
    global.fetch = (async (_url: string, options?: any) => {
      capturedOptions = options;
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }) as any;

    try {
      const result = await notifyAdmin({
        clientName: 'Zelo Corp',
        leadName: 'Bot Engine',
        leadPhone: '+5511900000000',
        channel: 'meta_lead_ads',
        reason: 'Erro de token: api_key="secret_token_abcdef12345"',
        triggerReason: 'failed_permanent' as any,
        details: {
          token: 'secret_token_abcdef12345',
          secretHeader: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9',
        },
      });

      expect(result.success).toBe(true);
      const payload = JSON.parse(capturedOptions.body);
      expect(payload.event).toBe('failed_permanent');
      expect(payload.priority).toBe('P0');
      expect(payload.title).toContain('Exaustão de DLQ');
      expect(payload.reason).not.toContain('secret_token_abcdef12345');
      expect(payload.reason).toContain('[REDACTED]');
      expect(payload.details.token).toBe('[REDACTED]');
      expect(payload.details.secretHeader).toBe('[REDACTED]');
    } finally {
      global.fetch = originalFetch;
    }
  });

  test('should dispatch via adminNotifier.sendAlert helper', async () => {
    let capturedOptions: any = null;
    process.env.ADMIN_NOTIFIER_WEBHOOK_URL = 'https://discord.com/api/webhooks/alerts';

    const originalFetch = global.fetch;
    global.fetch = (async (_url: string, options?: any) => {
      capturedOptions = options;
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }) as any;

    try {
      const result = await adminNotifier.sendAlert(
        'DLQ Webhook Falha Permanente (Apex Pillar 3)',
        'Tentativas esgotadas para o canal whatsapp',
        { channel: 'whatsapp', itemId: 'dlq-item-99' }
      );

      expect(result.success).toBe(true);
      const payload = JSON.parse(capturedOptions.body);
      expect(payload.priority).toBe('P0');
      expect(payload.event).toBe('failed_permanent');
      expect(payload.title).toContain('Exaustão de DLQ');
    } finally {
      global.fetch = originalFetch;
    }
  });

  test('should handle WhatsApp admin dispatch when ADMIN_PHONE_NUMBER is configured', async () => {
    process.env.ADMIN_PHONE_NUMBER = '+5511977776666';

    const result = await notifyAdmin({
      clientName: 'Academia Fit',
      leadName: 'João Santos',
      leadPhone: '+5511955554444',
      channel: 'instagram',
      reason: 'Dúvidas sobre plano anual',
      triggerReason: 'escalated',
    });

    expect(result.success).toBe(true);
    expect(result.whatsappSent).toBe(true);
  });
});

