# Zelo.AI — Project Status & Decision Log

> **Última atualização:** 2026-08-08
> **Propósito:** Fonte central de verdade sobre o estado do MVP, decisões de negócio, configurações pendentes e backlog. Agentes DEVEM consultar este arquivo antes de responder "o que falta?" ou recomendar ferramentas/serviços.

---

## ✅ Features Implementadas (Prontas)

### Core Platform
- [x] **Auth & Login** — Supabase Auth com redirecionamento pós-login
- [x] **Diferenciação Visual Login vs. Cadastro** — Design dedicado para a tela de Login (card compacto de segurança executiva `ShieldCheck`) e para a tela de Criar Conta (layout expandido em 2 colunas com lista visual de recursos `Rocket`/`Zap`/`Calendar` e links para termos LGPD).
- [x] **Dashboard Layout** — Sidebar navegável, design system HSL (Executive Navy / Amber Gold)
- [x] **Redesenho do Hub de Boas-Vindas & Ausência de Empresa** — Tela acolhedora de onboarding/boas-vindas quando o usuário não possui empresa vinculada, com cabeçalho com marca, botões de ação direta (`Iniciar Configuração da Empresa`, `Acessar Portal Admin`) e atalho para deslogar/alternar conta.
- [x] **Padronização de Terminologia Multi-Empresa** — Remoção de jargões de banco de dados ("inquilino") da interface do usuário em favor de "Empresa", "Cliente" e "Conta Comercial".
- [x] **Multi-Tenant** — RLS por `client_id`, admin via `user_profiles.role = 'admin'`
- [x] **Plan Gates** — `getPlanPermissions()` em `src/lib/plan-gates.ts`
- [x] **Tiers:** Basic (R$199 - 300 msgs/mês), Intermediate (R$399 - Recomendado, Anúncios & Vendas), Premium (R$899/R$999 - Brand Engine & LP Exclusiva), Growth Ads (R$299 - Tráfego sem bot). Addons: Vendedor Extra (+R$49/mês), 2º Chip WhatsApp (+R$99/mês)
- [x] **Teaser UX** — Features locked mostram badges `[Upgrade]` em vez de ocultar

### WhatsApp Bot & Lead Qualification
- [x] **Webhook WhatsApp** — `/api/whatsapp/webhook` (Evolution API)
- [x] **AI Chat Agent** — `runChatAgent()` em `src/lib/ai-agent.ts` (agnóstico de canal)
- [x] **Google Calendar Booking** — `src/lib/google-calendar.ts`
- [x] **FAQ Auto-Learning** — Extração automática de Q&A quando clerque humano responde
- [x] **Tone of Voice Learning** — Feedback loop ao editar copies no dashboard
- [x] **Opt-Out LGPD** — Regex para "PARAR"/"SAIR" marca `opted_out = true`
- [x] **Follow-up Cron** — `/api/cron/followups` com 3 tentativas progressivas

### Instagram
- [x] **Webhook Instagram DM** — `/api/webhooks/instagram/route.ts` (Verificação de token `hub.verify_token`, validação de assinatura HMAC SHA-256 `x-hub-signature-256`, normalização de telefone via `phone-normalizer.ts`, sanitização de prompt `sanitizePromptInput()`, resiliência via `webhook_dlq` e `admin-notifier.ts`)
- [x] **Meta Lead Ads Webhook (Facebook + Instagram)** — `/api/webhooks/meta-lead-ads` (Verificação de token `hub.verify_token`, validação HMAC SHA-256, normalização LatAm via `phone-normalizer.ts`, sanitização `sanitizePromptInput()`, requisição Meta Graph API com `META_PAGE_ACCESS_TOKEN`/`META_ACCESS_TOKEN`, resiliência via `webhook_dlq` e `admin-notifier.ts`)
- [x] **Google Lead Ads Webhook** — `/api/webhooks/google-lead-ads` (Extensão de formulário Google Ads + sanitização)
- [x] **Lead qualification < 10s** — Processo síncrono + mensagem WhatsApp

### Paid Ads & Attribution
- [x] **Dashboard Ads** — `/dashboard/ads` com geração de copies Meta Ads (Facebook & Instagram) e Google Ads
- [x] **UTM Tracking** — `utm_source`, `utm_medium`, `utm_campaign`, `fbclid`, `gclid`
- [x] **ROI Attribution Panel** — Leads com UTM → agendamentos confirmados
- [x] **ROI Comparison Block** — Componente `RoiComparisonBlock.tsx` comparando Zelo (R$399) vs Agência+SDR (R$3.500+)
- [x] **Client-Side Banner Rendering** — HTML Canvas 1:1 e 9:16

