---
name: zelo-domain
description: Business domain rules, Supabase Postgres SQL schemas, RLS policies, monetization tiers, UTM lead attribution, active learning loops, Meta webhooks, and AI brand engine of Zelo.AI.
---

# Zelo.AI - Business Domain & Architecture Harness

This skill defines the complete domain model, database contracts, subscription tier gates, delivery pipelines, and AI active learning loops of Zelo.AI.

---

## 🗄️ 1. Postgres Database Schemas & Supabase RLS Contracts

All agents interacting with the database MUST respect the schema structures and Row Level Security (RLS) policies defined in `schema.sql`:

### Primary Database Tables
1. **`clients`**: Stores PME client profiles, brand identity (`brand_identity` JSONB), active tier (`active_tier`: `basic` | `intermediate` | `premium` | `growth_media_ads`), addon flags (`has_lp_addon`, `has_traffic_addon`, `has_whatsapp_bot`), learning rules (`feedback_rules` text array), financial metrics (`financial_params` JSONB), localization (`locale`, `timezone`, `currency_symbol`), and optional `external_lp_url` for clients with their own landing page.
2. **`calendar_events`**: Stores scheduled appointments (`lead_name`, `lead_phone`, `start_time`, `end_time`, `google_event_id`, `status`: `scheduled` | `cancelled`).
3. **`instagram_posts`**: Content drafts (`content_draft` JSONB), post types (`carousel` | `video_script`), review score (0-100), and statuses (`draft` | `manual_review` | `approved` | `scheduled` | `posted`).
4. **`landing_pages`**: Unique landing page generation per client (`slug`, `headline`, `subheadline`, `sections` JSONB, `cta_destination`, `is_published`). LPs require Next.js backend for UTM capture (1:1 attribution), A/B test rotation, and security sanitization.
5. **`chat_sessions`**: Multi-channel lead state machine (`lead_phone`, `channel`: `whatsapp` | `instagram`, `history` JSONB array, `state` JSONB with `status` e.g. `qualifying` | `escalated`, `utm_source`, `utm_medium`, `utm_campaign`, `fbclid`, `gclid`, `opted_out`). UNIQUE constraint: `(client_id, lead_phone, channel)`. For Instagram DMs, `lead_phone` stores the Instagram Scoped User ID (IGSID). Chat history window is limited to 14 messages (`slice(-14)`); long-term lead memory is maintained via `chatState` and auto-learned `faq_base` independently.
6. **`faq_base`**: Dynamic knowledge base automatically extracted from clerk responses (`question`, `answer`).
7. **`user_profiles`**: Maps Supabase `auth.users` to `client_id` and role (`user` | `admin`). LGPD audit fields: `accepted_terms_at`, `accepted_terms_version`, `accepted_ip`.

### RLS Policies & Security Functions
- Internal helper schema `private` contains `private.is_admin(user_id)` and `private.get_user_client_id(user_id)`.
- Updates to `active_tier` or `slug` on `clients` trigger `public.restrict_client_update()` which restricts changes strictly to users with role `admin`.
- API service-role key (`supabaseAdmin`) bypasses RLS for background WhatsApp webhooks and system workers.

### LGPD Data Lifecycle
- **Anonymization:** `/api/lead/anonymize` strips PII from leads while preserving aggregate statistics.
- **Account Deletion:** `/api/user/delete` fully removes user data per LGPD Art. 18, VI & Marco Civil Art. 15, with statutory retention where required.

---

## 💰 2. Subscription Tiers, Growth Packaging & Resource Gates

Zelo.AI operates on a feature-based gate model to differentiate plans according to client Growth Maturity:

1. **Growth Core (`basic` - R$ 199/month)**
   - **Focus:** Direct WhatsApp Lead Qualification & Appointment Scheduling (Zero lead leakage).
   - **Integrations:** Google Calendar booking.
   - **Gates:** Instagram copy/carousels, landing pages, and traffic attribution are locked.

2. **Growth Machine (`intermediate` - R$ 499/month)**
   - **Focus:** Conversion + Organic Brand Authority.
   - **Features:** Everything in Growth Core + Instagram Copywriting & Video Scripts (HTML Mode in Dashboard).
   - **Gates:** High-res PNG slide rendering, automatic WhatsApp post delivery, and Landing Pages require Premium or Addons.

