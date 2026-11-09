# Regressão local e CI — 2026-09-17

## Fechamento terminal do CI

[Run 35246665917](https://github.com/GabrielTdj/ZELO/actions/runs/35246665917), commit `7df9fc9f1d87ea49bd10f0d1fbad4ed6aa7f86ef`, terminou **Success** em 13m27s; job `105288487318` em 13m23s. Observação atual substitui o estado ativo/pendente registrado abaixo, preservado como histórico. Sem rerun.

ZIP baixado pela UI autenticada, SHA256 conferido contra o GitHub: `188e2b3c90f6c5ff6d0322cd13681d53f2ee347b00c4a64ea4bd0d13518d80a1`. Extraído em `artifacts/github-ci-35246665917`. Relatório core `artifacts/harness/runs/1789662619112-2951.json`: **15/15 checks, 398 testes**, 0 failed/skipped/flaky; inclui PostgreSQL descartável/RLS/concorrência, contrato CLI, unidade, providers-fixture e visual. Lint global aprovou com **94 warnings**, não zero dívida. Relatório `artifacts/e2e/1789662619583-4041-649d82d5/summary.json`: **153 passed / 0 failed / 0 skipped / 0 flaky**, 25 specs.

Etapa `Verify production compilation locally` aprovada em 42s: log visível confirma Next 16.3.1/webpack, compilação em 20.8s e geração **67/67 páginas**. O ZIP não contém relatório JSON de build; essa evidência é o log/estado terminal do job, não um artefato local presumido. Workflow usa Ubuntu e Node **24**, não Node 20. Níveis: estático, unidade, integração/segurança-local, contrato-fixture e E2E-local em CI; não comprova provedores reais, staging ou produção.

HEAD local `01c80fb82b6ee3e0cf6cd1237b3ed419aa9ac7c6` e índice SHA256 `185B2B010CCAAE3184DBFBE57BB6F41ED33261B5CBF1073B6C4949CD7108008F` reconferidos, preservados. Nenhum merge, novo push, deploy ou SQL remoto neste fechamento. Item CI concluído; persistem preflight sandbox incompleto, reconciliação Supabase e provas reais de Auth/OAuth/provedores/scheduler/redelivery/publicação. Rollback de código segue delimitado abaixo; esta atualização apenas registra evidência e não promove ambiente.

## Resultado local

E2E de 16/09 não estava mais ativo: relatório `artifacts/harness/runs/1789589029253-9428.json` reprovado, com 132 testes aprovados nos primeiros 24 specs. O último spec, WhatsApp, não produziu contagem de testes. Log integral `artifacts/e2e/1789587644076-20984-fec1ca55/25-whatsapp.log`: `EPERM` em `dispose()` no finally do runner. O finally podia mascarar erro/status anterior de spawn; não há evidência suficiente para nomear a causa original de ausência de testes. Nenhum processo foi encerrado por inferência.

Correção: registrar resultado do subprocesso antes da limpeza; reportar ambos os erros, preservar código de falha e reprovar cleanup persistente. `fs.rmSync` usa `maxRetries: 5, retryDelay: 100`, limitado à pasta temporária validada, com junction de dependências removida antes. Não há retry de teste. Falha simultânea de criação/limpeza da cópia preserva os dois erros. Contrato oficial: [Node 24 fs.rmSync](https://nodejs.org/docs/latest-v24.x/api/fs.html#fsrmsyncpath-options). O mecanismo reduz falhas de lock transitório; não comprova qual processo reteve o handle na rodada histórica.

Comandos e resultados:

- `node scripts/run-isolated-tests.cjs tests/unit/isolated-app-copy.test.ts tests/unit/isolated-test-lifecycle.test.ts --zelo-no-web-server --reporter=list --retries=0`: **8 passed**. Inclui preservação de origem/dependências, cleanup persistente, erro/sinal de subprocesso e redaction.
- ESLint explícito nos dois runners e teste novo, `--no-ignore --max-warnings=0`: aprovado, zero avisos/erros.
- `node node_modules/typescript/bin/tsc --noEmit --incremental false`: aprovado.
- `runSpecs([path.resolve('tests/e2e/specs/whatsapp.spec.ts')])`, pelo agregador existente: **19 passed, 0 failed/skipped/flaky, retry 0**, saída 0 e cleanup aprovado. Artefato `artifacts/e2e/1789621996244-23280-a4c54fb2/summary.json`, log redigido e hash no próprio manifesto. Execução isolada sem ambiente real/rede externa; mensagens simuladas, não entregues.

Evidência composta: 132 testes da rodada anterior + 19 focais posteriores. Não é uma nova execução global única aprovada. Skills E2E/domínio orientaram essa separação e os negativos; revisão do harness verifica que falha de cleanup continua bloqueante.

## Banco e snapshot

Preparação anterior do snapshot encontrou linha vazia no EOF da migration nova `20260915180000_first_company_provisioning.sql`. Removida somente essa linha, sem editar migration legada; manifesto atualizado para SHA256 `73F99B299ADFA4D4698EBEFC5429BF79257D80403DA4D3AD1927D339F317DBFF`. Replay/constraints/RLS/concorrência e baseline CLI passaram novamente em `artifacts/harness/runs/1789588098365-10980.json`. Nenhum SQL remoto.

Snapshot enviado para a branch autorizada `codex/ci-sandbox-validation-20260913`, autodeploy desativado: commit `12e12d9a633a134f3cb2cb84e35b847821a6183d`, árvore `095d3ed2057d5f81128122f4b4102d9ff9802aeb`, 89 arquivos alterados sobre `8d521cb`. Hashes locais conferidos antes do push, scanner heurístico sem material credential-like encontrado (não é prova absoluta de ausência de segredos). `.env*` privados e artefatos excluídos. HEAD `01c80fb` e índice real SHA256 `185B2B010CCAAE3184DBFBE57BB6F41ED33261B5CBF1073B6C4949CD7108008F` preservados. Sem force, checkout, merge ou deploy.

GitHub confirmou a execução [35185229139](https://github.com/GabrielTdj/ZELO/actions/runs/35185229139), terminal **Failure**, 23m22s. Core **15/15 checks e 398 testes**, sem failed/skipped/flaky; E2E **142 passed / 9 failed / 0 skipped / 0 flaky**, todas as falhas em `auth.spec.ts`; build não executado após reprovação. WhatsApp passou 19/19 em Linux. Artefato baixado e SHA256 conferido contra GitHub: `7bd0d0f3e23457fcd9168153e546c1d55ec84e927cbe7210fb62f00089aab89c`, extraído em `artifacts/github-ci-35185229139`. Não promover CI histórico ao novo diff. Esta atualização de registro é posterior ao snapshot enviado.

## Falha de hidratação encontrada pelo CI

Log `artifacts/github-ci-35185229139/artifacts/e2e/1789622590863-4150-3ac80ad3/05-auth.log` lido integralmente: cliques sem ação e login sem navegação; captura da falha mostra e-mail vazio após digitação. O HTML inicial habilitava campos/botões antes de React possuir estado/handlers, enquanto o page object tratava visibilidade como prova de hidratação.

Reprodução controlada antes da correção: JavaScript Next retido por interceptação, testes desktop 1280×900/mobile 375×812 **2 failed**, ambos comprovando `login-email` habilitado indevidamente antes da hidratação. Artefatos `artifacts/auth-hydration-red-20260917`. Nenhum timeout elevado ou asserção removida.

Corrigido o componente de login: snapshot SSR desabilitado e client pronto via `useSyncExternalStore`, controles de senha/OAuth/troca de modo bloqueados até hidratar, estado de preparação e instrução noscript. Page object espera controles habilitados, não apenas visíveis; teste de cadastro usa clique real, não `evaluate(el.click())`. Novos negativos verificam bloqueio antes de scripts, ausência de sessão, liberação posterior, preservação dos campos, troca de modo e login por teclado. Layout/identidade existentes preservados; Impeccable harden orientou estado de rede lenta sem redesign.

Fontes: documentação instalada Next 16.3.1 (`use-client.md`, `05-server-and-client-components.md`, seção de hidratação); [React useSyncExternalStore](https://react.dev/reference/react/useSyncExternalStore#adding-support-for-server-rendering); [Playwright hydration](https://playwright.dev/docs/navigations#hydration). Lint estrito dos três arquivos e TypeScript passaram. E2E focal corrente em `artifacts/e2e/1789662141134-9780-fcbfb3ea` ainda aguardando resultado terminal. Capturas de preparação/liberação desktop/mobile inspecionadas em uma rodada; nenhuma alteração visual adicional.

## Riscos e rollback

Follow-up enviado após aprovação focal: commit `7df9fc9f1d87ea49bd10f0d1fbad4ed6aa7f86ef`, árvore `b5d5bc7ca7fbd56cc363dfc6548964e2d869a92a`, seis arquivos alterados sobre `12e12d9` (login, dois arquivos de teste e três registros). Hashes conferidos, main/índice preservados, mesma branch com autodeploy desativado. [CI 35246665917](https://github.com/GabrielTdj/ZELO/actions/runs/35246665917) confirmado **em execução**; resultado terminal e artefatos ainda pendentes. Nenhuma execução remota repetida por timeout de observação.

Atualização terminal da regressão focal após correção: `artifacts/e2e/1789662141134-9780-fcbfb3ea/summary.json` **passed**, 22 passed / 0 failed / 0 skipped / 0 flaky, retry 0. Inclui os dois negativos de hidratação, os 20 casos anteriores, OAuth/password e estados visuais. Aviso de Fast Refresh registrado, sem falha. Correção não altera Auth real nem o contrato de autorização; UI não é fronteira de segurança. Para rollback deste ajuste, reverter somente o gate de hidratação e novos testes, o que reabre perda de eventos/entrada em rede lenta. Falta executar novo snapshot no CI; build remoto anterior foi pulado, não aprovado.

`node scripts/migration-inventory.mjs` reexecutado: manifesto e snapshot íntegros; gate Supabase `BLOCKED` (saída 1), estado aplicado `unknown`, quatro nomes não numéricos e oito migrations com versão `20260820`. Resultado esperado de segurança, não reconciliação remota. `node scripts/harness-evidence-self-test.js` também passou: retenção integral/redigida, artefatos imutáveis, startup sem testes e caminhos externos rejeitados.

Preflight local atual dos seis provedores (`node --import tsx scripts/provider-sandbox-check.ts --provider=<nome>`, sem `--execute-readonly`): todos bloqueados antes de rede. Meta: token ausente. Mercado Pago: faltam atestado de credencial de teste, token válido e ID do vendedor de teste. Asaas: faltam atestado/credencial sandbox. Evolution: faltam instância, host, URL, atestado e chave dedicados. Google Calendar: faltam calendário, token e atestado de teste. Gemini permanece bloqueado pelo contrato atual por não ter sandbox isolado. Nenhum valor de segredo foi impresso; o arquivo privado foi consumido somente pelo preflight, nunca exibido.

Não revertidas mudanças existentes. Para reverter este incremento, remover apenas a extração/testes de lifecycle e retry de cleanup, preservando demais alterações do usuário; isso reintroduz risco de diagnóstico perdido/lock transitório. Não reclassificar logs históricos.

Persistem reconciliação Supabase remoto, provedores/Auth exclusivamente sandbox, scheduler/redelivery e publicação/fluxo real. `.env.sandbox.local` existe, mas não foi aberto nesta rodada; não prova credencial válida. Nenhum deploy, mensagem, cobrança ou alteração de conta real.

## Fechamento do candidato local conservador — 2026-09-17

### Estado e escopo

O checkout continua em `main`/HEAD `01c80fb`, com alterações existentes preservadas. `main` está quatro commits atrás do commit aprovado `7df9fc9`; não houve merge, cherry-pick, commit, push ou deploy. A comparação da árvore do código não encontrou fonte ausente em relação ao commit aprovado; documentação e artefatos gerados têm diferenças próprias do checkout.

Para um piloto fechado conservador, foram considerados incluídos os caminhos locais de entrada/login/checkout, dashboard/onboarding/primeira empresa, recuperação e exclusão da própria conta, WhatsApp simulado e os controles locais de auth/tenant/RLS/migrations. Segurança/operação foi tratada como superfície transversal: autorização por objeto/tenant, mock explícito, ledger/idempotência, DLQ/cron, webhooks locais, preflight sem rede, runners isolados e artefatos redigidos.

Ficam excluídos: Supabase/Auth gerenciado e migrations remotas, OAuth publicado, provedores/sandbox real, scheduler/redelivery, pagamento/mensagem/reserva/webhook real, staging/rollback, publicação, conformidade jurídica e validação comercial. Ads, analytics, campanhas, fiscal e calendário não são parte do piloto sem seus gates específicos.

### Execuções do checkout atual

- `npm.cmd run harness:ci-core`: **15/15 checks; 398 testes; status passed**. Relatório: `artifacts/harness/runs/1789692922266-37936.json`.
- `npm.cmd run build:isolated`: **67/67 páginas; status passed**. Resumo: `artifacts/build/1789692942605-24708-0d2dee17/summary.json`.
- `npm.cmd run audit:visual`: **aprovado** para as capturas desktop/mobile e dicionário textual. Evidência: `artifacts/visual-audit/2026-09-18T00-47-39-694Z-42828`.
- Foco `node scripts/run-isolated-tests.cjs tests/e2e/specs/whatsapp.spec.ts --reporter=list --retries=0`: **19 passed**, status 0, sem retry/skip/flaky. O output manteve destinatário e conteúdo fora dos logs.
- `npm.cmd exec -- eslint tests/visual-audit.js --no-ignore --max-warnings=0`: reprova por oito imports CommonJS e um `navErr` não usado; `tests/**` é ignorado pelo lint padrão e o lint do core em `harness:ci-core` passou sem erros. A lacuna foi registrada, não mascarada por configuração.

### Bloqueio e rollback

A regressão global local mais recente continua reprovada: os 24 primeiros specs produziram 134 testes aprovados; o child WhatsApp encerrou com `3221226505` sem testes e a limpeza reportou `EPERM`. Relatório: `artifacts/harness/runs/1789689154290-32064.json`; evidência: `artifacts/e2e/1789687983724-20176-cefa88e8`. O foco posterior 19/19 não promove esse agregado a verde.

A única alteração mantida nesta rodada em código foi no harness `tests/visual-audit.js`: depois de validar resposta HTTP, DOM e fontes, ele não aguarda o evento tardio `load`, que havia gerado timeout não acionável em `dashboard-ads`. Não há mudança de semântica do produto. O rollback deve remover somente esse ajuste; alterações pré-existentes devem permanecer.

Suposições: apenas fixtures/mocks explicitamente locais, nenhum cliente ou dado real, nenhum segredo lido/exibido e nenhum efeito externo. `.env.local`, `.env` e `.env.sandbox.local` não foram abertos. A CI aprovada de `7df9fc9` segue evidência histórica do commit/ambiente remoto, não prova do checkout atual nem de produção.
