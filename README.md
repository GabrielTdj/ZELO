# Zelo.AI — implementação local em remediação

> Status em 2026-09-02: `LOCAL-NO-GO`. O repositório contém fluxos de atendimento, agendamento e conteúdo, mas banco, provedores, staging, produção e validação comercial permanecem não comprovados. Consulte `PROJECT_STATUS.md`.

---

## 📌 Visão Geral & Arquitetura

O **Zelo.AI** é uma implementação SaaS multi-tenant em validação local. O código modela qualificação via WhatsApp/Instagram, agendamento, anúncios e landing pages. A presença desses módulos não comprova entrega de provedor, resultado comercial ou prontidão operacional.

### Governança auditável

`AGENTS.md`, `.agents/skills/`, `PROJECT_STATUS.md`, prompts e harness orientam o trabalho, mas continuam sujeitos a revisão por contrato executável, documentação oficial e testes representativos. O handoff canônico desta remediação está em `docs/handoffs/ZELO_REMEDIATION_HANDOFF.md`.

---

## 🛠️ Stack Tecnológica

| Camada | Tecnologia | Descrição |
| :--- | :--- | :--- |
| **Framework Web** | Next.js 16 (App Router) | Server & Client Components com carregamento otimizado |
| **Biblioteca UI** | React 19 | Interface local em App Router |
| **Linguagem** | TypeScript | Compilação estrita local; lint ainda registra avisos não bloqueantes |
| **Design System** | TailwindCSS + HSL Tokens | Palette Executive (Slate/Navy/Gold), Dark/Light Mode nativo |
| **Engine de IA** | Adaptadores locais de IA | Provider/modelo real, custo e qualidade ainda não verificados |
| **Banco de Dados** | Supabase Postgres (RLS) | Schema e migrations locais não aplicadas; isolamento real pendente |
| **Webhooks** | Evolution API, Meta e Google | Contratos/fixtures locais; entrega e redelivery reais pendentes |
| **Harness de Testes** | Playwright E2E & Unit | Evidência local agregada, sem equivalência com staging/produção |

---

## Controles locais de segurança

- **SSRF:** fluxos inventariados usam política de DNS/IP/porta/redirect/timeout/tamanho; staging de rede não foi validado.
- **IA:** entrada e output recebem parsing e policy local; isso não elimina prompt injection nem autoriza efeitos.
- **Opt-Out Síncrono LGPD:** Interrupção imediata de chatbots com palavras-chave ("PARAR", "SAIR") sem consumo desnecessário de tokens de LLM.
- **Autorização:** rotas inventariadas exigem sessão, segredo ou policy pública; RLS real ainda precisa de banco isolado.
- **Segredos:** chaves privadas permanecem no servidor; o webhook Evolution usa mapa de segredo exclusivo por instância.

---

## 💻 Instalação & Desenvolvimento Local

### 1. Pré-requisitos
- Node.js >= 20.x
- npm >= 10.x

### 2. Configuração de Variáveis de Ambiente
Use `.env.example` como referência e crie `.env.local` sem versioná-lo. Runtime real sem configuração obrigatória falha fechado; mocks exigem modo de teste explícito.

```bash
NEXT_PUBLIC_SUPABASE_URL=https://sua-instancia.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sua-chave-anonima
SUPABASE_SERVICE_ROLE_KEY=sua-chave-service-role
GEMINI_API_KEY=sua-chave-gemini
EVOLUTION_API_URL=https://api.evolution.sua-instancia.com
EVOLUTION_API_KEY=sua-chave-evolution
EVOLUTION_WEBHOOK_SECRETS_JSON={"nome-exato-da-instancia":"segredo-unico-com-16-ou-mais-caracteres"}
CRON_SECRET=seu-segredo-cron
```

### 3. Execução do Servidor Dev
```bash
npm run dev
```
Acesse `http://127.0.0.1:3005`.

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
