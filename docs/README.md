---
title: "Zelo.AI — Second Brain & Knowledge Base"
tags:
  - zelo
  - index
  - obsidian
  - architecture
  - strategy
  - growth
  - security
date: 2026-08-03
status: active
category: index
---

# 🧠 Zelo.AI — Second Brain & Central de Inteligência

Bem-vindo ao **Second Brain do Zelo.AI**, a base de conhecimento viva e centralizada do projeto. Este cofre foi desenhado para servir como **Map of Content (MOC)** no **Obsidian** e como repositório contextual estruturado para **agentes de Inteligência Artificial**.

---

## 🎯 Visão Geral da Plataforma

O **Zelo.AI** é uma plataforma SaaS de **Motor de Growth Automatizado por IA**, com foco em transformar cliques de anúncios (Meta Lead Ads, Google Lead Ads, Instagram DMs e WhatsApp) em agendamentos confirmados diretamente no Google Calendar ("De Clique a Cliente no Calendário").

- **Arquitetura Base:** Next.js 16 (App Router), React 19, Supabase Postgres com RLS, Gemini 2.5 Flash / DeepSeek V3 / Claude 3.5 Sonnet.
- **Integração WhatsApp:** Evolution API self-hosted ($0 custo).
- **Atribuição:** Rastreamento UTM 1:1 e painel de ROI comparativo (Zelo Way vs. Tradicional).
- **Eficiência Financeira:** Custo de servidor $0 (Client-Side Canvas Rendering) e COGS operacionais < R$ 5,00/cliente/mês (Margem Bruta > 97,5%).

---

## 🗺️ Mapa do Cofre (Obsidian MOC)

Navegue pela base estratégica e técnica através dos links bidirecionais abaixo:

### 📈 Seção Estratégia & Growth
- **[[docs/estrategia/posicionamento-produto.md|Posicionamento de Produto & Proposta de Valor]]**
  * Proposta de valor central, comparação detalhada (*Zelo Way* vs *n8n/Typebot/Agência+SDR*) e Perfil de Cliente Ideal (ICP).
- **[[docs/estrategia/precificacao-unit-economics.md|Precificação & Unit Economics]]**
  * Estrutura de planos (*Growth Core*, *Growth Machine*, *Growth Premium*, *Growth Media & Ads*), Addons, análise de tokens/APIs e margem bruta (> 97%).
- **[[docs/estrategia/lockin-e-retencao.md|Estratégia de Lock-in, Retenção & Mineração de Objeções]]**
  * Estratégia de Knowledge Lock-in (`faq_base` cumulativo), Data Lock-in (atribuição ROI 1:1), mineração automática de objeções, métricas de valor percebido e desarmamento preventivo de churn.
- **[[docs/growth/playbook-aquisicao.md|Playbook de Aquisição & Sistema Anti-No-Show]]**
  * Playbook de aquisição, Lead Scoring (`frio`, `morno`, `quente`), Briefing Executivo pré-reunião, sistema de lembretes T-24h/T-2h e reagendamento autônomo via Gemini.

### 🏗️ Seção Arquitetura & Segurança
- **[[docs/arquitetura/fluxo-atendimento-autonomo.md|Fluxo de Atendimento Autônomo & Ciclo do Lead]]**
  * Mapeamento textual e diagramado da ingestão de leads, normalização de telefone LatAm, sanitização de prompt, motor Gemini, sincronização iCal/Google Calendar e pause/handover dinâmico (15 min / `/fim`).
- **[[docs/arquitetura/eficiencia-e-prompt-caching.md|Eficiência de IA, Prompt Caching & Fila WhatsApp]]**
  * Engenharia de otimização de tokens Gemini 2.5 Flash via `systemInstruction` estático (-75% de custo), fila anti-bloqueio WhatsApp (Evolution API pacing 2s-5s), normalização LatAm e resiliência.
- **[[docs/arquitetura/seguranca-e-lgpd.md|Segurança, Isolamento Multi-Tenant & LGPD]]**
  * Mapeamento de Row Level Security (RLS) no Supabase, mitigação de SSRF (`isSafeUrl`), isolamento multi-tenant (`client_id`), sanitização de prompts (`sanitizePromptInput`) e opt-out síncrono LGPD.

### 💰 Seção Vendas & Inteligência Conversacional
- **[[docs/vendas/objecoes-e-faqs.md|Objeções de Vendas & Inteligência FAQ Base]]**
  * Compilação de objeções comerciais de PMEs, contra-argumentações de alto impacto e matriz de conhecimento alimentando a tabela `faq_base` do chatbot.

---

## 🔗 Matriz de Conexões Bidirecionais

```mermaid
graph TD
    MOC["docs/README.md (MOC)"] --> POS["docs/estrategia/posicionamento-produto.md"]
    MOC --> PRICING["docs/estrategia/precificacao-unit-economics.md"]
    MOC --> LOCKIN["docs/estrategia/lockin-e-retencao.md"]
    MOC --> GROWTH["docs/growth/playbook-aquisicao.md"]
    MOC --> FLUXO["docs/arquitetura/fluxo-atendimento-autonomo.md"]
    MOC --> CACHE["docs/arquitetura/eficiencia-e-prompt-caching.md"]
    MOC --> SEC["docs/arquitetura/seguranca-e-lgpd.md"]
    MOC --> OBJ["docs/vendas/objecoes-e-faqs.md"]

    POS <--> PRICING
    POS <--> LOCKIN
    GROWTH <--> PRICING
    GROWTH <--> FLUXO
    FLUXO <--> CACHE
    FLUXO <--> SEC
    SEC <--> LOCKIN
    FLUXO <--> OBJ
    LOCKIN <--> OBJ
    CACHE <--> PRICING
    POS <--> OBJ
```

---

## 🛡️ Tríplice Fonte da Verdade do Repositório

Esta pasta `docs/` complementa os arquivos primários do projeto sem alterá-los:

1. **`AGENTS.md`**: Guardiões invioláveis, invariantes de runtime, segurança e Playwright.
2. **`.agents/skills/`**: Workflows detalhados por domínio (`zelo-domain`, `security-sanitization`, `frontend-design`, `e2e-testing-harness`).
3. **`PROJECT_STATUS.md`**: Registro de estado atual do MVP, backlog P0/P1/P2 e histórico de decisões de negócio.

---

> 💡 **Nota para Agentes de IA:** Sempre consulte [[docs/README.md|este índice]] ao iniciar pesquisas contextuais sobre posicionamento de mercado, arquitetura de webhooks, precificação ou inteligência conversacional do Zelo.AI.
