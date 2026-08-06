---
title: "Playbook de Aquisição & Estratégia de Growth"
tags:
  - zelo
  - growth
  - aquisicao
  - vendas
  - antinoshow
  - leadscoring
date: 2026-08-03
status: active
category: growth
---

# 🚀 Playbook de Aquisição, Retenção & Sistema Anti-No-Show — Zelo.AI

Este playbook estabelece a estratégia de **Aquisição de Clientes**, **Qualificação Inteligente (Lead Scoring + Briefing Executivo)** e o **Sistema Anti-No-Show com Reagendamento Autônomo** do Zelo.AI.

---

## 🎯 1. Posicionamento de Mercado & Proposta de Valor

O Zelo.AI posiciona-se como a **Motor de Growth de Atendimento Autônomo $0 Server Overhead para PMEs**.

### "De Clique a Cliente no Calendário"
- **Sem Formulários Chatos:** O lead clica no anúncio (Meta Lead Ads / Google Lead Ads / Instagram DM) e inicia um diálogo fluido no WhatsApp.
- **Qualificação em Tempo Real:** O motor Gemini avalia intenção, urgência, dor e orçamento, atribuindo automaticamente o **Lead Score** (`frio`, `morno`, `quente`).
- **Resumo Executivo Pré-Reunião:** Antes de cada consulta agendada, o proprietário/consultor recebe o briefing completo (`generateLeadBriefing()`) diretamente na descrição do convite do Google Calendar.

---

## 📊 2. Qualificação Inteligente (Lead Scoring & Briefing Executivo)

Cada sessão de chat (`chat_sessions`) classifica o lead dinamicamente:

| Lead Score | Critérios Mapeados | Ação do Sistema |
| :--- | :--- | :--- |
| **🔥 Quente** | Alta urgência, dor clara, orçamento pré-aprovado, disponibilidade imediata. | Notificação instantânea ao proprietário e agendamento priorizado. |
| **⚡ Morno** | Interesse real, pesquisa de opções, urgência média ou dúvidas pontuais. | Qualificação contínua via FAQ base e condução para escolha de horário. |
| **❄️ Frio** | Curiosidade ampla, resistência a preço, baixa responsividade. | Nutrição via mensagens informativas e acompanhamento de recuperação. |

---

## 🔔 3. Sistema Anti-No-Show & Reagendamento Autônomo

O no-show em consultas e reuniões é o maior gargalo financeiro de PMEs de serviços (clínicas, consultorias, escritórios). O Zelo.AI resolve isso com um fluxo de **2 Camadas de Lembretes Automáticos + Reagendamento via Gemini**:

```mermaid
sequenceDiagram
    autonumber
    participant Cron as Cron Service (/api/cron/reminders)
    participant DB as Supabase Postgres
    participant Evo as Evolution API
    participant Lead as Lead (WhatsApp)
    participant Gemini as Motor Gemini LLM
    participant GCal as Google Calendar

    Cron->>DB: Query agendamentos T-24h (reminder_sent_24h = false)
    DB-->>Cron: Lista de eventos elegíveis
    Cron->>Evo: Envia lembrete T-24h com oferta de remarcação
    Evo->>Lead: Mensagem de Lembrete no WhatsApp
    Cron->>DB: Marca reminder_sent_24h = true

    alt Lead responde pedindo alteração de horário
        Lead->>Evo: "Preciso mudar para sexta às 15h"
        Evo->>Gemini: Webhook WhatsApp aciona runChatAgent()
        Gemini->>GCal: getCalendarBusySlots() & updateCalendarEvent()
        Gemini->>DB: Atualiza calendar_events (nova data/horário)
        Gemini-->>Evo: "Reagendado com sucesso para Sexta-feira às 15:00!"
        Evo-->>Lead: Confirmação do novo horário
    end
```

### Janelas de Disparo:
1. **Lembrete T-24h:** Disparado 24 horas antes da consulta. Pergunta sobre a confirmação e oferece opção de remarcar.
2. **Lembrete T-2h:** Disparado 2 horas antes da consulta. Confirmação final de presença.

---

## 💰 4. Unit Economics & Sustentabilidade Financeira

- **Custo de Servidor:** R$ 0,00 (Hospedagem Vercel Serverless + Supabase Tier Gratuito/Pro + Canvas Rendering no cliente).
- **Custo Operacional de IA (COGS):** < R$ 5,00 / cliente / mês (Prompt Caching nativo com `systemInstruction`).
- **Margem Bruta:** > 97.5%.

---

## 🔗 Conexões Bidirecionais no Second Brain

- Retornar ao **[[docs/README.md|Central Second Brain (MOC)]]**
- Ver arquitetura de segurança: **[[docs/arquitetura/seguranca-e-lgpd.md|Segurança & LGPD]]**
- Ver fluxo de atendimento: **[[docs/arquitetura/fluxo-atendimento-autonomo.md|Fluxo de Atendimento Autônomo]]**
- Ver precificação do SaaS: **[[docs/estrategia/precificacao-unit-economics.md|Precificação & Unit Economics]]**
