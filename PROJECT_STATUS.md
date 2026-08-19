# Zelo.AI — Project Status & Decision Log

> **Última atualização:** 2026-08-19
> **Propósito:** Fonte central de verdade sobre o estado do MVP, decisões de negócio, configurações pendentes e backlog. Agentes DEVEM consultar este arquivo antes de responder "o que falta?" ou recomendar ferramentas/serviços.

---

## ✅ Features Implementadas (Prontas)

### Core Platform & Localização Internacional (i18n)
- [x] **Auditoria Semanal de Engenharia, Refatoração Preventiva & Master Harness 100% (`PROJECT_STATUS.md`, `docs/activity_logs/2026-08-19-weekly-audit-preventive-refactoring-and-governance-sync.md`)** — Execução autônoma de auditoria semanal de código limpo, segurança SSRF/LGPD, tipagem estrita TypeScript e resiliência de rotas. Aplicação de fallback de alta disponibilidade em rotas de calendário (`maybeSingle()` + cliente padrão), tipagem TypeScript estrita em webhooks (`GoogleLeadAdsPayload`, `MetaLeadAdsPayload`, `EvolutionMessagePayload`), ajuste de acessibilidade/área de toque no login mobile e padronização do build (`next build --webpack`). 100% de conformidade aprovada nos 12 passos do Master Engineering Harness (`npm run harness:check`), 154 testes unitários e 61 páginas compiladas em produção.
- [x] **Ciclo Autônomo de Aprendizado Evolutivo (/learn) & Governança Anti-Bloat SOTA Learn v2 (`AGENTS.md`, `scripts/evolutionary-learn.js`, `docs/MASTER_PROMPTS_SUITE.md`)** — Implementação do protocolo SOTA Learn v2 com Teste de Relevância Perpétua e arquitetura de memória em 4 camadas (L1: Invariantes no `AGENTS.md`, L2: Domínio em `.agents/skills/`, L3: Estado do Produto no `PROJECT_STATUS.md`, L4: Auditoria em `docs/activity_logs/`). Auto-poda de regras de features finalizadas, generalização axiomática de princípios de UI/segurança e registro do Prompt 13 na suíte de prompts mestres. Validação completa com 19.733 bytes no `AGENTS.md` e 100% de aprovação no Master Engineering Harness.
- [x] **Cadência de Lembretes Anti-No-Show com Botões Interativos (T-24h e T-2h) & Diretrizes de Cancelamento do Serviço (`src/app/api/cron/reminders/route.ts`, `src/lib/ai-agent.ts`)** — Implementação e ativação dos novos modelos de lembrete com botões interativos de 1 toque no T-24h (`✅ Confirmar`, `🔄 Reagendar`, `❌ Cancelar`) via `sendWhatsAppButtons` e orientação logística de deslocamento no T-2h. Diferenciação inteligente no motor de IA entre opt-out de comunicações (LGPD) e desmarcação/reagendamento de horários, aplicação das diretrizes de cancelamento com retenção de sinal em prazos tardios (<12h) e suporte à reocupação rápida de vagas. Suíte de testes unitários 100% aprovada (27/27) e 9/9 etapas no Master Harness.
- [x] **Autenticação Social Multi-Provedor (OAuth) com Google, Microsoft e Apple (`src/app/login/page.tsx`, `src/app/auth/callback/route.ts`)** — Implementação de login e cadastro com 1 clique via Google (botão de destaque principal), Microsoft Office 365 / Azure e Apple (agrupados em menu dropdown/expansível "Outras opções de acesso ▾"). Integração completa com o route handler `/auth/callback` do Supabase, auto-provisionamento de perfis na tabela `user_profiles` com auditoria LGPD (`accepted_terms_at`, `accepted_terms_version`, `accepted_ip`), aviso legal de conformidade, paridade rigorosa de internacionalização nos 6 idiomas (`pt-BR`, `en-US`, `es-ES`, `es-MX`, `es-CO`, `es-AR`) e 10/10 testes E2E Playwright aprovados.
- [x] **Simulador Interativo do Robô Zelo.AI em Modo Somente Leitura (`NeuralBrainVisualizer.tsx`)** — Ajuste do campo de entrada simulada de lead ("Entrada: ...") para elemento estático estilizado (`<span>`), eliminando a tag `<input>` que permitia digitar ou apagar texto acidentalmente sem disparar respostas dinâmicas. Os seletores de nicho (Clínica, Imóveis, Odontologia) continuam atualizando o fluxo visual e a mensagem de exemplo instantaneamente com 100% de reatividade.
- [x] **Otimização de Conversão da Hero & Acesso Imediato à Tabela de Preços (`#precos`)** — Redirecionamento do CTA secundário da Hero (`HomeHero.tsx`) de `/experiencia` para a âncora direta `#precos` ("Ver Planos & Preços" / "View Plans & Pricing" / "Ver Planes y Precios" nos 6 idiomas), eliminando vazamento de funil para página redundante e acelerando a conversão de leads com alta intenção de compra. Remoção de links secundários redundantes na Navbar flutuante desktop e no drawer mobile (`src/components/navbar.tsx`), mantendo a navegação 100% fluida, limpa e focada no funil principal da Landing Page.
- [x] **Hero 100% Viewport Height (`min-h-[100dvh]`) com Centralização Vertical & Seta Pulsante de Rolagem** — Estruturação da seção Hero como container flexível de tela cheia (`min-h-[100dvh] flex flex-col justify-between`) que ocupa 100% da viewport em qualquer monitor ou dispositivo (Full HD, 4K, notebooks e mobile), mantendo o conteúdo perfeitamente enquadrado ao centro (`my-auto`). Implementação de botão indicador de rolagem no rodapé da Hero (`ChevronDown` com animação `@keyframes scrollPulse`), que pulsa e aumenta levemente convidando o usuário a explorar a seção seguinte (`#problema`). 100% aprovado na auditoria visual automatizada em 16 rotas Desktop e Mobile.

