# Activity log — gates locais de migration e provider

- Data: 2026-09-20
- Escopo: somente `<WORKSPACE_ROOT>`, branch `main`; sem alteração de código de produto, migration ou configuração privada.

## Comandos

- `npm.cmd run migrations:inventory`
- `npm.cmd run migrations:supabase-gate`
- `npm.cmd run preflight:sandbox -- --provider=evolution`
- `supabase migration list --project-ref <projeto> --output json` (bloqueado antes da consulta: CLI sem token)
- leitura no painel Supabase: Database Migrations, Table Editor, Policies e Backups

## Resultado observado

- Inventário: PASS de manifesto e snapshot; 16 arquivos preservados; baseline controlado configurado; estado de aplicação `unknown`.
- Gate Supabase: BLOCKED deliberadamente por quatro nomes sem versão numérica, oito arquivos com versão `20260820`, nomes fora da convenção timestamp e histórico remoto não confirmado.
- Preflight Evolution: BLOCKED antes da rede. O ativo dedicado ainda não tem atestação, URL/host esperado, chave e nome de instância válidos.
- Reconciliação read-only do painel: a tela Database Migrations mostra “Run your first migration”; o Table Editor lista 22 tabelas públicas; Policies indica RLS habilitado nas 22, duas tabelas com Data API desabilitada e uma sem policy visível. Os nomes coincidem com o catálogo histórico local. Backups informa que o plano Free não inclui backups.
- O CLI local identificou o projeto no painel, mas não tinha token; nenhum login/token foi automatizado. A leitura do painel não reconcilia individualmente os arquivos nem muda `applicationState: unknown`.

## Limites

- Nenhum arquivo privado de ambiente foi aberto ou impresso pelo agente; nenhum valor secreto foi registrado.
- Não houve SQL remoto, `link`, `repair`, `push`, reset, deploy, mensagem, webhook ou probe de provider.
- A consulta do painel foi somente leitura; não houve clique em SQL Editor, aplicação, repair, migration ou configuração.
- Evidência máxima: `estático + segurança-local + contrato-fixture`. O gate não prova Supabase gerenciado, provider sandbox, staging ou produção.

## Próximo passo mínimo

Obter, por canal autorizado, a reconciliação read-only do catálogo/histórico Supabase com backup confirmado e, separadamente, configurar o ativo Evolution dedicado para um dry-run sem efeitos.
