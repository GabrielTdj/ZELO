---
name: e2e-testing-harness
description: Playwright E2E testing standards, mock strategies, asynchronous dialog handlers, font readiness guards, and mobile layout checks for Zelo.AI.
---

# Zelo.AI - E2E Testing Harness Standard

> **Base rules** are defined in `AGENTS.md` Section 5 (E2E Playwright Testing Standards). This skill provides **implementation code patterns** for agents writing or reviewing E2E tests.

## 🧪 Execution

- **Command:** `npm run test:e2e` (or `npx playwright test`)
- **Test Location:** `tests/e2e/specs/` (e.g. `auth.spec.ts`, `dashboard.spec.ts`, `meta-lead-ads.spec.ts`, `whatsapp.spec.ts`, `infra-sanity.spec.ts`)

---

## 🎨 Font Readiness — Code Pattern

```ts
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: 'screenshot.png' });
```

---

## 💬 Async Dialog Listener — Code Pattern

```ts
page.on('dialog', async dialog => {
  expect(dialog.message()).toContain('Deseja realmente excluir');
  await dialog.accept();
});

// Action that triggers the confirm dialog
await page.click('#delete-button');
```

---

## 📱 Mobile Viewport Navigation — Code Pattern

```ts
const hamburger = page.locator('#mobile-menu-toggle');
if (await hamburger.isVisible()) {
  await hamburger.click();
  await page.waitForSelector('.nav-menu.open', { state: 'visible' });
}
```

---

## 🔗 Non-HTTP Protocol Interception — Code Pattern

```ts
await page.evaluate(() => {
  window.__redirects = [];
  window.testRedirectionHook = (url: string) => {
    window.__redirects.push(url);
  };
});

await page.click('#contact-whatsapp');

const redirects = await page.evaluate(() => window.__redirects);
expect(redirects[0]).toContain('https://wa.me/');
```

---

## 🛡️ Tier Gate & Integration Mocking

- Mock API responses for Meta Lead Ads and WhatsApp webhooks using `page.route()`.
- Validate client feature gates (`basic`, `intermediate`, `premium`, `has_lp_addon`, `has_traffic_addon`) per test scenario.

---

## ⚡ 6. Unit Testing Pure Utilities (`tests/unit/`)

- **Scope:** Pure functions in `src/lib/` (`phone-normalizer.ts`, `security.ts`, `plan-gates.ts`, `i18n.ts`) MUST be tested with fast, isolated unit tests.
- **Command:** `npm run test:unit`
- **Invariants:** Unit tests must execute in isolation without relying on active network connections, Supabase credentials, or browser instances.

