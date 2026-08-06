---
title: "Precificação & Unit Economics — Zelo.AI"
tags:
  - zelo
  - estrategia
  - precificacao
  - unit-economics
  - margem-bruta
date: 2026-08-03
status: active
category: estrategia
---

# 💰 Precificação, Matriz de Planos & Unit Economics

Este documento detalha a arquitetura de monetização, a matriz de recursos por plano, o modelo de addons e a análise de custos operacionais por cliente do **Zelo.AI**.

---

## 📊 Matriz de Planos e Monetização

O Zelo.AI opera em um modelo de gating progressivo por maturidade de growth do cliente. Os acessos aos recursos são checados via `getPlanPermissions(client)` em `src/lib/plan-gates.ts`.

| Plano / Recurso | **Growth Core** (`basic`) | **Growth Machine** (`intermediate`) | **Growth Premium** (`premium`) | **Growth Media & Ads** (`growth_media_ads`) |
| :--- | :--- | :--- | :--- | :--- |
| **Preço Mensal** | **R$ 199/mês** | **R$ 399/mês** *(Recomendado)* | **R$ 899 - R$ 999/mês** | **R$ 299 - R$ 499/mês** |
| **Foco de Mercado** | Qualificação de Leads & Agendamento WhatsApp | Conversão + Marca Orgânica no Instagram | Motor Completo de Growth & Atribuição Total | Tráfego Pago & Atribuição (Sem Bot WhatsApp) |
| **Bot WhatsApp (Evolution API)** | ✅ Incluído (300 msgs/mês) | ✅ Incluído (Ilimitado*) | ✅ Incluído (Ilimitado*) | ❌ Desativado (`has_whatsapp_bot: false`) |
| **Google Calendar Booking** | ✅ Incluído | ✅ Incluído | ✅ Incluído | ❌ Não aplicável |
| **Instagram Copy & Script** | 🔒 Bloqueado (`[Upgrade]`) | ✅ Modo HTML Dashboard | ✅ PNG High-Res + Auto WhatsApp | ✅ Modo HTML Dashboard |
| **Render de Slides Canvas** | 🔒 Bloqueado | 🔒 Bloqueado | ✅ Incluído | ✅ Incluído |
| **Landing Pages (`/lp/[slug]`)** | 🔒 Requer Addon (R$ 99) | 🔒 Requer Addon (R$ 99) | ✅ Incluído (`has_lp_addon`) | ✅ Incluído |
| **Painel de Atribuição ROI & Ads** | 🔒 Requer Addon (R$ 99) | 🔒 Requer Addon (R$ 99) | ✅ Incluído (`has_traffic_addon`) | ✅ Incluído |
| **Active Learning Loops** | ✅ `faq_base` | ✅ `faq_base` + `feedback_rules` | ✅ Completo + AI Insights | ❌ Não aplicável |

---

## 🧩 Addons & Upsells Módulo a Módulo

1. **Landing Page Addon (`has_lp_addon`): R$ 99/mês**
   - Libera a geração autônoma e hospedagem pública de landing pages responsivas otimizadas para conversão (`/lp/[slug]`).
2. **Paid Ads & Attribution Addon (`has_traffic_addon`): R$ 99/mês**
   - Libera gerador de copies de Meta/Google Ads, gerador de banners Canvas 1:1 e 9:16, e painel de ROI em tempo real.
3. **2º Chip WhatsApp / Conexão Extra: R$ 99/mês**
   - Conecta uma instância adicional da Evolution API para clientes com múltiplas operações ou marcas.
4. **Vendedor / Atendente Extra: R$ 49/mês**
   - Libera assentos adicionais no dashboard para acompanhamento e transição de atendimentos humanos.

---

## ⚙️ Arquitetura $0 Server Overhead & COGS (Custos de Produtos Vendidos)

A engenharia do Zelo.AI foi desenhada para manter a **Margem Bruta Operacional acima de 97,5%**, reduzindo os custos de infraestrutura a quase zero.

```mermaid
pie title Distribuição de Custos Operacionais por Cliente (Total: R$ 4,72 / mês)
    "Gemini 2.5 Flash / DeepSeek V3 (LLM Chat)" : 0.22
    "Processamento Multimodal de Áudio WhatsApp" : 0.45
    "Mercado Pago Gateway (Taxa de Transação Média)" : 4.00
    "Infraestrutura Vercel / Supabase / Evolution" : 0.05
```

### 1. Detalhamento de Consumo de APIs por Cliente / Mês

- **LLM Principal (Gemini 2.5 Flash / DeepSeek V3):**
  - Média de 150 conversas de qualificação por mês.
  - Prompt caching nativo via `systemInstruction`.
  - Custo médio mensal por cliente ativo: **R$ 0,22 / mês**.
- **Processamento Multimodal de Áudios WhatsApp:**
  - Custo por áudio transcrito/interpretado no Gemini: ~**R$ 0,003 / áudio**.
  - Estimativa de 150 áudios/mês por cliente: **R$ 0,45 / mês**.
- **Renderização de Imagens para Instagram (Client-Side Canvas):**
  - Os carousels são pre-renderizados no navegador do usuário utilizando HTML Canvas (`src/lib/client-renderer.ts`) e salvos em Base64 PNG.
  - Custo de servidor com Puppeteer/Playwright: **R$ 0,00**.
- **Instâncias de WhatsApp (Evolution API):**
  - Servidor self-hosted na nuvem.
  - Custo marginal por nova instância: **R$ 0,00**.
- **Hospedagem e Banco de Dados (Vercel & Supabase):**
  - Vercel Next.js Serverless + Supabase Postgres com RLS e Caching.
  - Custo estimado por tenant: **R$ 0,05 / mês**.

### 2. DRE Simplificada por Assinante (Plano Growth Machine — R$ 399/mês)

```
(+) Receita Bruta de Assinatura:           R$ 399,00
(-) Taxa Mercado Pago (~4,99%):             -R$ 19,91
(-) Imposto Simples Nacional (Anexo III):   -R$ 23,94  (~6% via Fator R / Exportação ~3,5%)
(-) Custo de LLM & APIs (Gemini + Áudio):   -R$  0,67
(-) Infraestrutura Marginal (Vercel/Supa):  -R$  0,05
------------------------------------------------------
(=) Margem Operacional Líquida por Tenant: R$ 354,43  (Margem Líquida: ~88,8% | Margem Bruta > 97,5%)
```

---

## 💳 Gateway de Pagamento Único: Mercado Pago

Por decisão estratégica registrada em `PROJECT_STATUS.md`:
- O **Mercado Pago** é o **gateway único** para o Brasil e América Latina (`/api/checkout/mercadopago`, `/api/webhooks/mercadopago`).
- O uso de Stripe foi expressamente vedado para evitar fragmentação de webhooks, redundância de conciliação fiscal e custos adicionais de câmbio.

---

## 🔗 Navegação Bidirecional (Obsidian)

- Retornar ao **[[docs/README.md|Índice Geral (MOC)]]**
- Entender a proposta comercial em **[[docs/estrategia/posicionamento-produto.md|Posicionamento de Produto]]**
- Analisar a arquitetura de execuções em **[[docs/arquitetura/fluxo-atendimento-autonomo.md|Fluxo de Atendimento Autônomo]]**
- Verificar quebras de objeções de preço em **[[docs/vendas/objecoes-e-faqs.md|Objeções & FAQs de Vendas]]**
