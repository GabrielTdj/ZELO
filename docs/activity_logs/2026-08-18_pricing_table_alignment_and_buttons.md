# Registro de Atividade: Alinhamento da Tabela de Preços e Padronização de Botões

- **Data:** 18/08/2026
- **Escopo:** [[src/app/page.tsx]], [[src/lib/i18n.ts]], [[tests/visual-audit.js]]
- **Tags:** #ui #ux #pricing #landing-page #design-system #playwright #i18n

## 🎯 Contexto e Mudanças Realizadas

1. **Alinhamento do Grid e Baseline de Preços:**
   - Padronização do container de cabeçalho dos cartões de preço com `min-h-[112px]` e `flex flex-col justify-start` em [[src/app/page.tsx]].
   - Garantia de que a linha de preços (`R$ 199`, `R$ 399`, `R$ 799`, `R$ 299`) e o sufixo `/mês` estejam no mesmo baseline horizontal exato em todas as colunas.
   - Aplicação de `flex-1` nas listas de funcionalidades para que todos os cartões preservem a mesma altura na linha da grade (`grid items-stretch`).

2. **Padronização dos Botões de Ação (CTAs):**
   - Eliminação de textos assimétricos e com verbos disparatados ("Começar no...", "Quero o...", "Escolher...", "Assinar...").
   - Unificação da estrutura de chamada de ação em todos os idiomas em [[src/lib/i18n.ts]]:
     - pt-BR: `Escolher Basic`, `Escolher Intermediate`, `Escolher Premium`, `Escolher Growth Ads`
     - en-US: `Choose Basic`, `Choose Intermediate`, `Choose Premium`, `Choose Growth Ads`
     - es-ES / es-MX / es-CO / es-AR: `Elegir [Plano]`
   - Ajuste da tipografia dos botões com `text-xs font-extrabold uppercase tracking-wider` e centralização `flex items-center justify-center` com `rounded-xl`.

3. **Verificação Automatizada:**
   - Execução do TypeScript compiler (`tsc --noEmit`), testes unitários (154 testes aprovados) e auditoria visual automatizada via Playwright (`npm run audit:visual`).
