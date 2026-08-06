import { test, expect } from '@playwright/test';
import { DashboardPage } from '../pages/DashboardPage';

test.describe('Dashboard Portal', () => {
  test.beforeEach(async ({ page, request }) => {
    // Seed default mock db data for dashboard tests
    await request.post('/api/mock-db', {
      data: {
        table: 'chat_sessions',
        data: [
          {
            id: 'mock-chat-1',
            client_id: 'mock-client-123',
            lead_phone: '+55 11 99999-1111',
            history: [
              { role: 'user', text: 'Olá, gostaria de agendar uma consulta.' },
              { role: 'model', text: 'Olá! Temos horários disponíveis amanhã às 14:00. Deseja agendar?' },
              { role: 'user', text: 'Sim, por favor.' }
            ],
            state: { status: 'completed' },
            last_interaction_by: 'model',
            last_message_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          }
        ]
      }
    });

    await request.post('/api/mock-db', {
      data: {
        table: 'calendar_events',
        data: [
          {
            id: 'mock-event-1',
            client_id: 'mock-client-123',
            lead_name: 'Ana Silva',
            lead_phone: '+55 11 99999-1111',
            start_time: new Date(Date.now() - 4 * 3600000).toISOString(),
            end_time: new Date(Date.now() - 3.5 * 3600000).toISOString(),
            status: 'scheduled',
            is_recovered: false,
            created_at: new Date().toISOString()
          },
          {
            id: 'mock-event-2',
            client_id: 'mock-client-123',
            lead_name: 'Bruno Ramos',
            lead_phone: '+55 11 99999-2222',
            start_time: new Date(Date.now() + 24 * 3600000).toISOString(),
            end_time: new Date(Date.now() + 24.5 * 3600000).toISOString(),
            status: 'scheduled',
            is_recovered: true,
            created_at: new Date().toISOString()
          }
        ]
      }
    });

    const dashboardPage = new DashboardPage(page);
    await dashboardPage.loginAndGoToDashboard();
  });

  test('Test 2.1: Verify dashboard header and active client details render', async ({ page }) => {
    const dashboardPage = new DashboardPage(page);
    await expect(dashboardPage.clientHeading).toContainText('Visão Geral');
  });

  test('Test 2.2: Verify ROI metrics cards exist and render calculations', async ({ page }) => {
    const requiredCards = [
      'LEADS QUALIFICADOS',
      'AGENDAMENTOS',
      'ROI TRÁFEGO PAGO',
      'TAXA DE RESPOSTA'
    ];

    const pageContent = await page.textContent('main');
    for (const card of requiredCards) {
      expect(pageContent?.toUpperCase()).toContain(card);
    }
  });

  test('Test 2.3: Verify active chat sessions list renders', async ({ page }) => {
    const chatBtn = page.locator('main button', { hasText: '+55 11 99999-1111' });
    await expect(chatBtn).toBeVisible();
  });

  test('Test 2.4: Verify clicking on a chat session opens message detail modal/panel', async ({ page }) => {
    const dashboardPage = new DashboardPage(page);
    await dashboardPage.openChatSession('+55 11 99999-1111');

    const msgLocator = page.locator('[data-testid="chat-message"], .wa-msg').first();
    await expect(msgLocator).toBeVisible();

    const bodyText = await page.textContent('body');
    expect(bodyText).toContain('Conversando com:');
    expect(bodyText).toContain('Olá, gostaria de agendar uma consulta.');
  });

  test('Test 2.5: Verify appointments list is displayed and populated', async ({ page }) => {
    const dashboardPage = new DashboardPage(page);
    await dashboardPage.loginAndGoToDashboard();
    const bodyText = await page.textContent('body');
    expect(bodyText).toContain('Ana Silva');
    expect(bodyText).toContain('Bruno Ramos');
  });

  test('Test 2.6: Verify navigating to dashboard subpages loads the path', async ({ page }) => {
    const dashboardPage = new DashboardPage(page);
    await dashboardPage.loginAndGoToDashboard();
    await page.goto('/dashboard/settings?clientId=mock-client-123', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/\/dashboard\/settings/);

    await page.goto('/dashboard/posts?clientId=mock-client-123', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/\/dashboard\/posts/);
  });
});