### Landing Pages
- [x] **LP Generator** — `/dashboard/landing-page`
- [x] **LP Pública** — `/lp/[slug]`
- [x] **Brand Engine Grill-Me** — `/api/brand/grill-me` → `clients.brand_identity`
- [x] **Redesenho da Landing Page Principal & Copy Baseada em Estudos** — Overhaul completo da copy da landing page com foco em SaaS PME (PAS/4C framework), eliminação de jargões técnicos de VC ("Sequoia", "ROAS", "CRM Memory"), reordenação da hierarquia de seções (Hero → Problema → Bento Solução → Como Funciona → Comparativo → Calculadora ROI → Depoimentos → Planos/LGPD → FAQ → Final CTA), novos componentes (`ProblemAgitationSection`, `TestimonialsSection`, `FaqSection`, `FinalCtaSection`), i18n total (`pt-BR`, `en-US`, `es-ES`, `es-MX`, `es-CO`, `es-AR`) e conformidade 100% com TypeScript e Playwright.

### Conformidade Legal
- [x] **LGPD Opt-Out automático** — No webhook WhatsApp
- [x] **Anonimização de Lead** — `/api/lead/anonymize`
- [x] **Exclusão de Conta** — `/api/user/delete`
- [x] **Aceite de Termos** — `accepted_terms_at`, `accepted_terms_version`, `accepted_ip` em `user_profiles`
- [x] **Páginas legais** — `/privacidade`, `/termos`

### Pagamentos & Emissão Fiscal
- [x] **Checkout Mercado Pago** — `/api/checkout/mercadopago`
- [x] **Webhook Mercado Pago** — `/api/webhooks/mercadopago` (upgrade/downgrade automático de tier para Basic, Intermediate e Premium com validação de assinatura)
- [x] **Emissão Fiscal Eletrônica (NFS-e / LatAm Invoice)** — `src/lib/fiscal-notifier.ts` (integração eNotas / NFe.io / Mock com regras de exportação de serviços e proteção SSRF)

### Internacionalização (LatAm)
- [x] **i18n** — `src/lib/i18n.ts` com suporte a `pt-BR`, `es-*`, `en-*`
- [x] **Phone Normalizer** — `src/lib/phone-normalizer.ts` (LatAm completa)
- [x] **Currency Symbol** — `clients.currency_symbol` + `clients.currency_code`
- [x] **Timezone** — `clients.timezone` por cliente

### Growth Media & Ads Plan
- [x] **Plano Growth Media** — `growth_media_ads` tier sem WhatsApp bot
- [x] **External LP URL** — `clients.external_lp_url` para clientes com LP própria
- [x] **`has_whatsapp_bot` flag** — Desativa bot quando `false`

### Segurança
- [x] **SSRF Guard** — `isSafeUrl()` em `src/lib/security.ts`
- [x] **Prompt Injection Defense** — `sanitizePromptInput()` em `src/lib/security.ts`
- [x] **Route Authentication** — `validateApiSession()` em todas as rotas mutativas
- [x] **Private Schema** — Helper functions em `private.*` com `SECURITY DEFINER`
- [x] **RLS Policies** — Todas as 7 tabelas com policies por `client_id`

### Observabilidade, Suporte & Analytics
- [x] **ZeloCopilot** — Assistente nativo de suporte no Dashboard treinado na documentação
- [x] **Painel Funil de Conversão** — Visualização gráfica das taxas por estágio do lead
- [x] **Notificador Administrativo & DLQ** — Alertador em `src/lib/admin-notifier.ts` com suporte a env `ADMIN_NOTIFIER_WEBHOOK_URL`, alertas P0 em tempo real (escalonamento humano e exaustão DLQ), payloads ricos (Discord/Slack/Telegram), sanitização `redactCredentials()` e checagem SSRF `isSafeUrl()` + Postgres Dead Letter Queue (`webhook_dlq`)
- [x] **Healthcheck Endpoint & Observabilidade SRE / Worker Self-Healing DLQ** — Rota `/api/health` e worker autônomo `/api/cron/dlq-retry` (Apex Pillar 3) a cada 15 min, re-executando dispatchers com autorrecuperação em `system_incidents` (`auto_healed = true`), proteção SSRF `isSafeUrl()`, sanitização `sanitizeObjectForPrompt()`, transição para `failed_permanent` na 5ª falha e alerta administrativo via `admin-notifier.ts`.

