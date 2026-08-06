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


