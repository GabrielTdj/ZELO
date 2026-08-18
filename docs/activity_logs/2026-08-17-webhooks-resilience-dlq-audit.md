# Multi-Channel Webhooks Resilience, DLQ Auto-Recovery & HMAC Guardian Audit

> **Data:** 2026-08-17  
> **Tags:** #webhooks #dlq #self-healing #hmac #security #resilience #engineering-harness  
> **Backlinks:** [[PROJECT_STATUS]] [[AGENTS]]

---

## 🎯 Objetivo Executado
Orquestrar um loop completo de auditoria e blindagem de resiliência nos endpoints de backend, ingestão de webhooks (WhatsApp Evolution API, Instagram Graph API, Meta/Google Lead Ads, Mercado Pago) e rotas cron do Zelo.AI, garantindo tolerância a falhas, proteção SSRF, validação de assinaturas criptográficas HMAC SHA-256, autorrecuperação inteligente na Dead Letter Queue (`failed_webhooks_dlq`) e notificação P0 para administradores.

---

## 🏗️ Modificações Realizadas

### 1. Ingestão de Webhooks Blindada (`src/app/api/webhooks/` & `src/app/api/whatsapp/`)
- **`src/app/api/whatsapp/webhook/route.ts`**:
  - Validação estrita do cabeçalho `x-evolution-secret`.
  - Normalização de telefones LatAm via `normalizePhoneNumber()`.
  - Tratamento global de erros não-bloqueante via `withApiErrorHandler`.
  - Enfileiramento na `failed_webhooks_dlq` em caso de indisponibilidade de serviços downstream.
- **`src/app/api/webhooks/instagram/route.ts`**:
  - Verificação de desafio GET (`hub.challenge` & `hub.verify_token`).
  - Validação de assinatura HMAC SHA-256 no cabeçalho `x-hub-signature-256` utilizando `META_APP_SECRET`.
  - Declaração e sanitização do comando de encerramento (`isTerminationCommand`).
  - Captura e direcionamento para DLQ com canal `'instagram'`.
- **`src/app/api/webhooks/meta-lead-ads/route.ts`**:
  - Verificação de desafio GET e assinatura HMAC SHA-256.
  - Sanitização de inputs do formulário de anúncio com `sanitizePromptInput()`.
  - Extração de dados da Meta Graph API com validação de URL segura (`isSafeUrl()`).
  - Normalização de telefones e envio de primeira resposta de qualificação em <10s.
- **`src/app/api/webhooks/google-lead-ads/route.ts`**:
  - Validação da chave `google_key` contra `GOOGLE_ADS_WEBHOOK_SECRET`.
  - Parsing de colunas (`FULL_NAME`, `PHONE_NUMBER`, `EMAIL`) e sanitização de dados.
  - Envolvimento com `withApiErrorHandler` e envio a DLQ em caso de falha de banco/LLM.
- **`src/app/api/webhooks/mercadopago/route.ts`**:
  - Validação de autenticação `x-mp-secret` / `x-evolution-secret`.
  - Canal corrigido para `'mercadopago'` no envio para a DLQ.
  - Integração com `emitFiscalInvoiceNotification` para disparo de NFS-e mock/produção.

### 2. Auto-Recuperação Real na DLQ (`src/app/api/cron/dlq-retry/route.ts` & `src/lib/dlq.ts`)
- **Worker de Autorrecuperação (`/api/cron/dlq-retry`)**:
  - Autenticação obrigatória com `validateCronSecret()` ou cabeçalho `Authorization: Bearer <CRON_SECRET>`.
  - Busca de pendências com `status = 'pending'` e `attempts < 5`.
  - Verificação de SSRF em URLs presentes nos payloads antes do reprocessamento.
  - Invocação da função de reprocessamento real `processDlqItem(item)`.
  - Em caso de sucesso: status atualizado para `'retried'`, inserção em `system_incidents` com `status = 'auto_healed'` e `auto_healed = true`.
  - Em caso de 5 falhas consecutivas: status atualizado para `'failed_permanent'` e disparo de notificação P0 imediata via `notifyAdmin()`.
- **Construtores de Singleton GenAI Seguros**:
  - Aplicação de fallback `apiKey || 'placeholder-gemini-key'` em `cron/followup`, `cron/report`, `cron/winback` e `campaigns/winback` para impedir falhas de geração estática de build.

### 3. Banco de Dados & Tipos (`schema.sql` & `src/types/database.types.ts`)
- Expandida constraint `CHECK (channel IN ('whatsapp', 'instagram', 'meta_lead_ads', 'google_lead_ads', 'mercadopago', 'cron_growth_ads_pacing', 'system'))` na tabela `failed_webhooks_dlq`.
- Alinhamento de tipos TypeScript em `src/types/database.types.ts`.

---

## 🧪 Testes & Resultados de Validação

1. **Suíte de Testes Unitários de Resiliência (`tests/unit/webhooks-resilience.test.ts`)**:
   - 12/12 testes aprovados (rejeição 401 por falta de assinatura, aceitação com HMAC válido, desafios GET da Meta/Instagram, normalização LatAm e bloqueio de SSRF).
2. **Suíte Completa de Testes de Webhooks e DLQ**:
   - `npx playwright test tests/unit/webhooks-resilience.test.ts tests/unit/dlq-retry-cron.test.ts tests/unit/phone-normalizer.test.ts tests/unit/security.test.ts`: **39/39 testes aprovados (100% pass rate).**
3. **Compilador TypeScript (`npx tsc --noEmit`)**:
   - **0 erros de tipo** encontrados em 128 arquivos de código-fonte.
4. **Master Engineering Harness Audit (`node scripts/harness-check.js --quick`)**:
   - **9/9 passos aprovados com 100% de sucesso:**
     - Step 1: Static Security & Architectural Guardrails (41 rotas verificadas).
     - Step 2: ESLint Validation (0 erros).
     - Step 3: i18n Multi-Locale Copy Consistency (6 locales, 100% paridade).
     - Step 4: TypeScript Strict Compilation (`tsc --noEmit`).
     - Step 5: Anti-AI-Slop Quality & Structural Error Suppressions.
     - Step 6: Supabase Postgres Strict Database Type Contracts.
     - Step 7: Zelo.AI Business Services Contracts (WhatsApp SLA, Canvas $0 Overhead, LP Gate, Meta Webhook, Learning Loops).
     - Step 8: Financial Margin & Paid LLM Tier Gates.
     - Step 9: Evolutionary Learn Anti-Bloat Governance.
