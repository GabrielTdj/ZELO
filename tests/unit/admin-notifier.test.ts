import { test, expect } from '@playwright/test';
import { notifyAdmin } from '../../src/lib/admin-notifier';

test.describe('Admin Notifier Utility Unit Tests (src/lib/admin-notifier.ts)', () => {
  const originalEnv = process.env;

  test.beforeEach(() => {
    process.env = { ...originalEnv };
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
    process.env.ADMIN_NOTIFICATION_WEBHOOK_URL = 'http://127.0.0.1/webhook';

    const result = await notifyAdmin({
      leadPhone: '+5511999999999',
      triggerReason: 'escalated',
    });

    expect(result.success).toBe(false);
    expect(result.error).toContain('SSRF protection blocked URL');
  });

  test('should format and dispatch payload to valid webhook URL', async () => {
    let capturedUrl = '';
    let capturedOptions: any = null;

    // Mock global fetch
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
        reason: 'Consulta de implantes dentários',
        triggerReason: 'hot_lead',
        sessionId: 'session-uuid-123',
        adminWebhookUrl: 'https://discord.com/api/webhooks/test-hook',
      });

      expect(result.success).toBe(true);
      expect(result.webhookSent).toBe(true);
      expect(capturedUrl).toBe('https://discord.com/api/webhooks/test-hook');
      
      const payload = JSON.parse(capturedOptions.body);
      expect(payload.event).toBe('hot_lead');
      expect(payload.clientName).toBe('Clínica Exemplo');
      expect(payload.leadName).toBe('Maria Silva');
      expect(payload.leadPhone).toBe('+5511988887777');
      expect(payload.reason).toBe('Consulta de implantes dentários');
      expect(payload.dashboardUrl).toContain('session-uuid-123');
      expect(payload.embeds).toBeDefined();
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
