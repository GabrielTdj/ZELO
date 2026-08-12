# Zelo.AI — Suíte de Prompts de Melhorias & Guia de Ações Manuais

Este documento reúne:
1. **Guia Passo a Passo de Ações Manuais** (ações que dependem do usuário em dashboards externos: Supabase, Vercel, Meta, Provedor Fiscal).
2. **Suíte de Prompts Prontos para Context Window Limpa** (prompts estruturados no formato `[OBJETIVO]`, `[CONTEXTO]`, `[REGRAS]`, `[SAÍDA ESPERADA]` prontos para copiar e colar para o agente executar a implementação de cada melhoria P0/P1/P2).

---

## 🛠️ PARTE 1: Guia Passo a Passo de Ações Manuais (Mundo Real)

### 1. [P0] Elevação da Conta Principal para Role `admin` no Supabase
Para permitir que sua conta gerencie clientes e acesse rotas administrativas sem restrição RLS:
1. Acesse o dashboard do [Supabase](https://supabase.com/dashboard).
2. Abra o projeto **Zelo.AI** e clique em **SQL Editor** na barra lateral.
3. Cole e execute a instrução SQL substituindo pelo seu e-mail de login:
```sql
UPDATE public.user_profiles
SET role = 'admin'
WHERE id = (
    SELECT id FROM auth.users WHERE email = 'seu-email@dominio.com'
);
```
4. Confirme que a coluna `role` retornou `'admin'`.

---

### 2. [P0] Preenchimento das Variáveis de Ambiente no Dashboard Vercel
Para garantir que o deploy na Vercel funcione perfeitamente com todas as integrações reais:
1. Acesse o dashboard da [Vercel](https://vercel.com).
2. Selecione o projeto **Zelo.AI** e acesse **Settings** > **Environment Variables**.
3. Adicione as seguintes chaves obrigatórias conforme configurado no `.env.local`:

| Nome da Variável | Descrição / Origem |
| :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | URL do projeto Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Chave pública anônima do Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | Chave privada Service Role (apenas servidor) |
| `GEMINI_API_KEY` | Chave de API da Google Gemini AI |
| `EVOLUTION_API_URL` | URL do servidor Evolution API |
| `EVOLUTION_API_KEY` | Chave global da Evolution API |
| `EVOLUTION_WEBHOOK_SECRET` | Secret de validação do webhook WhatsApp |
| `CRON_SECRET` | Secret do Vercel Cron Jobs |
| `MERCADOPAGO_ACCESS_TOKEN` | Token de produção/sandbox do Mercado Pago |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL` | E-mail da Service Account do Google Calendar |
| `GOOGLE_PRIVATE_KEY` | Chave privada RSA da Service Account |

---

### 3. [P0/P1] Abertura de CNPJ/MEI & Integração de Provedor Fiscal (NF-e)
1. **Enquadramento Jurídico**: Como SaaS com IA, abra uma **SLU (Sociedade Limitada Unipessoal) - ME** no CNAE `6203-1/00` (Desenvolvimento e Licenciamento de Programas de Computador Customizáveis).
2. **Regime Tributário**: Adira ao **Simples Nacional (Anexo III via Fator R)** com pró-labore de 28% para alíquota inicial reduzida (~6%).
3. **Contratação de Provedor Fiscal**: Cadastre-se no [eNotas](https://enotas.com.br) ou [NFe.io](https://nfe.io) para emissão automatizada de NFS-e.
4. **Variáveis na Vercel**: Adicione `FISCAL_PROVIDER_API_KEY` e `FISCAL_COMPANY_ID` nas variáveis da Vercel para ativar a emissão automática no arquivo `src/lib/fiscal-notifier.ts`.

---

### 4. [P1] Configuração dos Webhooks no Meta for Developers (Facebook & Instagram)
1. Acesse o portal [Meta for Developers](https://developers.facebook.com).
2. Selecione seu aplicativo e adicione os produtos **Webhooks** e **Instagram Graph API**.
3. Na seção Webhooks:
   - **Instagram DM**: Aponte a URL para `https://seu-dominio.com/api/webhooks/instagram` com o token de verificação configurado.
   - **Meta Lead Ads**: Aponte a URL para `https://seu-dominio.com/api/webhooks/meta-lead-ads`.
4. Configure as permissões `instagram_manage_messages` e `leads_retrieval`.

---

## 🚀 PARTE 2: Suíte de Prompts para Execução em Context Window Limpa

Copie e cole os prompts abaixo diretamente em uma nova sessão do agente AI para executar cada melhoria técnica de forma 100% autônoma e segura.

---

### 🤖 PROMPT 1: Implementação da Suíte Apex Benchmark de Agentes (`evals/`)

```
[OBJETIVO]
Implementar a Suíte de Benchmark de Avaliação de Agentes (Apex Benchmark Standard Pillar 1) em evals/qualifier-benchmark.ts com tecnica LLM-as-a-Judge para medir a taxa de resolutividade autonoma, precisao e contencao de objeções do motor Zelo.AI.

[CONTEXTO]
O Zelo.AI busca meta de resolutividade autonoma de 90-95%+. Precisamos de um harness automatizado em evals/qualifier-benchmark.ts que simule 50 cenarios reais de leads PME no Brasil/LatAm (objecoes de preco, horario, localizacao, comparacao com concorrente, pedido de desconto, LGPD opt-out e agendamento direto). A suite deve executar o agente runChatAgent() em modo sandbox, capturar a resposta, passar o par (prompt, resposta) para um juiz Gemini Flash com JSON Schema estrito (score 0-100, atendeu_objetivo: boolean, motivo: string) e gerar um relatorio de analise.

[REGRAS]
1. Criar o diretório evals/ se nao existir e o arquivo evals/qualifier-benchmark.ts.
2. Utilizar mock estritamente seguro sem alterar o banco de dados de producao.
3. Respeitar FinOps: utilizar gemini-2.5-flash-lite para o LLM-as-a-Judge com maxOutputTokens: 500.
4. Seguir strict schema binding com Zod / JSON Schema no Gemini SDK.
5. Garantir executabilidade via comando CLI npm run benchmark ou npx tsx evals/qualifier-benchmark.ts.
6. Rodar npm run harness:check para confirmar que a compilacao TypeScript e ESLint permanecem 100% limpos.

[SAÍDA ESPERADA]
Arquivo evals/qualifier-benchmark.ts criado e testado, script adicionado ao package.json ("benchmark": "tsx evals/qualifier-benchmark.ts") e log de execucao demonstrando score medio de autonomia dos 50 cenarios.
```

---

### 🔄 PROMPT 2: Worker de Autorrecuperação da DLQ (`/api/cron/dlq-retry`)

```
[OBJETIVO]
Implementar a rota de autorrecuperacao autonoma da Dead Letter Queue (Self-Healing DLQ & Auto-Recovery Worker - Apex Pillar 3) em src/app/api/cron/dlq-retry/route.ts.

[CONTEXTO]
A tabela failed_webhooks_dlq no Postgres retém payloads de webhooks que falharam por indisponibilidade temporaria. Precisamos de um cron worker GET/POST em /api/cron/dlq-retry que busque registros com status = 'pending' e attempts < 5, re-execute o dispatcher nativo correspondente (WhatsApp, Instagram, Meta Lead Ads), atualize o status para 'retried' em caso de sucesso ou incremente attempts e atualize last_error em caso de falha. Apos 5 falhas, deve marcar como 'failed_permanent' e notificar o admin via src/lib/admin-notifier.ts.

[REGRAS]
1. Validar autorização via Authorization: Bearer <CRON_SECRET> usando a chave do ambiente.
2. Sanitizar URLs e payloads com isSafeUrl() e sanitizePromptInput().
3. Registrar eventos de autorrecuperação na tabela system_incidents quando um incidente for resolvido automaticamente (auto_healed = true).
4. Configurar agendamento no vercel.json para rodar a cada 15 minutos (cron: "*/15 * * * *").
5. Validar via npm run harness:check para garantir zero erros de tipagem.

[SAÍDA ESPERADA]
Rota src/app/api/cron/dlq-retry/route.ts criada, vercel.json atualizado, testes unitarios/mocks validados e confirmacao de compilacao limpa no harness.
```

---

### 🛡️ PROMPT 3: Correção de RLS e Índices de Alta Performance no Postgres (`schema.sql`)

```
[OBJETIVO]
Refatorar a politica RLS da tabela ad_budget_pacing_history e adicionar indices de alta performance no schema.sql para otimizacao do banco de dados Supabase Postgres.

[CONTEXTO]
Na tabela ad_budget_pacing_history do schema.sql, a politica RLS utiliza client_id = auth.uid(), o que gera incompatibilidade pois client_id e o UUID da empresa, enquanto auth.uid() e o UUID do usuario em auth.users. A politica correta deve usar client_id = private.get_user_client_id(auth.uid()). Alem disso, o painel de Funil de Conversao e os disparos de Broadcast requerem indices otimizados no Postgres para consultas por estado de conversa e datas.

[REGRAS]
1. Atualizar a policy "Allow clients access to their ad_budget_pacing_history" em schema.sql usando private.get_user_client_id(auth.uid()).
2. Adicionar o indice composto CREATE INDEX IF NOT EXISTS idx_chat_sessions_client_status ON chat_sessions(client_id, (state->>'status'));.
3. Adicionar o indice CREATE INDEX IF NOT EXISTS idx_chat_sessions_last_message ON chat_sessions(client_id, last_message_at DESC);.
4. Manter total retrocompatibilidade e sem breaking changes nas demais 12 tabelas.
5. Executar npm run harness:check para validar a integridade dos schemas e contratos de tipo database.types.ts.

[SAÍDA ESPERADA]
Arquivo schema.sql atualizado, script de migracao em Supabase verificado e relatorio de confirmacao de zero regressões no harness.
```

---

### 🌐 PROMPT 4: Expansão Multilíngue LatAm (Espanhol `es-MX`, `es-CO`, `es-AR`)

```
[OBJETIVO]
Expandir o suporte de internacionalizacao (i18n) em src/lib/i18n.ts e na interface do Dashboard para cobrir espanhol LatAm (es-MX, es-CO, es-AR) com formatacao dinamica de moeda e fusos horarios.

[CONTEXTO]
O Zelo.AI possui suporte arquitetural a i18n, phone normalizer LatAm e moedas dinamicas (currency_symbol e timezone por cliente). Precisamos completar o dicionário de traducoes em src/lib/i18n.ts para os locais es-MX, es-CO, es-AR, cobrindo todos os termos do Dashboard (Qualificacao, Agendamentos, RoiCalculator, Landing Page Builder, ZeloCopilot) e incluir a opcao no seletor de idioma no header do Dashboard.

[REGRAS]
1. Nao utilizar bibliotecas pesadas de i18n que aumentem o bundle size. Usar a estrutura leve existente em src/lib/i18n.ts.
2. Garantir que datas e moedas sejam formatadas com Intl.NumberFormat e Intl.DateTimeFormat respeitando locale e currency_symbol do cliente.
3. Evitar bandeiras de paises em emoji nativo do Windows (usar SVGs ou nomes dos idiomas).
4. Validar compilacao TypeScript com npx tsc --noEmit.

[SAÍDA ESPERADA]
Dicionario src/lib/i18n.ts expandido com traducoes completas em espanhol LatAm, seletor de idioma no Dashboard funcional e compilacao 100% aprovada.
```

---

### 🔔 PROMPT 5: Notificador Push / Webhook Administrativo P0 (`admin-notifier.ts`)

```
[OBJETIVO]
Aprimorar o utilitario src/lib/admin-notifier.ts para disparar alertas de alta prioridade (P0) em canais administrativos externos (Webhook Discord/Slack/Telegram) sempre que ocorrer escalonamento humano inédito ou exaustão de DLQ.

[CONTEXTO]
Quando o chatbot Zelo.AI marca um chat como status = 'escalated' ou uma transacao da DLQ atinge status = 'failed_permanent', o operador administrativo precisa ser notificado instantaneamente para garantir o SLA VIP de atendimento. O arquivo src/lib/admin-notifier.ts precisa integrar um formatador de payload rico com suporte a env ADMIN_NOTIFIER_WEBHOOK_URL, sanitizacao de credenciais com redactCredentials() e envio assincrono sem bloquear a rota principal.

[REGRAS]
1. Implementar verificacao de segurança com isSafeUrl() na ADMIN_NOTIFIER_WEBHOOK_URL antes do disparo HTTP.
2. Sanitizar todo o conteudo do alerta para impedir vazamento de chaves ou tokens.
3. Nao interromper o fluxo de resposta da API principal em caso de falha do webhook administrativo (tratar com try/catch silencioso e log).
4. Rodar npm run harness:check para confirmar ausencia de erros.

[SAÍDA ESPERADA]
Arquivo src/lib/admin-notifier.ts aprimorado, testes unitarios/mocks validados e confirmacao de compilacao limpa.
```
