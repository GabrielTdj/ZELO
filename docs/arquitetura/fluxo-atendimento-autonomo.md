---
title: "Arquitetura do Fluxo de Atendimento Autônomo — Zelo.AI"
tags:
  - zelo
  - arquitetura
  - fluxo-lead
  - webhooks
  - gemini
  - google-calendar
  - lgpd
date: 2026-08-03
status: historical-audit
category: arquitetura
---

# 🏗️ Arquitetura do Fluxo de Atendimento Autônomo

> Revisado em 2026-08-20. Este documento descrevia uma arquitetura histórica. O runtime atual trata a IA como proponente, exige policy gate para efeitos e mantém memória derivada em quarentena. Não é evidência de autonomia, SLA ou operação de provedor.

Este documento especifica a jornada técnica e conversacional de um lead na plataforma **Zelo.AI**, desde o clique inicial no anúncio até a confirmação de evento no Google Calendar e a sincronização com o banco de dados Supabase Postgres.

---

## 🔄 Visão Geral do Ciclo de Vida do Lead

```mermaid
sequenceDiagram
    autonumber
    actor Lead as Lead (WhatsApp/Insta/Ads)
    participant Webhook as API Webhook Route
    participant Normalizer as Phone Normalizer
    participant Security as SSRF & Prompt Guard
    participant Agent as Gemini AI Agent (runChatAgent)
    participant Cal as Google Calendar API
    participant DB as Supabase Postgres (RLS)
    actor Clerk as Atendente Humano (Opção)

    Lead->>Webhook: Disparo de mensagem ou formulário
    Webhook->>Normalizer: Normaliza telefone (+55 / LatAm)
    Normalizer->>Security: Sanitiza input (sanitizePromptInput)
    Security->>DB: Busca histórico, brand_identity e faq_base
    DB-->>Agent: Retorna contexto do cliente
    Agent->>Agent: Executa Gemini 2.5 Flash (systemInstruction)
    alt Agendamento Solicitado
        Agent->>Cal: Cria evento no calendário + gera .ics
        Cal-->>Agent: Retorna google_event_id
        Agent->>DB: Salva em calendar_events (status: 'scheduled')
    else Dúvida Inédita / Solicitação Humana
        Agent->>DB: Atualiza chat_sessions (status: 'escalated')
        Agent-->>Lead: Envia mensagem buffer VIP (Silencia Bot por 15 min)
        Clerk->>Lead: Responde manualmente pelo WhatsApp
        Webhook->>DB: Propõe candidato de memória em quarentena
    end
    Agent-->>Lead: Resposta autônoma em < 10 segundos
    Agent->>DB: Atualiza chat_sessions (historico + UTMs)
```

---

## 🛠️ Etapas Detalhadas do Pipeline

### 1. Ingestão de Leads & Multi-Canal
O Zelo.AI suporta quatro pontos de entrada nativos no Next.js (sem utilizar conectores terceiros como n8n):
- **WhatsApp Webhook:** `/api/whatsapp/webhook` (Evolution API self-hosted).
- **Instagram DM Webhook:** `/api/webhooks/instagram` (Meta Graph API v19.0).
- **Meta Lead Ads Webhook:** `/api/webhooks/meta-lead-ads` (Validação de assinatura HMAC SHA-256 com `META_APP_SECRET`).
- **Google Lead Ads Webhook:** `/api/webhooks/google-lead-ads` (Integração com extensões de formulário do Google Ads).

### 2. Normalização Telefônica LatAm
Todas as entradas que contenham números de telefone passam por `normalizePhoneNumber()` em `src/lib/phone-normalizer.ts`.
- Remove dígitos de roteamento móvel redundantes (ex: `+52 1` no México, `+54 9` na Argentina, `9` adicional no Brasil).
- Garante busca consistente e chave única em `chat_sessions` com a restrição `UNIQUE(client_id, lead_phone, channel)`.

