# Preparação de produção — 2026-09-09
- Pedido: lançamento sem staging; destino escolhido zelo.ia / zeloai.vercel.app. Uma worktree.
- Consulta de catálogo remoto e configuração Vercel; sem dados de negócio/segredos/escrita remota.
- Artefatos: ZELO_PRODUCTION_DB_PLAN.md e production-2026-09-09.
- Gerador local: conversão de roles para text[] corrigiu a primeira falha. Adicionados negativos de rollback/canais/segredo e igualdade completa do catálogo.
- Comando final: node scripts/run-isolated-node.cjs docs/handoffs/production-2026-09-09/prepare-local.mjs — exit 0; dez grupos de verificações e nove superfícies de catálogo. Resultado com hash em local-verification.json.
- Senha redefinida pelo proprietário na UI. Não lida/registrada pelo agente.
- Código src/, migrations históricas e gate preservados. Sem instalação de dependências, SQL remoto de escrita, deploy ou efeito de provedor.
- Pendências: backup/restore, credenciais/configuração, pacote/build, aplicação e smoke em produção. Sem down.sql seguro; recuperação pós-COMMIT depende de backup.

- Backup real e restauração local de public/private/auth concluídos. Candidato aplicado/repetido, registros preservados e oito superfícies de catálogo equivalentes. Prova: backup-restore-verification.json. Binários portáteis PostgreSQL 17.11 fora do repositório; pg_dumpall falhou, roles exportados como metadados via psql. Sem valores do backup nos resultados.
- Pacote único para deploy copiado para AppData/Local/ZeloReleases/release-20260909, sem .env*, Git, builds e dependências. Manifesto de hashes em release-manifest.json. Nenhuma nova worktree.
