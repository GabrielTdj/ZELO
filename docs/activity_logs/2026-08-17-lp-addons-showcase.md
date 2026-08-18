# Activity Log: Vitrine de Add-ons na Landing Page & Internacionalização

- **Data:** 2026-08-17
- **Autor:** Antigravity AI Agent
- **Tags:** #landing-page #addons #pricing #i18n #cro #react19 #nextjs16
- **Backlinks:** [[PROJECT_STATUS]] | [[docs/estrategia/precificacao-unit-economics]] | [[src/lib/i18n]] | [[src/app/page]]

---

## 🎯 Contexto e Objetivo
Implementação da vitrine dos 4 Add-ons modulares da Zelo.AI (`extra_user`, `extra_whatsapp`, `lp_addon`, `traffic_addon`) diretamente na Landing Page principal (`src/app/page.tsx`), logo abaixo dos 4 planos de assinatura e antes do selo de segurança LGPD, proporcionando clareza de expansão, modularidade para empresas com filiais e direcionamento direto para o fluxo de checkout.

---

## 🛠️ Modificações Realizadas

1. **Dicionários & Internacionalização (`src/lib/i18n.ts`):**
   - Adicionada interface `AddonsDictionary` e tipagem no `TranslationDictionary`.
   - Adicionadas cópias persuasivas e precificação modular em todas as 6 línguas suportadas: `pt-BR`, `en-US`, `es-ES`, `es-MX`, `es-CO`, `es-AR`.

2. **Landing Page (`src/app/page.tsx`):**
   - Inserido bloco `<RevealOnScroll>` com grid responsivo de 4 cartões em padrão Bento Card.
   - Ícones contextuais (`Users`, `Smartphone`, `Globe`, `BarChart3`) com estilo refinado em paleta Luxury Minimalist / Emerald.
   - Links diretos com query param para o checkout (`/checkout?addon=<id>`), permitindo seleção instantânea no fluxo de compra.

---

## 🧪 Validação de Qualidade
- **Harness Quick Check:** 100% aprovado (`node scripts/harness-check.js --quick`).
  - 41 rotas API auditadas contra falhas de segurança e SSRF (0 warnings).
  - ESLint: 0 erros.
  - TypeScript Strict (`tsc --noEmit`): 0 erros.
  - Anti-AI Slop: 0 marcadores.
  - Supabase Database Types & Service Contracts: 100% íntegros.
  - AGENTS.md Governance: Dentro dos limites de densidade de tokens e estruturação categórica.
