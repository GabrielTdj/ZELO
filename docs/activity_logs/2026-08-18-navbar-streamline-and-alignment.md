# Navbar Curated Streamline, "Live Bot AI" Badge Removal & Responsive Dock Fix

**Data:** 2026-08-18  
**Tags:** #navbar #ui-refinement #minimalism #design-system #harness #zero-errors  
**Backlinks:** [[PROJECT_STATUS]] | [[AGENTS.md]]

---

## 🎯 Objetivo & Escopo
Curadoria e simplificação da barra de navegação flutuante (`Floating Pill Navigation Dock`) em `src/components/navbar.tsx`. A barra anterior continha 8 links simultâneos no centro e o badge `LIVE BOT AI`, causando sobrelotação horizontal e empurrando o botão primário de conversão (`Cadastrar` / `Começar Agora`) para fora da tela.

---

## 🛠️ Modificações Realizadas

1. **Remoção do Badge Redundante**:
   - Eliminado o badge `LIVE BOT AI` com animação ping ao lado do logotipo.
2. **Curadoria dos Links de Navegação Principal**:
   - Reduzido o número de links no dock desktop para os 5 essenciais:
     - `Como Funciona` (`#como-funciona`)
     - `Recursos` (`#como-resolve`)
     - `Comparativo` (`#comparativo`)
     - `Planos & Preços` (`#precos`)
     - `✨ Demonstração` (`/experiencia`)
   - Links secundários como `Calculadora ROI`, `Depoimentos` e `Dúvidas (FAQ)` permanecem acessíveis pelo fluxo natural de rolagem da página e no rodapé (Footer).
3. **Ajuste Fino de Responsividade & Área de Toque**:
   - Ajustado padding e gaps no dock pill (`py-1.5 sm:py-2 px-3 sm:px-6 md:px-7`, `gap-1.5 sm:gap-4`) para manter respiro no desktop e garantir que o menu hamburger no mobile (375px) não sofra corte ou compressão.
4. **Validação Visual e Compilação**:
   - `npx tsc --noEmit`: 0 erros de compilação.
   - `node scripts/harness-check.js --quick`: 100% aprovado em todas as etapas.
   - Screenshots Playwright Desktop (1440x900) e Mobile (375x812) inspecionados com sucesso.