3. **Growth Premium / Full Scale (`premium` - R$ 999/month)**
   - **Focus:** Complete AI Growth Engine (Attraction + Conversion + ROI Attribution + Learning Loops).
   - **Features:** All features + High-res PNG slide rendering + Automatic post delivery via WhatsApp + Weekly AI Insights (`aiInsights`) + Landing Page Addon + Paid Ads & Attribution Addon included.

4. **Growth Media & Ads (`growth_media_ads` - R$ 499/month)**
   - **Focus:** Performance Marketing without WhatsApp bot (`has_whatsapp_bot: false`).
   - **Features:** Instagram Full + Landing Pages (HTML) + Ads & Attribution. No WhatsApp bot integration.

5. **Landing Page Addon (`has_lp_addon` - R$ 99/month)**
   - Unlocked if `has_lp_addon` is `true` OR if client is on `premium` tier (`/lp/[slug]`).

6. **Paid Ads & Attribution Addon (`has_traffic_addon` - R$ 99/month)**
   - AI Copywriting for Meta & Google Ads (`/dashboard/ads`), client-side 1:1 and 9:16 HTML Canvas banner rendering, smart UTM link generator, and real-time ROI lead attribution panel. Unlocked if `has_traffic_addon` is `true` OR tier is `premium`.

### Disjunctive Gating Rule
When a feature is unlocked via addon **OR** superior tier (e.g. `has_lp_addon || tier === 'premium'`), always use `getPlanPermissions(client)` from `src/lib/plan-gates.ts` to enforce access. Never hardcode tier checks inline.

### Payment Gateway & Billing Contract
- **Single Gateway Standard:** Mercado Pago is the exclusive payment gateway for Zelo.AI across Brazil and LatAm (`/api/checkout/mercadopago`, `/api/webhooks/mercadopago`). Stripe is strictly prohibited to prevent duplicate financial integrations and multi-currency overhead.
- **Downgrade & Refund Policy:** Plan cancellations or refunds revert client access immediately to `active_tier = null` (or `basic` without addons) without complex partial credit calculations.

### Teaser UX Standard
- Features locked for lower tiers MUST display `[Upgrade]` badges or unlock CTAs in the dashboard rather than being hidden completely.

---

## 🎯 3. Lead Attribution & UTM Tracking Standard

- **UTM Persistence:** All chat sessions started from Paid Ads or Landing Pages track `utm_source`, `utm_medium`, `utm_campaign`, `fbclid`, and `gclid` on `chat_sessions`.
- **Conversion Metrics:** A lead is attributed as a "Confirmed Booking" when the phone number in `chat_sessions` with active UTM parameters matches a scheduled entry in `calendar_events`.

---

## 🎨 4. Client-Side Canvas Rendering & $0 Overhead Architecture

To maintain **R$ 0 server overhead**:
- Instagram carousel slides are rendered to 1080x1080 PNG images in the user's browser using HTML Canvas (`src/lib/client-renderer.ts`).
- Pre-rendered Base64 PNGs are saved to `/api/content/update` under `content_draft.rendered_slides`.
- `/api/content/render` serves cached slides directly. Puppeteer on server is legacy fallback only.

---

## 📲 5. Post Delivery, Broadcast & Reactivation

- **Post Delivery:** Approved posts deliver directly to the client's WhatsApp via Evolution API. Delivery pipeline fetches cached slide images via `/api/content/render` and dispatches caption and images to the client's phone for final human validation.
- **Broadcast Campaigns (Winback):** Reactivation campaigns target cold leads (14-30 days without appointment/conversion). Queries MUST filter `opted_out != true` and exclude leads with active appointments (`status != 'scheduled'`).
- **AI-Personalized Messages:** Broadcast messages MUST NOT be static templates. Consume the `history` array from `chat_sessions` in Gemini Flash to generate highly personalized re-engagement approaches per lead.

---

## 🔄 6. Machine Learning, Active Learning Loops & Autonomy Contract

1. **FAQ Base (Chat Feedback Loop):**
   - Complex unanswered questions set chat status to `escalated`.
   - When the client's clerk replies from WhatsApp, the webhook intercepts the reply, extracts a generic Q&A pair using Gemini, saves it to `faq_base`, and re-enables the bot.
2. **Content Feedback Loop (Tone of Voice):**
   - When a client edits a post copy in the dashboard, Gemini compares original vs edited versions, extracts a concise style rule (e.g. *"Evitar tom formal"*), and appends it to `clients.feedback_rules`.
