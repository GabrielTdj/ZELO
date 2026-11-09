# Publicação direta — 2026-09-10

Proprietário autorizou SQL e deploy, sem staging, e delegou a escolha do destino. zelo.ia / zeloai.vercel.app mantido; sem push, commit ou nova worktree.

- Vercel CLI 59.15.0 autenticada; 12 nomes de env vistos, sem valores revelados.
- Dry-run: 308 arquivos; manifesto de 310, dois .gitignore omitidos. Deriva do fonte em next-env.d.ts era caminho gerado de teste; pacote íntegro, tipos regenerados pelo build.
- Build --prod --skip-domain: <VERCEL_DEPLOYMENT_ID> READY; TypeScript passou, 62 páginas.
- Detectado candidato PG18 incompatível com PG17 antes do SQL remoto. Candidato antigo nunca aplicado.
- Arquivos share extraídos do pacote oficial PG17.11 já baixado. Wrapper local restrito a loopback; evento pg_ctl corrigido de close para exit porque pipes do servidor filho mantinham a espera. Primeira tentativa encerrada; guard preservado.
- prepare-local PG17 exit 0: dez grupos/nove superfícies. verify-backup-local PG17 exit 0: restore public/private/auth, repetição, preservação e oito superfícies.
- Conferência remota: diferença inicial apenas de pretty-print do trigger (public.clients/clients). Consulta equivalente confirmou ausência de drift em sete superfícies e hashes de funções.
- Novo backup privado, TLS verify-full, pg_dump e pg_restore --list.
- SQL em transação com locks/timeouts, catálogo e digests verificados antes de COMMIT: 22 tabelas, oito superfícies, registros preservados. Histórico/ledger mantidos.
- Vercel promote concluído. Alias CLI confirma zeloai.vercel.app na nova versão; outro projeto preservado.
- Curl protegido exigiu IDs corretos do projeto; CLI gerou token normal de bypass, sem expor valor ou desativar proteção. Flags --cwd/--non-interactive foram encaminhadas ao curl; usar cwd do processo resolveu.
- Smoke público: production-http-smoke.json. Healthz não prova dependências. Home/login vistos; login autenticado solicitado ao proprietário.
- Não habilitadas REAL_* nem disparados pagamentos/reservas/mensagens. Quatro schedules no deployment, CRON_SECRET preexistente.
- Documentos atualizados. src/, configuração do produto e migrations históricas preservados.
- Rollback pós-COMMIT: preferir roll-forward; restore exige plano revisado. Aplicação anterior pode depender de permissões removidas. Manifesto preserva pacote atual sem commit.
