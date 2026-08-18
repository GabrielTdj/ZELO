# Global Copy Simplification & Technical Jargon Humanization (All 6 Locales)

- **Date:** 2026-08-18
- **Category:** Copywriting / UX / Internationalization (i18n)
- **Tags:** #i18n #copywriting #ux-refinement #simplification #zelo-domain

## 🎯 Objective
Eliminate excessive engineering/technical jargon from user-facing surfaces across all 6 supported locales (`pt-BR`, `en-US`, `es-ES`, `es-MX`, `es-CO`, `es-AR`) while maintaining standard, widely accepted market terminology (WhatsApp, Instagram, Google Calendar, Meta Ads, Google Ads, Leads, ROI, LGPD/RGPD, Posts, Carrosséis).

## 🛠️ Key Replacements & Simplifications
1. **Navigation & Tech Sections:**
   - `Harness IA` / `AI Harness` $\rightarrow$ `Tecnologia` / `Technology` / `Tecnología`
2. **Performance & SLA Labels:**
   - `SLA de Resposta: <10s` $\rightarrow$ `Tempo de Resposta: <10s` / `Response Time: <10s` / `Tiempo de Respuesta: <10s`
3. **Memory & Personalization:**
   - `CRM Memory: Memória Contínua` $\rightarrow$ `Memória Contínua do Cliente` / `Continuous Customer Memory` / `Memoria Continua del Cliente`
   - Removed references to "interações hyper-personalizadas" in favor of natural conversational benefits.
4. **Appointment Management:**
   - `Mitigar faltas (No-Show)` $\rightarrow$ `Evitar faltas e desmarcações` / `Prevent missed appointments` / `Evitar faltas y cancelaciones`
5. **Security & Privacy:**
   - `Isolamento Row Level Security (RLS)` $\rightarrow$ `Ambiente 100% exclusivo e protegido` / `100% private and protected environment` / `Entorno 100% exclusivo y protegido`
6. **Knowledge Base & Dashboard:**
   - `Knowledge Lock-in` $\rightarrow$ `Base de Conhecimento` / `Knowledge Base` / `Base de Conocimiento`
   - `Active Objection Mining` $\rightarrow$ `Dúvidas & Objeções Mais Frequentes` / `Common Questions & Objections` / `Dudas y Objeciones Más Frecuentes`
   - Removed raw database table mentions (`faq_base`) from dashboard descriptions.
7. **Add-ons & Tracking:**
   - `Add-ons` $\rightarrow$ `Recursos Extras Opcionais` / `Optional Extra Modules` / `Módulos Extras Opcionales`
   - `Atribuição UTM 1:1` $\rightarrow$ `Rastreamento de vendas por anúncio` / `Sales tracking per ad` / `Rastreo de ventas por anuncio`
8. **Comparison Block (`src/components/RoiComparisonBlock.tsx`):**
   - Replaced "Services as Software", "Direct-to-Calendar", "Zero No-Show", and "Zelo Autopilot" with direct commercial Portuguese copy.

## 🧪 Verification
- `npx playwright test tests/unit/i18n.test.ts` (11/11 passed)
- `npx playwright test tests/e2e/specs/i18n-language-switcher.spec.ts` (6/6 passed)
- `npx playwright test tests/e2e/specs/dashboard.spec.ts` (6/6 passed)
- `npx playwright test tests/e2e/specs/infra-sanity.spec.ts tests/e2e/specs/checkout.spec.ts` (9/9 passed)

## 🔗 Related Links
- [[PROJECT_STATUS.md]]
- [[src/lib/i18n.ts]]
- [[src/components/RoiComparisonBlock.tsx]]
