import { test, expect } from '@playwright/test';
import { DashboardPage } from '../pages/DashboardPage';

test.describe('Dashboard Portal', () => {
  test.beforeEach(async ({ page, request }) => {
    // Seed test sessions in mock DB
    await request.post('/api/mock-db', {
      data: {
        table: 'chat_sessions',
        data: [
          {
            id: 'mock-session-111',
            client_id: 'mock-client-123',
            lead_phone: '+55 11 99999-1111',
            history: [
              { role: 'user', text: 'Olá, gostaria de agendar uma consulta.' },
              { role: 'model', text: 'Perfeito! Para qual especialidade você busca atendimento?' }
            ],
            state: { status: 'qualifying', leadName: 'Ana Silva' },
            updated_at: new Date().toISOString()
          },
          {
            id: 'mock-session-222',
            client_id: 'mock-client-123',
            lead_phone: '+55 11 98888-2222',
            history: [
              { role: 'user', text: 'Qual o valor do tratamento?' },
              { role: 'model', text: 'Nossos tratamentos começam a partir de R$ 350.' }
            ],
            state: { status: 'scheduled', leadName: 'Bruno Ramos' },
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

  test('Test 2.1: Verify dashboard header and overview title render', async ({ page }) => {
    const dashboardPage = new DashboardPage(page);
    await expect(dashboardPage.clientHeading).toBeVisible({ timeout: 15000 });
    await expect(dashboardPage.clientHeading).toContainText(/Visão Geral|Overview|General/i);
  });

  test('Test 2.2: Verify KPI cards distinguish observed data from unavailable evidence', async ({ page }) => {
    const requiredKeywords = [
      'RECEITA CONCILIADA',
      'SEM FONTE FINANCEIRA CONCILIADA',
      'LEADS QUALIFICADOS',
      'REUNIÕES AGENDADAS',
      'NÃO VERIFICADO',
    ];

    const pageContent = await page.textContent('main');
    const normalizedContent = pageContent?.toUpperCase() || '';
    for (const kw of requiredKeywords) {
      expect(normalizedContent).toContain(kw);
    }
    expect(normalizedContent).not.toContain('RECEITA RECUPERADA');
    expect(normalizedContent).not.toContain('R$ 48.500');
    expect(normalizedContent).not.toContain('CONECTADO');
  });

  test('Test 2.3: Verify recent attendances table renders', async ({ page }) => {
    const table = page.locator('table');
    await expect(table).toBeVisible({ timeout: 15000 });
    const rows = table.locator('tbody tr');
    await expect(rows.first()).toBeVisible();
    const count = await rows.count();
    expect(count).toBeGreaterThanOrEqual(1);
  });

  test('Test 2.4: Verify clicking on view chat link directs to chat module', async ({ page }) => {
    const viewChatLink = page.locator('table a[href*="/dashboard/chat"]').first();
    await expect(viewChatLink).toBeVisible({ timeout: 15000 });
    await viewChatLink.evaluate((el: HTMLElement) => el.click());
    await expect(page).toHaveURL(/\/dashboard\/chat/);
  });

  test('Test 2.5: Verify Knowledge Lock-in & Objection Mining panels render', async ({ page }) => {
    const mainText = await page.textContent('main');
    expect(mainText).toMatch(/Knowledge Lock-in|Aprendizado Ativo|Objeções|Perda/i);
  });

  test('Test 2.6: Verify navigating to dashboard subpages loads the path', async ({ page }) => {
    test.slow(true, 'Sequential cold compilation of /dashboard/settings and /dashboard/posts on Next dev.');
    await page.goto('/dashboard/settings?clientId=mock-client-123', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/\/dashboard\/settings/);

    await page.goto('/dashboard/posts?clientId=mock-client-123', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/\/dashboard\/posts/);
  });
});
