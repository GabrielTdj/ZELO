# Refatoração do harness por perfis de evidência

Data: 2026-08-28
Escopo: somente local; sem deploy, produção, SQL remoto, sandbox externo ou credenciais reais.

## Mudança

- `scripts/harness-check.js` passou a registrar cada check com perfil, risco, nível de evidência, prova, limitações, duração, comando e contagens observáveis;
- cada execução grava um relatório JSON imutável em `artifacts/harness/runs/<runId>.json`; `artifacts/harness/latest.json` é somente um atalho conveniente, com redaction e caminhos confinados ao repositório;
- o relatório usa `schemaVersion: 1` e `harnessVersion: 2.1-immutable-runs`; o negativo cobre caminho externo e a comparação do artefato por `runId`;
- `npm run harness:e2e` executa a suíte E2E completa em perfil explícito; o perfil padrão registra quando essa suíte não foi selecionada;
- checks por substring permanecem classificados como inventário estático, não como prova comportamental.

## Evidência

- `node --check scripts/harness-check.js`: passou;
- `npm run test:harness-negative`: passou; o contrato do relatório e o negativo de caminho fora do repositório falharam/foram aceitos como esperado;
- `npm run harness:quick`: 9/9 checks passaram; relatório `local-static` sem credenciais serializadas;
- `npm run harness:providers`: 65/65 fixtures passaram; nível `contrato-fixture`, credenciais externas desabilitadas;
- `npm run harness:database`: replay de 15 migrations, RLS A/B, grants e concorrência passaram em 23,4 s; nível `integração-local + segurança-local`;
- `npm run harness:e2e`: 116 testes passaram em 241,2 s; nível `E2E-local`, sem falha/skipped/flaky observados.
- `npm run harness:check`: 15/15 checks passaram; relatório `local-core` registrou 284 testes observáveis, 0 falhas/skipped/flaky e níveis `estático`, `integração-local + segurança-local`, `unidade`, `contrato-fixture` e `E2E-local`.

Reexecução em 2026-09-01: `npm run test:harness-negative` e `npm run harness:database` passaram com `harnessVersion: 2.1-immutable-runs`; o gate DB produziu artefato `local-db` imutável e sem processos locais remanescentes.

## Risco residual

O harness continua sem prova de Supabase Auth/API, entrega de provider, staging ou produção. O relatório melhora a rastreabilidade, mas não eleva automaticamente o nível de evidência.

Rollback local: aplicar o patch inverso somente em `scripts/harness-check.js`, `scripts/harness-evidence-self-test.js`, `tests/visual-audit.js`, `package.json`, `.gitignore` e nos registros desta alteração; não usar `git reset` nem descartar mudanças preexistentes.
