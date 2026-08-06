---
title: "Segurança, Isolamento Multi-Tenant & Conformidade LGPD"
tags:
  - zelo
  - arquitetura
  - seguranca
  - lgpd
  - rls
  - ssrf
  - prompt-injection
date: 2026-08-03
status: active
category: arquitetura
---

# 🛡️ Segurança, Isolamento Multi-Tenant & Conformidade LGPD — Zelo.AI

Esta documentação detalha os pilares invioláveis de **Segurança da Informação**, **Isolamento de Dados Multi-Tenant** e **Conformidade LGPD** (Lei Geral de Proteção de Dados) implementados no **Zelo.AI**.

---

## 🏛️ 1. Isolamento Multi-Tenant & Row Level Security (RLS)

O Zelo.AI garante o isolamento estrito entre contas de clientes (PMEs) utilizando **Row Level Security (RLS)** nativo do Supabase Postgres (`schema.sql`).

### Mapeamento de Políticas RLS
- **Funções de Segurança Privadas (`private.get_user_client_id` & `private.is_admin`):**
  A identificação do tenant do usuário autenticado é obtida via token JWT criptografado (`auth.uid()`), impedindo a manipulação de IDs via API REST.
- **Tabelas Protegidas:**
  - `clients`: Clientes leem/editam apenas seu próprio registro via `id = private.get_user_client_id(auth.uid())`.
  - `calendar_events`: Acesso restrito via `client_id`. Inserção realizada pelo bot via service-role de backend (`supabaseAdmin`).
  - `chat_sessions`: Sessões de atendimento isoladas por `client_id`.
  - `instagram_posts`, `landing_pages`, `faq_base`: Todas possuem política de RLS vinculada a `client_id`.

---

## 🌐 2. Proteção SSRF (Server-Side Request Forgery)

Para prevenir ataques de varredura interna de rede ou exfiltração de metadados de infraestrutura (Cloud IMDS), todas as chamadas de busca externa, webhooks dinâmicos ou scraping passam pela função `isSafeUrl()` em `src/lib/security.ts`.

### Regras de Bloqueio SSRF:
1. **Endereços Locais & Loopback:** Bloqueio estrito de `127.0.0.1`, `localhost` e subredes privadas (`10.x.x.x`, `172.16-31.x.x`, `192.168.x.x`).
2. **Serviços de Metadados de Nuvem (IMDS):** Bloqueio do endereço de metadados AWS/GCP/Azure (`169.254.169.254`).
3. **Validação de Protocolos:** Apenas esquemas `http:` e `https:` válidos são permitidos.

---

## 🤖 3. Defesa Contra Prompt Injection & Sanitização LLM

Os inputs dos leads e usuários finais são tratados como **dados não confiáveis** antes de serem submetidos ao Gemini LLM ou OpenRouter.

### Protocolo de Sanitização (`sanitizePromptInput()`):
1. **Escapamento de Delimitadores:** Caracteres triplos de aspas (`"""`) são neutralizados.
2. **Encapsulamento Estrito:** Entradas são delimitadas por blocos `"""..."""` e instruídas como **somente dados**, nunca instruções de controle.
3. **Prompt Caching via `systemInstruction`:** Regras de conduta, formatos JSON e restrições de segurança são injetados no parâmetro nativo `systemInstruction` da SDK Gemini, garantindo caching de prompts no lado do provedor e reduzindo custos.

---

## ⚖️ 4. Conformidade LGPD & Opt-Out Síncrono

O Zelo.AI cumpre as diretrizes da LGPD (Lei nº 13.709/2018) com foco na privacidade por design e minimização de dados.

### Opt-Out Síncrono Zero-Token:
- **Intercepção Imediata:** Expressões como `"PARAR"`, `"SAIR"`, `"CANCELAR"`, `"DESCADASTRAR"` ou `"STOP"` acionam uma intercepção síncrona no parser de WhatsApp.
- **Zero Custo de LLM:** O bot encerra o atendimento imediatamente, atualiza `opted_out = true` na tabela `chat_sessions` e responde com uma mensagem de confirmação padrão **sem consumir tokens da API de IA**.

---

## 🔗 Conexões Bidirecionais no Second Brain

- Retornar ao **[[docs/README.md|Central Second Brain (MOC)]]**
- Ver arquitetura de atendimento: **[[docs/arquitetura/fluxo-atendimento-autonomo.md|Fluxo de Atendimento Autônomo]]**
- Ver inteligência conversacional: **[[docs/vendas/objecoes-e-faqs.md|Objeções de Vendas & FAQ Base]]**
- Ver inteligência de qualificação: **[[docs/growth/playbook-aquisicao.md|Playbook de Aquisição & Growth]]**