3. **Autonomy Target (90-95%+):**
   - The chatbot MUST target 90-95%+ autonomous resolution rate. Human agents act only on unprecedented exceptions. Every human response feeds back into `faq_base` to prevent escalation recurrence.
4. **Handover Protocol:**
   - **Escalation triggers:** Explicit requests ("falar com humano") or AI action `{ action: 'escalate' }`.
   - **Buffer response:** Send an engaging acknowledgment without promising a fixed wait time. Frame as "Atendimento VIP".
   - **Dynamic pause:** Bot is silenced while `chat_session.status === 'escalated'`. Auto-resumes after 15 minutes of inactivity or immediate termination via `/fim` or equivalent expressions.
   - **Opt-out interception:** Handled synchronously per AGENTS.md §2 (LGPD).

---

## 📣 7. Meta Webhooks & Multi-Channel Integration

### Meta Lead Ads
- **Endpoint:** `/api/webhooks/meta-lead-ads`.
- **Verification:** GET handler handles `hub.challenge` using `hub.verify_token`.
- **Security:** POST requests validate HMAC SHA-256 header `x-hub-signature-256` using `META_APP_SECRET`.
- **Lead Fetching:** Lead details fetched from Meta Graph API (`/v19.0/{leadgen_id}`) after SSRF verification with `isSafeUrl()`. Inputs sanitized using `sanitizePromptInput()`.
- **SLA Speed (<10s):** Qualification agent executes synchronously and sends WhatsApp welcome message in under 10 seconds.

### Instagram DM
- **Endpoint:** `/api/webhooks/instagram` (GET handshake + POST event handler).
- **Security:** HMAC SHA-256 validation via `x-hub-signature-256` against `META_APP_SECRET`.
- **Payload Parsing:** Extract IGSID from `entry[0].messaging[0]`.
- **Outbound Notifier:** `src/lib/instagram-notifier.ts` sends responses via Meta Graph API (`v19.0/me/messages`).
- **Shared Engine:** Uses the same `runChatAgent()` with `channel: 'instagram'` — transport-agnostic per AGENTS.md §3.

---

## 🧠 8. Onboarding & AI Brand Engine

### Guided Onboarding (2-Stage Flow)
1. **Stage 1 — Auto-Grill-Me Sabatina:** 5-7 structured questions capturing: Business Name/Niche, Flagship Offer, Client Pain Point, Top 3 FAQs, and Conversion Goal. Results stored in `clients.brand_identity` and `faq_base`.
2. **Stage 2 — Channel Connection:** QR Code (WhatsApp via Evolution API) + Google Calendar integration. Target: first win in < 5 minutes.
- **Cold-Start Prevention:** The chatbot MUST NEVER start "blank". Clients with pending `brand_description` receive alert banners and badges on the Dashboard prompting onboarding completion.

### AI Auto-Grill-Me Brand Engine
- **Endpoint:** `/api/brand/grill-me` (POST).
- Analytical sabatina powered by Gemini 1.5 Flash outputs structured JSON: `primary_pain_points`, `common_objections`, `unique_value_proposition`, `brand_angles` (`pain`, `uvp`, `risk_free`), and `tone_attributes`.
- Output stored in `clients.brand_identity` and consumed by Landing Page (`/dashboard/landing-page`) and Paid Ads (`/dashboard/ads`) generators.

### SSE Streaming Contract
Routes using Server-Sent Events (e.g. streaming brand analysis) MUST set headers: `Content-Type: text/event-stream`, `Cache-Control: no-cache, no-transform` to prevent proxy/Vercel Edge buffering.

---

## 🤖 9. Copilot, Funil de Conversão & Experiência Multilíngue

### ZeloCopilot (Assistente Interno de Suporte Nível 1)
- Chatbot nativo de suporte no Dashboard treinado na documentação completa do Zelo.AI.
- Fornece respostas instantâneas sobre configuração da Evolution API, Meta Lead Ads e regras de agendamento, reduzindo suporte humano a R$ 0.

### Painel de Funil de Conversão
- Visualização gráfica da taxa de conversão agrupada pelas etapas da máquina de estado de `chat_sessions`: `Qualificação` → `Agendamento` → `Conversão Confirmada`.
- Integração direta com atribuição UTM para cálculo transparente de ROI por canal.

### Internacionalização (i18n) & Seletor de Idioma
- Suporte a alternância de idioma em tempo real (`pt-BR`, `es-MX`/`es-ES`, `en-US`).
- Sincronização automática entre cookie de preferências do usuário, cabeçalhos de requisição e coluna `clients.locale`.

