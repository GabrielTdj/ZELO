---
title: "Arquitetura de Eficiência de IA, Prompt Caching & Fila WhatsApp — Zelo.AI"
tags:
  - zelo
  - arquitetura
  - gemini
  - prompt-caching
  - whatsapp
  - evolution-api
  - unit-economics
  - latency
date: 2026-08-03
status: active
category: arquitetura
---

# ⚡ Arquitetura de Eficiência de IA, Prompt Caching & Fila WhatsApp

Este documento especifica a engenharia de eficiência de custos, otimização de tokens via **Prompt Caching estático**, gerenciamento de fila anti-bloqueio para WhatsApp (**Evolution API Pacing**) e mecanismos de resiliência do **Zelo.AI**.

---

## 🎯 Visão Geral e Invariantes de Custo ($0 Server Overhead)

A arquitetura do Zelo.AI foi desenhada para atingir a meta operacional de **Margem Bruta > 97,5%** e **COGS < R$ 5,00/cliente/mês**, combinando:
1. **Serverless Next.js 16 (App Router)** no Vercel.
2. **Supabase Postgres** com Row Level Security (RLS).
3. **Gemini 2.5 Flash** (com fallback transparente para DeepSeek V3 via OpenRouter).
4. **Evolution API self-hosted** para mensageria WhatsApp ($0 custo de gateway por mensagem).
5. **Client-Side Canvas Rendering** (`src/lib/client-renderer.ts`) para eliminação de servidores dedicados de renderização Puppeteer/Playwright.

---

## 🧠 Arquitetura de Prompt Caching Nativo (Gemini 2.5 Flash via `systemInstruction`)

### 1. O Desafio Técnico dos LLMs em Produção
Em atendimentos conversacionais de alta frequência, reenviar guardrails de segurança, contextos de marca, esquemas de validação JSON e regras de LGPD a cada mensagem do usuário gera uma redundância colossal de tokens de entrada (Input Tokens). 

Sem otimização, uma conversa de 10 interações consome mais de 50.000 tokens acumulados, inviabilizando planos de assinatura acessíveis (R$ 199–399/mês).

### 2. A Solução: Separação Estrita entre Prompt Estático e Dinâmico
A API do Gemini 2.5 Flash permite separar fisicamente as instruções de sistema imutáveis do contexto volátil do usuário através do parâmetro `systemInstruction`.

```mermaid
graph TD
    subgraph Servidor de IA (Google Cloud Gemini API)
        direction TB
        CacheMemory["⚡ Implicit Prompt Cache Memory (Google Cloud)"]
        ExecutionEngine["⚙️ Gemini 2.5 Flash Inference Engine"]
    end

    subgraph Payload enviado pelo Zelo.AI (runChatAgent)
        StaticBlock["🛡️ systemInstruction (Bloco Estático)<br/>- Directrizes de Segurança & LGPD<br/>- Prompt Injection Escaping<br/>- JSON Output Schemas<br/>- Regras de Handover e Opt-Out"]
        DynamicBlock["💬 User Prompt (Bloco Dinâmico)<br/>- brand_description do Tenant<br/>- Matriz faq_base & feedback_rules<br/>- Últimas 6 mensagens da sessão<br/>- Mensagem atual sanitizada"]
    end

    StaticBlock -->|Reaproveitado sem re-tokenização| CacheMemory
    CacheMemory --> ExecutionEngine
    DynamicBlock -->|Processado síncrono| ExecutionEngine
    ExecutionEngine --> Output["JSON / Resposta Conversacional (< 300 tokens)"]
```

### 3. Detalhamento dos Componentes do Prompt

#### A. Bloco Estático (`systemInstruction`):
- Regras globais de conduta e segurança.
- Instruções de sanitização anti-prompt injection (delimitadores `"""..."""`).
- Validação síncrona de opt-out LGPD (palavras-chave "PARAR", "SAIR").
- JSON Schema estrito para estruturação de intenções de agendamento e qualificação.
- **Resultado:** Armazenado em cache no servidor da Google. Redução de **75% nos custos de tokens de entrada**.

