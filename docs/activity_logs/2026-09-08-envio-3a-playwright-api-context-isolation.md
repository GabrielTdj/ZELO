# Envio 3A — isolamento de contexto HTTP do Playwright

## Alteração local

- O proxy `http://127.0.0.1:9` deixou de ser uma opção compartilhada de `use`, pois o Playwright a injeta também em `APIRequestContext`.
- O mesmo proxy passou a ser exclusivo do lançamento do Chromium. O bypass continua restrito a `127.0.0.1:3015`; um argumento posterior preserva a ordem necessária após o Playwright acrescentar `<-loopback>`.
- O contexto anônimo do contrato de renderização agora declara `extraHTTPHeaders: {}` e `storageState` vazio, evitando herdar o cabeçalho sintético do owner.

## Evidência executada localmente

- `node ./node_modules/typescript/bin/tsc --noEmit --incremental false -p tsconfig.next-test.json` — passou.
- `node scripts/run-isolated-tests.cjs tests/unit/runtime-boundary.test.ts --zelo-no-web-server --retries=0 --reporter=list` — 11 passed, 0 failed, 0 skipped, 0 retries.
- A regressão nova usou listeners HTTP sintéticos próprios: API padrão, tenant B e anônimo chegaram somente à porta 3015; a porta não permitida e um redirect para ela foram bloqueados antes de acesso; o navegador padrão alcançou 3015 e não alcançou o segundo listener.
- `node scripts/run-isolated-tests.cjs tests/e2e/specs/content.spec.ts --grep "Test 6[.](3([.]1)?|4|5):" --list` — exatamente 4 testes.
- `node scripts/run-isolated-tests.cjs tests/e2e/specs/content.spec.ts --grep "Test 6[.](3([.]1)?|4|5):" --retries=0 --workers=1 --reporter=list` — 4 passed, 0 failed, 0 skipped, 0 retries.

## Limites e rollback

- Nível de prova: integração-local/HTTP de APIs com fixtures, executada pela suíte E2E. Identidades, banco e renderer são sintéticos; não prova Auth/RLS sem mock, renderização real, interface, staging ou produção.
- A falha IPC/CSS do Turbopack permanece pendente para a verificação de interface do Envio 32; estes contratos de API não a exercitam nem a corrigem.
- Rollback desta continuação: reverter somente o proxy de lançamento, o argumento de bypass, a configuração explícita do anônimo e as regressões associadas; preservar o healthcheck `/api/healthz` e os marcadores internos do Next.