- [x] **Open Graph Social Sharing** — Injeção dinâmica de meta tags OG para LPs

---

## ⏳ Configurações Pendentes (Mundo Real)

> **Nota:** `.env.local` já foi preenchido com as chaves principais em 07/08/2026.

| Item | Status | Detalhes |
|------|--------|---------|
| **GEMINI_API_KEY** | ✅ Configurado | Presente no `.env.local` |
| **Google Calendar Service Account** | ✅ Configurado | `GOOGLE_SERVICE_ACCOUNT_EMAIL` e `GOOGLE_PRIVATE_KEY` no `.env.local` |
| **Evolution API** | ✅ Configurado | `EVOLUTION_API_URL`, `EVOLUTION_API_KEY`, `EVOLUTION_WEBHOOK_SECRET` no `.env.local` |
| **Meta Instagram/Lead Ads** | ❌ Não configurado | Requer `META_PAGE_ACCESS_TOKEN` / `META_APP_SECRET` se for usar webhook nativo Meta |
| **Mercado Pago** | ✅ Configurado | `MERCADOPAGO_ACCESS_TOKEN` no `.env.local` |
| **CRON_SECRET** | ✅ Configurado | Presente no `.env.local` + `vercel.json` ajustado para plano Hobby |
| **NF-e / Fiscal** | ❌ Não configurado | `src/lib/fiscal-notifier.ts` precisa de provedor (eNotas, NFe.io, etc.) |
| **Admin Account** | ✅ Configurado | Validação de role e onboarding fallback implementados (`be29de7`) |
| **Deploy (Vercel)** | 🔄 Em andamento | Projeto pronto com `vercel.json` e `build` limpo |
| **Domínio personalizado** | ❌ Não feito | Apontamento DNS final |
| **CNPJ / MEI** | ❌ Não aberto | Necessário para emitir NF-e e operar legalmente |

---

## 📌 Decisões de Negócio Registradas

> **Regra:** Agentes NÃO devem contradizer decisões aqui sem justificativa explícita + aprovação do usuário.

| Decisão | Escolha | Data | Contexto |
|---------|---------|------|----------|
| **Gateway de Pagamento** | **Mercado Pago** (único) | 26 Jul | Cobre Brasil + LatAm, evita 2 gateways. NÃO usar Stripe. |
| **Hosting** | **Vercel** | Jun 2026 | $0 tier hobby Next.js |
| **AI Provider** | **Híbrido (Gemini / DeepSeek / Claude via OpenRouter)** | 26 Jul 2026 | Chat: Gemini 2.5 Flash / DeepSeek V3 ($0,22/mês por cliente). Copy/LP: Claude 3.5 Sonnet. OpenRouter para fallback automático. |
| **WhatsApp Provider** | **Evolution API** | Jun 2026 | Self-hosted, $0 custo |
| **Rendering Architecture** | **Client-Side Canvas** ($0) | Jun 2026 | Sem Puppeteer server-side |
| **Chatbot Webhooks** | **Native Next.js** (sem n8n) | Jun 2026 | $0 overhead, zero latency |
| **Formato Jurídico** | **SLU (Sociedade Limitada Unipessoal) - ME** | 26 Jul 2026 | Vedado no MEI (CNAE 6203-1/00). Proteção patrimonial e 1 sócio. |
| **Regime Tributário** | **Simples Nacional (Anexo III via Fator R)** | 26 Jul 2026 | Pró-labore de 28% do faturamento para alíquota de 6%. |
| **Sede Fiscal** | **Rio de Janeiro - RJ** | 26 Jul 2026 | Taxa JUCERJA ~R$450. Isenção de alvará para SaaS sem local físico. |
| **Tributação LatAm** | **Exportação de Serviços (Isenção ISS/PIS/COFINS)** | 26 Jul 2026 | Alíquota efetiva ~3,05% a 3,5% para vendas no exterior. |
| **NF-e Provider** | A definir | — | Opções: eNotas, NFe.io, Nota Fiscal Fácil |
| **Expansão LatAm** | Sim, após validar BR | Jul 2026 | MX/CO/AR prioridade. Phone normalizer pronto. |

---

## 🗓️ Backlog Priorizado

