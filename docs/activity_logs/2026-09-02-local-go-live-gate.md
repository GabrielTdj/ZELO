# Gate local de go-live — 2026-09-02

## Escopo

Execução local para separar o que o agente consegue corrigir e provar do que exige conta, decisão, credencial ou autorização externa. O checkout já continha muitas alterações do usuário; elas foram preservadas. Não houve deploy, acesso a produção, SQL remoto, chamada a provider real, mensagem, pagamento, reserva ou publicação externa.

## Correções aplicadas nesta rodada

- Removido o fallback hardcoded de `CRON_SECRET` em `src/app/api/cron/dunning-check/route.ts`; a rota usa `validateCronSecret` e não devolve mensagem interna de exceção.
- Fechado o bypass de sessão comum em `src/app/api/cron/winback/route.ts`; o job global agora aceita somente `CRON_SECRET`.
- Fortalecida a barreira de `src/proxy.ts`: APIs privadas exigem header/cookie de autenticação fora do modo de teste explícito não produtivo; a validação de token e tenant permanece no handler.
- Implementado `.neq` no mock Supabase para cobrir o operador usado pelo cron em runtime real e local.
- Atualizadas as dependências transitivas `fast-uri` e `qs` por `overrides` compatíveis com as faixas dos pais; o lockfile foi regenerado sem scripts.
- Adicionado `tests/unit/cron-auth-boundary.test.ts` com negativos para segredo ausente, inválido e legado, caminho autorizado e proxy em produção simulada.
- Criado `docs/governance/GO_LIVE_RUNBOOK.md` com a sequência completa de decisões, release candidate, sandbox read-only, Supabase, Vercel, staging, produção, observabilidade e rollback; o roteiro mantém os gates externos separados da prova local.
- Criado `docs/governance/GO_LIVE_USER_CHECKLIST.md`, versão curta com os links e os primeiros passos que dependem do proprietário, sem solicitar segredos no chat.

## Validação observada

- `npx tsc --noEmit --incremental false`: passou, 0 erros.
- `npx playwright test tests/unit`: passou, 214/214.
- `npm run harness:check`: passou, 15/15 checks e 288 testes observáveis, sem `failed`, `skipped` ou `flaky`; relatório `artifacts/harness/runs/1788379304675-36188.json`.
- `npm run harness:e2e`: passou, 120/120; relatório `artifacts/harness/runs/1788379489001-42052.json`.
- `npm run build`: passou no Next.js 16.3.1, com 62 páginas/rotas geradas.
- `npm run start -- --hostname 127.0.0.1 --port 3015`: subiu em modo production-like local; `GET /api/healthz` respondeu 200 com `external_dependencies: not_checked`. O processo foi encerrado e não ficaram listeners em `3005`/`3015`.
- `npm run lint`: passou com 0 erros e 108 warnings existentes no checkout completo.
- `npm audit --json`: 0 vulnerabilidades conhecidas no snapshot instalado.
- `git diff --check`: sem erro de whitespace; os avisos exibidos são normalização LF/CRLF do checkout Windows.

Nível máximo: `E2E-local` + `integração-local`/`segurança-local` + `contrato-fixture`. O resultado não é prova de Supabase Auth/API, provider sandbox, staging, produção, operação, jurídico ou validação comercial.

## O que continua bloqueando go-live

- configuração e exercício de Supabase Auth/API/RLS em ambiente autorizado;
- credenciais/ativos dedicados de sandbox e redelivery controlado de Mercado Pago, Meta/Instagram, Evolution e Google Calendar;
- contrato de modelo de IA, custos/limites e política de dados;
- plano Vercel, cron/cadência/timezone/SLO, alertas e runbook;
- catálogo final de preços, impostos, termos, retenção/base legal, claims e autorização de imagens/depoimentos/métricas;
- staging, rollback, responsável e janela de teste.

Readiness permanece `LOCAL-NO-GO`. Nenhuma dessas pendências foi marcada como concluída apenas por código, mock ou fixture.