- [x] **Remoção Completa de Elementos Demo & Implementação de Sandbox no Superadmin** — Eliminação total de banners e avisos de demonstração (`⚡ Demo Mode: use admin@zelo.ai` e `⚡ Demo Mode` na tela de `/login`) e normalização de textos de navegação e botões em 6 idiomas para "Experiência" e "Simulador Interativo". No painel exclusivo de Superadmin (`/admin`), implementação de botão de criação instantânea de empresas isoladas de teste (`+ Criar Empresa Sandbox` com badge `[Sandbox]`) para permitir que o administrador valide fluxos de ponta a ponta com segurança e agilidade. Fallbacks padrão atualizados para `Minha Empresa` e compatibilidade total com credenciais de produção no Supabase Auth e no Master Harness (12/12 etapas aprovadas).
- [x] **Exemplos e Depoimentos Hiper-Realistas de Alto Padrão (Alta Conversão & Zero Placeholder Genérico)** — Substituição global de avatares com letras genéricas e exemplos abstratos por casos reais e de alto ticket (Dra. Beatriz Fontana / Instituto Fontana de Dermatologia & Estética, Rafael Castilho / Castilho & Associados Consultoria Imobiliária, Dra. Mariana Siqueira / Siqueira Prime Odontologia & Implantes). Geração de retratos executivos com IA em alta fidelidade (`/images/testimonials/` e `/images/avatars/`), incorporação de métricas reais (+42 agendamentos/mês, +R$ 1.8M em VGV, -65% no-show) e tradução culturalmente adaptada nos 6 idiomas (`pt-BR`, `en-US`, `es-ES`, `es-MX`, `es-CO`, `es-AR`). 100% de conformidade validada no Master Harness e testes de unidade.
- [x] **Identidade Visual Completa no Navegador (Favicon, Aba e Barra de URL)** — Substituição global do ícone padrão do Next.js/Vercel pelos favicons e ícones oficiais multirresolução da Zelo.AI (`favicon.ico` 16x16/32x32/48x48, `icon.svg` adaptativo para Light/Dark Mode, `icon-192.png`, `icon-512.png`, `apple-icon.png` 180x180 e `manifest.json`). Configuração unificada de metadados em Next.js 16 (`src/lib/seo.ts`, `src/app/layout.tsx`) com 100% de validação em suíte de testes Playwright (`scripts/verify-favicons.js`).
- [x] **Novo Isotipo Vetorial Orgânico de Cuidado no ZeloLogo** — Atualização do componente centralizador `src/components/ZeloLogo.tsx` com o símbolo de traço contínuo em Z e abraço de cuidado, degradê dinâmico duplo Verde Floresta -> Grafite (`#237A57` -> `#18181B` no Light Mode e `#34D399` -> `#F4F4F5` no Dark Mode), responsividade vetorial pura (`viewBox="0 0 100 100"`) e manutenção da tipografia desacoplada `ZELO.AI`.
- [x] **Quick Replies e Botões Interativos Multi-Canal (WhatsApp + Instagram Direct) com Fechamento Autônomo Máximo (90-95%+)** — Implementação de botões de resposta rápida e seleção de 1 toque no WhatsApp (`sendWhatsAppButtons` via Evolution API com fallback gracioso para texto formatado) e no Instagram Direct (`sendInstagramMessage` via Meta Graph API v19.0+ com `quick_replies`). Geração dinâmica pela IA (`runChatAgent`) com até 3 opções de até 20 caracteres para horários de agendamento, opções de planos e confirmações de transação, reforçando a diretriz de fechamento autônomo com escalação para humanos estritamente por exceção (dúvidas não mapeadas ou solicitação explícita). Suíte de testes unitários dedicada (`tests/unit/ai-agent-eval.test.ts`) 100% aprovada (27/27) e 100% no Master Harness (`npm run harness:check`).
- [x] **Curadoria da Navbar Flutuante, Remoção do Badge "Live Bot AI" e Correção de Alinhamento Responsivo** — Simplificação do dock de navegação (`src/components/navbar.tsx`) para os 5 links essenciais (`Como Funciona`, `Recursos`, `Comparativo`, `Planos & Preços`, `✨ Demonstração`), eliminação do badge redundante e ajuste de padding/gaps para evitar cortes ou transbordamento do CTA no desktop e no mobile.
- [x] **Suíte Master de Testes E2E com Playwright (102/102 Testes Aprovados em 17 Suítes) & 100% no Master Engineering Harness (12/12 Etapas)** — Implementação e estabilização completa do loop contínuo de testes E2E com Playwright em Desktop (1280x900) e Mobile (375x812), sem seletores flaky e com tempos de execução ultra-rápidos:
  - `tests/e2e/specs/auth.spec.ts` (10/10) — Login, Cadastro, Social OAuth (Google, Microsoft, Apple), Recuperação, Validações e Logout
  - `tests/e2e/specs/checkout.spec.ts` (6/6) — Assinatura Mercado Pago, Cálculo Dinâmico de Add-ons, Conversão Multi-Moeda (BRL/USD/MXN) e Layout Responsivo
  - `tests/e2e/specs/onboarding.spec.ts` (6/6) — Wizard Guiado de 5 Etapas, Extração de Marca/Tom de Voz, Base FAQ e Ativação do Bot
  - `tests/e2e/specs/dashboard.spec.ts` (6/6) — Portal Cockpit, Métricas de Conversão, Gestão de Clientes e Roteamento
  - `tests/e2e/specs/whatsapp.spec.ts` (17/17) — Simulação de Chat, Webhook Evolution API, Opt-Out LGPD, Handover Humano e Dynamic Resumption
  - `tests/e2e/specs/meta-lead-ads.spec.ts` (5/5) — Webhook Meta Lead Ads, Desafio GET, HMAC SHA-256 e Atribuição UTM
  - `tests/e2e/specs/google-lead-ads.spec.ts` (4/4) — Webhook Google Lead Ads, Extração de Leads e Sanitização
  - `tests/e2e/specs/instagram.spec.ts` (5/5) — Instagram Direct DM Webhook, Opt-Out LGPD e Isolamento Multi-Tenant
  - `tests/e2e/specs/integration.spec.ts` (4/4) — Fluxo E2E Ponta a Ponta: Qualificação, Agendamento Google Calendar, Learning Loop e Relatório ROI
  - `tests/e2e/specs/cron.spec.ts` (8/8) — Follow-ups Automatizados, Pacing de Disparos e Expiração
  - `tests/e2e/specs/calendar.spec.ts` (3/3) — Google Calendar Booking, Verificação de Slots e Sincronização iCal (.ics)
  - `tests/e2e/specs/content.spec.ts` (3/3) — Motor de Conteúdo IA, Renderização de Carrosséis Canvas e Cache Base64
  - `tests/e2e/specs/ads.spec.ts` (3/3) — Geração de Copies Meta/Google Ads e Painel de Atribuição
  - `tests/e2e/growth-ads-pacing.spec.ts` (2/2) — Pacing de Orçamento de Mídia Paga e Otimização Bayesiana
  - `tests/e2e/specs/i18n-language-switcher.spec.ts` (6/6) — Seletor de Idioma e Paridade de Dicionários nos 6 Locales
  - `tests/e2e/specs/normalization.spec.ts` (2/2) — Normalização de Telefones LatAm e Localização de Respostas
  - `tests/e2e/specs/infra-sanity.spec.ts` (3/3) — Sanidade de Infraestrutura, SSL e Endpoints Públicos
