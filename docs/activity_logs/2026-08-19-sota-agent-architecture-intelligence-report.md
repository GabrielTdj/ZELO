# 2026-08-19 — Relatório de Inteligência Técnica SOTA em Arquitetura de Agentes de IA & Upgrade de Governança

> **Tags:** #architecture #sota-agent #finops #prompt-caching #owasp-agentic #evals #governance #activity-log  
> **Backlinks:** [[AGENTS]] | [[zelo-domain]] | [[PROJECT_STATUS]] | [[MASTER_PROMPTS_SUITE]]

---

## 🎯 Contexto & Objetivo
Condução da varredura periódica de inteligência técnica sobre o Estado da Arte (SOTA 2025/2026) em Arquitetura de Agentes de IA, confrontando as descobertas mundiais contra a governança e o código do [[Zelo.AI]].

## 🔍 Principais Descobertas SOTA (2026)
1. **KV Cache Prefix Stability (Prompt Caching FinOps):** A invariante de prefixo 100% determinístico no `systemInstruction` viabiliza até 80-90% de desconto em tokens e 40-70% de redução no TTFT no Gemini e Anthropic.
2. **OWASP Top 10 for Agentic Applications (ASI01-ASI10):** Mitigação de *Memory/Context Poisoning* (ASI06) na extração contínua de FAQs e validação de limites de tempo/valor (*bounds checking* - ASI02/ASI03) em ações transacionais (`booking`, `pixRequest`).
3. **Adaptive Intent Routing:** Roteamento heurístico/classificador leve para resolução de saudações e seleções diretas via `gemini-2.5-flash-lite`, reservando modelos de raciocínio para negociações complexas.
4. **Trace-Driven Trajectory Regression:** Expansão da suíte de evals para auditar a máquina de estados completa (`ChatState`) e retroalimentação contínua a partir de incidentes da `webhook_dlq`.

## 🛠️ Modificações Realizadas
- **[[AGENTS.md]]:** Inclusão axiomática da diretriz de segurança *OWASP Agentic Defense & Memory Integrity* e da invariante *KV Cache Prefix Stability* na Seção 2 e Seção 3, mantendo o arquivo estritamente abaixo do limite de 20.000 bytes.
- **[[zelo-domain]]:** Adição do *Pilar 6 (OWASP Agentic Boundary Guard)* na Seção 12 e do *Pilar 4 (Trace-Driven Trajectory Regression)* na Seção 14.
- **[[PROJECT_STATUS.md]]:** Registro da decisão de conformidade técnica e arquitetural SOTA 2026.
- **Artifact:** Geração do relatório executivo detalhado em `sota_agent_architecture_report.md`.