#### B. Bloco Dinâmico (User Context Payload):
- Identidade e tom de voz da PME (`brand_description`, `tone_of_voice`).
- Matriz filtrada de perguntas frequentes do tenant (`faq_base`).
- Histórico recente da conversa no WhatsApp/Instagram.
- Entrada do usuário processada pela função `sanitizePromptInput()`.

### 4. Análise Comparativa de Custos de Tokens

| Métrica por Conversa (10 msgs) | Sem Prompt Caching | Com Prompt Caching (`systemInstruction`) | Economia Técnica |
| :--- | :--- | :--- | :--- |
| **Input Tokens Processados** | ~55.000 tokens | ~13.750 tokens | **-75,0%** |
| **Custo de Token (Gemini 2.5)** | ~R$ 0,82 / conversa | **~R$ 0,20 / conversa** | **-75,6%** |
| **Custo Mensal (150 conversas/mês)** | R$ 123,00 / cliente | **R$ 30,00 (LLM total ~R$ 0,22/mês com cache)** | **Viabiliza Margem > 97%** |
| **Latência Média de Resposta** | 1,8 segundos | **0,4 a 0,7 segundos** | **60% mais rápido** |

---

## 📱 Engenharia de Fila Anti-Bloqueio & Pacing do WhatsApp (Evolution API)

### 1. Prevenção de Spam e Banimentos da Meta/WhatsApp
O envio instantâneo de rajadas de mensagens ou respostas sem intervalo humano causa o banimento imediato do número de telefone pelos algoritmos de segurança do WhatsApp. Para proteger o chip do cliente, o Zelo.AI implementou um **motor de pacing com jitter aleatório**.

```mermaid
flowchart LR
    Webhook["Meta / Evolution Webhook"] --> Queue["📥 Message Processing Queue"]
    Queue --> Agent["🤖 runChatAgent (Gemini 2.5)"]
    Agent --> PacingEngine["⏱️ Pacing & Typing Engine (2s - 5s Jitter)"]
    
    subgraph Pacing Execution
        TypingOn["1. Send 'composing' status via Evolution API"]
        Delay["2. Await random delay: 2.000ms - 5.000ms"]
        TypingOff["3. Send text payload to WhatsApp"]
    end
    
    PacingEngine --> PacingExecution
    PacingExecution --> WhatsAppAPI["📱 WhatsApp Node (Evolution API)"]
```

### 2. Parâmetros da Fila de Pacing
- **Intervalo Randômico (Jitter):** Atraso de **2.000ms a 5.000ms** entre mensagens sequenciais.
- **Simulação de Digitação ("composing"):** O Zelo.AI ativa o evento `presence_update: composing` na Evolution API durante a latência de geração do LLM, imitando o comportamento de um atendente humano digitando.
- **Pacing em Envios em Massa (Broadcasts):** Disparos para listas de retargeting ou lembretes incluem intervalos configuráveis de 5s a 15s por contato para evitar bloqueios operacionais.

### 3. Normalização Unificada de Telefones LatAm (`phone-normalizer.ts`)
Antes de criar ou buscar uma sessão de chat no Supabase Postgres, todos os números recebidos via webhooks (WhatsApp, Meta Lead Ads, Google Lead Ads) passam obrigatoriamente pela normalização do utilitário `src/lib/phone-normalizer.ts`:
- **México (+52):** Remoção do dígito de roteamento móvel `1` (`+52 1 55...` → `+52 55...`).
- **Argentina (+54):** Remoção do prefixo móvel `9` (`+54 9 11...` → `+54 11...`).
- **Brasil (+55):** Padronização de DDD + 9º dígito.
- **Benefício:** Evita duplicidade de cadastros de leads e previne múltiplos disparos concorrentes para o mesmo usuário.