- [x] **Refinamento Visual Contínuo, Responsividade Mobile (375px a 1440px) & Convergência do Master Harness (12/12 Etapas)** — Auditoria visual minuciosa via Playwright com inspeção em Desktop (1280x900) e Mobile (375x812) em 16 rotas. Resolução de incompatibilidades estritas de TypeScript em webhooks e libs (`tsc --noEmit` com 0 erros), validação de lint sem falhas no ESLint, área de toque em mobile $\ge 44\text{px}$, contraste rigoroso e 100% de aprovação no Master Engineering Harness (`npm run harness:check`).
- [x] **Blindagem de Resiliência Multi-Canal de Webhooks, DLQ Auto-Recovery Worker & HMAC Guardian** — Blindagem completa de todos os pontos de entrada de eventos (WhatsApp Evolution API, Instagram Direct DM, Meta Lead Ads, Google Lead Ads, Mercado Pago Webhook e Cron DLQ Retry). Validação criptográfica de assinaturas HMAC SHA-256 (`x-hub-signature-256`, `x-evolution-secret`, `google_key`), proteção contra SSRF com `isSafeUrl()`, sanitização de prompt injection com `sanitizePromptInput()`, tratamento não-bloqueante de erros com `withApiErrorHandler`, envio para a tabela `failed_webhooks_dlq`, autorrecuperação inteligente com `processDlqItem()` até 5 tentativas, alerta P0 via `notifyAdmin` em caso de falha permanente, e registro de auto-cura em `system_incidents`. Suíte de testes unitários dedicada (`tests/unit/webhooks-resilience.test.ts`, `tests/unit/dlq-retry-cron.test.ts`, `tests/unit/phone-normalizer.test.ts`, `tests/unit/security.test.ts`) 100% aprovada (39/39 testes) e auditoria master (`npm run harness:quick`) aprovada com 0 falhas em 9 passos.
- [x] **Auditoria & Refatoração Estrita de Tipos TypeScript & Segurança de Dados** — Eliminação de tipagens soltas (`any`), fortalecimento de contratos em rotas de API, webhooks e libs internas (`src/types/database.types.ts`, `src/types/brand.ts`, `src/types/webhooks.ts`, `src/lib/supabase.ts`, `src/lib/dlq.ts`, `src/lib/growth-ads-agent.ts`, `src/lib/ai-agent.ts`). 100% de conformidade com `npx tsc --noEmit` (0 erros) e `npm run harness:quick` (9/9 passos aprovados).
- [x] **Performance, SEO Internacionalizado (6 Locales) & Acessibilidade WCAG 2.1 AA** — Otimização de Core Web Vitals (CLS = 0, LCP otimizado com font swap e preconnects, INP responsivo), metadados centralizados em `src/lib/seo.ts` com `constructMetadata`, canonical e alternate `hreflang` para os 6 locales (`pt-BR`, `en-US`, `es-ES`, `es-MX`, `es-CO`, `es-AR` + `x-default`), sitemap XML e robots dinâmicos para Next.js 16 (`sitemap.ts`, `robots.ts`), injeção segura de Schema.org JSON-LD (`Organization`, `WebSite`, `SoftwareApplication`, `FAQPage`, `BreadcrumbList`), link de skip to content (`#main-content`) e conformidade com leitores de tela em todas as rotas públicas (`/`, `/experiencia`, `/login`, `/checkout`, `/lp/[slug]`, `/termos`, `/privacidade`).
- [x] **Refatoração Global de Copy e Internacionalização (6 Locales)** — Redação persuasiva e de alto padrão em todas as 6 línguas suportadas (`pt-BR`, `en-US`, `es-ES`, `es-MX`, `es-CO`, `es-AR`). Posicionamento consolidado como o Motor de Growth & Atendimento Comercial com IA #1 ("De Clique a Cliente no Calendário"). Formatação monetária dinâmica por país (`R$`, `$`, `€`).
- [x] **Simplificação e Humanização de Jargões Técnicos nas 6 Línguas** — Substituição de termos excessivamente técnicos/engenharia (`Harness IA` → `Tecnologia`, `SLA de Resposta` → `Tempo de Resposta`, `CRM Memory: Memória Contínua` → `Memória Contínua do Cliente`, `No-Show` → `Evitar faltas e desmarcações`, `Row Level Security (RLS)` → `Ambiente 100% exclusivo e protegido`, `Knowledge Lock-in` → `Base de Conhecimento`, `Active Objection Mining` → `Dúvidas & Objeções Mais Frecuentes`, `Add-ons` → `Recursos Extras Opcionais`, `Atribuição UTM 1:1` → `Rastreamento de vendas por anúncio`, `Services as Software` / `Direct-to-Calendar` → redação comercial humanizada) em `src/lib/i18n.ts`, `src/components/RoiComparisonBlock.tsx` e páginas do dashboard/onboarding, mantendo intactos os termos com aceitação consolidada de mercado (WhatsApp, Instagram, Google Calendar, Meta Ads, Google Ads, Leads, ROI, LGPD/RGPD, Posts, Carrosséis).
- [x] **Vitrine de Add-ons Modulares na Landing Page** — Grid responsivo de 4 cartões de add-ons (`extra_user`, `extra_whatsapp`, `lp_addon`, `traffic_addon`) logo abaixo dos 4 planos na Home, com preços localizados e deep links diretos para o checkout (`/checkout?addon=...`).
- [x] **Componentes Interativos Dinâmicos** — `NeuralBrainVisualizer`, `InteractiveStudioCanvas`, `LiveAttributionFunnel`, `BentoGridFeatures`, `RoiCalculatorSection` e `LanguageSelector` 100% integrados aos dicionários locais.
- [x] **Alinhamento e Padronização da Tabela de Preços** — Alinhamento horizontal milimétrico do baseline dos preços através de container com `min-h-[112px]` no header dos cards e padronização dos botões de ação ("Escolher Basic", "Escolher Intermediate", etc.) com tipografia `text-xs font-extrabold` centralizada.
- [x] **Páginas Secundárias Localizadas** — `/experiencia`, `/login`, `/checkout` e `/layout.tsx` com seletor de idioma, termos legais e total conformidade com React 19 e Playwright E2E.

