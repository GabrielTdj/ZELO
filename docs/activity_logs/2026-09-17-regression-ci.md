# Regressão local e CI — 2026-09-17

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

Atualização terminal da regressão focal após correção: `artifacts/e2e/1789662141134-9780-fcbfb3ea/summary.json` **passed**, 22 passed / 0 failed / 0 skipped / 0 flaky, retry 0. Inclui os dois negativos de hidratação, os 20 casos anteriores, OAuth/password e estados visuais. Aviso de Fast Refresh registrado, sem falha. Correção não altera Auth real nem o contrato de autorização; UI não é fronteira de segurança. Para rollback deste ajuste, reverter somente o gate de hidratação e novos testes, o que reabre perda de eventos/entrada em rede lenta. Falta executar novo snapshot no CI; build remoto anterior foi pulado, não aprovado.

`node scripts/migration-inventory.mjs` reexecutado: manifesto e snapshot íntegros; gate Supabase `BLOCKED` (saída 1), estado aplicado `unknown`, quatro nomes não numéricos e oito migrations com versão `20260820`. Resultado esperado de segurança, não reconciliação remota. `node scripts/harness-evidence-self-test.js` também passou: retenção integral/redigida, artefatos imutáveis, startup sem testes e caminhos externos rejeitados.

Preflight local atual dos seis provedores (`node --import tsx scripts/provider-sandbox-check.ts --provider=<nome>`, sem `--execute-readonly`): todos bloqueados antes de rede. Meta: token ausente. Mercado Pago: faltam atestado de credencial de teste, token válido e ID do vendedor de teste. Asaas: faltam atestado/credencial sandbox. Evolution: faltam instância, host, URL, atestado e chave dedicados. Google Calendar: faltam calendário, token e atestado de teste. Gemini permanece bloqueado pelo contrato atual por não ter sandbox isolado. Nenhum valor de segredo foi impresso; o arquivo privado foi consumido somente pelo preflight, nunca exibido.

Não revertidas mudanças existentes. Para reverter este incremento, remover apenas a extração/testes de lifecycle e retry de cleanup, preservando demais alterações do usuário; isso reintroduz risco de diagnóstico perdido/lock transitório. Não reclassificar logs históricos.

Persistem reconciliação Supabase remoto, provedores/Auth exclusivamente sandbox, scheduler/redelivery e publicação/fluxo real. `.env.sandbox.local` existe, mas não foi aberto nesta rodada; não prova credencial válida. Nenhum deploy, mensagem, cobrança ou alteração de conta real.
