# Strict TypeScript & Data Security Audit Refactor

> **Data:** 2026-08-17  
> **Tags:** #typescript #security #data-contracts #supabase #refactor #engineering-harness  
> **Backlinks:** [[PROJECT_STATUS]] [[AGENTS]]

---

## 🎯 Objetivo Executado
Executar um loop completo de auditoria e refatoração estrita de tipos TypeScript e segurança de dados, eliminando tipagens soltas (`any`), fortalecendo tipagens em rotas de API, webhooks e hooks/libs, e assegurando 100% de conformidade com o compilador (`npx tsc --noEmit`) e o harness de testes (`npm run harness:quick`).

---

## 🏗️ Modificações Realizadas

### 1. Contratos de Dados & Definições de Tipos Globais (`src/types/`)
- Criado `src/types/brand.ts` com interfaces `BrandColors`, `BrandAngles`, `BrandIdentity`, `FinancialParams`.
- Criado `src/types/webhooks.ts` com interfaces `EvolutionMessagePayload`, `MetaLeadAdsPayload`, `GoogleLeadAdsPayload`, `InstagramWebhookPayload`.
- Atualizado `src/types/database.types.ts` mapeando todas as 14 tabelas do PostgreSQL de `schema.sql` (`failed_webhooks_dlq`, `system_incidents`, `ad_performance_learnings`, `pix_transactions`, `broadcast_campaigns`, `broadcast_items`, `ad_budget_pacing_history`, etc.).
- Atualizado `src/types/admin.ts` substituindo `Record<string, any>` por `Record<string, unknown>`.

### 2. Rotas de API & Webhooks (`src/app/api/`)
- `src/app/api/webhooks/google-lead-ads/route.ts`: Tipagem com `GoogleLeadAdsPayload`, `Client | null`.
- `src/app/api/webhooks/meta-lead-ads/route.ts`: Tipagem com `MetaLeadAdsPayload`, `Client | null`.
- `src/app/api/webhooks/instagram/route.ts`: Tipagem com `InstagramWebhookPayload`, `Partial<Client> | null`, fallbacks para `client.name`.
- `src/app/api/whatsapp/webhook/route.ts`: Tipagem com `EvolutionMessagePayload`, `Client | null`.
- `src/app/api/webhooks/mercadopago/route.ts`: Interface `MercadoPagoWebhookPayload` e tipagem estrita de payloads de pagamento.
- `src/app/api/campaigns/winback/route.ts`: Guarda `Boolean(s.lead_phone)` e tipagem de `bookedPhones`.
- `src/app/api/cron/followup/route.ts`: Array fortemente tipado `Array<{ sessionId: string; phone: string }>`.
- `src/app/api/cron/winback/route.ts`: Tipagem com `CalendarEvent`.
- `src/app/api/financial/audits/route.ts`: `FinancialAuditRow` e acumuladores tipados.

### 3. Libs Centrais & Segurança (`src/lib/`)
- `src/lib/supabase.ts`: `MockQueryBuilder` com `Record<string, unknown>`, remoção de `as any`, tipagem de auth e storage, e proxy cliente com `DynamicSupabaseClient` (`SupabaseClient<any, 'public', any>`).
- `src/lib/ai-agent.ts`: `ChatState` com `[key: string]: unknown` e canal explícito, `cleanAndParseJson<T = unknown>`, acumuladores de custo tipados.
- `src/lib/dlq.ts`: `DlqRecord` com `Json | Record<string, unknown>`, tipagem de retentativas de webhook com `Client | null` e queries `.select('*')`.
- `src/lib/growth-ads-agent.ts`: Callbacks com `ChatSession`, `CalendarEvent`, `AdPerformanceLearning`, tipagem de hooks e keywords.
- `src/lib/fiscal-subscription-agent.ts`: `PaymentEventPayload` e `analyzeChurnAndRetentionRisk` com tipos explícitos.
- `src/lib/fiscal-notifier.ts`: `payloadSnapshot?: Record<string, unknown>`.
- `src/lib/instagram-notifier.ts`: `SendInstagramMessageResult` e tratamento de erros tipado.
- `src/lib/plan-gates.ts`: Integração com `BrandIdentity` de `src/types/brand.ts`.
- `src/lib/security.ts`: `UserProfile` interface e `validateApiSession`.
- `src/lib/sentry-scrubber.ts`: `sanitizeData<T>(data: T): T`.
- `src/lib/i18n.ts`: Index signatures tipadas com `string | undefined` e `unknown`.

### 4. Componentes e Páginas de Dashboard (`src/app/dashboard/` & `src/app/checkout/`)
- `src/app/dashboard/ads/page.tsx`: Import de `ChatSession`, `CalendarEvent` e remoção de casting solto.
- `src/app/dashboard/analytics/page.tsx`: Tipagem de sessões e mapeamento de métricas.
- `src/app/dashboard/chat/page.tsx`: Interface `ChatSession` com tipos estritos.
- `src/app/dashboard/leads/page.tsx`: Tipagem de Kanban e perfis de lead.
- `src/app/dashboard/posts/page.tsx`: Eliminação de interfaces duplicadas em favor de `src/lib/plan-gates`.
- `src/app/checkout/page.tsx` & `src/app/dashboard/campaigns/page.tsx`: Tratamento `catch (err: unknown)` com verificação de instância `Error`.

---

## 🧪 Resultados de Verificação

1. **`npx tsc --noEmit`**: **0 erros de tipo.**
2. **`node scripts/harness-check.js --quick`**: **9/9 passos aprovados com sucesso.**
   - Step 1: Static Security & Architectural Guardrails (41 rotas verificadas)
   - Step 2: ESLint Validation (0 erros)
   - Step 3: i18n & Multi-Locale Consistency (6 locales)
   - Step 4: TypeScript Strict Compilation
   - Step 5: Anti-AI-Slop Quality (128 arquivos escaneados)
   - Step 6: Supabase Postgres Strict Database Type Contracts
   - Step 7: Zelo.AI Business Service Contracts
   - Step 8: Financial Margin & Paid LLM Tier Gates
   - Evolutionary Learn Audit: Token density dentro do limite (< 20.000 bytes)
3. **`npm run test:unit`**: **151 testes unitários aprovados (100% passing).**
