# Orquestrador de readiness do MVP — 2026-09-20

## Objetivo

Separar conclusão de uma ação local, evidência local, prontidão real do MVP e autorização de produção, evitando que um task reporte apenas `CONCLUÍDO` enquanto gates externos permanecem pendentes.

## Mudanças

- Adicionado `scripts/mvp-readiness.mjs`.
- Adicionados os scripts `mvp:readiness`, `mvp:readiness:strict` e `mvp:readiness:run-local` ao `package.json`.
- O relatório `artifacts/mvp/mvp-readiness.json` registra branch, HEAD, árvore suja, evidência local, gates externos e limites de segurança.
- `scripts/harness-check.js` passou a registrar o snapshot Git de cada evidência imutável.
- Criada `.agents/skills/mvp-execution-orchestrator/SKILL.md`.
- `MVP_EXECUTION_STATE.md` recebeu uma seção de estados legíveis por máquina.

## Evidência

- `npm.cmd run mvp:readiness:run-local`: core 15/15 checks, build isolado 67/67 páginas e E2E 155/155 testes, sem failed/skipped/flaky; os relatórios foram vinculados ao HEAD `01c80fb82b6ee3e0cf6cd1237b3ed419aa9ac7c6`.
- `npm.cmd run mvp:readiness`: `LOCAL_EVIDENCE=PASS`, `EVIDENCE_FRESHNESS=FRESH_CURRENT_HEAD`, `MVP_STATUS=WAITING_EXTERNAL`, `RELEASE_STATUS=NOT_CANDIDATE` e `PRODUCTION_STATUS=NOT_AUTHORIZED`.
- `npm.cmd run harness:unit`: passou.
- `npm.cmd run test:harness-negative`: passou.
- `node --check scripts/harness-check.js`: passou.
- `node --check scripts/mvp-readiness.mjs`: passou.

## Limitações

- O relatório `local-db` antigo não tem snapshot do HEAD; o agregador usa o relatório core atual, que contém os checks de banco embutidos, e não promove a evidência antiga. A composição atual fica `FRESH_CURRENT_HEAD`.
- Nenhuma migration, provider, staging, produção ou credencial foi acessada ou alterada.
- O estado atual continua aguardando reconciliação Supabase, Auth gerenciado, provider sandbox, staging e execução do fluxo real.

## Rollback

Reverter somente os arquivos adicionados/alterados nesta entrega por patch revisável; não usar reset, checkout destrutivo ou limpeza ampla. O novo comando é somente local e não possui mutação remota.
