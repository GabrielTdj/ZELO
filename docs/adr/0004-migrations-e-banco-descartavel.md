# ADR 0004 — replay legado e transição para migrations Supabase

- Data: 2026-08-20
- Estado: baseline controlado verificado localmente; promoção remota bloqueada
- Nível de evidência: `integração-local` + `segurança-local` + `contrato-cli`

## Contexto

A cadeia em `supabase/migrations/` não criava um banco vazio: a primeira migration datada referenciava `clients`, que existia apenas no snapshot `schema.sql`. Isso mantinha duas fontes implícitas e impedia provar RLS, grants e constraints por comportamento. A máquina não possuía Docker, Supabase CLI nem `psql`.

A revisão de 2026-09-08 confirmou outra diferença estrutural. O runner próprio lê todo arquivo `.sql` e executa os 15 arquivos por ordem lexical, sem tabela de histórico. Quatro nomes não têm versão numérica e oito arquivos usam a mesma versão `20260820`. Portanto, o replay nativo não é uma migration chain inequívoca.

Após autorização posterior do proprietário, o Supabase CLI `2.117.0` foi instalado como `devDependency` exata e o projeto foi inicializado localmente. Em PostgreSQL descartável restrito a loopback, o CLI confirmou o comportamento real: ignorou os quatro nomes inválidos, aplicou as versões `20260801`, `20260807`, `20260808` e a primeira `20260820`, então falhou com `schema_migrations_pkey` ao tentar registrar a segunda `20260820`. Docker não foi necessário porque `migration up --db-url` aceita PostgreSQL self-hosted. Docker Desktop não foi instalado: a máquina reportou 5,7 GB de RAM utilizável e a documentação atual exige 8 GB.

Na inspeção read-only posterior do único projeto disponível no painel, chamado `Zelo`, a tela Database Migrations exibiu `Run your first migration`, confirmando ledger vazio. Porém, o Table Editor listou 13 tabelas no schema `public`; portanto, o banco não está vazio e a procedência do schema continua sem reconciliação. A inspeção mínima de dados encontrou 10 usuários estimados no Auth e um perfil administrativo, embora `clients`, `pix_transactions`, `chat_sessions`, `calendar_events`, `broadcast_campaigns` e `faq_base` estejam vazias; Storage não possui bucket. Nenhum identificador ou valor sensível foi registrado. O plano Free/NANO não oferece backups agendados. Essa combinação classifica o projeto como existente e preservável, não como staging descartável, impede tratar `confirmed-none-applied` como banco novo e impede promover o baseline diretamente.

### Observação posterior — 2026-09-13/14

As 13 tabelas acima pertencem ao snapshot de 08/09. A navegação read-only atual lista 22 tabelas públicas com RLS habilitado; nomes e contagens de colunas coincidem com o catálogo histórico de 10/09, e o ledger continua vazio. O delta aplicado em 10/09 tem registro histórico próprio; não é evidência de aplicação individual dos 15 SQL legados. Não houve novo SQL remoto, catálogo completo ou repair nesta observação. O manifesto registra a observação separadamente e mantém `applicationState: unknown`; o negativo do gate continua retornando 2. A decisão de preservação não muda. Evidência: [continuação dos itens 1–4](../handoffs/2026-09-13-account-readonly-validation.md).

## Decisão

