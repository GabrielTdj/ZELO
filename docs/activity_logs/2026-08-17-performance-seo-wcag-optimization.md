---
title: "Otimização de Performance, SEO Multi-Locale e Acessibilidade WCAG 2.1 AA"
date: 2026-08-17
tags:
  - "#performance"
  - "#seo"
  - "#wcag"
  - "#i18n"
  - "#nextjs16"
  - "#core-web-vitals"
---

# Otimização de Performance, SEO Multi-Locale e Acessibilidade WCAG 2.1 AA

## 🎯 Objetivo & Escopo
Implementação e padronização da camada de **Performance (Core Web Vitals)**, **SEO Internacionalizado (6 locales)** e **Acessibilidade Semântica (WCAG 2.1 AA)** em todas as rotas públicas do Zelo.AI:
- `/` (Executive Landing Page)
- `/experiencia` (Live Demo & Scale Visualizer)
- `/login` (Cockpit Auth & Criar Conta)
- `/checkout` (Multi-currency Checkout)
- `/lp/[slug]` (Tenant Dynamic Landing Page)
- `/termos` (Termos de Uso e Serviço)
- `/privacidade` (Política de Privacidade & LGPD)

## 🏗️ Implementações Principais

1. **Multi-Locale SEO & Hreflang Alternates (`src/lib/seo.ts`)**:
   - `constructMetadata`: Centralizador de metadados para Next.js 16 App Router com canonical tags e mapeamento completo dos 6 locales (`pt-BR`, `en-US`, `es-ES`, `es-MX`, `es-CO`, `es-AR` + `x-default`).
   - `generateOrganizationSchema`, `generateSoftwareApplicationSchema`, `generateWebSiteSchema`, `generateFaqSchema`, `generateBreadcrumbSchema`.
2. **Dynamic Sitemap & Robots (`src/app/sitemap.ts` & `src/app/robots.ts`)**:
   - Rotas nativas do Next.js 16 para descoberta de páginas públicas e controle de indexação.
3. **WCAG 2.1 AA Keyboard & Screen Reader Accessibility**:
   - Skip to main content link (`#main-content`) no Root Layout.
   - Marcação semântica estrita (`<main id="main-content">`, `<nav aria-label="...">`, `<header>`, `<footer>`).
   - Formulários com `htmlFor` e `id` explícitos, autocomplete e alertas com `role="alert"` e `aria-live="polite"`.
   - Modais, accordions de FAQ e seletores com `aria-controls`, `aria-expanded`, `aria-pressed` e `aria-checked`.
4. **Core Web Vitals**:
   - `display: 'swap'` em webfonts para prevenção de FOIT e CLS = 0.
   - Preconnects nos servidores CDN do Google Fonts.

## 🧪 Validação
- `npm run harness:quick`: 100% aprovado nos 9 passos (Segurança estática, ESLint, Paridade i18n, `tsc --noEmit`, Anti-Slop, Contratos Postgres, Contratos de Negócio, FinOps Gates, Anti-Bloat Governance).
- `npx playwright test tests/unit/seo.test.ts`: 6/6 testes unitários de SEO aprovados.
