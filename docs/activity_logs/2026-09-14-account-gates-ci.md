# Continuação dos gates de contas e CI — 2026-09-13/14

> Atualização posterior em 14/09 à tarde: a janela Meta transcorreu e a mesma criação autorizada confirmou o portfólio `Zelo AI`. Verificação empresarial adiada. O proprietário confirmou especificamente o aceite dos Termos da Plataforma/Políticas do Desenvolvedor para `Zelo AI Sandbox`; clicar Criar aplicativo exigiu senha novamente, ficando pendente reautenticação manual. Não há app/token confirmado nem mensagem enviada. Os parágrafos de rejeição abaixo documentam a primeira tentativa. Mudanças posteriores de OAuth/harness local têm [log separado](2026-09-14-oauth-local.md).

## Escopo autorizado

Atualização noturna de 14/09 (Brasília): confirmação oficial da conta Meta restaurou acesso; após espera e reautenticação pelo proprietário, painel confirmou **Zelo AI Sandbox**, id `938820199291383`, não publicado, no portfólio aprovado. Sem segredo lido. Visão geral WhatsApp exige novo aceite dos Termos WhatsApp Business/Hospedagem Cloud API para criar telefone de teste. Confirmação específica solicitada; botão Continuar não acionado. App criado não equivale a integração ou sandbox comprovado. Nenhum número real, mensagem ou publicação.

Continuação noturna: proprietário confirmou **“aceito”** aos termos WhatsApp/Cloud API; Continuar foi acionado e Etapa 1 confirmou número de teste concluído. Em resposta à pergunta específica de token temporário + único GET de vínculo WABA/telefone, confirmou prosseguir autonomamente. Token foi gerado; leitura do estado ocultou valores longos antes da saída e nenhum segredo foi registrado/copied para arquivo pelo agente. Preparado `.env.sandbox.local` ignorado, com IDs/Graph v25.0 vistos no painel e campo token vazio, para transferência direta pelo proprietário. Probe ainda pendente. Notifier da Zelo permanece Evolution; não confundir a preparação da Meta com migração implementada ou entrega comprovada.

Navegação autenticada read-only nas contas indicadas, CI isolado em branch dedicada e preparação de sandbox. Aceite do cadastro Meta e tentativa de criar portfólio foram confirmados pelo proprietário no momento correspondente. Sem merge, deploy, SQL remoto, alteração de OAuth, criação de empresa na Zelo, mensagens ou cobranças.

## Mudanças e resultados

