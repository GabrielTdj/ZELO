# 💎 Zelo.AI — Autonomous Multi-Tenant AI Platform for Aesthetics & Medical Clinics

[![Next.js](https://img.shields.io/badge/Next.js-16.2.4-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-blue?style=for-the-badge&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict_0_Errors-blue?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-Executive_HSL-38B2AC?style=for-the-badge&logo=tailwind-css)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL_RLS-3ECF8E?style=for-the-badge&logo=supabase)](https://supabase.com/)
[![Playwright](https://img.shields.io/badge/Playwright-155%2F155_PASS_100%25-green?style=for-the-badge&logo=playwright)](https://playwright.dev/)
[![Sentry](https://img.shields.io/badge/Monitoring-Sentry-362D59?style=for-the-badge&logo=sentry)](https://sentry.io/)

> **Zelo.AI** is an enterprise-grade, multi-tenant AI operating system built for high-ticket service clinics, medical practices, and aesthetics centers. It unifies paid traffic ingestion (Meta & Google Lead Ads), instant multi-channel qualification (WhatsApp via **Evolution API v2** & Instagram DM), automated appointment booking via **Google Calendar FreeBusy**, smart dunning/recovery, and procedure landing pages — with **LGPD-compliant synchronous opt-out**, **SSRF-hardened HTTP**, and a **pilot mode** for safe production onboarding.

---

## 🏛️ System Architecture

```mermaid
flowchart TD
    subgraph Ingestion ["1. Multi-Channel Lead Ingestion"]
        MetaAds["Meta Lead Ads Webhook"] --> Gate["Static Auth & SSRF Security Gate"]
        GoogleAds["Google Lead Ads Webhook"] --> Gate
        Insta["Instagram DM Webhook"] --> Gate
        WhatsApp["Evolution API v2 WhatsApp Webhook"] --> Gate
    end

    subgraph CorePlatform ["2. Zelo.AI Core Engine - Next.js 16 & React 19"]
        Gate --> TenantRouter["Multi-Tenant Resolution & Tenant RLS"]
        TenantRouter --> AISwarm["AI Concierge & Triage Engine\nGemini API"]
        AISwarm --> Guardrails["Anti-Prompt Injection &\nLGPD Synchronous Opt-Out"]
        TenantRouter --> BookingEngine["Google Calendar FreeBusy\n& Booking API"]
        TenantRouter --> LPGen["Dynamic Procedure Landing Pages\n/lp/[slug]"]
        TenantRouter --> AdsPacing["Ads Funnel Analysis\n& Budget Pacing"]
        TenantRouter --> Finance["Asaas / Mercado Pago\nBilling & Dunning Check"]
    end

    subgraph DataSecurity ["3. Data & Governance Layer"]
        AISwarm --> DB[("Supabase PostgreSQL\nwith Row Level Security")]
        AISwarm --> Sentry["Sentry Telemetry\n& Dead Letter Queue"]
        AISwarm --> AuditLog["Immutable Audit Ledger\n& Concurrency Controls"]
    end
```

---

## 🚀 Key Modules & Capabilities

### 📱 1. High-Ticket Patient Concierge (WhatsApp & Instagram)
- **Instant AI Lead Qualification:** Gathers medical/aesthetic procedure intent, filters budget readiness, and answers FAQs with zero human delay.
- **Evolution API v2 Real Connector:** Direct integration with [Evolution API](https://github.com/EvolutionAPI/evolution-api) for WhatsApp message sending and receiving — multi-instance routing with cryptographic webhook signature validation.
- **Brazilian Phone Normalization:** Dedicated `phone-normalizer.ts` validates and normalizes Brazilian phone numbers with proper DDI (+55), DDD (2-digit area code), and 9-digit mobile formatting — rejects invalid formats at the edge before they reach the LLM or external APIs.
- **Synchronous LGPD Opt-Out:** Instant suppression upon receiving keyword triggers (*"PARAR"*, *"SAIR"*), immediately killing LLM loops and respecting privacy laws.

### 🔒 2. Pilot Mode (`ZELO_PILOT_MODE`)
- **Safe production onboarding:** When `ZELO_PILOT_MODE=true`, the system operates in a sandboxed state — real data flows through the pipeline but outbound messages are logged instead of sent.
- Allows clinic operators to validate AI behavior, review conversation quality, and tune prompts before going fully live.
- Controlled via environment variable — no code changes required to toggle.

### 🌐 3. Dynamic Procedure Landing Page Engine (`/lp/[slug]`)
- Auto-generates high-converting, SEO-optimized landing pages for each clinic procedure (Botox, Harmonização Facial, Bioestimuladores) with responsive appointment triggers.

### 📊 4. Executive Clinic Dashboard (68 Routes)
- `/dashboard` — Consolidated high-ticket metrics, conversions, and monthly revenue.
- `/dashboard/leads` — Multi-tenant CRM pipeline with full GDPR/LGPD data anonymization.
- `/dashboard/chat` — Real-time inspector to monitor and supervise autonomous agent conversations.
- `/dashboard/ads` — Live pacing tracker and funnel efficiency analyzer for paid ad spend.
- `/dashboard/posts` — Social media creative generation engine tailored to clinical ethics.
- `/dashboard/financial` — Inbound webhook reconciliation for PIX, credit card, and installment plans.
- `/onboarding` — Automated website scraper that digests clinic procedures and FAQs into AI knowledge bases in under 60 seconds.

### 🌍 5. Enterprise Internationalization (i18n)
- Native multi-locale copy parity across 6 locales: `pt-BR`, `en-US`, `es-ES`, `fr-FR`, `de-DE`, `it-IT`.

---

## 🛡️ Rigorous Engineering & Defensive Security

- **SSRF Prevention:** Strict domain, IP, port, redirect, and timeout policies on all outbound HTTP calls.
- **Anti-Prompt Injection:** Input sanitization and prompt boundary enforcement on all AI-facing user inputs.
- **Zero AI Slop:** Scanned across 176 source files with 0 mock suppressions, missing states, or placeholder components.
- **Exhaustive Automated Evidence Harness:**
  - **155/155 Playwright E2E and Unit Tests** passing cleanly.
  - **43 API Routes** audited with zero authentication or authorization vulnerabilities.
  - **TypeScript Strict Mode:** 0 compilation errors (`tsc --noEmit`).
  - **ESLint:** 0 errors.

### Verification Harness

```bash
# Quick audit (Security, ESLint, TypeScript, Anti-Slop, Database contracts)
npm run harness:quick

# Playwright unit test suite
npm run harness:unit

# Full isolated production build (67 pages static & dynamic prerender)
npm run build:isolated
```

The `harness:quick` pipeline runs a **9-step automated audit** covering security policies, TypeScript compilation, ESLint, anti-slop scanning, database contract verification, API route authentication, LGPD compliance, and Sentry integration.

---

## 🛠️ Tech Stack

| Layer | Technology | Details |
| :--- | :--- | :--- |
| **Framework** | Next.js 16.2 (App Router) | React 19, Turbopack, Server & Client Components |
| **Language** | TypeScript | Strict Mode, 0 `any` evasions |
| **Styling** | Tailwind CSS | HSL Executive Palette (Slate / Navy / Gold) |
| **Database** | Supabase PostgreSQL | Advanced RLS policies, migrations ledger, automated audits |
| **WhatsApp** | Evolution API v2 | Multi-instance adapter, webhook signature validation |
| **AI Engine** | Google Gemini API | Concierge, triage, content generation |
| **Booking** | Google Calendar API | FreeBusy availability, automated scheduling |
| **Billing** | Asaas & Mercado Pago | Webhook signatures, automated dunning cron |
| **E2E & Testing** | Playwright Test | 155 unit & end-to-end integration specs |
| **Observability** | Sentry SDK | Client, server, and edge exception tracking |
| **i18n** | 6 locales | pt-BR, en-US, es-ES, fr-FR, de-DE, it-IT |

---

## 🚦 Getting Started

### 1. Prerequisites
- Node.js >= 20.x
- npm >= 10.x

### 2. Environment Variables
Copy `.env.example` to `.env.local` and configure your keys:
```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-instance.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# AI Engine
GEMINI_API_KEY=your-gemini-key

# WhatsApp (Evolution API v2)
EVOLUTION_API_URL=https://your-evolution-instance.com
EVOLUTION_API_KEY=your-evolution-key
EVOLUTION_INSTANCE_NAME=your-instance-name

# Google Calendar
GOOGLE_SERVICE_ACCOUNT_EMAIL=your-sa@project.iam.gserviceaccount.com
GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n..."

# Pilot Mode (set to true for safe onboarding)
ZELO_PILOT_MODE=false

# Security
CRON_SECRET=your-cron-secret

# Optional: Real WhatsApp number for production
REAL_WHATSAPP=+5511999999999
```

### 3. Local Development
```bash
npm install
npm run dev
```
Access the application at [http://127.0.0.1:3005](http://127.0.0.1:3005).

---

## 📄 License
Copyright (c) 2026 Zelo.AI. All rights reserved. Developed by [@GabrielTdj](https://github.com/GabrielTdj).
