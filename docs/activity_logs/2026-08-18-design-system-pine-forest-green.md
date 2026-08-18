# Atividade: Transição do Design System para Verde Floresta Nobre / Pine Luxury

**Data:** 2026-08-18  
**Tipo:** Design System & UI/UX Refinement  
**Backlinks:** [[PROJECT_STATUS]] · [[AGENTS]]  
**Tags:** #design-system #ui-ux #tokens #pine-forest #tailwind #accessibility

---

## 🎯 Contexto e Objetivo
Substituição da paleta de verde esmeralda comercial (`#10B981`) por uma paleta premium e equilibrada de **Verde Floresta Luminoso (`#237A57`)** em toda a interface do Zelo.AI.

## 🛠️ Implementações Realizadas
1. **Extensão do Tailwind (`tailwind.config.ts`):**
   - Configuração da escala tonal customizada `emerald` (50 a 950) ancorada no `#237A57` (500) e `#1B6346` (600).
   - Suporte transparente para todos os utilitários de cor existentes (`bg-emerald-*`, `text-emerald-*`, `border-emerald-*`, opacidades `/10`, `/20`, etc.).

2. **Tokens Globais (`src/app/globals.css`):**
   - `--primary: #237A57;` e `--primary-hover: #1B6346;`
   - `--accent: #237A57;` e `--accent-light: rgba(35, 122, 87, 0.1);`
   - `.btn-primary` com fundo `#237A57`, hover `#1B6346`, sombra verde floresta e texto em alto contraste `#FAF9F6 !important`.
   - Borda e anel de foco em `.bento-card:hover`, botões e slider de range (`input[type=range]`).
   - Sombra de glow no tema Dark refinada para `rgba(75, 168, 125, 0.1)`.

3. **Ajuste de Acessibilidade & Contraste Tipográfico:**
   - Atualização de textos e ícones em botões primários de `text-zinc-950` para `text-white` em `HomeHero.tsx`, `navbar.tsx`, `page.tsx`, `checkout/page.tsx`, `RoiCalculatorSection.tsx`, `RoiComparisonBlock.tsx`, `experiencia/page.tsx`, `dashboard/page.tsx`, `dashboard-nav.tsx`, `NeuralBrainVisualizer.tsx` e `InteractiveStudioCanvas.tsx`.

4. **Governança & Invariantes (`AGENTS.md` & `PROJECT_STATUS.md`):**
   - Invariante de CTAs e tokens atualizada para refletir o Verde Floresta Nobre.