### Dynamic Open Graph Metadata (Social Previews)
- Injeção dinâmica de meta tags `og:title`, `og:description` e `og:image` em Landing Pages (`/lp/[slug]`) para maximizar CTR em compartilhamentos no WhatsApp/Instagram.

---

## 📡 10. Observabilidade, Dead Letter Queue (DLQ) & Alertas de Sistema

### Dead Letter Queue (DLQ) Postgres (`webhook_dlq`)
- Tabela `public.webhook_dlq` para retenção de payloads com falha em webhooks (WhatsApp, Instagram, Meta Lead Ads, Mercado Pago).
- Política de retentativa exponencial: 1min, 5min, 15min, 1h, 4h (máximo 5 tentativas).
- Após 5 falhas permanentes, ajusta `status = 'failed_permanent'` e dispara alerta administrativo.

### Endpoint de Healthcheck (`/api/health`)
- Rota `GET /api/health` para monitoramento contínuo de tempo de atividade (uptime), integridade da conexão com Supabase DB (`SELECT 1`), Gemini API, Evolution API e variáveis de ambiente.

### Notificador Administrativo (`src/lib/admin-notifier.ts`)
- Utilitário central para envio de eventos críticos da plataforma (exaustão de DLQ, exceções não tratadas, novos assinantes/upgrades de plano) para canais administrativos via webhook.

---

## 🚀 11. Technical Feasibility (EVT) & Schedule Task Baseline Suite

- **Just-In-Time Execution (JIT):** When requested to evaluate technical feasibility or create automated cron/schedule tasks in Execution Mode, load and consume these baseline templates using Direct Prompt Standard (`[OBJETIVO]`, `[CONTEXTO]`, `[REGRAS]`, `[SAÍDA ESPERADA]`).
- **7 Baseline Pillars:**
  1. **Technical Feasibility (EVT):** Architecture evaluation, dependency risks, breaking changes, and resource requirements prior to major code implementations.
  2. **Architecture Decisions (ADR):** Document trade-offs, state management, DB schema extensions, and channel isolation.
  3. **Security/SSRF/LGPD Guardrails:** Strict URL filtering (`isSafeUrl`), prompt escaping (`sanitizePromptInput`), API session validation (`validateApiSession`), and instant opt-out.
  4. **FinOps/LLM Tokenomics:** Token caps (`maxOutputTokens`), multi-model routing (`gemini-2.5-flash-lite`), and zero-overhead client rendering.
  5. **Code Quality & Tech Debt:** React 19/Next.js 16 compliance (`await params`, no JSX in try/catch), strict typing, zero anti-patterns.
  6. **QA/E2E Harness:** Playwright automated assertions, visual audits, and `npm run harness:check` verification.
  7. **Active Learning & FAQ Loops:** Dynamic knowledge extraction (`faq_base`) and voice tone learning (`feedback_rules`).

### EVT & Schedule Task Prompt Suite Template
```
[OBJETIVO]
Executar [Descrição concisa da tarefa de engenharia ou cron job automatizado].

[CONTEXTO]
[Detalhamento técnico da arquitetura, rotas API envolvidas, esquemas de banco e pré-condições].

[REGRAS]
1. Enforce segurança Guardian: passar requisições externas por isSafeUrl() e sanitizar entradas LLM via sanitizePromptInput().
2. Validar autenticação e sessão com validateApiSession ou cabeçalho Authorization Bearer.
3. Respeitar FinOps: limitar maxOutputTokens (300-1500) e rotear tarefas utilitárias para gemini-2.5-flash-lite.
4. Manter a regra de 4 skills nativas do repositório (zelo-domain, security-sanitization, frontend-design, e2e-testing-harness).
5. Executar verificação obrigatória via npm run harness:check antes da conclusão.

[SAÍDA ESPERADA]
Relatório de execução com status de compilação, logs de verificação e confirmação de conformidade com os 7 Pilares de Baseline.
```

- **Adaptive Execution Mode:** Ideation and brainstorming sessions run freely in Exploration Mode without bureaucratic constraints. Production execution and scheduled tasks enforce EVT and structural guardrails automatically upon entering Execution Mode.

---

## 🏆 12. Frontier 100% SOTA AI Agent Architecture Pillars

To bridge the gap from 90% to **100% Frontier State-of-the-Art Agent Architecture**, all autonomous workers and subagents MUST apply these 5 advanced patterns:

