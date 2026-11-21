# 💎 Zelo.AI — Sistema Operacional de IA Multi-Tenant para Clínicas de Estética e Saúde

[![Next.js](https://img.shields.io/badge/Next.js-16.2.4-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-blue?style=for-the-badge&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict_0_Errors-blue?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-Executive_HSL-38B2AC?style=for-the-badge&logo=tailwind-css)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL_RLS-3ECF8E?style=for-the-badge&logo=supabase)](https://supabase.com/)
[![Playwright](https://img.shields.io/badge/Playwright-155%2F155_PASS_100%25-green?style=for-the-badge&logo=playwright)](https://playwright.dev/)
[![Sentry](https://img.shields.io/badge/Monitoring-Sentry-362D59?style=for-the-badge&logo=sentry)](https://sentry.io/)

> ### 🇺🇸 Executive Summary (English)
> **Zelo.AI** is an enterprise-grade multi-tenant AI operating system purpose-built for high-ticket medical practices, aesthetic dermatology centers, and plastic surgery clinics. It unifies paid ad traffic ingestion (Meta & Google Lead Ads), instant multi-channel lead qualification (WhatsApp via **Evolution API v2** & Instagram DM), real-time schedule synchronization with **Google Calendar FreeBusy**, dynamic SEO-optimized procedure landing pages (`/lp/[slug]`), and automated financial recovery/dunning via **Asaas & Mercado Pago**. Architected with **Next.js 16 (App Router)** and **React 19**, it enforces military-grade defensive security including **SSRF prevention**, **cryptographic webhook validation**, **Brazilian phone normalization**, a sandboxed **Pilot Mode** for risk-free clinic onboarding, and **synchronous LGPD opt-out compliance**. Validated by an automated engineering harness with **155/155 passing Playwright tests** and zero compilation errors.

---

## 💼 O Caso de Negócio & Oportunidade de Mercado

### 1. A Hemorragia Financeira do Tráfego Pago em Clínicas
Clínicas de procedimentos de ticket alto (R\$ 1.500 a R\$ 25.000 — Toxina Botulínica, Harmonização Facial, Bioestimuladores de Colágeno, Lipo LAD, Implantes) investem entre **R\$ 5.000 e R\$ 50.000 mensais em anúncios no Meta e Google Ads**. No entanto, a maioria perde mais da metade desse investimento devido a um gargalo operacional crítico:
- **Queda de 60% na Conversão:** Estudos de mercado comprovam que se um lead não for respondido nos primeiros **5 minutos**, a chance de agendamento cai em mais de **60%**. À noite, nos finais de semana ou em horários de pico, a recepção física demora horas para responder.
- **Leads Desqualificados na Agenda:** Secretárias perdem horas atendendo curiosos sem orçamento ou que buscam procedimentos não cobertos pelo corpo clínico, lotando a recepção de mensagens sem fechamento.
- **No-Show (Faltas sem Aviso):** Clínicas sofrem com taxas de faltas de até 30% em consultas avaliativas, deixando salas e médicos ociosos sem cobrança de sinal prévio.

### 2. A Solução Zelo.AI
O **Zelo.AI** atua como um Concierge Digital 24/7 de alta sofisticação clínica:
1. **Atendimento em Menos de 3 Segundos:** O paciente clica no anúncio e recebe atendimento imediato, elegante e contextualizado no WhatsApp ou Direct do Instagram.
2. **Triagem de Intenção e Orçamento:** A IA esclarece dúvidas preliminares com base no acervo científico da própria clínica e qualifica o nível de preparo financeiro do paciente.
3. **Agendamento com Google Calendar:** Consulta salas e agendas médicas em tempo real via API `FreeBusy` e propõe horários convenientes.
4. **Cobrança de Sinal:** Emite link de pagamento Pix ou Cartão para garantir o comparecimento, reduzindo o no-show para menos de 5%.

---

## 🏛️ Arquitetura do Sistema & Decisões de Engenharia

```mermaid
flowchart TD
    subgraph Ingestao ["1. Ingestão Multi-Canal Blindada"]
        MetaAds["Meta Lead Ads Webhook"] --> PortaoSeguranca["Portão de Segurança:\nAutenticação Estática & Filtro SSRF"]
        GoogleAds["Google Lead Ads Webhook"] --> PortaoSeguranca
        InstaDM["Instagram DM Webhook"] --> PortaoSeguranca
        WhatsApp["Evolution API v2 Webhook\nAssinatura Criptográfica HMAC"] --> PortaoSeguranca
    end

    subgraph CorePlataforma ["2. Núcleo Zelo.AI (Next.js 16 & React 19)"]
        PortaoSeguranca --> RoteadorTenant["Roteamento Multi-Tenant & Resolução de Tenant"]
        RoteadorTenant --> ConciergeIA["Motor de Concierge & Triagem IA (Google Gemini API)"]
        ConciergeIA --> Guardrails["Defesa Anti-Injeção de Prompt &\nCancelamento Síncrono de Loop LGPD"]
        RoteadorTenant --> MotorAgendamento["Motor de Agendamento:\nGoogle Calendar FreeBusy & Booking API"]
        RoteadorTenant --> GeradorLP["Landing Pages Dinâmicas por Procedimento\n/lp/[slug]"]
        RoteadorTenant --> PacingAnuncios["Monitor de Pacing de Tráfego & Funis de Anúncios"]
        RoteadorTenant --> Financeiro["Mecanismo de Cobrança & Régua de Cobrança\n(Asaas & Mercado Pago)"]
    end

    subgraph SegurancaDados ["3. Camada de Dados & Governança"]
        ConciergeIA --> DB[("Supabase PostgreSQL\nIsolamento Rigoroso por Row Level Security (RLS)")]
        ConciergeIA --> Telemetria["Sentry Telemetry &\nFila de Mensagens Mortas (Dead Letter Queue)"]
        ConciergeIA --> Auditoria["Ledger Imutável de Auditoria &\nControle Concorrente Otimista"]
    end
```

### Decisões Técnicas Fundamentadas (Trade-offs)
- **Supabase PostgreSQL com Row Level Security (RLS) Estrito:** Em saúde e estética, o vazamento de conversas ou prontuários entre clínicas acarretaria sanções graves da LGPD e dos conselhos de medicina (CFM/CFO). O isolamento não ocorre na camada de aplicação, mas diretamente no nível de engine do banco de dados: nenhuma consulta SQL acessa dados sem validação prévia da chave do tenant.
- **Normalizador Estrito de Telefonia Nacional (`phone-normalizer.ts`):** Para evitar disparos para números inválidos ou instâncias quebradas, todo contato passa por higienização na borda: validação de DDI (+55), conferência de DDDs válidos em todos os estados brasileiros e validação do 9º dígito antes de qualquer contato com o modelo de linguagem.
- **Modo Piloto Operacional (`ZELO_PILOT_MODE`):** Um mecanismo essencial para clínicas conservadoras: permite ligar a plataforma em ambiente real onde os diálogos são gerados pelo modelo e exibidos no painel dos gestores, mas o envio externo permanece pausado até a equipe validar a acurácia das respostas.

---

## 🚀 Módulos & Capacidades em Produção

### 📱 1. Concierge Clínico de Alto Ticket (WhatsApp & Instagram)
- **Conector Oficial Evolution API v2:** Roteamento multi-instância com validação de assinaturas de payload para blindagem contra requisições falsificadas.
- **Opt-Out Síncrono perante a LGPD:** Se o paciente enviar comandos como *"PARAR"*, *"SAIR"*, *"NÃO QUERO"* ou *"CANCELAR"*, o sistema suprime o lead imediatamente no banco de dados e aborta a execução do agente no mesmo ciclo de CPU.

### 🌐 2. Motor de Landing Pages Dinâmicas (`/lp/[slug]`)
- Gera páginas de aterrissagem ultra-rápidas para procedimentos específicos (ex: Botox, Harmonização Facial, Rinomodelação, Fios de PDO) com tempo de carregamento sub-segundo e gatilhos de agendamento integrados.

### 📊 3. Painel de Controle Executivo (68 Rotas Auditadas)
- `/dashboard` — Visão macro de faturamento estimado, leads convertidos e ROI sobre os anúncios.
- `/dashboard/leads` — Funil de CRM com anonimização de dados pessoais e mascaramento de contato.
- `/dashboard/chat` — Inspetor em tempo real para supervisão humana das conversas da IA com opção de assumir o atendimento com 1 clique.
- `/dashboard/ads` — Acompanhamento do pacing orçamentário dos anúncios no Meta e Google Ads.
- `/dashboard/financial` — Conciliação de pagamentos Pix, cartão de crédito e confirmação de sinal.
- `/onboarding` — Scraper automatizado que lê o site institucional da clínica e converte procedimentos, corpo clínico e FAQs em base vetorial de conhecimento em menos de 60 segundos.

### 🌍 4. Internacionalização Corporativa (i18n em 6 Idiomas)
- Paridade estrutural completa de termos para clínicas com atendimento a turistas médicos em 6 idiomas: Português (`pt-BR`), Inglês (`en-US`), Espanhol (`es-ES`), Francês (`fr-FR`), Alemão (`de-DE`) e Italiano (`it-IT`).

---

## 🛡️ Segurança Defensiva & Governança no Código

- **Prevenção Ativa de SSRF:** Políticas rígidas de verificação de domínios, restrição de portas e bloqueio de IPs internos/privados em qualquer requisição HTTP externa feita pela aplicação.
- **Proteção Anti-Prompt Injection:** Sanitização de entradas com delimitadores de contexto para impedir que usuários mal-intencionados façam a IA prescrever dosagens incorretas ou fornecer descontos não autorizados.
- **Varredura Anti-Slop:** 176 arquivos de código-fonte inspecionados com zero tolerância a supressões artificiais de erro, estados ausentes ou componentes simulados.
- **Harness de Engenharia com 9 Etapas de Pré-Commit (`npm run harness:quick`):**
  1. Auditoria estática de políticas de segurança e SSRF em 43 rotas de API.
  2. Validação completa do ESLint com zero warnings.
  3. Paridade estrita de traduções nas 6 localidades do i18n.
  4. Compilação TypeScript em modo estrito (`tsc --noEmit`) com zero erros.
  5. Varredura contra marcadores de código fake/slop.
  6. Contratos de tipos do Supabase PostgreSQL sincronizados.
  7. Verificação de contratos de serviços exclusivos de negócio.
  8. Auditoria de margem financeira e travas em rotas de LLM pago.
  9. Emissão de relatório imutável de evidências de governança.

---

## 🧪 Matriz de Testes & Evidências (155 Testes — 100% Pass)

A cobertura do Zelo.AI é atestada por **155 testes end-to-end e unitários** executados no framework Playwright:

```bash
# Executa a suíte rápida de auditoria de governança
npm run harness:quick

# Executa os 155 testes funcionais e unitários
npm run harness:unit

# Executa o build de produção isolado com 67 páginas pré-renderizadas
npm run build:isolated
```

```
  155 passed (100%)
  0 failures / 0 flaky
```

---

## 🛠️ Stack Tecnológica

| Camada | Tecnologia | Especificação Técnica |
| :--- | :--- | :--- |
| **Framework Web** | Next.js 16.2.4 (Turbopack) | React 19, Server & Client Components, Server Actions |
| **Linguagem** | TypeScript 5 | Modo estrito sem evasões de tipo (`noImplicitAny`, `strictNullChecks`) |
| **Design System** | Tailwind CSS | Paleta Executiva HSL (Slate / Navy / Ouro Clínico) |
| **Banco de Dados** | Supabase PostgreSQL | Políticas ativas de Row Level Security (RLS) e ledger de auditoria |
| **Motor de Mensageria** | Evolution API v2 | Roteamento multi-instância e validação criptográfica HMAC |
| **Modelos de IA** | Google Gemini API | Modelos especializados em atendimento consultivo e triagem |
| **Sincronização de Agenda**| Google Calendar API | Consulta atômica de slots disponíveis (`FreeBusy`) |
| **Gateways Financeiros** | Asaas & Mercado Pago | Emissão de cobranças Pix EMVCo e cartão com conciliação por webhook |
| **Observabilidade** | Sentry SDK | Rastreamento distribuído de exceções em client, server e edge |
| **Suíte de Testes** | Playwright Test | 155 testes cobrindo autenticação, agendamento, LGPD e rotas de API |

---

## 🚦 Guia de Execução Local

### 1. Pré-requisitos
- Node.js >= 20.x
- npm >= 10.x

### 2. Configuração de Variáveis de Ambiente
Copie `.env.example` para `.env.local` e configure suas credenciais:
```env
# Banco de Dados & Autenticação (Supabase)
NEXT_PUBLIC_SUPABASE_URL=https://seu-projeto.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sua-anon-key
SUPABASE_SERVICE_ROLE_KEY=sua-service-role-key

# Motor de Inteligência Artificial
GEMINI_API_KEY=sua-chave-gemini

# Integração WhatsApp (Evolution API v2)
EVOLUTION_API_URL=https://sua-instancia-evolution.com
EVOLUTION_API_KEY=sua-chave-evolution
EVOLUTION_INSTANCE_NAME=nome-da-instancia

# Integração de Agenda (Google Calendar)
GOOGLE_SERVICE_ACCOUNT_EMAIL=seu-sa@projeto.iam.gserviceaccount.com
GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n..."

# Modo Piloto (ative para testar sem enviar mensagens reais para pacientes)
ZELO_PILOT_MODE=true

# Segurança & Cron Jobs
CRON_SECRET=seu-segredo-de-cron
```

### 3. Instalação e Execução
```bash
npm install
npm run dev
```
Acesse a plataforma em [http://127.0.0.1:3005](http://127.0.0.1:3005).

---

## 👤 Autoria & Engenharia

Projeto concebido, arquitetado e desenvolvido por **Gabriel (@GabrielTdj)** como demonstração de engenharia de software de missão crítica: aplicando segurança defensiva em conformidade com a LGPD e conselhos de classe, arquitetura multi-tenant com PostgreSQL RLS e orquestração de IA voltada para o setor de saúde e estética de alta renda.

---

## 📄 Licença
Copyright © 2026 Zelo.AI. Todos os direitos reservados. Desenvolvido por [@GabrielTdj](https://github.com/GabrielTdj).
