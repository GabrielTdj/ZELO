# 2026-08-18 — Otimização da Densidade Visual Above-the-Fold na Hero

**Contexto:** O usuário identificou que o conteúdo da Hero section não aparecia completamente ao acessar o site em resoluções padrão de desktop/notebooks, empurrando os botões de ação (CTAs) e a prova social para fora da tela inicial (*below the fold*).
**Tags:** #frontend #ux #cro #above-the-fold #landing-page #design-system

---

## 🔍 Diagnóstico & Causa Raiz
- Padding superior excessivo no `<section>` de `HomeHero.tsx` (`pt-28 sm:pt-32 lg:pt-36`), gerando ~144px de espaçamento desnecessário abaixo da navbar flutuante fixa.
- Título principal com tamanho `lg:text-7xl` (72px) aliado a `space-y-6` e 4 cards de benefícios com padding volumoso (`p-3.5`).
- Simulador interativo da IA (`NeuralBrainVisualizer.tsx`) com altura superior a 540px devido a paddings largos (`p-6 md:p-7`), cabeçalho de telemetria expandido e etapas do pipeline de vendas com entrelinhas soltas.

---

## 🛠️ Mudanças Realizadas

### 1. [[src/components/HomeHero.tsx]]
- Redução do padding superior para `pt-20 sm:pt-24 lg:pt-24 pb-8 sm:pb-12`.
- Escala de tipografia calibrada para `text-3xl sm:text-5xl lg:text-[3.25rem] xl:text-[3.75rem]` com entrelinha `leading-[1.1] sm:leading-[1.06]`.
- Redução do espaçamento vertical para `space-y-4 sm:space-y-4.5`.
- Transformação dos 4 cards de benefícios em micro-cards neomórficos compactos com `py-2.5 px-3 rounded-xl`.
- Botões de CTA ajustados para `py-3 px-6 sm:px-7 text-xs font-extrabold`.
- Prova social com avatares `w-8 h-8` e espaçamento refinado.

### 2. [[src/components/NeuralBrainVisualizer.tsx]]
- Container otimizado para `p-4 sm:p-5 lg:p-5 rounded-3xl`.
- Header de telemetria, campo de mensagem e etapas do funil compactados com `p-2.5 rounded-xl` e `leading-snug`.

---

## 🧪 Validação
- Captura de tela automatizada via Playwright em viewports 1280x800 (desktop comum), 1920x950 (FHD) e 375x812 (mobile).
- Execução de `npm run audit:visual` com 100% de aprovação (0 erros visuais ou ortográficos).
