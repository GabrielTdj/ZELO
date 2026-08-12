# 🚀 Zelo.AI — Automação Comercial & Atendimento Inteligente para PMEs

> **Plataforma de Automação de Agendamentos, Qualificação de Leads via WhatsApp/Instagram e Marketing Visual de Desempenho.**

---

## 📌 Visão Geral & Arquitetura

O **Zelo.AI** é uma plataforma SaaS multi-tenant desenvolvida para acelerar as vendas e o atendimento de pequenas e médias empresas (PMEs) na América Latina. A solução combina qualificação em tempo real via IA generativa no WhatsApp e Instagram DM, agendamento sincronizado com Google Calendar e gerador de anúncios e landing pages dinâmicas.

### 🏛️ Tríplice Fonte de Verdade (Governance Architecture)
Para garantir clareza operacional e prevenir regressões entre desenvolvedores e agentes autônomos de IA:
1. **[`AGENTS.md`](file:///C:/Users/bielm/OneDrive/Desktop/Zelo/AGENTS.md):** Declaração imutável das regras de engenharia, invariantes de segurança, React 19 / Next.js 16 e convenções de layout HSL.
2. **[`.agents/skills/`](file:///C:/Users/bielm/OneDrive/Desktop/Zelo/.agents/skills/):** Procedimentos operacionais padrão (SOPs), esquemas de banco SQL, fluxos de webhooks e especificações de domínios.
3. **[`PROJECT_STATUS.md`](file:///C:/Users/bielm/OneDrive/Desktop/Zelo/PROJECT_STATUS.md):** Decisões de negócio registradas, roadmap de tiers, status de integrações do MVP e pendências operacionais.

---

## 🛠️ Stack Tecnológica

| Camada | Tecnologia | Descrição |
| :--- | :--- | :--- |
| **Framework Web** | Next.js 16 (App Router) | Server & Client Components com carregamento otimizado |
| **Biblioteca UI** | React 19 | Interface moderna com reatividade fluida e zero JSX em try/catch |
| **Linguagem** | TypeScript Estrito | Tipagem 100% estrita em callbacks, APIs e esquemas |
| **Design System** | TailwindCSS + HSL Tokens | Palette Executive (Slate/Navy/Gold), Dark/Light Mode nativo |
| **Engine de IA** | Google Gemini 2.5 Flash / Lite | Qualificação com Prompt Injection Defense e fallback síncrono |
| **Banco de Dados** | Supabase Postgres (RLS) | Multi-tenant isolado por `client_id` via Row Level Security |
| **Webhooks** | Evolution API & Meta Graph API | Integração WhatsApp e Instagram DM nativa ($0 serverless overhead) |
| **Harness de Testes** | Playwright E2E & Unit | Cobertura end-to-end determinística sem timeouts estáticos |

---

## 🛡️ Invariantes de Segurança & Conformidade

- **Defesa SSRF:** Todas as chamadas HTTP externas transitam por `isSafeUrl()` para bloquear requisições a subredes privadas e serviços de metadados cloud (IMDS).
- **Sanitização de Prompts LLM:** Entradas externas para a IA passam por `sanitizePromptInput()` com delimitadores estruturados para mitigar ataques de Prompt Injection.
- **Opt-Out Síncrono LGPD:** Interrupção imediata de chatbots com palavras-chave ("PARAR", "SAIR") sem consumo desnecessário de tokens de LLM.
- **Autenticação em APIs Mutativas:** Rotas POST/PUT/DELETE em `/api/` exigem validação de sessão (`validateApiSession`), `CRON_SECRET` ou assinatura de webhook.
- **Isolamento de Chaves Privadas:** Chaves administrativas (`SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, etc.) jamais possuem o prefixo `NEXT_PUBLIC_`.

---

## 💻 Instalação & Desenvolvimento Local

### 1. Pré-requisitos
- Node.js >= 20.x
- npm >= 10.x

### 2. Configuração de Variáveis de Ambiente
Crie um arquivo `.env.local` na raiz com as credenciais (utilize fallbacks seguros durante build estático conforme `AGENTS.md`):

```bash
NEXT_PUBLIC_SUPABASE_URL=https://sua-instancia.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sua-chave-anonima
SUPABASE_SERVICE_ROLE_KEY=sua-chave-service-role
GEMINI_API_KEY=sua-chave-gemini
EVOLUTION_API_URL=https://api.evolution.sua-instancia.com
EVOLUTION_API_KEY=sua-chave-evolution
EVOLUTION_WEBHOOK_SECRET=seu-segredo-webhook
CRON_SECRET=seu-segredo-cron
```

### 3. Execução do Servidor Dev
```bash
npm run dev
```
Acesse `http://localhost:3000` ou `http://127.0.0.1:3000`.

---

## 🧪 Master Pre-Flight Harness & Verificação

Antes de submeter pull requests ou concluir tarefas de desenvolvimento, execute a suíte de validação automatizada:

```bash
# Executa a auditoria completa de segurança, TypeScript, ESLint, contratos DB e Playwright E2E
npm run harness:check

# Validação rápida de compilação TypeScript (zero erros tolerados)
npx tsc --noEmit

# Testes E2E com Playwright
npm run test:e2e
```

---

## 📄 Licença & Direitos

Copyright © 2026 Zelo.AI. Todos os direitos reservados.
