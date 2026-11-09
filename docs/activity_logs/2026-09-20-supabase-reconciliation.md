# Reconciliação Supabase e migrations — 2026-09-20

## Escopo e limite

Execução restrita à inspeção local e a consultas remotas somente leitura. Nenhum
SQL remoto, `link`, `repair`, `reset`, `push`, `db push` ou deploy foi executado.
As alterações preexistentes do checkout foram preservadas.

O estado remoto atual não foi obtido: a consulta read-only do CLI retornou
`exitCode=1` e zero projetos visíveis na sessão disponível, e não havia painel do
Supabase aberto no navegador. Os catálogos em `docs/handoffs/production-2026-09-10/`
são evidência histórica local, não uma leitura atual do remoto.

## Comandos e resultados

| Comando | Resultado | Nível de evidência |
|---|---|---|
| `npm.cmd run migrations:inventory` | PASS; 16 SQL inventariados, manifest e snapshot íntegros; estado de aplicação `unknown`; gate reportado como `BLOCKED` | estático |
| `npm.cmd run migrations:supabase-gate` | BLOQUEIO esperado; exit code `1` no wrapper; versões duplicadas/não numéricas e histórico aplicado não confirmado | estático / fail-closed |
| `npm.cmd run harness:database` | PASS 2/2; replay local, RLS/concorrência e contrato do ledger CLI em PostgreSQL descartável | integração-local + segurança-local + contrato-cli |
| `supabase projects list --output-format json` | sem sessão/projeto disponível; somente status e contagem foram registrados | remoto indisponível |

Evidência imutável da última execução do harness:
`artifacts/harness/runs/1789889823344-25128.json`.

## Matriz de reconciliação

