<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Zelo.AI - Master System Rules & Harness Invariants

Immutable system rules, architectural boundaries, security standards, and operational guidelines for Zelo.AI. All agents working on this codebase MUST follow these directives strictly.

---

## ⚛️ 1. React 19 / Next.js 16 Invariants

- **JSX inside `try/catch`:** Never return/instantiate JSX elements inside `try/catch` (`react-hooks/error-boundaries`). Execute DB/API calls in `try/catch`, store in variables, render JSX outside.
- **State Setters in `useEffect`:** Avoid synchronous state setters in `useEffect` on mount. Wrap transitions in `await Promise.resolve()` or invoke in user handlers.
- **Next.js 16 Async Route Props:** In Next.js 16 App Router, `params` and `searchParams` are Promises; always `await` before dereferencing (`const { slug } = await params`).
- **Build-Time Safe Env Fallbacks:** Supabase/Gemini client singletons MUST provide mock fallbacks (e.g. `'https://placeholder-url.supabase.co'`) for env variables to prevent static build crashes during `next build`.
- **JSX Entity Encoding:** Literal double-quotes inside JSX tags MUST be encoded as `&quot;` (`react/no-unescaped-entities`).
- **Explicit Typing on `.map()` Callbacks:** Explicitly type Supabase callback parameters (e.g. `.map((e: any) => ...)`) to prevent implicit `any` errors during `next build`.
- **Auth Redirects:** Redirect unauthenticated users with `router.replace('/login')` instead of `router.push('/login')` to prevent auth history loops.
- **Smooth Scroll Interception:** Guard global `scroll-behavior: smooth` on `<html>` with `@media (prefers-reduced-motion: reduce)` to prevent hydration warnings and Playwright timeouts.
- **CSS `@import` Order:** Place all CSS `@import` statements (e.g. Google Fonts) at top of `src/app/globals.css` before :root, @layer, or selector rules (`@import rules must precede all rules`).

---

## 🛡️ 2. Security Guardian & Protection Standards