- Preparado snapshot com índice Git temporário, preservando `HEAD/main` em `01c80fb82b6ee3e0cf6cd1237b3ed419aa9ac7c6`, índice vazio e mudanças preexistentes. Push da branch `codex/ci-sandbox-validation-20260913`, com autodeploy explicitamente desativado no `vercel.json` para esse nome. Não foi criada PR.
- Primeiro commit `5191ec93cb363e0ed9a91a211da47cea6975854a`: run [34785645259](https://github.com/GabrielTdj/ZELO/actions/runs/34785645259) aprovado, 16m51s. Core 15/15 checks e 300 testes; E2E 123 testes; ambos com 0 failed/skipped/flaky. Build isolado e upload aprovados. JSON lidos no ZIP cujo SHA-256 coincide com o publicado pelo GitHub (`ee4bc7540c957a49569e57a58ce7cc7ab08c022bb57ac8d50738e7a2c35ba5e0`).
- Aviso real do primeiro CI: actions antigas Node 20 forçadas a Node 24. Fixadas actions atuais por SHA após inspeção oficial de releases e `action.yml`: [checkout v7.0.1](https://github.com/actions/checkout/releases/tag/v7.0.1), [setup-node v7.0.0](https://github.com/actions/setup-node/releases/tag/v7.0.0), [upload-artifact v7.0.1](https://github.com/actions/upload-artifact/releases/tag/v7.0.1). Ausência de artefatos agora falha explicitamente.
- Segundo commit `8d521cb7233270e80b7faf4d7bbf080c67e344d8`: somente workflow, saída do inventário e observação datada no manifesto. Run [34809963936](https://github.com/GabrielTdj/ZELO/actions/runs/34809963936) **Success** em 14m17s, concluído às 02:46 Brasília em 14/09, sem anotação de depreciação. JSON confirmam core 15/15 e 300 testes (`1789364118382-2878.json`), E2E 123 (`1789364696584-3963.json`), ambos com 0 failed/skipped/flaky. Build Next 16.3.1/webpack gerou 62/62 páginas e PASS de isolamento; upload passou. Artefato id `10334118794`, SHA-256 local conferido `05df22f0f0bbbfab25976091cf68a010b51d7f8cfcb96ab46b36cbf254182467`. Documentação final desta rodada permaneceu local após esse commit.
- Manifesto preserva hashes dos 15 SQL e `applicationState: unknown`. Nova observação registra 22 tabelas/RLS e ledger vazio, distinguindo o painel atual do snapshot de 08/09. O inventário mostra ambas as datas, sem promover o gate.
- Navegação real reproduziu login por senha funcional, admin sem tenant, CTA de onboarding circular e CRUD admin bloqueado. Supabase exibe Google/Azure/Apple desabilitados, Site URL localhost e redirects vazios. Nada foi salvo. Vercel exibe quatro crons; nenhum disparado.
- Meta rejeitou criação autorizada do portfólio por conta Facebook muito nova e indicou aguardar uma hora. Não há confirmação de portfólio/app criado. Mercado Pago/Asaas continuam sem sessão. Não houve leitura de tokens, criação de credenciais ou probe autenticado de sandbox.

## Verificações locais desta continuação

- Parse YAML e asserções: `contents: read`, checkout sem persistir credenciais, um único E2E completo, build isolado, actions com SHA de 40 caracteres, upload `always()` e ausência de artefatos como erro, branch permitida e autodeploy desativado — passaram.
- `inspectMigrationInventory()` + asserções: manifesto íntegro, observação atual com 22 tabelas, estado aplicado `unknown`, `applicationStateConfirmed=false`, `supabaseGatePasses=false` — passaram.
- `npm run migrations:inventory` passou. `migrations:supabase-gate` rejeitou a promoção como esperado, por histórico desconhecido/nomes legados/colisão de versões. Nenhum SQL foi aplicado por esses comandos.
- `git diff --check` passou; Git emitiu avisos de normalização LF/CRLF, sem erro de whitespace. Índice e main conferidos após o push, sem alteração.
- `npm run harness:quick` passou 9/9, incluindo lint, TypeScript e auditoria estática de governança; relatório `artifacts/harness/runs/1789364638135-32672.json`. Não executa E2E completo nem integração de provider.
- Negativo direto `node scripts/migration-inventory.mjs` confirmou exit code 2 esperado; a observação read-only não libera promoção. A lista Vercel foi conferida novamente em 14/09, mantendo o deployment de 10/09 como mais recente, sem deployment da branch CI observado.

## Limites e rollback

Testes em CI mantêm os níveis `unidade`, `segurança-local`, `integração-local`, `contrato-cli`, `contrato-fixture`, `E2E-local` e build isolado; não são integração de providers. Painéis/fluxo publicado são evidência observacional delimitada, não auditoria completa de produção. A revisão de UX encontrou problemas que o detector mecânico não sinalizou; não foi alegada conformidade WCAG nem prova remota nos dois breakpoints.

Pendências operacionais e evidência detalhada: [handoff da rodada](../handoffs/2026-09-13-account-readonly-validation.md). Não há rollback de banco/hosting porque não foram modificados. A branch não deve ser mesclada/deployada por estar verde; qualquer exclusão de branch ou descarte de patches exige revisão e autorização. A tentativa Meta não deve ser repetida antes da janela indicada nem contornada por outra identidade.
