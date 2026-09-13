import { test, expect } from '@playwright/test';

test.describe('i18n language selector and truthful copy groups', () => {
  test.beforeEach(async ({ page }) => {
    // Set default pt-BR locale in localStorage
    await page.addInitScript(() => {
      if (!window.localStorage.getItem('zelo_locale')) {
        window.localStorage.setItem('zelo_locale', 'pt-BR');
      }
    });
  });

  const openLanguageMenu = async (page: import('@playwright/test').Page) => {
    await page.waitForLoadState('networkidle');
    const langButton = page.locator('[data-testid="language-selector-btn"]').first();
    await expect(langButton).toBeVisible();
    await langButton.click();
  };

  test('1. Default Locale (pt-BR): Should load landing page in pt-BR with Brazilian Portuguese copy', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => document.fonts.ready);

    const heroTitle = page.locator('h1');
    await expect(heroTitle).toBeVisible();
    await expect(heroTitle).toContainText(/Atendimento comercial com contexto, controle e estados verificáveis/i);

    const primaryCta = page.getByRole('link', { name: 'Acessar ambiente' }).first();
    await expect(primaryCta).toBeVisible();
  });

  test('2. Switch to English (en-US): Should update copy to US English and persist locale', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => document.fonts.ready);

    await openLanguageMenu(page);

    const enOption = page.locator('[data-testid="lang-option-en-US"]');
    await expect(enOption).toBeVisible();
    await enOption.click();

    await expect(page.locator('h1')).toContainText(/Commercial conversations with context, control, and verifiable states/i);
    await expect(page.getByRole('link', { name: 'Access workspace' }).first()).toBeVisible();

    const savedLocale = await page.evaluate(() => window.localStorage.getItem('zelo_locale'));
    expect(savedLocale).toBe('en-US');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('h1')).toContainText(/Commercial conversations with context, control, and verifiable states/i);
  });

  test('3. Switch to Spanish Mexico (es-MX): Should update copy to Mexican Spanish and persist es-MX', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => document.fonts.ready);

    await openLanguageMenu(page);

    const mxOption = page.locator('[data-testid="lang-option-es-MX"]');
    await expect(mxOption).toBeVisible();
    await mxOption.click();

    await expect(page.locator('h1')).toContainText(/Atención comercial con contexto, control y estados verificables/i);
    await expect(page.getByRole('link', { name: 'Acceder al entorno' }).first()).toBeVisible();

    const savedLocale = await page.evaluate(() => window.localStorage.getItem('zelo_locale'));
    expect(savedLocale).toBe('es-MX');
  });

  test('4. Switch to Spanish Colombia (es-CO): Should update copy to Colombian Spanish and persist es-CO', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => document.fonts.ready);

    await openLanguageMenu(page);

    const coOption = page.locator('[data-testid="lang-option-es-CO"]');
    await expect(coOption).toBeVisible();
    await coOption.click();

    await expect(page.locator('h1')).toContainText(/Atención comercial con contexto, control y estados verificables/i);

    const savedLocale = await page.evaluate(() => window.localStorage.getItem('zelo_locale'));
    expect(savedLocale).toBe('es-CO');
  });

  test('5. Switch to Spanish Argentina (es-AR): Should use the approved Spanish copy and persist es-AR', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => document.fonts.ready);

    await openLanguageMenu(page);

    const arOption = page.locator('[data-testid="lang-option-es-AR"]');
    await expect(arOption).toBeVisible();
    await arOption.click();

    await expect(page.locator('h1')).toContainText(/Atención comercial con contexto, control y estados verificables/i);

    const savedLocale = await page.evaluate(() => window.localStorage.getItem('zelo_locale'));
    expect(savedLocale).toBe('es-AR');
  });

  test('6. Switch to Spanish Spain (es-ES): Should update copy to European Spanish and persist es-ES', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => document.fonts.ready);

    await openLanguageMenu(page);

    const esOption = page.locator('[data-testid="lang-option-es-ES"]');
    await expect(esOption).toBeVisible();
    await esOption.click();

    await expect(page.locator('h1')).toContainText(/Atención comercial con contexto, control y estados verificables/i);

    const savedLocale = await page.evaluate(() => window.localStorage.getItem('zelo_locale'));
    expect(savedLocale).toBe('es-ES');
  });
});
