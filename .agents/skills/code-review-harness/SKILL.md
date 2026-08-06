---
name: code-review-harness
description: Protocol for autonomous code review subagents in Zelo.AI. Audits React 19 / Next.js 16 invariants, security guardrails, HSL design tokens, and database contracts.
---

# Code Review & Audit Harness Skill

> When invoked, a review subagent MUST audit code diffs against the 4 inspection dimensions below. Base invariants are defined in `AGENTS.md` — this skill specifies **what to check in each diff**.

---

## 🔍 Dimension 1: React 19 & Next.js 16 Architecture

Check the diff for violations of `AGENTS.md` Section 1:
1. No JSX elements inside `try/catch` blocks.
2. `params` or `searchParams` explicitly `await`ed before property access.
3. No synchronous state setters inside `useEffect` on mount.
4. Supabase/Gemini client instantiations have mock fallback strings.

---

## 🛡️ Dimension 2: Security & Protection Standards

Check the diff for violations of `AGENTS.md` Section 2:
1. External HTTP fetch calls use `isSafeUrl()`.
2. LLM calls sanitize inputs with `sanitizePromptInput()`, use `"""` wrapping, and request JSON mode.
3. Every mutative API route checks authentication.
4. Private keys do not use `NEXT_PUBLIC_` prefixes.

---

## 🎨 Dimension 3: Executive UI/UX Design System

Check the diff for violations of `AGENTS.md` Section 4:
1. Styles use HSL design tokens (not raw hex/rgb defaults).
2. Navbar elements use `white-space: nowrap`, brand logos use `flex-shrink: 0`.
3. Solid filled CTA buttons enforce text color with `!important` in `.active` and `:hover`.
4. Country flags use SVG assets (not native emoji).

---

## 🗄️ Dimension 4: Supabase Postgres & Tier Gating

1. **Schema Integrity:** Table/column references match `schema.sql`.
2. **Tier Gating:** Tier-restricted features check `getPlanPermissions()` from `src/lib/plan-gates.ts` and show Teaser UX `[Upgrade]` badges for locked tiers.
3. **Decision Consistency:** Changes align with decisions registered in `PROJECT_STATUS.md`.