1. `supabase/migrations/` é preservado como cadeia legada de origem desconhecida; não pode ser chamado de pipeline Supabase canônico até a transição abaixo ser aprovada e comprovada.
2. `supabase/migration-history-manifest.json` fixa nomes, hashes e ordem lexical observados, além do hash do snapshot. O estado remoto permanece `unknown`; o manifesto preserva o legado, mas não afirma que um arquivo foi aplicado, e marca `schema.sql` explicitamente como `not-a-migration`.
3. `npm run migrations:inventory` valida integridade e mostra a ordem do runner. `npm run migrations:supabase-gate` deve falhar enquanto houver nome sem versão, versão duplicada ou histórico aplicado desconhecido.
4. `schema.sql` é somente snapshot auditável e deve reproduzir o mesmo inventário de tabelas; não substitui migration nem histórico.
5. O harness usa PostgreSQL nativo descartável, limitado a loopback e diretório temporário, para replay legado, matriz RLS, grants, constraints e concorrência real. Ele não implementa nem simula o ledger do Supabase CLI.
6. Novas migrations, depois da transição, devem ter versão UTC única no formato gerado `YYYYMMDDHHMMSS_descricao.sql`. Migrations possivelmente aplicadas não são editadas, renomeadas ou removidas sem confirmação do proprietário.
7. O candidato local é um baseline único `20260908000000_preserved_legacy_baseline.sql`, gerado apenas em workdir temporário a partir dos 15 arquivos na ordem e hashes do manifesto. Ele não é escrito sobre o histórico legado nem fica disponível para push acidental.
8. `npm run migrations:supabase-cli-local` deve provar: falha exata da pasta legada, primeira aplicação do baseline, segunda execução sem migration pendente, uma única linha no ledger e catálogo idêntico ao runner lexical nas oito superfícies auditadas.
9. Ledger remoto vazio não equivale a schema remoto vazio. Enquanto existirem objetos sem histórico e sem backup confirmado, `applicationState` permanece `unknown` e nenhuma operação de link/push/repair é autorizada.
10. O projeto remoto observado deve ser preservado: contas Auth já existem e não há recuperação agendada. Um staging futuro deve ser criado como projeto separado, vazio e dedicado, após aprovação explícita do proprietário.

## Estratégia de transição proposta

O proprietário deve primeiro obter `supabase migration list` do projeto correto, com backup/recuperação confirmados, e reconciliar cada item com o manifesto:

- se nenhum arquivo legado tiver sido aplicado, promover em mudança revisada o baseline controlado já provado localmente, ou uma cadeia limpa equivalente, antes de qualquer push;
- se algum arquivo tiver sido aplicado ou o estado continuar incerto, manter o legado e o candidato temporário intactos e preparar um plano explícito de marcação/reconciliação de histórico;
- em ambos os casos, comparar tabelas, constraints, policies RLS, grants de tabela/coluna e funções com o replay legado antes de promover a nova cadeia.

Criação/marcação de baseline, `migration repair`, link, reset, push e aplicação remota exigem decisão do proprietário. Desconhecimento do histórico é um gate, não autorização para normalizar nomes.

## Alternativas consideradas

- Inspeção textual de SQL: insuficiente para provar ordem, locks, grants ou policies.
- PGlite: útil para lógica SQL local, mas não escolhido como prova principal de concorrência multi-conexão.
- Stack Supabase completa via Docker: não escolhida para este gate; seria necessária para Auth/API/Storage locais, mas não para validar o ledger contra PostgreSQL descartável via `--db-url`.

## Consequências

- O replay encontrou e tornou reproduzíveis duas falhas antes ocultas: baseline ausente e privilégio `INSERT` na coluna de segredo.
- O pacote `embedded-postgres` fica restrito a `devDependencies`, com versão exata, e não entra no runtime da aplicação.
- O resultado prova PostgreSQL local, preservação dos bytes legados, a falha real da pasta legada, aplicação/reexecução pelo ledger e equivalência do baseline candidato em colunas, constraints, RLS, policies, índices, grants, triggers e funções privadas.
- Não prova Supabase Auth/API/Storage, staging, produção, provider sandbox nem o histórico remoto. Até a transição ser aprovada, `migrations:supabase-gate` bloqueia deliberadamente; não existe procedimento seguro de push a partir da pasta atual.

## Fontes

- Supabase CLI/local development: https://supabase.com/docs/guides/local-development/cli-workflows
- Supabase CLI/migration up com `--db-url`: https://supabase.com/docs/reference/cli/supabase-migration-up
- Docker Desktop para Windows: https://docs.docker.com/desktop/setup/install/windows-install/
- PostgreSQL row security: https://www.postgresql.org/docs/current/ddl-rowsecurity.html
