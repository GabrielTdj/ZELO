# Transição SOTA Learn v2: Governança em Camadas & Auto-Poda de Regras

> **Data:** 19 de Agosto de 2026  
> **Tipo:** Otimização de Engenharia de Contexto & SOTA Learn v2  
> **Status:** Concluído com Sucesso  
> **Tags:** #learn #sota #context-engineering #memory-hierarchy #anti-bloat #invariants  
> **Backlinks:** [[AGENTS.md]], [[PROJECT_STATUS.md]], [[docs/MASTER_PROMPTS_SUITE.md]], [[2026-08-19-evolutionary-learning-governance-cycle]]

---

## 🎯 1. Contexto & Diagnóstico

Durante a evolução do repositório, identificou-se que o ciclo de `/learn` anterior corria o risco de acumular regras descritivas de *features finalizadas e estáticas* (ex: detalhes de componentes específicos ou botões pontuais do painel admin) diretamente no prompt raiz (`AGENTS.md`). 

De acordo com as melhores práticas da indústria (Anthropic, OpenAI e SOTA 2026 de System Prompts), detalhes de features finalizadas poluem a atenção do modelo e aumentam o custo de inferência desnecessariamente.

---

## 🏛️ 2. Arquitetura SOTA Learn v2 (Memória em 4 Camadas)

Implementou-se a separação estrita da pirâmide de memória:
- **L1 — `AGENTS.md` (Invariantes Globais Perpétuos):** Regras transversais de segurança, runtime React 19 / Next.js 16, e diretrizes de comportamento com o usuário.
- **L2 — `.agents/skills/zelo-domain/` (Conhecimento JIT de Domínio):** Schemas de banco, endpoints de APIs de terceiros (Meta, Evolution, Mercado Pago) e workflows carregados sob demanda.
- **L3 — `PROJECT_STATUS.md` (Estado do Produto & Features Concluídas):** Registro de funcionalidades entregues e decisões de negócio.
- **L4 — `docs/activity_logs/` (Auditoria & Histórico Imutável):** Registros cronológicos de alterações com backlinks Obsidian (`[[...]]`).

---

## 📊 3. Ações Aplicadas no AGENTS.md (Auto-Poda & Generalização)

| Regra Anterior | Ação de Governança | Novo Estado |
| :--- | :--- | :--- |
| **Simulador NeuralBrainVisualizer** (`<span>` vs `<input>`) | Generalização Axiomática | Transformado no princípio geral: *"Showcase e preview components em landing pages públicas DEVEM usar elementos estáticos (`<span>`) em vez de `<input>`."* |
| **Sandbox Superadmin** (`+ Criar Empresa Sandbox` em `/admin`) | Poda de Detalhe de UI | Mantido apenas o invariante de segurança: *"Public UI MUST NOT expose demo banners or credentials. Test sandbox environments are gated to Superadmin (`/admin`)."* |
| **Scraper de 3 Camadas (`/api/onboarding/scrape`)** | Poda & Roteamento L2 | Detalhes do scraper roteados para a skill `zelo-domain` e código fonte do backend. |
| **Prompt Standard para Scheduled Tasks** | Preservação L1 | Mantido o formato estrito `OBJETIVO:`, `CONTEXTO:`, `REGRAS:`, `SAÍDA ESPERADA:` sem `###` ou `[...]` para evitar truncamentos na UI. |

---

## 📐 4. Métricas & Resultados

- **Tamanho do `AGENTS.md`:** Reduzido para **`19.733 bytes`** (~2.819 tokens de instruções de altíssima densidade).
- **Prompt 13 Criado:** Registrado o novo Prompt Mestre do `/learn` em `docs/MASTER_PROMPTS_SUITE.md` para execuções automatizadas semanais.
- **Validação do Master Harness:** 100% de aprovação no `npm run harness:quick` com zero erros de compilação, lint ou quebra de contratos.
