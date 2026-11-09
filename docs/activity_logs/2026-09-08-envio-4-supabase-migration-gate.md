# Envio 4 — gate do pipeline de migrations Supabase

## Diagnóstico confirmado

- O runner local executa 15 arquivos `.sql` por ordem lexical e transação por arquivo, sem tabela de histórico.
- Quatro arquivos não têm prefixo numérico; oito arquivos compartilham a versão `20260820`.
- No primeiro ciclo, `supabase` e Docker não estavam disponíveis. Após autorização posterior do proprietário, o Supabase CLI `2.117.0` foi instalado como `devDependency` exata e o projeto foi inicializado; Docker continuou ausente e não foi necessário para o teste via `--db-url`.
- A procedência do schema no projeto remoto permanece desconhecida; a inspeção read-only confirmou contas Auth existentes e definiu que o projeto deve ser preservado.

## Alteração local

- Criado manifesto com nomes, ordem e SHA-256 dos 15 SQL legados, sem declarar que foram aplicados.
- Criados `migrations:inventory` para auditoria preservada e `migrations:supabase-gate` para impedir que o replay lexical seja tratado como uma cadeia Supabase pronta.
- O banco descartável agora valida o manifesto e relata explicitamente que sua prova não inclui ledger/CLI Supabase.
- O runner passou a propagar falha com exit code 1; isso eliminou um falso positivo em que o processo imprimia `FAIL` mas o harness registrava sucesso.
- `schema.sql` foi reconciliado com o catálogo legado em policies, índices, defaults e ordem de colunas, sem alterar qualquer migration possivelmente aplicada.
- ADR 0004, status e runbook passaram a separar replay legado, transição controlada e gates do proprietário.
- Criado `migrations:supabase-cli-local`: ele usa o CLI real com PostgreSQL descartável de loopback, sem Docker, link, reset, repair, push ou SQL remoto.
- O candidato `20260908000000_preserved_legacy_baseline.sql` é montado somente em diretório temporário a partir dos arquivos validados pelo manifesto; nenhum SQL histórico foi renomeado ou editado.

## Evidência executada

- Envio 1 revalidado: `runtime-boundary.test.ts` — 11 passed, incluindo Node, filhos, workers, navegador e APIRequestContext.
- `npm run migrations:inventory` — integridade do manifesto passou; gate indicou quatro nomes não numéricos, uma versão duplicada e estado remoto `unknown`.
- `npm run migrations:supabase-gate` — bloqueio esperado, código 2.
- `npm run migrations:supabase-cli-local` — passou: quatro arquivos inválidos foram ignorados pelo CLI, a segunda versão `20260820` colidiu no ledger como esperado, o baseline candidato aplicou uma vez, a segunda execução ficou sem pendências e os oito catálogos comparados foram equivalentes ao runner lexical.
- `npm run harness:database` após integrar o contrato CLI — 2/2 checks passaram; evidência imutável `artifacts/harness/runs/1788900479723-49584.json`.
- Inspeção read-only no Dashboard: organização `Zelo`, um projeto Free/NANO em `us-west-2`; Database Migrations sem entradas; Table Editor com 13 tabelas `public`; Auth com 10 usuários estimados e `user_profiles` com um perfil administrativo. `clients`, `pix_transactions`, `chat_sessions`, `calendar_events`, `broadcast_campaigns` e `faq_base` têm 0 registros; Storage tem 0 buckets. Backups agendados estão indisponíveis no plano Free. Nenhum identificador sensível foi registrado e nada foi alterado.
- Uma execução negativa intermediária falhou corretamente e expôs diferenças de catálogo que a comparação antiga de nomes de tabelas não via.
- `npm run harness:database` — replay legado, matriz RLS A/B/global, concorrência e equivalência do snapshot em oito superfícies passaram em PostgreSQL 18.4 descartável/loopback; evidência final `artifacts/harness/runs/1788898971477-23984.json`.
- `npm run lint -- scripts/migration-inventory.mjs scripts/harness-check.js`, checks de sintaxe e `git diff --check` — passaram.

## Nível, risco e rollback

Nível alcançado: `estático` para o inventário/histórico, `integração-local + segurança-local` para o replay legado e `contrato-cli` para aplicação/reexecução pelo ledger. Não há prova de Supabase Auth/API/Storage, staging ou produção.

Risco residual: o único banco remoto observado já possui schema sem ledger, contas Auth e nenhum backup agendado. Ele foi classificado como preservável e não deve ser usado como staging descartável. Não há estratégia segura de promoção até criar um staging separado e recuperação verificável. Rollback desta etapa é remover a dependência/configuração CLI e o teste do candidato; os bancos e workdirs descartáveis já são apagados ao final. Rollback remoto exige migration corretiva revisada ou restauração, nunca reset remoto.
