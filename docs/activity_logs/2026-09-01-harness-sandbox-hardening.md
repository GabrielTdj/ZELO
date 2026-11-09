# Hardening do harness e do gate sandbox — 2026-09-01

Escopo: somente checkout local, PostgreSQL descartável de loopback, fixtures e navegador local. Não houve deploy, produção, SQL remoto, mensagem, pagamento, reserva, webhook real ou chamada autenticada a provider.

## Negativos que mudaram a implementação

- testes unitários/fixtures iniciavam um servidor Next desnecessário e podiam deixar a porta 3015 ocupada;
- servidores em portas distintas ainda disputavam o lock do mesmo `distDir`;
- reutilizar um `distDir` fixo no OneDrive produziu `EPERM` em rename;
- o auditor visual sobrescrevia screenshots rastreados e falhou quando o OneDrive manteve arquivos abertos;
- execuções concorrentes sobrescreviam `artifacts/harness/latest.json`, ocultando o perfil completo anterior;
- o probe Asaas listava clientes embora só precisasse provar autenticação e contrato.

## Correções

- unidades e contratos-fixture executam com `ZELO_PLAYWRIGHT_NO_WEB_SERVER=1`;
- E2E e visual usam `distDir` local único por processo e `tsconfig.next-test.json`, que estende a configuração real e impede o Next de acrescentar caminhos efêmeros ao `tsconfig.json`;
- o visual grava cada rodada em `artifacts/visual-audit/<runId>/`, sem alterar baselines rastreados ou logs de outro servidor;
- o harness grava `artifacts/harness/runs/<runId>.json` como evidência imutável; `latest.json` é apenas atalho e sua falha não apaga uma rodada já preservada;
- o self-test exige correspondência exata entre `runId` e arquivo imutável e continua bloqueando caminho fora do repositório;
- o Asaas passou a usar `GET /v3/finance/balance` e a validar `balance` finito, reduzindo a coleta de dados ao mínimo necessário.

## Evidência antes do gate externo

- 17/17 negativos/unidades de preflight+sandbox passaram;
- suíte unitária: 210/210;
- provider fixtures: 65/65 com credenciais externas zeradas;
- E2E de sanidade: 9/9, porta 3015 liberada ao final;
- auditoria visual/textual: 30 capturas imutáveis em desktop/mobile, sem processo residual;
- hash do `tsconfig.json` permaneceu idêntico após E2E e build;
- build Next.js 16.3.1: 62/62 páginas geradas/avaliadas;
- `npm audit --json`: 0 vulnerabilidades conhecidas no snapshot;
- `test:harness-negative`: contrato imutável e confinamento de caminho passaram.
- perfil final `local-core`: 15/15 checks e 284 testes observáveis, sem falha/skipped/flaky, preservados em `artifacts/harness/runs/1788281946306-35808.json`.

## Limite e risco residual

`.env.sandbox.local` continua ausente. Portanto nenhum provider alcançou `provider-sandbox-readonly`; fixtures provam somente lógica/contrato local. Supabase Auth/API, ativos de provider, redelivery, staging e produção permanecem sem evidência. A autorização de 2026-09-02 cobre somente o probe GET `--execute-readonly` após credenciais e IDs exclusivamente de teste serem fornecidos por mecanismo seguro e o gate aceitar a configuração; qualquer escrita ou expansão de escopo exige nova aprovação.

Rollback: patch inverso somente nos arquivos desta rodada. Não apagar diretórios ou imagens preexistentes e não usar reset destrutivo.