### 3. Camada de Segurança & Sanitização (AGENTS.md Guardrails)
- **Filtro SSRF (`isSafeUrl`):** Rejeita URLs para subredes privadas (`127.0.0.1`, `10.x`, `172.16-31.x`, `192.168.x`) e metadados de nuvem (`169.254.169.254`).
- **Defesa de Prompt Injection (`sanitizePromptInput`):** Sanitiza entradas externas do usuário, escapa delimitadores `"""` e restringe saídas de agentes estruturados com `responseMimeType: 'application/json'`.
- **Filtro de Opt-Out LGPD:** Palavras-chave ("PARAR", "SAIR") interceptam a execução **antes** de consumir tokens da LLM, gravando `opted_out = true` na tabela `chat_sessions` e enviando confirmação imediata.

### 4. Motor Conversacional Agnóstico (`runChatAgent`)
O motor central `runChatAgent()` (`src/lib/ai-agent.ts`) executa a lógica de qualificação:
- **Provider:** Gemini 2.5 Flash (com fallback via OpenRouter para DeepSeek V3).
- **Injeção Nátiva (`systemInstruction`):** A identidade da marca (`brand_identity`), regras de tom (`feedback_rules`), e a base de conhecimento dinâmica (`faq_base`) são passadas no `systemInstruction` para maximizar o **Prompt Caching** do Gemini.
- **Janela de Memória:** O histórico de chat enviado à LLM é limitado às últimas 14 mensagens (`slice(-14)`), enquanto a memória de longo prazo é mantida no estado persistido `chatState`.

### 5. Agendamento Cross-Platform & Google Calendar
Quando o lead confirma o interesse e escolhe um horário disponível:
1. O agente invoca a integração `src/lib/google-calendar.ts`.
2. Cria o compromisso no Google Calendar do cliente e armazena o evento na tabela `calendar_events`.
3. Anexa um arquivo `.ics` com cabeçalho `METHOD:REQUEST` para sincronização nativa e automática em calendários do iOS (Apple Calendar) e Android.

### 6. Pausa Dinâmica & Transição Humana (Handover Protocol)
- **Gatilho de Escalamento:** Se o lead solicitar explicitamente um atendente ("falar com humano") ou se o Gemini sinalizar dúvida sem resposta clara no `faq_base`, o status do chat é alterado para `escalated`.
- **Mensagem Buffer VIP:** O bot envia uma mensagem cortês de transição e entra em modo silencioso.
- **Duração do Silenciamento:** O bot permanece pausado durante `status === 'escalated'`.
- **Retomada Automática:** O atendimento autônomo é reativado automaticamente após **15 minutos de inatividade** ou imediatamente se o atendente/lead digitar comandos de encerramento como `/fim` ou "atendimento concluído".

### 7. Memória em quarentena
Quando uma interação pode gerar aprendizado:
1. o conteúdo é tratado como entrada não confiável e vinculado ao tenant e à proveniência;
2. PII e conteúdo adversarial bloqueiam ativação;
3. a proposta entra em `memory_candidates` como pendente;
4. somente revisão humana autenticada pode ativar ou reverter a versão. Não há taxa de resolução operacional comprovada.

---

## 🗄️ Esquema das Tabelas Envolvidas

- `clients`: Dados da conta, `brand_identity` JSONB, `feedback_rules` text[].
- `chat_sessions`: Estado da conversa, `lead_phone`, `channel`, `history` JSONB, `utm_source`, `opted_out`.
- `faq_base`: conhecimento ativo aprovado; propostas derivadas ficam em `memory_candidates` até revisão.
- `calendar_events`: Registros de agendamentos com `google_event_id` e status.

---

## 🔗 Navegação Bidirecional (Obsidian)

- Retornar ao **[[docs/README.md|Índice Geral (MOC)]]**
- Consultar a estratégia em **[[docs/estrategia/posicionamento-produto.md|Posicionamento de Produto]]**
- Ver custos operacionais da pipeline em **[[docs/estrategia/precificacao-unit-economics.md|Precificação & Unit Economics]]**
- Conferir FAQ base e objeções em **[[docs/vendas/objecoes-e-faqs.md|Objeções & FAQs de Vendas]]**
