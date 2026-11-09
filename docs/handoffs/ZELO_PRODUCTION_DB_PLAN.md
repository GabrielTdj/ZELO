# Zelo — lançamento e próximos passos

Atualizado em 12 de setembro de 2026.

**Publicado em https://zeloai.vercel.app. Banco de produção atualizado.**
Vercel: zelo.ia / <VERCEL_PROJECT_ID>. Supabase: <SUPABASE_PROD_PROJECT_REF>.
Decisão do proprietário: produção direta, sem staging.

| Ordem | O que executar | Estado |
|---|---|---|
| 1 | Backup e ensaio de restauração | Concluídos |
| 2 | Congelar código e validar build | Concluídos |
| 3 | Aplicar SQL compatível com PostgreSQL 17 | Concluído; 22 tabelas; registros anteriores preservados |
| 4 | Publicar somente zelo.ia | Concluído |
| 5 | Validar Auth/API/RLS reais — Envio 5 | Concluído: 34/34 checks e limpeza completa |
| 6 | Completar OAuth/callback — Envio 6 do roteiro | Próximo envio: gpt-5.6-sol / high |
| 7 | Concluir vínculo operacional e validar demais fluxos e integrações | Pendente por fluxo/integração |

O proprietário já entrou na Zelo. Sua conta foi observada como administrador sem empresa vinculada; esse vínculo operacional não foi inventado ou alterado. [Prova final do Envio 5](envio-5-production-2026-09-11/README.md). Continue pelo Envio 6 no roteiro, sem outra worktree ou repetição dos prompts de preparação.

## Evidência do lançamento

- Deployment <VERCEL_DEPLOYMENT_ID>, READY, production. Next 16.3.1/webpack, TypeScript e geração de 62 páginas passaram.
- Alias zeloai.vercel.app confirmado no deployment <VERCEL_PREVIEW_HOST>. Outro projeto zelo / zelo-five.vercel.app preservado.
- Pacote de 310 arquivos; 308 enviados, somente dois .gitignore omitidos. Sem .env*, backups, Git ou node_modules enviados.
- [Resultado do deploy](production-2026-09-10/deployment-result.json), [manifesto exato](production-2026-09-09/release-manifest.json).
- [SQL aplicado](production-2026-09-10/candidate.sql), SHA-256: 42929eda271a5bce54099d95db24b6f76d87346dbded2b59028794a29caf1724.
- [Transação remota](production-2026-09-10/production-sql-result.json): COMMIT, 22 tabelas, oito superfícies de catálogo equivalentes e registros anteriores preservados por digests dentro da transação.
- Nenhum reset, db push, repair, remoção de tabelas/colunas/registros ou marcação artificial do histórico.
- [Smoke HTTP](production-2026-09-10/production-http-smoke.json): home/login/privacidade/termos/healthz 200; APIs dashboard/admin e cron sem credencial 401; mock-db 404. Navegador abriu home/login.
- HTTP 200 de /dashboard é apenas a casca da página; não prova sessão autenticada.

## Correção da preparação anterior

O candidato de 09/09 extraía constraints NOT NULL nomeadas do PostgreSQL 18, incompatíveis com PostgreSQL 17. Ele **não foi aplicado remotamente**.
O candidato final foi gerado em PostgreSQL 17.11, mesma versão principal do Supabase 17.6. Dez grupos passaram, incluindo A/B, elevação de papel, segredo, canais e rollback.
Restore de public/private/auth do backup real, aplicação, repetição, preservação dos registros e oito superfícies também passaram no PG17.
[Prova do restore](production-2026-09-10/backup-restore-verification-pg17.json), [fixture](production-2026-09-10/local-verification.json).

## Backup e recuperação

Backups privados, fora do repositório/OneDrive:
<LOCAL_APPDATA>/ZeloBackups/before-production-20260909-182722.

Um novo pg_dump completo foi criado imediatamente antes da aplicação com TLS verify-full e arquivo verificado. [Metadados](production-2026-09-10/pre-apply-backup.json).
O ensaio de restore cobre public/private/auth; não todos os serviços gerenciados nem arquivos do Storage. Credenciais não foram gravadas nos scripts, documentos ou resultados.

Após COMMIT, preferir correção progressiva, preservando tabelas/colunas novas. O deployment anterior 23AxbK9e8t9Qu9DYcsLfJ12UeXvf pode depender das permissões removidas. Rollback de aplicação não desfaz SQL; não existe down.sql destrutivo aprovado.

A versão enviada contém mudanças locais ainda sem commit. Não fazer redeploy do Git antigo: ele não contém o pacote publicado. O manifesto identifica a versão exata.

## O que falta validar

- Auth/API/RLS A/B reais do Envio 5 concluídos com 34/34 checks. Permanecem OAuth/callback, vínculo operacional da conta do proprietário, browser E2E completo e demais fluxos autenticados.
- REAL_AI e REAL_WHATSAPP não aparecem nas variáveis cadastradas. Gemini existe; presença não prova validade nem ativa sozinha os caminhos protegidos por flag.
- EVOLUTION_WEBHOOK_SECRETS_JSON e MERCADOPAGO_WEBHOOK_SECRET não aparecem. EVOLUTION_WEBHOOK_SECRET antigo não substitui o mapa por instância.
- Meta/Instagram/Lead Ads, Calendar, pagamentos, envio, renderização e demais módulos exigem validação própria. Nenhuma mensagem, pagamento ou reserva foi disparada como teste.
- CRON_SECRET existe. Quatro schedules no deployment: DLQ 12:00 UTC diário; followup 09:00 diário; winback 10:00 diário; report segunda 09:00. Não disparados manualmente; presença não prova execução/entrega.
- Texto público ainda usa linguagem técnica de governança e recorte de atendimento. Revisar para representar a plataforma ampla, sem inventar disponibilidade ou resultados.

**Estado:** hosting e schema observados em produção; validação funcional completa e operação comercial pendentes.