| Objeto ou migration | Estado local | Estado remoto atual | Divergência | Risco | Ação necessária | Rollback |
|---|---|---|---|---|---|---|
| Cadeia `supabase/migrations/*.sql` | 16 arquivos; hashes conferem com o manifest. Há 8 arquivos com versão `20260820`, 4 nomes não numéricos e 11 nomes numéricos fora do formato UTC de 14 dígitos | BLOCKED/unknown; o CLI não apresentou projeto | Não é possível saber quais arquivos foram aplicados, nem usar o ledger histórico como prova atual | Alto: colisão no ledger e aplicação fora de ordem podem omitir ou reaplicar mudanças | Consultar, em modo read-only, o projeto exato e mapear cada versão aplicada; não renomear/editar/remover histórico | Nenhuma mudança local nesta etapa. Depois, somente migration corretiva aditiva ou restauração verificada |
| `supabase/migration-history-manifest.json` | `applicationState: unknown`, ordem `lexical-en`, 16 arquivos e snapshot `schema.sql` com SHA-256 `CF565378895243ADFB11CCBFA7A43E6A946996994539C7E8E0B200DE20C72F1C` | Não confirmado | O manifest descreve o legado local, mas não prova aplicação remota | Alto se for tratado como ledger de produção | Manter como inventário; substituir `unknown` somente com evidência read-only datada e verificável | Reverter apenas alteração documental revisável; não alterar histórico aplicado |
| `schema.sql` | 23 tabelas públicas e 26 declarações `CREATE POLICY`; snapshot íntegro | Histórico local de 2026-09-13 registra 22 tabelas com RLS; isso não é estado atual | A tabela `company_provisioning_requests` está no candidato local, mas não aparece no catálogo histórico | Alto: schema remoto existente pode conter dados e objetos não representados pelo snapshot | Obter catálogo atual de tabelas, colunas, constraints, índices, RLS, policies, grants, triggers e funções | Nenhuma ação remota. Qualquer correção futura deve ser aditiva e restaurável |
| `company_provisioning_requests` / `provision_first_company` | Migration local `20260915180000_first_company_provisioning.sql`; tabela, policy e RPC presentes no candidato | Desconhecido; ausente no catálogo histórico de 22 tabelas | Não se sabe se é local-only ou se foi aplicado em outra sessão | Alto: endpoint depende de tabela, RPC, ACL e RLS reais | Confirmar tabela, assinatura, `SECURITY DEFINER`, `search_path`, grants e policy no catálogo atual antes de qualquer uso | Se já aplicado, desabilitar/revogar `EXECUTE` por migration aditiva; não apagar empresas ou recibos |
| RLS e policies | Snapshot local contém 26 declarações; harness local cobriu tenants A/B e casos globais | Histórico registra 22/22 tabelas com RLS habilitado e 25 policies; definição atual desconhecida | Contagem e definições podem divergir; RLS habilitado não prova policy correta | Alto: vazamento cross-tenant ou bloqueio de operação legítima | Comparar definição, roles, `USING`, `WITH CHECK` e `FORCE ROW LEVEL SECURITY` por tabela | Corrigir com policy/migration aditiva revisada; restaurar se a mudança gerar impacto |
| Grants e privilégios por coluna | Hardening local revoga leitura/alteração browser de `clients.gateway_api_key` e acesso browser a eventos inbound; grants de provisioning estão definidos | Histórico local tem 314 privilégios de tabela e 2.273 de coluna; estado atual desconhecido | Não há reconciliação atual de roles, ACLs de tabela ou ACLs por coluna | Alto: segredo de gateway ou mutação privilegiada pode ficar exposto | Comparar `anon`, `authenticated`, `service_role` e funções; confirmar que o segredo não é selecionável no browser | Migration corretiva de `REVOKE/GRANT`; sem reset remoto |
| Constraints, índices, triggers e funções | Snapshot/replay local e harness passaram; RPC de provisioning está no candidato | Histórico registra 89 constraints, 44 índices, 2 triggers e 4 funções privadas; estado atual desconhecido | Os números históricos não comprovam definições atuais nem a presença do RPC novo | Médio/alto: integridade, idempotência e concorrência podem divergir | Comparar DDL e ACLs completos no catálogo read-only | Migration corretiva aditiva ou restauração; nunca apagar dados para “desfazer” |
| `src/types/database.types.ts` | Inclui 25 chaves de tabela, incluindo aliases de compatibilidade `webhook_dlq` e `sre_incidents`; 8 tabelas novas usam `Record<string, any>` | Não há catálogo atual para derivar tipos | Há risco de tipos não refletirem schema/ACL; `gateway_api_key` no tipo não significa que o browser deve recebê-la | Médio/alto no runtime e na fronteira de segredo | Após fixar o schema canônico, regenerar/revisar tipos e separar campos server-only; adicionar testes de contrato | Reverter somente o diff local dos tipos; nenhum rollback remoto |
| Backup e restore | Harness local prova banco descartável, não backup do projeto remoto | Histórico de 2026-09-08 registra backup agendado indisponível no plano observado | Não existe prova atual de ponto de restauração remoto | Crítico para qualquer promoção ou correção | Obter backup/export seguro e verificar restore em ambiente isolado antes de qualquer aplicação | Restaurar somente o backup verificado; sem `reset` ou descarte remoto |

## Plano aditivo e reversível pendente

1. Disponibilizar uma sessão autenticada somente leitura para o projeto Supabase
   correto, sem enviar credenciais, tokens ou cookies no chat.
2. Capturar o histórico de migrations e o catálogo atual completo, com data e
   projeto identificados de forma não sensível.
3. Comparar cada migration, tabela, coluna, constraint, índice, RLS, policy,
   grant, trigger e função; manter divergências sem tentar “normalizar” nomes.
4. Criar e verificar backup/restore em ambiente isolado. O projeto remoto
   existente não deve ser usado como staging descartável.
5. Validar o candidato em staging separado e somente então decidir, com aprovação
   explícita, entre baseline preservado ou migrations novas e aditivas.

Até os itens 1–4, o gate permanece `BLOCKED` e nenhuma ação remota é segura.
