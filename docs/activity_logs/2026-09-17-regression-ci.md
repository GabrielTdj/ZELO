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

CI atual ainda pendente. A branch autorizada `codex/ci-sandbox-validation-20260913` tem autodeploy desativado; snapshot usa índice temporário, sem checkout/merge, exclui `.env*` privados e artefatos. GitHub observado nesta data ainda mostra `8d521cb` como último CI, histórico. Não promover essa evidência ao diff atual.

## Riscos e rollback

Não revertidas mudanças existentes. Para reverter este incremento, remover apenas a extração/testes de lifecycle e retry de cleanup, preservando demais alterações do usuário; isso reintroduz risco de diagnóstico perdido/lock transitório. Não reclassificar logs históricos.

Persistem reconciliação Supabase remoto, provedores/Auth exclusivamente sandbox, scheduler/redelivery e publicação/fluxo real. `.env.sandbox.local` existe, mas não foi aberto nesta rodada; não prova credencial válida. Nenhum deploy, mensagem, cobrança ou alteração de conta real.
