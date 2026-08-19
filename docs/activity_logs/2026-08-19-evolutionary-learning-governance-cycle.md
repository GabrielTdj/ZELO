# Ciclo de Aprendizado Evolutivo (/learn) & Governança Anti-Bloat

> **Data:** 19 de Agosto de 2026  
> **Tipo:** Governança Arquitetural & Evolução de Regras  
> **Status:** Concluído com Sucesso  
> **Tags:** #learn #governance #agents #anti-bloat #sota #invariants  
> **Backlinks:** [[AGENTS.md]], [[PROJECT_STATUS.md]], [[2026-08-19-social-oauth-multiprovider-auth]], [[2026-08-19-reminders-cadence-and-cancellation-policy]], [[2026-08-18-quick-replies-multi-channel-autonomous-closure]], [[2026-08-19-neural-brain-visualizer-read-only-fix]]

---

## 🎯 1. Contexto & Objetivo

Executar a governança autônoma do ciclo de **Aprendizado Evolutivo (`/learn`)**, minerando históricos recentes de conversas, correções de usuários e decisões registradas. O objetivo foi aplicar o filtro estrito de recorrência e severidade ($ge 2$ ocorrências ou risco crítico de runtime/segurança), consolidar novos axiomas diretamente no `AGENTS.md` sem criar seções avulsas, e garantir densidade normativa estritamente abaixo do teto de 20.000 bytes.

---

## 📊 2. Matriz de Filtragem & Decisões de Governança

| Candidato de Aprendizado / Correção | Frequência / Severidade | Categoria no AGENTS.md | Decisão | Racional / Ação |
| :--- | :---: | :---: | :---: | :--- |
| **Social OAuth Multi-Provider & Auth Callback Flow** | $ge 2$ conversas + Segurança Crítica | Seção 2 (*Security Guardian*) | **Aceito & Fundido** | Fusão na regra de autenticação: rotas `/auth/callback` devem processar `exchangeCodeForSession()`, auto-provisionar `user_profiles` com metadados LGPD (`accepted_terms_at`, `accepted_terms_version`, `accepted_ip`) e blindar redirecionamentos com `isSafeUrl()`. |
| **Multi-Channel Quick Replies & WhatsApp Interactive Buttons** | $ge 2$ conversas + UX/Conversão | Seção 3 (*Architectural & Domain*) | **Aceito & Fundido** | Fusão na regra do motor agnóstico de chat: `runChatAgent` gera `quickReplies` (máx 3 opções, máx 20 caracteres) com `sendWhatsAppButtons` (Evolution API) e Meta Graph API `quick_replies`. |
| **Direct Prompt Standard para Tarefas Agendadas (Schedule Runner)** | $ge 2$ conversas + Correção Explícita de UI | Seção 8 (*Direct Prompt Standard*) | **Aceito & Fundido** | Formatação estrita sem cabeçalhos markdown (`###`) ou colchetes (`[...]`) na primeira linha (`OBJETIVO:`, `CONTEXTO:`, `REGRAS:`, `SAÍDA ESPERADA:`) para evitar truncamento na extração de títulos pela UI de tarefas agendadas. |
| **Apresentação Somente Leitura em Simuladores Públicos** | $ge 2$ conversas + UX Antipattern | Seção 4 (*Executive UI/UX Design*) | **Aceito & Fundido** | Elementos demonstrativos (ex: `NeuralBrainVisualizer`) devem utilizar `<span>` com `title` e `truncate` em vez de `<input>`, evitando frustração de digitação inerte por visitantes. |
| **Isolamento de Sandbox no Painel Superadmin vs. Banners Públicos de Demo** | $ge 2$ conversas + Segurança/Brand | Seção 3 (*Architectural & Domain*) | **Aceito & Fundido** | Eliminação completa de avisos/credenciais demo na UI pública; criação de ambientes isolados de teste restrita a `/admin` via `+ Criar Empresa Sandbox` com sufixo `[Sandbox]`. |
| *Ajustes transitórios de cor de logotipo / testes isolados de porta local* | 1 conversa (Pontual) | — | **Rejeitado** | Descartado pelo filtro anti-bloat por representar preferência temporária sem impacto arquitetural perene. |

---

## 🏗️ 3. Resultados da Fusão Axiomática no AGENTS.md

1. **Estrutura 100% Categórica Preservada:** Todas as 12 seções temáticas foram mantidas com mapeamento estrito, sem criação de seções acumuladoras ou lixo textual.
2. **Preservação de Invariantes & Símbolos Técnicos:** Todos os 8 invariantes essenciais do Master Harness (`React 19`, `Next.js 16`, `SSRF Guardrail`, `Prompt Injection Defense`, `Direct Prompt Standard`, `Exploration Mode`, `Structural Redesign Standard`, `Universal Return / Back Button Navigation`) e identificadores técnicos (`isSafeUrl`, `sanitizePromptInput`, `validateApiSession`, `router.replace`, `@import`, `maxOutputTokens`, `127.0.0.1`, etc.) foram rigorosamente preservados.
3. **Densidade & Teto de Tamanho:**
   - **Tamanho Final do AGENTS.md:** `19.902 bytes` (estritamente abaixo do limite de 20.000 bytes).
   - **Economia de Tokens:** Densidade de ~2.843 tokens de regras normativas condensadas.

---

## 🧪 4. Validação do Master Engineering Harness

- `node scripts/evolutionary-learn.js` -> **100% Aprovado** (densidade token < 22k bytes, conformidade categórica em 12 seções, 8/8 invariantes verificados).
- `node scripts/harness-check.js --quick` -> **100% Aprovado** em todas as 9 etapas.