| PILAR SOTA | BENEFÍCIO PRÁTICO |
| :--- | :--- |
| **1. Reflection & Self-Correction Loop** | Auto-revisão crítica antes de entregar o código; reduz erro de sintaxe/tipagem para < 0.5%. |
| **2. Prefix Prompt Caching Optimization** | Ancoragem de instruções no topo do payload; dá até 90% de desconto em tokens e respostas 10x mais rápidas. |
| **3. Subagent Isolation & Delegation** | Delegação de buscas e logs para subagentes paralelos; mantém a janela principal 100% limpa. |
| **4. Strict Schema Binding (Zod / JSON Schema)** | Contrato estrito com Zod / JSON Schema na API da LLM; elimina 100% dos erros de parsing JSON. |
| **5. Confidence-Based Escalation Matrix** | A IA atribui um score de confiança (0-100%). Se a confiança for < 85%, faz uma pergunta cirúrgica em vez de adivinhar ou quebrar o código. |
| **6. OWASP Agentic Boundary Guard** | Validação estrita de limites (*runtime bounds checking*) em actions geradas por IA (`pixRequest`, `booking`) e blindagem de memória contra *Memory Poisoning* (ASI06) no aprendizado de FAQs. |

---

## 📚 13. 360° Master Prompts Suite Integration

Agents MUST dynamically load the corresponding Master Prompt from [`docs/MASTER_PROMPTS_SUITE.md`](file:///c:/Users/bielm/OneDrive/Desktop/Zelo/docs/MASTER_PROMPTS_SUITE.md) when invoked for specific lifecycle phases:

| PROMPT MESTRE | FASE & PROPÓSITO | COMANDO DE INVOCAÇÃO / TRIGGER |
| :--- | :--- | :--- |
| **Prompt 1: SOTA Researcher** | Pesquisa Recorrente SOTA (Scheduled Task) | Schedule semanal / "Pesquisar novidades SOTA" |
| **Prompt 2: JIT Governance Upgrade** | Upgrade de Governança em Projetos Existentes | "Reestruturar regras" / "Atualizar AGENTS.md" |
| **Prompt 3: Universal Bootstrap** | Inicializar Novo Projeto do Zero | Primeiro chat em projeto limpo |
| **Prompt 4: Pre-Merge Reviewer** | Code Review & Security Audit | "Fazer code review" / "Audit pre-commit" |
| **Prompt 5: Root-Cause Debugger** | Diagnóstico Empírico de Incidente / Erro | "Debugar erro 500" / "Investigar bug no webhook" |
| **Prompt 6: Refactoring Agent** | Limpeza Autônoma de Débito Técnico | "Refatorar componente X" / "Limpar débito técnico" |
| **Prompt 7: Release Manager** | Go-Live Checklist & Deploy Seguro | "Preparar release" / "Checklist de deploy" |

---

## 👑 14. The Apex Benchmark Standard (#1 Absolute Worldwide Benchmark)

To claim the undisputed **#1 Benchmark Status** across global AI agent architectures, the project enforces 4 Apex Pillars:

| PILAR APEX | FUNCIONALIDADE & MECANISMO | BENEFÍCIO TÉCNICO MÁXIMO |
| :--- | :--- | :--- |
| **1. Agent Eval Benchmark Suite (`evals/`)** | Suíte de testes automatizados com LLM-as-a-Judge que avalia a taxa de acerto, precisão e autonomia do agente em 50+ cenários simulados. | Medição matemática objetiva do score de inteligência e zero regressão de raciocínio. |
| **2. Specialized Agent Swarm Topology** | Topologia de enxame multi-agente onde o Orquestrador Mestre delega tarefas para `researcher`, `code-reviewer`, `security-sentinel` e `qa-tester`. | Isolamento perfeito de contexto, velocidade 4x maior e zero poluição no chat principal. |
| **3. Self-Healing DLQ & Auto-Recovery** | Loop autônomo que lê requisições com falha na `webhook_dlq`, sanitiza o payload e re-executa a transação automaticamente. | Software 100% autorreparável com zero necessidade de intervenção humana em falhas transitórias. |
| **4. Trace-Driven Trajectory Regression** | Conversão contínua de incidentes da DLQ e interações de produção em casos de teste estruturados na suíte de evals, validando a máquina de estados completa (`ChatState`). | Blindagem empírica contra regressões de raciocínio e enriquecimento perpétuo do benchmark. |