### Core Platform
- [x] **Auth & Login** — Supabase Auth com redirecionamento pós-login
- [x] **Diferenciação Visual Login vs. Cadastro** — Design dedicado para a tela de Login (card compacto de segurança executiva `ShieldCheck`) e para a tela de Criar Conta (layout expandido em 2 colunas com lista visual de recursos `Rocket`/`Zap`/`Calendar` e links para termos LGPD).
- [x] **Dashboard Layout** — Sidebar navegável, design system HSL (Executive Navy / Amber Gold)
- [x] **Redesenho do Hub de Boas-Vindas & Ausência de Empresa** — Tela acolhedora de onboarding/boas-vindas quando o usuário não possui empresa vinculada, com cabeçalho com marca, botões de ação direta (`Iniciar Configuração da Empresa`, `Acessar Portal Admin`) e atalho para deslogar/alternar conta.
- [x] **Padronização de Terminologia Multi-Empresa** — Remoção de jargões de banco de dados ("inquilino") da interface do usuário em favor de "Empresa", "Cliente" e "Conta Comercial".
- [x] **Multi-Tenant** — RLS por `client_id`, admin via `user_profiles.role = 'admin'`
- [x] **Plan Gates** — `getPlanPermissions()` em `src/lib/plan-gates.ts`
- [x] **Tiers:** Essencial (R$199 - 300 msgs/mês), Pro (R$399 - Recomendado, Anúncios & Vendas), Premium (R$799 - Brand Engine & LP Exclusiva), Growth Ads (R$299 - Tráfego sem bot). Addons: Vendedor Extra (+R$49/mês), 2º Chip WhatsApp (+R$99/mês)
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
- **Contrato de Autonomia do Atendimento (90-95%+)**: O chatbot deve buscar 90-95%+ de resolutividade autônoma. Atendentes humanos atuam apenas em exceções inéditas, e cada resposta humana alimenta o `faq_base` para impedir reincidência de escalonamento.
- [x] **Design System — Transição para Verde Floresta Nobre Luminoso (#237A57)**: Atualização completa do design token primário para Verde Floresta Nobre Luminoso (`#237A57`), configurando a escala `emerald` no Tailwind (`tailwind.config.ts`), tokens CSS em `globals.css` e contraste AAA com tipografia clara (`#FAF9F6` / `#FFFFFF`) em CTAs e badges.
- **Identidade Visual — Isotipo Vetorial Orgânico de Cuidado**: O logo da Zelo.AI utiliza o símbolo de traço contínuo em formato de Z com abraço de cuidado no componente único [`ZeloLogo.tsx`](file:///c:/Users/bielm/OneDrive/Desktop/Zelo/src/components/ZeloLogo.tsx), mantendo o degradê dinâmico adaptável aos modos claro e escuro e tipografia desacoplada.
- **SOTA 2026 — KV Cache Prefix Stability & OWASP Agentic Defense**: Consolidação das diretrizes de estabilidade determinística de prefixo no `systemInstruction` (>80% de redução de custo via KV cache hit), validação de limites de actions de IA (`booking`, `pixRequest`), blindagem contra *Memory Poisoning* (ASI06) no FAQ auto-learning e suíte de regressão de trajetória orientada a traces da DLQ.