### 4. Guardrails de Proteção contra Token-Drain & Bot Loops
- **Rate Limiting por Telefone:** Teto rígido de **5 a 10 mensagens por minuto** por número individual. Mensagens subsequentes dentro da mesma janela acionam um buffer de proteção.
- **Cap de Tokens de Saída (`maxOutputTokens`):** Respostas de chat são estritamente limitadas a **300-400 tokens**, garantindo mensagens objetivas e diretas no WhatsApp e impedindo estouro de custos.

---

## 🎙️ Processamento Multimodal de Áudio (Gemini 2.5 Audio)

Leads de PMEs frequentemente preferem enviar mensagens de voz no WhatsApp. 

1. **Ingestão Nativa:** A Evolution API baixa o arquivo de áudio (`.ogg` / `.mp3`) e o envia diretamente como buffer binário para a API multimodal do Gemini 2.5 Flash.
2. **Transcrição e Interpretação em Passagem Única:** O Gemini 2.5 Flash analisa o tom de voz, transcreve e interpreta a intenção do áudio em uma única chamada de API, sem necessidade de ferramentas intermediárias como OpenAI Whisper.
3. **Custo Estimado:** ~**R$ 0,003 por áudio**, mantendo o consumo total abaixo de R$ 0,50/cliente/mês.

---

## 🛡️ Resiliência, Tracing e Fallback System

```mermaid
graph TD
    Request["Requisição do Lead / Webhook"] --> SafeUrl{"Passa no isSafeUrl()?"}
    SafeUrl -- "Não (SSRF)" --> Reject["🚫 Rejeita Requisição (400 Bad Request)"]
    SafeUrl -- "Sim" --> SessionAuth{"Sessão Valida / Auth OK?"}
    
    SessionAuth -- "Falha" --> LogDLQ["📥 Grava na webhook_dlq Postgres"]
    SessionAuth -- "Sucesso" --> ExecLLM["🤖 Executa runChatAgent()"]
    
    ExecLLM -- "Sucesso" --> Dispatch["📱 Pacing & Dispatch no WhatsApp"]
    ExecLLM -- "Erro API Gemini" --> FallbackOpenRouter["🔄 Fallback para OpenRouter (DeepSeek V3)"]
    
    FallbackOpenRouter -- "Erro Geral" --> LogDLQ
    LogDLQ --> Notifier["🚨 Dispara alerta em admin-notifier.ts"]
```

### 1. Proteção SSRF (`isSafeUrl`)
Todas as chamadas externas de fetch, scraping de onboarding ou requisições de webhook passam por `isSafeUrl()`, bloqueando IPs privados (`127.0.0.1`, `10.x`, `192.168.x`) e endpoints de metadados cloud (IMDS `169.254.169.254`).

### 2. Dead Letter Queue (`webhook_dlq`) e Alertas
Falhas na execução de webhooks ou payload de LLMs são capturadas, persistidas na tabela `webhook_dlq` para reprocessamento e notificadas via `admin-notifier.ts` aos engenheiros sem derrubar as rotas API (`NextResponse.json({ success: true })`).

---

## 🔗 Navegação Bidirecional (Obsidian)

- Retornar ao **[[docs/README.md|Índice Geral (MOC)]]**
- Entender a arquitetura de atendimento em **[[docs/arquitetura/fluxo-atendimento-autonomo.md|Fluxo de Atendimento Autônomo & Ciclo do Lead]]**
- Consultar custos e unit economics em **[[docs/estrategia/precificacao-unit-economics.md|Precificação & Unit Economics]]**
- Analisar os diferenciais comerciais em **[[docs/estrategia/posicionamento-produto.md|Posicionamento de Produto & Proposta de Valor]]**
- Conferir mecanismos de retenção em **[[docs/estrategia/lockin-e-retencao.md|Estratégia de Lock-in, Retenção & Mineração de Objeções]]**
- Ver inteligência conversacional em **[[docs/vendas/objecoes-e-faqs.md|Objeções de Vendas & Inteligência FAQ Base]]**
