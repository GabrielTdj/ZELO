# Activity Log: Otimização de Conversão da Hero e Acesso Direto aos Planos & Preços

- **Data:** 2026-08-18
- **Autor:** Antigravity AI
- **Contexto:** Decisão de CRO e melhoria na jornada do usuário para acelerar o acesso à tabela de preços e eliminar vazamentos de funil.
- **Tags:** #cro #hero #pricing #i18n #ux-optimization #funnel #navigation

---

## 🎯 Contexto e Decisão
Identificou-se que o CTA secundário da Hero (`HomeHero.tsx`) apontava para a página `/experiencia`, a qual apenas replicava o componente `NeuralBrainVisualizer` já presente e interativo na própria Hero. Essa estrutura desviava leads de alta intenção da Landing Page principal antes que pudessem visualizar o comparativo de ROI, os depoimentos e os preços.

Decidiu-se:
1. Redirecionar o CTA secundário da Hero diretamente para a âncora `#precos` com a copy **"Ver Planos & Preços"** (e suas traduções nos 6 idiomas suportados).
2. Despoluir a Navbar (`src/components/navbar.tsx`) no desktop e no mobile drawer, removendo o link de experiência redundante e mantendo a navegação 100% ancorada nos blocos de valor da Landing Page.

---

## 🛠️ Alterações Realizadas

### 1. Dicionários de Tradução ([`src/lib/i18n.ts`](file:///c:/Users/bielm/OneDrive/Desktop/Zelo/src/lib/i18n.ts))
Atualização da chave `dict.hero.ctaSecondary` em todos os 6 idiomas:
- `pt-BR`: `'Ver Planos & Preços'`
- `en-US`: `'View Plans & Pricing'`
- `es-ES`, `es-MX`, `es-CO`, `es-AR`: `'Ver Planes y Precios'`

### 2. Componente da Hero ([`src/components/HomeHero.tsx`](file:///c:/Users/bielm/OneDrive/Desktop/Zelo/src/components/HomeHero.tsx))
- Substituição do link de destino do botão secundário para `href="#precos"`.
- Limpeza de imports e ícones desnecessários, mantendo a estética luxury minimalist.

### 3. Barra de Navegação ([`src/components/navbar.tsx`](file:///c:/Users/bielm/OneDrive/Desktop/Zelo/src/components/navbar.tsx))
- Remoção do link `/experiencia` da navegação desktop e do menu lateral mobile.
- Ajuste de espaçamentos e imports.

---

## 🧪 Validação e Qualidade
- **TypeScript:** `npx tsc --noEmit` executado com **0 erros**.
- **Testes Unitários:** `tests/unit/i18n.test.ts` executado via Playwright com **11/11 testes aprovados**.
- **Documentação:** Atualização em [[PROJECT_STATUS.md]].