### 🔴 P0 — Necessário para Go-Live
1. Configurar todas as API keys em `.env.local` (ver tabela acima)
2. Elevar conta admin no Supabase
3. Deploy na Vercel com variáveis de ambiente
4. Abrir CNPJ/MEI para emissão de NF-e

### 🟡 P1 — Pós-Launch
5. Testar fluxo completo WhatsApp (Evolution API → AI Agent → Google Calendar)
6. Testar fluxo Instagram DM end-to-end
7. Configurar cron jobs na Vercel (follow-ups)
8. Definir e integrar provedor de NF-e
9. Configurar Meta Lead Ads com página real do Facebook

### 🟢 P2 — Growth
10. Git workflow (branches, PRs, CI/CD)
11. Playwright E2E tests contra ambiente staging
12. Dashboard de métricas/analytics
13. Notificações push para o admin
14. Expansão para mercado LatAm (ativar i18n espanhol)


## 🧠 Auto-Consolidated Decisions

- **Gateway de Pagamento Único (Mercado Pago)**: Evitar dualidade de gateways (ex: Stripe + Mercado Pago). Usar Mercado Pago como gateway único para Brasil e LatAm a fim de evitar fragmentação de webhooks, estados de assinatura e reconciliação fiscal.
- **Enquadramento Fiscal de Exportação SaaS**: Transações B2B/B2C para a LatAm (fora do Brasil) devem ser faturadas como Exportação de Serviços (isentas de ISS, PIS, COFINS), mantendo a alíquota efetiva no Simples Nacional reduzida (~3,05% a 3,5%).
- **Processamento de Áudio no Plano Básico**: Análise de custos comprovou que transcrever/interpretar áudios do WhatsApp via Gemini multimodal custa ~R$ 0,003/áudio, tornando viável incluir a funcionalidade no plano Basic sem sobretaxa.
- **Zelo Copilot (Suporte Interno no Dashboard)**: Chatbot de suporte nativo no dashboard treinado na documentação do Zelo para reduzir o custo de suporte Nível 1 a R$ 0.
- **Winback Broadcast (Reativação de Leads Frios)**: Funcionalidade de disparo de campanhas focada estritamente em leads frios (14-30 dias sem agendamento/conversão), respeitando regras de LGPD (`opted_out`).
- **Plano Growth Media & Ads**: Já registrado em `PROJECT_STATUS.md` na seção *Growth Media & Ads Plan* (`growth_media_ads`, `external_lp_url`, `has_whatsapp_bot`).
- **Controle de Progresso e Pré-visualização na UI**: A interface de disparo (`/dashboard/campaigns`) deve fornecer gaveta de pré-visualização de mensagem individual gerada por IA e modal de execução com botão de pausa/cancelamento de emergência.
- **Posicionamento de Marca Growth**: Transicionar a Zelo.AI de "bot de WhatsApp" para "Motor de Growth Automatizado por IA", vendendo resultado e agenda cheia ("De Clique a Cliente no Calendário") com atribuição de ROI 1:1.
- **Pausa Dinâmica e Retomada Automática (15 min / `/fim`)**: Define a regra de silenciamento do bot durante atendimento humano (`escalated`), retomada automática após 15 minutos de inatividade ou encerramento imediato via comandos/expressões de término.
- **Prevenção de Cold-Start & Workflow de Onboarding**: O chatbot nunca deve começar "em branco". O Onboarding unifica scraping de site, templates de nicho e revisão de FAQs. Clientes com `brand_description` pendente recebem banners e badges de alerta no Dashboard.
- **Otimização de Margem Bruta (> 97%)**: Estrutura de custos operacionais garantida abaixo de R$ 5,00/cliente/mês via Gemini 1.5 Flash e cache Base64 em DB (`rendered_slides`).
- **Add-on LP (R$ 99/mês) & Type Safety**: Suporte a `has_lp_addon` mantido no schema e garantido nas interfaces TypeScript (`Client`, `PreviewCarouselProps`) em todo o dashboard.
- **Log de Decisões Registradas**: Mantém o histórico de escolhas arquiteturais para consulta rápida por agentes em novas conversas.
- **Contrato de Autonomia do Atendimento (90-95%+)**: O chatbot deve buscar 90-95%+ de resolutividade autônoma. Atendentes humanos atuam apenas em exceções inéditas, e cada resposta humana alimenta o `faq_base` para impedir reincidência de escalonamento.