- **Route Authentication & OAuth Callbacks:** Every POST/PUT/DELETE in `/api/` MUST validate session (`validateApiSession`), cron secret (`Authorization: Bearer <CRON_SECRET>`), or webhook secret (`x-evolution-secret`, `META_APP_SECRET`). OAuth callbacks (`/auth/callback`) MUST exchange codes via `exchangeCodeForSession()`, auto-provision `user_profiles` with LGPD metadata (`accepted_terms_at`, `accepted_terms_version`, `accepted_ip`), and guard redirects via `isSafeUrl()`.
- **Private Key Isolation:** Private secrets (`SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `EVOLUTION_API_KEY`, `META_APP_SECRET`) MUST NEVER use `NEXT_PUBLIC_` prefix or be exposed in browser bundles.
- **SSRF Guardrail:** External fetch, scrape, or browser requests MUST pass `isSafeUrl()`. Rejects `127.0.0.1`, private subnets (`10.x`, `172.16-31.x`, `192.168.x`), IMDS (`169.254.169.254`), and local hostnames.
- **Prompt Injection Defense:** External Gemini LLM inputs MUST be sanitized via `sanitizePromptInput()`: escape `"""` delimiters, wrap in `"""..."""` blocks, enforce structured JSON output (`responseMimeType: 'application/json'`).
- **Synchronous LGPD Opt-Out vs. Cancellation:** WhatsApp opt-out keywords ("PARAR", "SAIR") MUST interrupt AI execution immediately, confirm, and set `opted_out = true` without consuming LLM tokens. Cancellations/reschedulings MUST NOT trigger opt-out and MUST offer proactive rebooking.
- **Rate Limiting & Token Cap:** Enforce 5-10 msgs/min per phone number and `maxOutputTokens: 300-400` on Gemini chat calls to prevent token-drain attacks.
- **OWASP Agentic Defense & Memory Integrity:** Mitigate OWASP ASI01-ASI10: sanitize dynamic Q&A inputs before committing to `faq_base` (Memory Poisoning ASI06), bound action payloads (`pixRequest`, `booking` dates), and isolate read-only audit subagents.

---

## 🏗️ 3. Zelo.AI Architectural & Domain Invariants

- **Native Chatbot Webhooks (No n8n):** Webhook handling, qualification, and booking MUST remain native in Next.js API routes ($0 overhead, zero latency).
- **Transport-Agnostic AI Engine & Quick Replies:** Qualification engine (`runChatAgent`) is channel-agnostic. AI generates dynamic `quickReplies` (max 3 options, max 20 chars). WhatsApp dispatches via `sendWhatsAppButtons` (Evolution API `/message/sendButtons`) with numbered fallback (`1️⃣`, `2️⃣`, `3️⃣`); Instagram Direct dispatches via Meta Graph API v19.0+ `quick_replies`.
- **Client Canvas Pre-rendering:** Instagram carousels MUST pre-render client-side via HTML Canvas into Base64 PNGs and cache in `content_draft.rendered_slides`. Server Playwright rendering is gated to Premium.
- **Active Learning Loops:** Automatic FAQ extraction (`faq_base`) and tone learning (`feedback_rules`) triggers MUST NOT be bypassed.
- **4-Skill Boundary:** Framework/runtime rules belong in `AGENTS.md`. Domain/DB/API logic belongs in `.agents/skills/zelo-domain/SKILL.md`. Maintain 4 core skills (`zelo-domain`, `security-sanitization`, `frontend-design`, `e2e-testing-harness`). Do NOT create micro-skill folders.
- **Triple Source of Truth:** Boundaries: (1) `AGENTS.md` (invariants); (2) `.agents/skills/` (workflows, schemas); (3) `PROJECT_STATUS.md` (business decisions & MVP status). Never cross-duplicate.
- **Multi-Model Routing & Fallbacks:** Chat agents MUST use `gemini-2.5-flash` or `deepseek-v3`. Utility/cron tasks MUST use `gemini-2.5-flash-lite` (`maxOutputTokens: 300-1500`). High-tier copy MAY use `claude-3.5-sonnet`. OpenRouter provides zero-downtime fallback.
- **Native `systemInstruction` & KV Cache Prefix Stability:** Pass security rules, constraints, and JSON schemas via Gemini SDK `systemInstruction` with deterministic prefix structure (static rules, JSON schemas, fixed FAQ base) for prompt caching (>80% savings); transient runtime state belongs strictly in `user prompt`.
- **Project Status Source of Truth:** Consult `PROJECT_STATUS.md` before recommending tools/services or answering system status questions.
- **Unified LatAm Phone Normalization:** Webhooks (WhatsApp, Lead Ads, Instagram) MUST normalize phone numbers via `src/lib/phone-normalizer.ts` (stripping mobile routing digits +52 1, +54 9, etc.) before session lookup.
- **Dynamic Currency & Timezone:** Never hardcode `R$` or `America/Sao_Paulo`. Inject `clients.currency_symbol` and `clients.timezone` into `runChatAgent`, `generatePost`, `generateLandingPage`.
- **Supabase Storage for Generated Media:** Upload generated images to Supabase Storage buckets via `Buffer.from()`. Never store Base64 strings in Postgres rows.
- **WhatsApp Broadcast Pacing:** Mass dispatches MUST include configurable delay (2-5s) to prevent spam blocks and Evolution API overload.
- **Dynamic Handover & Resumption (15 min / `/fim`):** On human escalation (`status = 'escalated'`), pause bot and send neutral buffer message. Auto-resume qualification after 15 min of inactivity or upon `/fim` / "atendimento concluído".
- **Autonomous Target & Escalation Exception (90-95%+):** Target 90-95%+ autonomous resolution via Gemini, Calendar, `faq_base`. Human intervention is strictly an exception; every human resolution MUST populate `faq_base`.
- **Cold-Start Onboarding Guardrail:** Chatbot MUST NOT start with empty context. Gate bot activation and show dashboard setup banners if `brand_description` is missing.
- **100% Playwright Standard:** Standardize browser automation, E2E testing, visual audits, and scraping on Playwright. Legacy Puppeteer code is fully deprecated.
- **Admin Notifier & DLQ Resilience:** Log failed webhook/LLM payloads to `webhook_dlq` Postgres table and trigger `admin-notifier.ts` alerts without crashing routes.
- **Cross-Platform iCal Sync:** Google Calendar invitations MUST attach `.ics` files with `METHOD:REQUEST` headers for iOS/Android sync.
- **MCP Scoping (Dev vs. Production):** MCP tools (Postgres, Playwright) are restricted to local dev agents. Production serverless (Vercel) uses native SDK calls only.
- **Production Sandbox Isolation vs Public Demo:** Public UI MUST NOT expose demo banners or credentials. Test sandbox environments are gated to Superadmin (`/admin`) with `user_profiles.role = 'superadmin'`.

---

## 🎨 4. Executive UI/UX Design Invariants

- **Luxury Minimalist Palette & Grid:** Follow HSL design token system and 8px grid. Avoid plain browser default colors.
- **Navbar Wrapping Prevention:** Apply `white-space: nowrap` to nav items, `flex-shrink: 0` to brand logos, and set mobile menu breakpoint to `1024px`.
- **Scroll Spy Contrast:** Solid filled CTA buttons MUST enforce text color with `!important` in `.active` and `:hover` states.
- **SVG Country Flags:** Do NOT use native country flag emojis on Windows (Segoe UI Emoji renders two-letter text codes). Use inline/linked SVG graphics.
- **Native Browser Cursor Only:** Custom mouse cursor effects (followers, trails via JS, `cursor: none`) are prohibited.
- **Value-First Landing Architecture:** Landing pages MUST anchor on interactive ROI calculators and comparison blocks ("Traditional Way vs. Zelo Way").
- **Above-the-Fold Density:** Eliminate containers with excessive heights (`min-h-[85vh]`). Display scroll-reveal elements immediately in initial viewport.
- **Structural Redesign Standard (Anti-Cosmetic Overhaul):** Redesigns MUST restructure layout grids, card hierarchies, composition, and visual density — NOT just swap tokens. Light mode canvas MUST use off-white (`#FAF9F6` / `hsl(60, 10%, 97%)`) with dark mode fallback (`data-theme="light"` / `localStorage.getItem('zelo_theme')`), subtle blurs (`backdrop-blur-md`), and solid forest green primary CTAs (`#237A57` / `bg-emerald-500 hover:bg-emerald-600 text-white font-bold shadow-sm`). Avoid pure white (`#FFFFFF`) glare or neon effects.
- **Landing Page Auth CTAs:** Primary CTAs for unauthenticated visitors MUST point to `/login` ("Entrar") and `/login?signup=true` ("Cadastrar"), never directly to protected routes like `/dashboard`.
- **Interactive Simulator Read-Only Presentation:** Showcase and preview components on public landing pages MUST use static read-only presentation elements (`<span>` with `title` and `truncate`) rather than interactive `<input>` fields to avoid misleading visitors with inert typing states.
- **Default Light Mode & Mobile Conversion Bar:** Set `<html class="light" data-theme="light">` as default, saving theme selection in `localStorage.getItem('zelo_theme')`. Mobile layouts MUST include a sticky conversion bar for thumb reachability.
- **Universal Return / Back Button Navigation:** Secondary pages (`/login`, `/checkout`, `/experiencia`, `/termos`, `/privacidade`, `/dashboard/*`) MUST contain a return button (`← Voltar para o Início` or `← Voltar`). Secondary static pages MUST use `<Link href="/">` to preserve Server Components and prevent auth history loops.

---

## 🧪 5. E2E Playwright Testing Standards

- **Execution Command:** Validate changes with `npm run test:e2e` or `npm run harness:check`.
- **Font Readiness:** Await `document.fonts.ready` before taking screenshots or visual assertions.
- **Async Dialog Listeners:** Register `page.on('dialog', async dialog => ...)` BEFORE triggering actions that open native browser alerts/confirms.
- **Mobile Menu Interaction:** Check hamburger menu toggle visibility, click it, and wait for transition before clicking mobile nav links.
- **Non-HTTP Protocol Interception:** Intercept `mailto:`, `whatsapp:`, `tel:` via test hooks (`window.__redirects`) to avoid blocking headless runs.
- **Windows E2E Environment:** Use `http://127.0.0.1:3000` (avoids IPv6 `ECONNREFUSED`), explicit flags (`npx next dev -p 3005`), clean `.next` folder before runs, and await hydration (`document.fonts.ready` / selectors) before form interactions.
- **Mock Parity & State:** `MockQueryBuilder` (`src/lib/supabase.ts`) MUST implement all used Supabase methods (including `.maybeSingle()`). Auth mocks return structured error objects for invalid credentials. Tests share state via `/api/mock-db` (`globalThis._zelo_mock_db`).
- **Deterministic UI Selectors:** Assign explicit `id` or `data-testid` to alerts and modals. Never rely on Tailwind class selectors.
- **No Static Timeouts:** Use `page.waitForSelector` or `expect().toBeVisible()` instead of `page.waitForTimeout()`.
- **Assertion Robustness:** Assert bot responses against extracted names. Match financial thresholds in report tests with seeded mock calculations.
- **Spelling Audit Whitelist:** Add new marketing CTAs (e.g. "cadastrar") to spelling audit whitelist to prevent false positives.
- **Unified Master Harness Audit:** `npm run harness:check` integrates visual audit (`tests/visual-audit.js`), unit tests (`ai-agent-eval.test.ts`), security checks, `tsc --noEmit`, and ESLint.

---

## 🔍 6. Error Diagnostics & Log Inspection Standard

- **Inspect Logs First:** NEVER form diagnostic hypotheses for runtime failures or test breakages without reading full, un-truncated error logs.
- **No Superficial Symptom Patches:** NEVER resolve errors by masking symptoms, swallowing exceptions, returning dummy fallbacks, or deleting failing unit assertions. Fix root cause.
- **Verification Requirement:** NEVER declare tasks fixed without running `npm run harness:check` or `npm run test:e2e`.
- **Mandatory Visual Inspection:** Capture Playwright desktop (1280x900) and mobile (375x812) screenshots and inspect via `view_file` before concluding UI redesigns.

---

## 🎯 7. SOTA Agentic Software Harness & Dynamic JIT Baseline Protocol

- **JIT Baseline Loading:** When transitioning to execution mode for complex tasks, load the 7 Baseline, 5 SOTA Frontier, and 3 Apex Pillars from `.agents/skills/zelo-domain/SKILL.md` §11-14 (EVT, ADR, Security/SSRF/LGPD, FinOps, Tech Debt, QA/E2E, Active Learning, Reflection, Prefix Caching, Subagent Isolation, Zod Binding, Confidence Matrix, Eval Benchmark, Swarm Topology, Self-Healing).
- **Pillar 1 - Prospection & Spec Alignment:** Analyze DB schema (`schema.sql`), tier gates, breaking changes, and produce `implementation_plan.md` (`request_feedback: true`).
- **Pillar 2 - Runtime Safety & Guardrails:** Enforce non-destructive execution. Never run SQL `DROP`/`TRUNCATE` without confirmation (`accidental-data-loss-prevention`). Wrap fetches in `isSafeUrl()` and inputs in `sanitizePromptInput()`.
- **Pillar 3 - Pre-flight Audit & Reflection:** Run self-reflection or delegate diff audits to `code-reviewer` before finalizing changes. Always execute `npm run harness:check` (security, ESLint, `tsc --noEmit`, Playwright E2E).
- **Pillar 4 - Subagent Review & Orchestration:** Delegate major code edits to `code-reviewer` (React 19, Next.js 16, HSL tokens, RLS). Parallel UI subagents MUST preserve business logic. Finalize Design System before page subagents.
- **Pillar 5 - CLI & Verification Traceability:** Use modular CLI flags (`node scripts/harness-check.js --quick`, `--e2e`, `--security`, `--fix`) and document results in `walkthrough.md`.

---

## 📝 8. Direct Prompt Standard (No Persona Fluff)

- **No Generic Roleplay Personas:** Omit persona roleplay fluff ("Você é um engenheiro sênior 10x...").
- **Anchor on Objectives:** Structure prompts around: (1) clear task objective (`OBJETIVO:`), (2) operational context (`CONTEXTO:`), (3) constraints/rules (`REGRAS:`), (4) expected output format (`SAÍDA ESPERADA:`).
- **User Prompt Generation & UI Formatting:** Apply direct task specification without persona fluff. Prompts for UI chat inputs or scheduled task modals MUST use uppercase unbracketed labels with colon (`OBJETIVO:`, `CONTEXTO:`, `REGRAS:`, `SAÍDA ESPERADA:`) without markdown headers (`###`) or brackets (`[...]`) to prevent UI title-parsing truncation.
- **Modular Prompt Separation:** Separate complex prompt suites into clean architectural layers (Prompt 1: DB/Types, Prompt 2: API Route/Logic, Prompt 3: UI/Component).
- **Master Prompts Suite Repository:** All 7 lifecycle master prompts (SOTA Researcher, JIT Governance, Bootstrap, Code Reviewer, Root-Cause Debugger, Refactoring, Release Manager) are in `docs/MASTER_PROMPTS_SUITE.md`.

---

## 🔄 9. Dynamic Mode Switching & Exploration vs Execution Protocol

- **Exploration Mode (Ideação Livre):** Triggered by exploratory verbs ("penso em", "vale a pena?", "o que acha?", "quero discutir", "analise", "pros e contras", "veja esse site", "crie um prompt"). Respond ONLY with textual analysis, recommendations, or prompts. Do NOT generate plans, edit files, or run commands.
- **Execution Mode (Produção Segura):** Triggered by action verbs ("implemente", "faça", "crie o código", "execute", "aplique", "proceed") or `/goal`. Triggers JIT loading of `.agents/skills/zelo-domain/SKILL.md`, enforces EVT, applies runtime invariants, and executes the development harness.
- **Explicit Confirmation:** Ask before generating execution artifacts if user intent is ambiguous.

---

## 🔗 10. Decision Consistency & Autonomous Obsidian Memory Syncing

- **Consult Before Recommending:** Check `PROJECT_STATUS.md` ("Decisões de Negócio Registradas") for past decisions before proposing tools, services, or architectures.
- **Never Contradict Silently:** If a prior decision exists, state it explicitly, explain rationale, and obtain user approval before proposing alternatives.
- **Autonomous Activity & Decision Logging:** When business decisions, architecture changes, or features complete, automatically update `PROJECT_STATUS.md` (in-place update) and append a Markdown log entry in `docs/activity_logs/` (with Obsidian backlinks `[[...]]` and `#tags`). Duplicate text blocks across files are prohibited.

---

## ⏱️ 11. Background Task Efficiency

- **No Manual Log Polling:** Do NOT poll log files with repeated `view_file` calls for long commands (`npm run build`, `npm run test:e2e`). Use `schedule` or await system notification.
- **Efficient Verification:** Launch background tasks and proceed with independent work or end turn immediately.

---

## 📐 12. Evolutionary Learning & Anti-Bloat Governance Protocol (Learn v2)

- **Layered Memory Routing (L1 vs L2 vs L3):** 
  - **L1 (`AGENTS.md`):** Reserved EXCLUSIVELY for perpetual runtime invariants, security guardrails, and agent behavioral standards. Target size: 10,000 - 15,000 bytes (< 20,000 max).
  - **L2 (`.agents/skills/`):** Domain schemas, specific API endpoints, and subsystem workflows loaded Just-In-Time.
  - **L3 (`PROJECT_STATUS.md`):** Delivered features, business choices, and backlog tracking.
  - **L4 (`docs/activity_logs/`):** Chronological execution logs with Obsidian backlinks `[[...]]`.
- **Perpetual Relevance Filter:** Candidate learnings MUST prevent future runtime/build/security errors across ANY future file. One-time component adjustments or completed feature implementation details MUST NOT enter `AGENTS.md`.
- **Axiomatic Generalization:** Extract abstract universal principles (`IF <Condition> THEN <Inviolable Action>`) rather than naming isolated UI components or one-off endpoints.
- **Lossless Rule Fusion & Symbol Anchoring:** Merge learnings directly into the 12 thematic sections. NEVER remove technical identifiers (`isSafeUrl`, `sanitizePromptInput`, `validateApiSession`, `router.replace`, `@import`, `maxOutputTokens`, `127.0.0.1`).
- **Continuous Auto-Pruning:** Periodically prune rules from `AGENTS.md` that describe settled codebase features natively enforced by compilers, lints, or domain types.
