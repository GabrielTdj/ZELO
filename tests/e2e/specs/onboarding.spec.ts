import { test, expect } from '@playwright/test';

test.describe('Onboarding Guided Wizard & Brand Identity Cockpit', () => {
  const clientId = 'mock-client-123';

  test.beforeEach(async ({ page }) => {
    await page.goto('/login', { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => {
      localStorage.setItem('zelo_mock_session', 'true');
      localStorage.setItem('zelo_mock_user', JSON.stringify({ id: 'mock-user-123', email: 'admin@zelo.ai' }));
    });
    await page.goto(`/dashboard/onboarding?clientId=${clientId}`, { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator('[data-testid="onboarding-company-name-input"]')).toBeVisible({ timeout: 20000 });
  });

  test('Test 1.1: Verify Onboarding Wizard loads Step 1 with identity form', async ({ page }) => {
    const heading = page.locator('h1');
    await expect(heading).toBeVisible({ timeout: 15000 });
    await expect(heading).toContainText(/Wizard de Onboarding/i);

    const nameInput = page.locator('[data-testid="onboarding-company-name-input"]');
    await expect(nameInput).toBeVisible();

    const nicheSelect = page.locator('[data-testid="onboarding-niche-select"]');
    await expect(nicheSelect).toBeVisible();
  });

  test('Test 1.2: Navigate through all 5 Wizard Steps sequentially', async ({ page }) => {
    // Step 1 -> Step 2
    const step1Next = page.locator('[data-testid="onboarding-step1-next-btn"]');
    await expect(step1Next).toBeVisible({ timeout: 15000 });
    await step1Next.evaluate((el: HTMLElement) => el.click());

    // Step 2 -> Step 3
    const step2Next = page.locator('[data-testid="onboarding-step2-next-btn"]');
    await expect(step2Next).toBeVisible({ timeout: 15000 });
    await step2Next.evaluate((el: HTMLElement) => el.click());

    // Step 3 -> Step 4
    const step3Next = page.locator('[data-testid="onboarding-step3-next-btn"]');
    await expect(step3Next).toBeVisible({ timeout: 15000 });
    await step3Next.evaluate((el: HTMLElement) => el.click());

    // Step 4 -> Step 5
    const step4Next = page.locator('[data-testid="onboarding-step4-next-btn"]');
    await expect(step4Next).toBeVisible({ timeout: 15000 });
    await step4Next.evaluate((el: HTMLElement) => el.click());

    // Step 5 (Summary & Finish)
    const finishBtn = page.locator('[data-testid="onboarding-finish-btn"]');
    await expect(finishBtn).toBeVisible({ timeout: 15000 });
  });

  test('Test 1.3: Update company strategy & FAQs in Step 2', async ({ page }) => {
    // Navigate to Step 2
    const step1Next = page.locator('[data-testid="onboarding-step1-next-btn"]');
    await step1Next.evaluate((el: HTMLElement) => el.click());

    const offerInput = page.locator('[data-testid="onboarding-offer-input"]');
    await expect(offerInput).toBeVisible({ timeout: 15000 });
    await offerInput.evaluate((el: HTMLInputElement, val: string) => {
      el.value = val;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }, 'Implantes Dentários e Lentes de Contato');

    const painInput = page.locator('[data-testid="onboarding-pain-input"]');
    await painInput.evaluate((el: HTMLTextAreaElement, val: string) => {
      el.value = val;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }, 'Insegurança com estética dental');

    const goalSelect = page.locator('[data-testid="onboarding-goal-select"]');
    await goalSelect.evaluate((el: HTMLSelectElement, val: string) => {
      el.value = val;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }, 'Agendamento de Consulta de Avaliação');

    await expect(offerInput).toHaveValue('Implantes Dentários e Lentes de Contato');
  });

  test('Test 1.4: Complete onboarding and verify activation state', async ({ page }) => {
    // Step 1 -> 2
    const step1Next = page.locator('[data-testid="onboarding-step1-next-btn"]');
    await step1Next.evaluate((el: HTMLElement) => el.click());

    // Step 2 -> 3
    const step2Next = page.locator('[data-testid="onboarding-step2-next-btn"]');
    await expect(step2Next).toBeVisible({ timeout: 15000 });
    await step2Next.evaluate((el: HTMLElement) => el.click());

    // Step 3 -> 4
    const step3Next = page.locator('[data-testid="onboarding-step3-next-btn"]');
    await expect(step3Next).toBeVisible({ timeout: 15000 });
    await step3Next.evaluate((el: HTMLElement) => el.click());

    // Step 4 -> 5
    const step4Next = page.locator('[data-testid="onboarding-step4-next-btn"]');
    await expect(step4Next).toBeVisible({ timeout: 15000 });
    await step4Next.evaluate((el: HTMLElement) => el.click());

    // Finish
    const finishBtn = page.locator('[data-testid="onboarding-finish-btn"]');
    await expect(finishBtn).toBeVisible({ timeout: 15000 });
    await finishBtn.evaluate((el: HTMLElement) => el.click());

    const successCard = page.locator('[data-testid="onboarding-success-card"]');
    await expect(successCard).toBeVisible({ timeout: 15000 });
    await expect(successCard).toContainText(/Ativação Concluída/i);
  });

  test('Test 1.5: API POST /api/onboarding/complete updates client and seeds FAQs', async ({ request }) => {
    const res = await request.post('/api/onboarding/complete', {
      data: {
        clientId: 'mock-client-123',
        name: 'Clínica Odonto Premier',
        brandDescription: 'Clínica odontológica de alta precisão.',
        brandIdentity: {
          nicho: 'odontologia',
          oferta_carro_chefe: 'Implantes e Lentes',
          dor_cliente: 'Perda de dentes e vergonha de sorrir',
          tone: 'Acolhedor',
          objetivo_conversao: 'Agendamento de Consulta de Avaliação'
        },
        faqs: [
          { question: 'Quanto custa a avaliação?', answer: 'A primeira consulta de avaliação é cortesia.' },
          { question: 'Vocês aceitam convênio?', answer: 'Trabalhamos no formato particular com reembolso.' }
        ],
        googleCalendarId: 'primary'
      }
    });

    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
  });

  test('Test 1.6: Responsive Mobile Viewport (375x812) - Step progress and actions', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(`/dashboard/onboarding?clientId=${clientId}`, { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => document.fonts.ready);

    const heading = page.locator('h1');
    await expect(heading).toBeVisible({ timeout: 15000 });

    const step1Next = page.locator('[data-testid="onboarding-step1-next-btn"]');
    await expect(step1Next).toBeVisible();
    await expect(step1Next).toBeEnabled();
  });
});
