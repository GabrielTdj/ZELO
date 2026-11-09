import { expect, request as playwrightRequest, test } from '@playwright/test';
import { DashboardPage } from '../pages/DashboardPage';

test.describe('Phase 1 fail-closed authentication and tenant isolation', () => {
  test('mock database is not anonymously readable and unknown test identities fail closed', async ({ baseURL }) => {
    const anonymous = await playwrightRequest.newContext({
      baseURL,
      extraHTTPHeaders: { 'x-zelo-test-user-id': '' },
    });
    const anonymousResponse = await anonymous.get('/api/mock-db?table=clients');
    expect(anonymousResponse.status()).toBe(401);
    await anonymous.dispose();

    const unknownIdentity = await playwrightRequest.newContext({
      baseURL,
      extraHTTPHeaders: { 'x-zelo-test-user-id': 'missing-user' },
    });
    const unknownResponse = await unknownIdentity.get('/api/dashboard/stats');
    expect(unknownResponse.status()).toBe(401);
    await unknownIdentity.dispose();
  });

  test('an authenticated non-admin cannot use an admin API', async ({ request }) => {
    const response = await request.get('/api/admin/preflight-status', {
      headers: { 'x-zelo-test-user-id': 'mock-user-google' },
    });
    expect(response.status()).toBe(403);
  });

  test('tenant A cannot access an existing tenant B resource', async ({ request }) => {
    const current = await request.get('/api/mock-db?table=clients');
    expect(current.ok()).toBeTruthy();
    const originalClients = (await current.json()).data;
    const tenantB = {
      ...originalClients[0],
      id: 'mock-client-tenant-b',
      slug: 'tenant-b',
      name: 'Tenant B',
    };

    await request.post('/api/mock-db', { data: { table: 'clients', data: [...originalClients, tenantB] } });
    try {
      const checkout = await request.post('/api/checkout/mercadopago', {
        data: { clientId: tenantB.id, planTier: 'basic' },
      });
      expect(checkout.status()).toBe(404);

      const qr = await request.get(`/api/whatsapp/qr?clientId=${tenantB.id}`);
      expect(qr.status()).toBe(404);

      const stats = await request.get(`/api/dashboard/stats?clientId=${tenantB.id}`);
      expect(stats.status()).toBe(404);

      const financial = await request.get(`/api/financial/audits?clientId=${tenantB.id}`);
      expect(financial.status()).toBe(404);
    } finally {
      await request.post('/api/mock-db', { data: { table: 'clients', data: originalClients } });
    }
  });

  test('unknown public slugs never fall back to the first tenant', async ({ request }) => {
    const freebusy = await request.get('/api/calendar/freebusy?slug=does-not-exist');
    expect(freebusy.status()).toBe(404);

    const booking = await request.post('/api/calendar/book', {
      data: {
        slug: 'does-not-exist',
        name: 'Teste Local',
        phone: '5511999999999',
        email: 'local@example.test',
        slotStart: '2026-08-21T12:00:00.000Z',
        slotEnd: '2026-08-21T13:00:00.000Z',
      },
    });
    expect(booking.status()).toBe(404);
  });

  test('mock database rejects tables outside its explicit test allowlist', async ({ request }) => {
    const response = await request.get('/api/mock-db?table=secrets');
    expect(response.status()).toBe(400);
  });

  test('dashboard refuses a cross-tenant navigation hint without rendering tenant data', async ({ page }) => {
    const dashboard = new DashboardPage(page);
    await dashboard.loginAndGoToDashboard();
    await page.goto('/dashboard?clientId=does-not-exist-audit', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: 'Cliente não encontrado' })).toBeVisible({ timeout: 15000 });
    await expect(page.locator('main')).not.toContainText('Minha Empresa');
  });

  test('browser calls to protected APIs carry the authenticated test identity', async ({ page }) => {
    const dashboard = new DashboardPage(page);
    await page.goto('/login', { waitUntil: 'domcontentloaded' });
    await dashboard.setMockSession();
    const statsRequest = page.waitForRequest((outgoing) =>
      new URL(outgoing.url()).pathname === '/api/dashboard/stats',
    );
    await dashboard.goto();
    const outgoing = await statsRequest;
    expect(outgoing.headers()['x-zelo-test-user-id']).toBe('mock-user-123');
    await expect(dashboard.clientHeading).toBeVisible({ timeout: 20000 });
  });

  test('QR status does not claim readiness when the provider is not configured', async ({ request }) => {
    const response = await request.get('/api/whatsapp/qr?clientId=mock-client-123');
    expect(response.status()).toBe(503);
    const body = await response.json();
    expect(body.status).toBe('unavailable');
    expect(body.connected).not.toBe(true);
  });

  test('financial dashboard does not render legacy fallback metrics or integration claims', async ({ page }) => {
    const dashboard = new DashboardPage(page);
    await dashboard.loginAndGoToDashboard();
    await page.goto('/dashboard/financial?clientId=mock-client-123', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: /gestão fiscal/i })).toBeVisible({ timeout: 15000 });
    const body = await page.locator('body').textContent();
    expect(body).not.toContain('Cliente Zelo');
    expect(body).not.toContain('Sincronização com Mercado Pago Ativa');
    expect(body).not.toContain('R$ 598');
  });

  test('broadcast dispatch keeps simulated status separate from delivered status', async ({ request }) => {
    const suffix = Date.now();
    const campaignId = `remediation-simulation-${suffix}`;
    const itemId = `remediation-item-${suffix}`;
    const campaignsResponse = await request.get('/api/mock-db?table=broadcast_campaigns');
    const itemsResponse = await request.get('/api/mock-db?table=broadcast_items');
    const originalCampaigns = (await campaignsResponse.json()).data;
    const originalItems = (await itemsResponse.json()).data;

    await request.post('/api/mock-db', {
      data: {
        table: 'broadcast_campaigns',
        data: [...originalCampaigns, {
          id: campaignId,
          client_id: 'mock-client-123',
          name: 'Remediation simulation',
          status: 'draft',
          template_text: 'Olá {{name}}',
          total_contacts: 1,
          sent_count: 0,
          failed_count: 0,
          delay_seconds: 0,
        }],
      },
    });
    await request.post('/api/mock-db', {
      data: {
        table: 'broadcast_items',
        data: [...originalItems, {
          id: itemId,
          campaign_id: campaignId,
          phone_number: '5511999998888',
          variables_json: { name: 'Teste' },
          status: 'pending',
        }],
      },
    });

    try {
      const dispatch = await request.post('/api/broadcast/dispatch', {
        data: { action: 'dispatch', campaignId },
      });
      expect(dispatch.status()).toBe(200);
      const body = await dispatch.json();
      expect(body).toMatchObject({ success: true, status: 'simulated' });
      expect(body.message).toMatch(/simulação local/i);
      expect(body.message).not.toMatch(/enviado com sucesso|entregas registradas/i);
    } finally {
      await request.post('/api/mock-db', { data: { table: 'broadcast_campaigns', data: originalCampaigns } });
      await request.post('/api/mock-db', { data: { table: 'broadcast_items', data: originalItems } });
    }
  });
});
