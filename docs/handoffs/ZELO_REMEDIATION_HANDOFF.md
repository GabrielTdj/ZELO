# Handoff de Remediação 360° — Zelo.AI

> Data da consolidação: 2026-08-19; atualização em 2026-09-20.
>
> Status atual: CI do commit `7df9fc9` aprovado em Linux/Node 24: core 15/15 checks e 398 testes, E2E 153/153 em 25 specs, build isolado 67/67 páginas. Artefato conferido em 2026-09-17. Relatos anteriores de CI ativo/pendente são históricos, não estado atual. Pendências: credenciais/ativos sandbox válidos e integração real, reconciliação Supabase, OAuth/Auth gerenciado, scheduler/redelivery e publicação/fluxo real. Não declarar conclusão global nem produção pronta.
>
> Escopo: os blocos datados delimitam cada execução. A continuação usa sessões autorizadas para leitura e CI em branch sem autodeploy. Portfólio/app Meta não publicado e telefone de teste foram criados após aceites específicos; token temporário gerado após confirmação, sem exibir/copiar seu valor. Nenhum novo deploy, SQL remoto, número real, mensagem ou cobrança.
> Backlinks: [[AGENTS]] · [[PROJECT_STATUS]] · [[MASTER_PROMPTS_SUITE]] · [[2026-08-19-governance-rules-audit-handoff]]

## Gate local de migrations e provider — 2026-09-20

- O inventário local passou: manifesto e snapshot íntegros, 16 arquivos preservados e baseline controlado configurado. O estado de aplicação registrado continua `unknown`.
- O gate Supabase continuou **BLOCKED** por quatro nomes sem versão numérica, oito arquivos compartilhando `20260820` e histórico aplicado não confirmado. Não houve operação remota, normalização do legado ou alteração de migration.
- O preflight Evolution bloqueou antes da rede porque o ativo dedicado não está configurado com atestação, URL/host esperado, chave e nome de instância válido. Nenhum segredo foi exibido e nenhuma probe read-only foi executada.
- A leitura autorizada do painel do projeto mostrou “Run your first migration”, 22 tabelas públicas e RLS habilitado nas 22; o catálogo coincide com o catálogo histórico local. Duas tabelas estão com Data API desabilitada, uma não tem policy visível e o plano Free informa que não inclui backups.
- O CLI não possuía token e não foi feito login automatizado. Portanto, esta é observação de dashboard/catalogo, não reconciliação individual de migrations; `applicationState` continua `unknown`.
- Nível alcançado: `estático + segurança-local + contrato-fixture`. Para avançar, o proprietário precisa fornecer reconciliação read-only autorizada do catálogo/histórico com backup confirmado e configurar o ativo Evolution por mecanismo seguro; isso não autoriza push, staging ou produção.
- A consulta read-only do CLI não encontrou sessão/projeto visível; o estado remoto atual permanece `unknown`. O `harness:database` passou **2/2** em PostgreSQL descartável, mas não substitui catálogo remoto nem backup. Nenhum `link`, `repair`, `reset`, `push`, `db push`, SQL remoto ou deploy foi executado.
- Próximo passo mínimo: sessão somente leitura no projeto Supabase correto e backup/export verificável; em paralelo, ativo Evolution dedicado configurado fora do chat para novo dry-run. Não compartilhar credenciais, tokens ou cookies.

## Candidato local conservador — 2026-09-17 (snapshot anterior à revalidação de 19/09)

- Base: `main` em `01c80fb`, quatro commits atrás de `7df9fc9`, com o worktree pré-existente preservado. Nenhum merge, commit, push, deploy, SQL remoto ou efeito externo foi executado.
- Piloto fechado local: entrada/login/checkout, dashboard/onboarding/primeira empresa, recuperação/exclusão da própria conta e WhatsApp simulado, sempre com fixtures/mocks explicitamente marcados. Segurança/operação local inclui tenant/RLS, autenticação por objeto, webhooks idempotentes, DLQ/cron, runners isolados e evidência redigida.
- Fora do candidato: Supabase/Auth remoto, migrations remotas, OAuth publicado, provedores/sandbox real, scheduler/redelivery, pagamentos/mensagens/reservas, staging, publicação, conformidade jurídica e validação comercial. Integrações de Ads, analytics, campanhas, fiscal e calendário não estão aprovadas para o piloto.
- Evidência daquele snapshot: core 15/15 e 398 testes (`artifacts/harness/runs/1789692922266-37936.json`), build 67/67 (`artifacts/build/1789692942605-24708-0d2dee17/summary.json`), auditoria visual aprovada (`artifacts/visual-audit/2026-09-18T00-47-39-694Z-42828`) e WhatsApp focal 19/19. A revalidação de 19/09, registrada na Ação 5, substitui o bloqueio histórico do agregado.
- A alteração no harness visual apenas elimina a espera tardia por `load` após DOM/fontes e não muda semântica de produto. Rollback limitado ao trecho desse arquivo. Ver `PROJECT_STATUS.md` e o activity log de 17/09 para limites, lint focal e comandos.

## Ação 3 — Auth/OAuth/recuperação — 2026-09-18

- `checkAuthSession` confirma a identidade via `getUser()` antes do perfil; identidade/perfil precisam coincidir; ausência ou papel inválido falha fechado; logout limpa somente a sessão local. O cliente real explicita persistência e renovação; expiração adicional existe apenas no mock de teste.
- `/auth/callback` é o único retorno OAuth/cadastro e `/auth/reset-password` é o único retorno de recuperação. Redirects aceitam loopback local ou a origem HTTPS exata de `NEXT_PUBLIC_APP_URL`; não há `next`/tenant/identidade no pedido de recuperação. OAuth verifica PKCE, troca única, identidade e perfil já existente; não cria perfil/tenant/consentimento. O destino admin depende do papel verificado.
- Evidência local: unidade focal **56/56**, SDK PKCE/recuperação **9/9**, TypeScript aprovado, lint focal **0 erros**; negativos E2E de auth/tenant/403/404/replay/expiração e estados simulados executados. `docs/activity_logs/2026-09-18-auth-action-3.md` contém comandos, resultados e limites.
- Na data da Ação 3, o E2E agregado não foi promovido: Next dev/webpack esgotou memória em lotes longos; OAuth isolado passou, recuperação terminou **7/8** por cold-start/child Windows e alguns cenários de dashboard ficaram sem execução após a queda do servidor. Auth gerenciado (redirect/state/nonce, providers, SMTP, expiração/revogação/refresh, multiaba e RLS remoto) continua pendente. Nenhuma conta/credencial/e-mail/configuração externa foi alterada; o nível então registrado era `E2E-local parcial`, sem staging/produção.
- A limitação acima é histórica da primeira execução da Ação 3. A Ação 5 revalidou o checkout em 2026-09-19: recuperação **8/8**, suíte E2E **155/155** e core/build aprovados, sem failed/skipped/flaky; Auth gerenciado continua separado como lacuna externa.

## Ação 4 — sandbox do MVP — 2026-09-18

- O release candidate conservador mantém WhatsApp apenas como fluxo simulado e deixa pagamentos, Ads/Meta Lead Ads, calendário e IA real fora do piloto. O fluxo de atendimento implementado usa Evolution API; por isso, o menor conjunto necessário é somente `evolution`. Asaas, Mercado Pago e Meta não são necessários para este candidato; Google Calendar está fora do piloto; Gemini não possui sandbox isolado aceito pelo contrato.
- A documentação oficial atual confirma o modelo self-hosted da Evolution: host HTTPS, chave de API e instância dedicada; a leitura permitida pelo runner é `GET /instance/connectionState/{instance}`.
- `npm.cmd run preflight:sandbox -- --provider=evolution` foi executado e falhou fechado antes de rede: atestação, URL/host, chave e nome de instância dedicados estão ausentes ou são placeholders. `.env.sandbox.local` existe/está ignorado; o runner leu o arquivo apenas para validar o gate, sem expor seus valores.
- Não houve conta/chave/QR/webhook/mensagem, login, alteração remota ou probe read-only. Nível máximo: `estático + contrato-fixture + segurança-local`; `provider-sandbox-readonly` bloqueado. Registro detalhado: `docs/activity_logs/2026-09-18-provider-sandbox-action-4.md`.

## Ação 5 — revalidação E2E local — 2026-09-19

- O primeiro cenário desktop de recuperação clicava antes de o login estar hidratado. A requisição da rota ocorria, mas o teste não aguardava a navegação principal e permanecia em `/login`. A correção aguarda `login-email` habilitado e sincroniza o clique com `waitForURL`/`domcontentloaded`; diagnóstico temporário foi removido.
- Foco de recuperação: **8/8**. E2E completo: **155/155 em 25 specs**, 0 failed/skipped/flaky, incluindo WhatsApp; os sintomas históricos `3221226505` e `EPERM` não reapareceram. Relatórios: `artifacts/harness/runs/1789842995002-21180.json` e `artifacts/e2e/1789841223414-19912-f84bc635/summary.json`.
- Core posterior: **15/15 checks, 404 testes**, `artifacts/harness/runs/1789843384384-19136.json`; build isolado: **67/67 páginas**, `artifacts/build/1789843419849-8804-dd2e76ef/summary.json`; lint focal do teste passou.
- Nível máximo: `E2E-local + build-local`. Auth gerenciado, OAuth publicado, providers, scheduler/redelivery, staging, produção, jurídico e comercial continuam pendentes. Nenhum segredo ou efeito externo foi usado.

## Continuação de 2026-09-17 — regressão local e preparação do CI

- Follow-up `7df9fc9`: [CI 35246665917](https://github.com/GabrielTdj/ZELO/actions/runs/35246665917) **aprovado**, 13m27s. Core **15/15 checks e 398 testes**, E2E **153/153 em 25 specs**, sem failed/skipped/flaky. Build isolado Next 16.3.1/webpack aprovado, 67/67 páginas, log do job conferido. ZIP SHA256 `188e2b3c90f6c5ff6d0322cd13681d53f2ee347b00c4a64ea4bd0d13518d80a1`, extraído em `artifacts/github-ci-35246665917`. Evidência local/fixture executada em Linux/Node 24, não Node 20, sandbox real ou produção. Lint global tem 94 warnings dentro do limite vigente. Item CI encerrado para esse commit; nenhum novo push necessário para este registro.
- Snapshot `12e12d9` enviado à branch autorizada sem autodeploy; [CI 35185229139](https://github.com/GabrielTdj/ZELO/actions/runs/35185229139) terminou **reprovado**: core 15/15 e 398 testes passaram, E2E 142 passaram/9 falharam em auth, build não executado. Artefato baixado e hash conferido. Main/HEAD e índice real preservados; sem merge/deploy. Este registro é posterior ao snapshot.
- Hidratação do login reproduzida com JS retido em desktop/mobile: 2 negativos falharam antes do fix por controles prematuramente habilitados. Componente corrigido, lint/TypeScript aprovados, teste focal terminal **22/22**, sem failed/skipped/flaky/retry (`artifacts/e2e/1789662141134-9780-fcbfb3ea`). Falta nova prova remota. Detalhes e fontes no activity log de 17/09.
- Preflight local sandbox reexecutado sem rede: Meta sem token; Mercado Pago/Asaas/Evolution/Calendar sem configuração dedicada completa; Gemini bloqueado pelo contrato sem sandbox isolado. Recursos Meta existentes não equivalem a probe aprovado. Valores privados não exibidos.
- Rodada global terminal, não mais em execução: `artifacts/harness/runs/1789589029253-9428.json`, status `failed`, 132 testes aprovados e último spec sem testes executados. `25-whatsapp.log` registra `EPERM` no cleanup; o runner anterior podia ocultar o resultado original do subprocesso. Não atribuir a causa anterior de startup sem evidência.
- Runner agora registra status/sinal/erro antes da limpeza e mantém reprovação quando a limpeza persiste em falhar. Retry limitado somente do filesystem, conforme Node 24; sem retry de teste. Oito testes de unidade/negativos, lint estrito e TypeScript passaram. WhatsApp posterior **19/19** sem skipped/flaky/retry: `artifacts/e2e/1789621996244-23280-a4c54fb2/summary.json`. São execuções compostas, não um agregado global verde.
- Última migration local de primeira empresa teve apenas linha vazia final removida; hash atualizado no manifesto. Replay/RLS/concorrência e CLI aprovados em `artifacts/harness/runs/1789588098365-10980.json`. Nada aplicado remotamente.
- Próximo passo externo: provisionar credenciais/ativos exclusivamente sandbox e reconciliar o histórico Supabase antes de qualquer aplicação remota. Depois validar provedores, Auth/OAuth, scheduler/redelivery e versão publicada sob seus gates específicos. `.env.sandbox.local` existe, mas o preflight não comprova configuração completa. Não repetir CI aprovado para contornar estes bloqueios. Registro: `docs/activity_logs/2026-09-17-regression-ci.md`.

## Continuação de 2026-09-16 — recuperação de senha validada localmente

- PKCE separado da sessão do painel, evento público vinculado à identidade/credencial retornada, verificação Auth antes de update, estados incertos sem retry, fixture de senha sintética e navegação pelo login. ADR 0009 define contrato/rollback; nenhum e-mail real.
- Rodada comportamental final: **59 unidades/contrato/OAuth/sessão e 28 E2E, sem failed/skipped/flaky/retry nos testes**, TypeScript aprovado (`1789587082373-40236-5233c023`). O runner agregado reprovou só no lint de testes ignorados; corrigido `--no-ignore` para caminhos explícitos e lint estrito aprovado separadamente (`1789587412567-11796-5718fc4e`). Sem reclassificação de rodadas anteriores. Falhas, causas e artefatos íntegros no [activity log](../activity_logs/2026-09-16-password-recovery.md).
- Build isolado pós-gate passou (67 páginas). Core: 14/15 checks, 392 testes aprovados, agregado reprovado na auditoria visual por rede suspensa/timeout, com suspensão por bateria registrada no Windows. Auditoria visual posterior **30/30 aprovada**, relatório `artifacts/harness/runs/1789587624591-39876.json`, sem reclassificar o anterior. E2E global iniciado em `artifacts/e2e/1789587644076-20984-fec1ca55`, ainda em execução; CI atual pendente. Capturas desktop/mobile finais inspecionadas; mocks não comprovam Auth/e-mail gerenciados e gates externos permanecem.

## Continuação de 2026-09-16 — exclusão da própria conta

- Implementados handler verificável, adapter SDK real tipado, fixture explicitamente isolada e `/account` acessível mesmo sem empresa. Apenas ator autenticado; query/body não selecionam outro usuário/tenant; confirmação obrigatória. Nenhuma alteração antecipada de perfil ou IP fictício.
- Preflight impede efeito quando configuração/schema/privilégio estão indisponíveis. Uma tentativa Auth, seguida de observação: só ausência confirmada do Auth, perfil e recibo produz `deleted`; falha, estado incerto, parcial e simulação são explícitos e não têm `success:true`.
- Rodada final `artifacts/harness-commands/1789538155183-33116-a47217c8/summary.json`: **24 unidades/contrato/sessão e 6 E2E**, sem failed/skipped/flaky/retry, TypeScript e lint focal aprovados. Desktop 1280×900/mobile 375×812 inspecionados, revisão visual independente `ship`. Duas rodadas E2E anteriores reprovadas permanecem registradas no log, sem reclassificação.
- Banco descartável passou cascata perfil/recibo, preservação da empresa e outro ator, repetição sem efeito, RLS para identidade excluída e comparação do catálogo de 16 SQL/10 superfícies. É integração/segurança local, não execução de `deleteUser` no Auth gerenciado.
- Dados empresariais, provedores/assinaturas e histórico de auditoria são retidos por este escopo. Limpeza parcial/resposta perdida pode exigir revisão operacional; não há recibo persistente de exclusão neste incremento. Validação real sandbox e retenção ampla permanecem pendentes. Nenhuma conta real, serviço externo, SQL remoto, push ou deploy foi alterado.
- Próximo trabalho local: recuperação de senha; depois regressão global/build e CI do conjunto. Gates externos seguem os itens de reconciliação e integração existentes. Contrato/rollback: [ADR 0008](../adr/0008-own-account-deletion.md). Evidência e falhas: [activity log](../activity_logs/2026-09-16-own-account-deletion.md).

## Continuação de 2026-09-15 — progresso e contradições verificadas (histórico)

- Primeira empresa administrativa: API/RPC, aceite e recibo idempotente atômicos, RLS por ator, tier `pending` sem cobrança/ativação, formulário e fim do ciclo do CTA. PostgreSQL descartável e 25 testes API/sessão passaram. Código/migration não aplicados na Zelo publicada.
- E2E inicial 3/1; após extensão, 8/2; confirmação intermediária 9/1. As falhas anteriores permanecem reprovadas, com causas/lacunas no log. Corrigido ciclo do Copilot, testes do wizard usam interação nativa e teste API não depende de navegação. **Final focal 10/10, TypeScript e CLI descartável aprovados**; artefatos imutáveis referenciados no activity log. Confirmação visual desktop/mobile e erro/retomada concluída.
- Onboarding agora informa configuração salva, não IA treinada/canais ativados, e não preenche FAQs fictícias.
- A fase LGPD não está globalmente concluída: `DELETE /api/user/delete` engole falhas de exclusão e devolve sucesso. Recibo novo tem cleanup por FK comprovado; falta corrigir a rota completa.
- Build anterior passou em 15/09; agregado anterior terminou 133/0, mas houve timeout do controlador. Ambos não substituem regressão supervisionada/build/CI do novo diff.
- Registro detalhado e próximos testes: [activity log](../activity_logs/2026-09-15-first-company.md), [ADR 0007](../adr/0007-first-company-provisioning.md). Sem efeito externo nesta continuação; gates remotos preservados.

## 0. Progresso da execução local (histórico; correções atuais acima)

> Início: 2026-08-19
> Limite das fases locais históricas: sem deploy, produção, SQL remoto, contas de provedores ou efeitos externos. A continuação autorizada de 13/14-09 está separada no bloco seguinte.

| Fase | Estado | Evidência máxima | Pendência principal |
|---|---|---|---|
| 0 — Governança | concluída localmente | estático + fixtures negativas do auditor | Revisão humana dos artefatos continua possível. |
| 1 — Fail-closed/tenant | concluída localmente | segurança-local + RLS A/B em PostgreSQL descartável | Stack Supabase local completa não executada; a evidência externa histórica não foi revalidada nesta revisão. |
| 2 — Pagamentos/RLS | concluída no banco descartável | contrato-fixture + integração/segurança local + concorrência PostgreSQL | Sandbox Mercado Pago permanece sem credencial/ativo de teste explicitamente fornecido. |
| 3 — Operação/DLQ | concluída localmente com gate externo | unidade + integração-local; configuração Vercel observada em 13/14-09 | Reminders ausente; execução e entrega dos quatro schedules não comprovadas. |
| 4 — IA/memória/LGPD | concluída no limite local aprovado | unidade adversarial + RLS/constraints em PostgreSQL descartável | Retenção jurídica, fluxo LGPD parcial completo e provedores sandbox não verificados. |
| 5 — Schema/harness/CI | replay/baseline local e duas execuções CI GitHub aprovados | estático + unidade + segurança-local + integração-local + contrato-cli + E2E-local reproduzidos em CI | Histórico remoto apenas parcialmente observado; promoção permanece bloqueada. |
| 6 — Produto/UX/claims | OAuth/cadastro corrigidos localmente; fluxo real parcial bloqueado | unidade + SDK/contrato-fixture + E2E-local/visual; navegação real observacional anterior | Provisioning da primeira empresa, consentimento persistido e OAuth real pendentes; claims/jurídico/comercial não validados. |
| 7 — Consolidação | registros atualizados; regressão atual e gates externos incompletos | suíte local/CI histórica, DB descartável e contratos-fixture; sem staging | Meta: app não publicado/telefone de teste criados, token gerado; falta transferência segura ao arquivo local e probe GET. Agregado E2E anterior reprovado, reexecução em andamento. |

### Continuação local de 2026-09-14 — OAuth/cadastro e harness

- A arquitetura anterior misturava sessão browser/fluxo implícito com callback servidor sem verifier. Implementada [ADR 0006](../adr/0006-browser-pkce-and-explicit-enrollment.md): PKCE explícito, troca no mesmo browser, verificação de usuário/perfil e destino tenant-scoped, sem criação automática de perfil/aceite. Cadastro por e-mail usa callback explícito e não grava hostname como IP; UI não promete criar empresa. Login por senha sem perfil falha fechado.
- Provedores sociais exigem `NEXT_PUBLIC_AUTH_SOCIAL_PROVIDERS`; ausente/inválido esconde todos. Nenhuma flag/configuração real foi alterada. O mock rejeita código não emitido/replay e só cria sessão após troca válida, não ao clicar no provedor.
- **45/45 testes focais** e **20/20 E2E de auth** passaram sem retry. Quatro capturas de erro/login em 1280×900 e 375×812 foram inspecionadas, com foco/teclado e sem overflow horizontal. SDK com transporte sintético continua `contrato-fixture`; não é OAuth real. Relatório completo das falhas iniciais e validações: [activity log](../activity_logs/2026-09-14-oauth-local.md).
- Falha de startup revelou acoplamento com `next-env.d.ts` no checkout/OneDrive. E2E e auditor visual agora iniciam Next em snapshot temporário com allowlist, sem `.env*`, `.git`, `.vercel`, scratch ou arquivos gerados do checkout. Testes negativos verificam exclusão de arquivos e cleanup sem apagar origem/dependências. A regressão agregada/build do novo diff tem registro separado no activity log; os CI remotos anteriores não incluem essas mudanças.
- **Regressão:** core local passou 15/15 checks e 332 testes antes dos últimos ajustes. E2E completo posterior reprovou **132 passed / 1 failed**; o harness truncava o detalhe e reutilizava artefatos entre specs. Corrigida retenção integral redigida/imutável, negativos passaram; nova execução completa em andamento. Auth após ajuste visual passou novamente **20/20**, com capturas de cadastro inspecionadas. Build final pendente; não declarar agregado atual aprovado.
- **Meta:** portfólio `Zelo AI` e app `Zelo AI Sandbox` (id `938820199291383`) criados com aprovação específica, app **não publicado**. Confirmação oficial da conta restaurou acesso; proprietário concluiu reautenticação. Após novo aceite específico dos Termos WhatsApp Business/Hospedagem Cloud API, a etapa de número de teste mostrou **Concluído**. Geração de token temporário também foi confirmada; valor não exibido/copied em evidência. `.env.sandbox.local`, ignorado pelo Git, foi preparado com IDs/versão vistos na UI e token vazio para preenchimento direto pelo proprietário. Probe GET ainda não executado; envio da aplicação continua Evolution, sem migração automática para Cloud API. Sem número real, mensagem, publicação ou verificação empresarial.

Pendências deste incremento: provisioning administrativo transacional da primeira empresa, aceite persistido, reset de senha, configuração/ensaio de OAuth em sandbox/staging, falhas prolongadas de rede/multiaba e regressão remota do novo diff. Não publicar nem habilitar providers por inferir que os testes locais resolvem esses gates.

### Continuação de 2026-09-13/14 — contas, CI remoto e fluxo real

Registro detalhado: [validação dos itens 1–4](2026-09-13-account-readonly-validation.md). Os blocos anteriores abaixo são históricos; os resultados desta rodada não ampliam retroativamente seu escopo.

- **GitHub CI comprovado:** commit `5191ec9` na branch `codex/ci-sandbox-validation-20260913`, run [34785645259](https://github.com/GabrielTdj/ZELO/actions/runs/34785645259) aprovado em 16m51s. Artefato baixado com SHA-256 conferido: core 15/15 checks e 300 testes; E2E 123/123; ambos com 0 failed/skipped/flaky. Build isolado e upload passaram. Ambiente Linux/Node v24.20.0; a prova continua de testes isolados, não de provider ou produção.
- **Follow-up de CI aprovado:** actions antigas geraram warning Node 20. Foram atualizadas para versões Node 24 com SHAs oficiais, mantendo permissões mínimas e passando ausência de artefatos a erro. Commit `8d521cb`, run [34809963936](https://github.com/GabrielTdj/ZELO/actions/runs/34809963936) Success em 14m17s, sem anotação de depreciação. Artefato baixado/digest conferido: core 15/15 e 300 testes, E2E 123, ambos sem failed/skipped/flaky; build 62/62 e upload passaram. Main, índice e checkout do proprietário preservados; autodeploy desabilitado somente para a branch exata de CI; nenhum merge/PR/deploy realizado. Os registros finais desta rodada são locais, posteriores ao snapshot testado.
- **Supabase observacional:** 22 tabelas públicas com RLS habilitado, nomes/contagens de colunas coincidem com o catálogo histórico de 10/09; ledger permanece vazio. A amostra de policy DLQ usa tenant por `auth.uid()` sem bypass global. Manifesto mantém `applicationState: unknown`, adicionando observação datada sem alterar hashes legados. Inventário e negativo do gate foram reexecutados; o gate continua bloqueado. Sem SQL remoto, catálogo completo novo ou prova de equivalência individual das migrations.
- **Fluxo real:** login por senha funcionou. A conta admin sem tenant entra em estado vazio; “Cadastrar Nova Empresa” repete esse estado no onboarding, e o portal admin tem CRUD deliberadamente bloqueado. Google/Azure/Apple estão desabilitados no Supabase; Site URL aponta para localhost e não há redirects cadastrados. Nada foi salvo. Provisioning administrativo e callback/sessão/consentimento exigem correção e negativos locais antes de configurar o ambiente publicado.
- **Operação:** Vercel mostra quatro crons habilitados (DLQ/followup/report/winback); reminders ausente. Apenas configuração observada, não execução/entrega. Nenhum job foi disparado.
- **Provedores (primeira observação):** Mercado Pago/Asaas aguardam login e ativos exclusivamente de teste. A primeira criação Meta foi rejeitada por idade da conta; a continuação acima registra o sucesso posterior do portfólio e o gate de reautenticação do app. A evidência técnica dos provedores permanece `contrato-fixture`, não sandbox.

Riscos residuais: onboarding administrativo incompleto, OAuth/callback validado apenas localmente na continuação acima, histórico remoto sem reconciliação integral, providers sem prova real de sandbox, schedules/redelivery não exercitados e validação comercial/jurídica pendente. Captura remota limitada a 578×794; a capability não aplicou os breakpoints solicitados, logo não há nova prova visual remota 1280×900/375×812. Não habilitar provedores, criar empresa na Zelo ou alterar produção por inferência destas observações.

### Revisão de 2026-09-13 — CI reproduzível e build de produção sem ambiente local

Escopo desta continuação: somente arquivos e runners locais. Nenhum push, workflow remoto, deploy, produção, SQL remoto, segredo, provider ou outro efeito externo foi usado.

Achados e correções:

- `.github/workflows/harness-ci.yml` ainda executava o E2E compartilhado antigo e repetia parte do harness. O workflow agora chama `harness:ci-core`, executa o E2E completo exatamente uma vez, inclui o build isolado, não injeta placeholders globais, usa permissões mínimas, concorrência com cancelamento, timeout, actions fixadas por SHA e preserva por sete dias os artefatos locais redigidos em toda execução.
- O primeiro build de produção controlado mostrou que o Next ainda carregava `.env.local`. `scripts/run-isolated-build.cjs` passou a copiar o checkout para diretório temporário validado, excluindo qualquer segmento `.env*`, `.git`, `.vercel` e artefatos; liga somente o `node_modules` existente, força `NODE_ENV=production`, mantém mocks desligados e bloqueia rede externa em processos/Workers. A cópia e o vínculo temporários são removidos ao final.
- O build também rejeitou exports auxiliares em cinco `route.ts` e a assinatura opcional de contexto do wrapper. A metadata de política pública foi movida para `policy.ts` adjacente e `withApiErrorHandler` foi reduzido ao contrato de um argumento realmente usado pelas rotas. O comportamento HTTP das rotas não ganhou fallback.
- O workflow foi parseado localmente como YAML e seus componentes foram reproduzidos em sequência, mas não houve push nem execução no GitHub Actions. Portanto, a configuração do CI tem evidência `estático + execução-local dos componentes`, não evidência de runner remoto.

Evidência final desta continuação:

- lint focal passou com zero warnings; `npm run test:unit` passou **235/235**; `npm run harness:quick` e `npm run test:harness-negative` passaram.
- `npm run harness:ci-core` passou **15/15 checks** e **300 testes**, com **0 failed, 0 skipped e 0 flaky**, no relatório `artifacts/harness/runs/1789320281692-12604.json`. O perfil declara que não contém o E2E completo.
- `npm run harness:e2e` passou **123/123**, com **0 failed, 0 skipped e 0 flaky**, no relatório `artifacts/harness/runs/1789321185748-29628.json`.
- `npm run build:isolated` compilou em modo produção no Next 16.3.1/webpack e gerou as 62 rotas a partir da cópia sem `.env*`, com rede externa bloqueada. Nenhum diretório temporário ou listener nas portas locais auditadas permaneceu.

Pendências e risco residual:

- o workflow ainda precisa ser observado em um runner GitHub após autorização de push; diferenças Linux/Node 20 continuam risco não exercitado;
- `.env.sandbox.local` e ativos dedicados continuam ausentes, então a evidência de providers permanece `contrato-fixture`;
- o histórico Supabase remoto permanece `unknown` e não foi reconciliado; nenhuma promoção, `link`, `repair`, `push`, reset ou SQL remoto foi autorizada;
- stack Supabase local completa, staging, OAuth operacional, scheduler, redelivery, dispositivos/cross-browser, acessibilidade completa, jurídico e validação comercial continuam fora da prova local.

### Revisão de 2026-09-12 — banco descartável, provedores e harness fail-closed

Escopo desta revisão: somente workspace local, PostgreSQL descartável de loopback e fixtures sem credenciais externas. Nenhum deploy, SQL remoto, acesso à produção, mensagem, pagamento, webhook ou chamada real de provider foi executado. Os registros de produção existentes em `PROJECT_STATUS.md` são históricos de outra execução e não foram revalidados aqui.

Resultados confirmados:

- `npm run harness:database` passou o replay dos 15 SQL legados, a matriz RLS anônimo/A→A/A→B/objeto inexistente/service-role/linha global, constraints e contenção concorrente real; o Supabase CLI reproduziu a colisão legada e aplicou/reexecutou o baseline controlado no workdir temporário. Evidência máxima: `integração-local + segurança-local + contrato-cli`.
- `npm run migrations:supabase-gate` bloqueou como esperado: quatro nomes sem versão numérica, oito arquivos na versão `20260820` e estado aplicado remoto `unknown`. Esse negativo impede promoção, `repair`, `link`, `push` ou SQL remoto; não contradiz o replay local verde.
- `npm run harness:providers` passou 65 fixtures com credenciais e transportes externos desabilitados. `npm run preflight:sandbox -- --provider=asaas` falhou fechado antes de rede porque `.env.sandbox.local` não existe. Evidência máxima de provider: `contrato-fixture`, não sandbox.
- o audit visual foi endurecido para possuir sua porta/processo, usar Webpack conforme o Next 16.3.1 instalado, bloquear destinos externos por proxy, reprovar HTTP 4xx/5xx e exceções de página, criar uma página limpa por rota e gravar artefatos imutáveis. A reexecução passou 30 capturas em 1280×900 e 375×812.
- a suíte E2E completa deixou de compartilhar um único runtime Next entre todos os arquivos. `scripts/run-e2e-full.cjs` enumera os 22 specs em runtimes sequenciais isolados, desabilita retries e agrega `passed/failed/skipped/flaky`; o harness reprova resumo ausente, skip ou flaky, mesmo com exit code zero.
- os E2E de Google Lead Ads, Instagram, Evolution e Mercado Pago agora derivam segredos exclusivamente do ambiente sintético isolado, sem constantes antigas. A prova de renderização foi corrigida para exigir que imagem simulada não seja persistida como render real.
- `npm run harness:e2e` passou **123/123**, com **0 failed, 0 skipped e 0 flaky**, no relatório imutável `artifacts/harness/runs/1789233054291-42688.json`; `npx tsc --noEmit --incremental false`, `npm run test:harness-negative` e os 11 testes de fronteira de runtime também passaram.
- A reexecução final de `npm run harness:check` passou **16/16 checks** e agregou **307 testes**, com **0 failed, 0 skipped e 0 flaky**, no relatório `artifacts/harness/runs/1789233597153-17984.json`. O próprio relatório explicita que o perfil core não inclui o E2E completo, cuja prova está no artefato separado acima.

Riscos e pendências reais:

- Docker não está disponível, portanto não houve Supabase local completo com Auth/PostgREST/Storage; a prova atual usa PostgreSQL descartável e o ledger do Supabase CLI contra esse banco.
- `.env.sandbox.local` e ativos dedicados de teste não estão disponíveis; nenhum provider alcançou `provider-sandbox-readonly`. Segredos não devem ser enviados no chat.
- a procedência/histórico aplicado do Supabase remoto precisa ser reconciliada pelo fluxo da ADR 0004 antes de qualquer promoção. O banco remoto não foi consultado nesta revisão.
- staging, entrega/redelivery real, scheduler, OAuth, dispositivos reais, acessibilidade completa, jurídico e validação comercial permanecem fora da evidência local.

### Revisão de 2026-09-09 — Envio 5, identidade por requisição

- A sessão de browser passou a acompanhar chamadas a APIs protegidas por Bearer; `x-zelo-test-user-id` permanece limitado ao runtime de teste explícito.
- O servidor cria um cliente Supabase novo por requisição, sem persistência/refresh de sessão, e propaga o mesmo Bearer usado em `auth.getUser()` para a consulta RLS de `user_profiles`. Requisições A/B concorrentes não compartilham estado.
- Browser, sessão de servidor e administração têm entradas separadas. O cliente administrativo está marcado `server-only`, não é reexportado ao browser e não substitui a autorização derivada do perfil.
- Passaram 6/6 testes de contrato-fixture do SDK Supabase, 12/12 negativos de tenant/papel, 11/11 controles de runtime, 233/233 unidades, 9/9 E2E de autenticação, TypeScript, build Next 16.3.1/webpack e os nove checks de `harness:quick`.
- Limite: a fixture HTTP comprova o contrato local de Auth/PostgREST e propagação de credencial, não um projeto Supabase real. Auth/API sem mock e tokens reais permanecem no Envio 32; OAuth ficou fora deste envio. Readiness continua `LOCAL-NO-GO`.

### Gate aprovado em 2026-08-20 e reconfirmado em 2026-09-02 — banco descartável e sandboxes

Autorização recebida e reconfirmada: aplicar migrations e testar RLS A/B, concorrência e contratos de provedores somente em banco descartável/sandboxes, sem produção. A autorização atual cobre apenas probes GET read-only após o gate aceitar credenciais e ativos exclusivamente de teste; qualquer escrita exige nova aprovação. O trabalho respeitou esse limite:

- Docker, Supabase CLI e `psql` não estavam instalados; foi usado PostgreSQL 18.4 nativo, iniciado em diretório temporário, escutando somente em `127.0.0.1` e removido ao final;
- o primeiro replay negativo falhou em `20260807_growth_engine_schema.sql` porque a cadeia começava referenciando `clients` sem criar a base; foi adicionada a migration aditiva inicial `20260801_initial_schema_baseline.sql`, sem reescrever histórico existente;
- o replay seguinte revelou que `authenticated` ainda conservava `INSERT` sobre `clients.gateway_api_key`; a migration final revoga todos os privilégios de tabela e recompõe allowlists de coluna sem segredo/tier;
- 15 SQL legados foram aplicados lexicalmente em banco vazio; `schema.sql` foi reexecutado de forma independente em um segundo banco e seu inventário foi reconciliado com esse replay;
- passaram canários de anônimo, A→A, A→B, objeto inexistente, browser-admin sem bypass, `service_role`, linha global, tabelas novas e privilégios de coluna;
- conexões PostgreSQL simultâneas provaram lock e rejeição `23505` nos ledgers de pagamento e de ação do agente; constraints negativas também rejeitaram claim não revisada e pedido LGPD inválido;
- o harness agora executa essa prova de banco e separa contratos-fixture de provedores em uma etapa que zera credenciais externas; o snapshot inicial passou 48/48 e a reexecução atual passou 65/65;
- `next` e `eslint-config-next` foram atualizados de 16.2.9 para 16.3.1 após advisory corrigível sem mudança de major; `npm audit` passou com 0 vulnerabilidades conhecidas no snapshot.

Revisão de 2026-09-08: quatro nomes não têm versão numérica, oito arquivos compartilham `20260820` e o runner não usa ledger. O manifesto preserva os bytes observados e `migrations:supabase-gate` bloqueia. CLI/Docker e histórico remoto continuam indisponíveis; ver ADR 0004.

Nível real: `integração-local` + `segurança-local` para PostgreSQL nativo e `contrato-fixture` para provedores. Isso não prova Supabase Auth/API, ambiente sandbox de provedor, staging ou produção.

Sandbox de provedor não foi chamado: nenhum segredo foi lido e nenhuma credencial/ativo explicitamente identificado como sandbox estava presente no processo. Em especial, endpoints compartilhados por contas de teste e reais não serão acessados por inferência. O próximo passo está bloqueado até que credenciais e IDs de ativos de teste sejam fornecidos por mecanismo seguro, com identificação explícita do ambiente.

Validação final deste gate:

- `npm run harness:check`: 15/15 etapas passaram na reexecução final, incluindo governança, TypeScript sem cache incremental, lint sem erro, preflight offline, DB descartável, unidades sem web server, provider fixtures, E2E de infraestrutura e visual/textual;
- a primeira execução agregada bloqueou duas frases documentais com “do zero” como claims absolutas; a redação foi qualificada e `harness:governance` + harness completo passaram depois;
- `npm run build`: passou no Next 16.3.1, com 62 páginas geradas/avaliadas pelo build local;
- `npm audit --json`: reportou 0 vulnerabilidades conhecidas no snapshot instalado;
- o build reconheceu `.env.local`, como comportamento padrão do Next, mas o arquivo não foi aberto nem impresso e nenhum efeito externo foi observado. Essa execução prova build local, não separação de credenciais de staging/produção.

### Refatoração adicional do harness — 2026-08-28

O harness foi ajustado para que uma aprovação local carregue o contexto da própria evidência:

- cada check agora pertence a um perfil explícito (`local-static`, `local-security`, `local-db`, `local-provider-fixture`, `local-e2e-sanity` ou `local-core`) e declara risco, nível, prova e limitações;
- cada comando executado registra status, duração, contagens observáveis de `passed/failed/skipped/flaky/retry` e saída redigida; segredos não são serializados;
- toda execução grava um artefato imutável em `artifacts/harness/runs/<runId>.json` e atualiza `artifacts/harness/latest.json` apenas como atalho (ambos ignorados pelo Git), com `schemaVersion: 1`, `harnessVersion: 2.1-immutable-runs`, ambiente, checks selecionados e limitações; falha ao gravar o artefato de evidência falha o harness;
- `npm run harness:e2e` foi adicionado para executar a suíte E2E completa. O `harness:check` padrão continua sendo o perfil `local-core` e declara explicitamente quando a suíte completa não foi selecionada;
- o caminho do relatório é confinado ao repositório e as etapas continuam sem deploy, produção, SQL remoto ou credenciais de provider.

Nível real desta alteração: `estático` para a instrumentação e `E2E-local`/`integração-local` somente quando os respectivos perfis forem executados. O relatório não transforma checks estáticos em prova comportamental e não eleva o projeto acima de `LOCAL-NO-GO`.

Validação executada após a alteração:

- `npm run test:harness-negative`: passou; contrato do relatório e caminho fora do repositório falharam fechado;
- `npm run harness:quick`: 9/9 checks passaram;
- `npm run harness:providers`: 65/65 fixtures passaram com credenciais externas desabilitadas;
- `npm run harness:database`: replay/RLS/concorrência passaram em PostgreSQL descartável de loopback;
- `npm run harness:e2e`: 116/116 testes passaram; nenhum `failed`, `skipped` ou `flaky` foi observado.
- `npm run harness:check`: 15/15 checks passaram; relatório `local-core` registrou 284 testes observáveis, 0 falhas/skipped/flaky e níveis `estático`, `integração-local + segurança-local`, `unidade`, `contrato-fixture` e `E2E-local`.

Reexecução de consistência em 2026-09-01: `npm run test:harness-negative` e `npm run harness:database` passaram novamente; o alias `latest.json` acompanha a última execução, enquanto os artefatos por `runId` preservam cada perfil e não substituem a evidência histórica do perfil `local-core` acima.

### Fronteira de providers sandbox — 2026-08-28

Uma nova auditoria do próximo gate encontrou que `scripts/preflight-check.ts` ainda carregava `.env.local`/`.env`, fazia probes implícitos em serviços externos, mostrava fragmentos de segredos e concluía “pronto para deploy”. A rota admin também pingava Gemini/Evolution e chamava consulta com `service_role` de prova de RLS.

Correções:

- `npm run preflight` tornou-se offline: não carrega `.env`, não usa rede e só relata presença/formato como evidência estática;
- o mascaramento não revela prefixo, sufixo ou comprimento do segredo;
- a rota admin não chama providers e qualifica corretamente que service role não prova RLS;
- `npm run preflight:sandbox` lê somente `.env.sandbox.local`, exige provider explícito, confirmação/atestação, nomes `*_SANDBOX_*` e fica em dry-run sem `--execute-readonly`;
- probes permitidos são apenas GET, host exato, sem redirects, com DNS/IP público, timeout, limite de corpo e validação de identidade/schema sem imprimir resposta;
- Asaas exige host/prefixo sandbox e valida autenticação por leitura de saldo, sem listar clientes/PII; Mercado Pago exige painel+seller de teste porque `APP_USR-` também existe em produção; Meta exige WABA/telefone de teste; Evolution exige host/instância dedicados; Google exige calendário vazio/token read-only; Gemini permanece bloqueado por não ter sandbox isolado;
- `.env.sandbox.example` é versionado com placeholders que o próprio gate rejeita.

Evidência focal: TypeScript passou; 17 testes cobrem ausência de confirmação, processo de produção, chave Asaas produtiva, Mercado Pago sem atestação/ID divergente, versão/ativo Meta, host/instância Evolution, calendário divergente, Gemini, redirect, JSON inválido, redaction e exemplo não executável. `harness:providers` passou 65 testes sem failed/skipped/flaky e `harness:preflight` passou offline. O dry-run Asaas falhou fechado porque `.env.sandbox.local` não existe. A suíte também revelou um Next órfão na porta 3015; após trocar `npx next dev` pelo CLI instalado diretamente, a reexecução liberou a porta ao final.

Nível real: `segurança-local` + `contrato-fixture`. Nenhum provider alcançou `provider-sandbox-readonly`; nenhuma chamada externa ocorreu. O próximo passo continua dependente de credenciais e IDs exclusivamente de teste, configurados fora do chat.

### Hardening de concorrência do harness — 2026-09-01

A reexecução em workspace sincronizado revelou que o runner ainda confundia lifecycle de processos e artefatos:

- unidades e fixtures iniciavam `next dev` sem precisar de HTTP;
- portas diferentes continuavam disputando o lock do mesmo `.next`;
- diretórios fixos e screenshots rastreados podiam ficar bloqueados pelo OneDrive;
- `latest.json` podia ser sobrescrito por outro perfil concorrente.

Correção de causa-raiz:

- unidade/fixture rodam sem web server; E2E e visual têm `distDir` único, configuração TypeScript de teste separada e encerramento verificado;
- o visual não apaga log, não reutiliza servidor arbitrário e grava evidência imutável fora das imagens rastreadas;
- cada execução do harness grava `artifacts/harness/runs/<runId>.json`; `latest.json` é somente um atalho;
- o probe Asaas foi minimizado para saldo sandbox, sem listar clientes;
- os negativos intermediários foram mantidos no activity log `2026-09-01-harness-sandbox-hardening.md`.

Evidência focal: 17/17 testes de preflight/sandbox, 210/210 unidades, 65/65 provider fixtures, 9/9 E2E de sanidade, 30 capturas visuais, build 62/62 e audit de dependências sem vulnerabilidade conhecida no snapshot. O perfil agregado `local-core` passou 15/15 checks e 284 testes observáveis, sem falha/skipped/flaky, no relatório imutável `artifacts/harness/runs/1788281946306-35808.json`. O hash de `tsconfig.json` ficou estável e a porta 3015 foi liberada. Esses resultados continuam locais; `.env.sandbox.local` está ausente e nenhum provider foi chamado.

> Nota histórica: os registros das Fases 0–7 abaixo preservam a evidência disponível quando cada fase foi executada. As frases sobre banco indisponível, migration não aplicada, E2E antigo ou readiness foram superadas somente pelos blocos datados no topo; lacunas externas continuam valendo conforme a revisão mais recente.

### Registro da Fase 0

Mudanças:

- `AGENTS.md` reduzido de 19.733 para 9.117 bytes e limitado a invariantes transversais;
- skills de domínio, segurança, E2E e code review reescritas por risco e nível de prova;
- `MASTER_PROMPTS_SUITE.md` rebaixado a templates não executáveis; autoedição, swarm obrigatório, replay autônomo e deploy foram removidos;
- `PROJECT_STATUS.md` reclassificado com níveis de evidência, `LOCAL-NO-GO`, C0 e claim register;
- `evolutionary-learn.js` tornou-se auditor read-only de duplicação, diretiva insegura e claim não qualificada;
- harness deixou de declarar “Project is ready”, removeu exceções de segurança por nome de rota e não exige autoaprendizado;
- ADRs, matriz `regra → controle → evidência`, plano e activity log foram criados.

Validação executada:

- `npm.cmd run test:governance-negative`: passou; fixtures inseguras foram detectadas e fixture segura passou;
- `npm.cmd run harness:governance`: passou com nível declarado `estático`; sete arquivos inspecionados;
- nenhum teste de runtime, integração, staging ou produção é alegado por esses resultados.

Risco residual da fase: o restante do código ainda pode contrariar a nova governança; F01–F14 continuam nos níveis registrados abaixo. Rollback local: patch inverso dos arquivos da Fase 0, sem `git reset`.

### Registro da Fase 1

Mudanças:

- runtime Supabase agora distingue `test`, `real` e `misconfigured`; ausência de configuração não ativa mock e a flag de teste é ignorada em produção;
- cliente público, identidade de sessão e cliente administrativo foram separados; service/secret ausente bloqueia operações administrativas;
- autenticação de teste exige `x-zelo-test-user-id` e perfil existente; runtime real exige bearer validado por `getUser()` e `user_profiles` real;
- segredo de cron, Evolution e Meta passou a falhar fechado e usar comparação constante; a Evolution exige mapa de segredo exclusivo por instância, sem fallback global;
- helper único de autorização por tenant foi aplicado aos fluxos autenticados de dashboard, checkout, conteúdo, anúncios, onboarding, broadcast, LGPD, QR e streaming;
- fallbacks para o primeiro cliente foram removidos de Calendar e webhooks WhatsApp, Instagram, Meta e Google;
- instância de envio WhatsApp passa a ser derivada do slug do cliente resolvido, não do payload; no recebimento, a instância autenticada do envelope precisa coincidir exatamente com o slug da URL;
- o ID do evento Evolution é obrigatório fora do mock explícito e um ledger tenant-bound bloqueia redelivery antes de resposta, Calendar, aprovação ou persistência de negócio;
- `/api/mock-db` existe apenas em teste explícito, exige identidade, restringe tabelas e o Playwright usa servidor isolado em `127.0.0.1:3015` sem credenciais de provedores;
- Calendar e checkout só simulam em teste explícito; falta de configuração real gera erro, não sucesso inventado.

Validação executada:

- `npx.cmd tsc --noEmit`: passou após as correções;
- `npx.cmd playwright test tests/unit/security.test.ts tests/unit/google-calendar.test.ts tests/unit/runtime-boundary.test.ts tests/e2e/specs/remediation-auth.spec.ts`: 27 testes passaram;
- negativos cobertos: anônimo, identidade de teste inexistente, flag de teste em produção, placeholders, tenant A tentando tenant B, instância Evolution A tentando a URL B, redelivery do mesmo evento, slug inexistente, tabela mock fora da allowlist e segredos inválidos;
- nível máximo: `unidade` + `integração-local` negativa em runner explicitamente simulado; nenhuma alegação de RLS real, staging ou produção.

Riscos residuais da fase: ainda não há matriz A/B sobre Postgres real/RLS; autorização das rotas alteradas terá revisão de regressão ao final; a política SSRF completa (DNS e redirects) permanece aberta em F09. Rollback local: patch inverso dos arquivos da Fase 1.

### Registro da Fase 2

Mudanças:

- assinatura Mercado Pago agora usa o manifest oficial `id:...;request-id:...;ts:...;`, HMAC-SHA256, comparação constante e tolerância temporal de cinco minutos;
- corpo do webhook deixou de definir status, valor, moeda, tenant e plano: o recurso é reconciliado por `GET /v1/payments/{id}` com token servidor e schema/semântica limitados;
- checkout cria referência opaca `zelo:<uuid>` ligada a uma intenção persistida; moeda vem do cliente autenticado, addons têm allowlist e plano `pro` incompatível com o schema foi removido;
- ledger persistente `payment_webhook_events` usa `UNIQUE(provider,event_key)`; evento repetido concluído não reaplica efeito, enquanto `processing`/`failed` exige revisão;
- processadores financeiros não procuram telefone, primeiro cliente ou `default-client`;
- DLQ não reexecuta Mercado Pago; guarda somente referência mínima para reconciliação manual;
- migration aditiva local cria intents/ledger e corrige policies de linhas globais; `schema.sql` também deixou de expor `client_id IS NULL` a owners;
- nenhuma migration foi aplicada e nenhum endpoint do Mercado Pago foi chamado de verdade.

Validação executada:

- documentação oficial atual confirmou assinatura, resposta 200/201, retries e consulta posterior do recurso;
- suíte focal Mercado Pago + webhooks: 19/19 passou;
- checkout/reconciliação negativa + fixtures: 9/9 passou;
- fiscal, providers, DLQ e pagamento local: 18/18 passou;
- `npx.cmd tsc --noEmit`: passou;
- negativos cobertos: assinatura ausente/alterada/antiga, header legado, body forjado, resposta do provedor com ID/valor inválido, tenant ausente, addon desconhecido, moeda do body ignorada, evento repetido e aprovação sem reconciliação;
- nível máximo: `contrato-fixture` + `integração-local` negativa. A constraint e RLS têm somente evidência SQL estática porque Supabase CLI, Docker e `psql` não existem neste ambiente.

Riscos residuais da fase: não há prova de sandbox/provedor, concorrência Postgres, RLS real nem aplicação da migration; emissão fiscal e mensagens ainda têm estados simulados ambíguos e seguem para F08. Rollback local: patch inverso de código/testes e remoção da migration não aplicada.

### Registro da Fase 3

Mudanças:

- efeitos de mensagens e jobs receberam estados tipados (`simulated`, `delivered`, `failed`, `manual_review`) e ledgers tenant-bound; simulação não marca lembrete, follow-up ou winback como entregue;
- reminders, follow-up, winback e DLQ ganharam chaves persistentes de idempotência; efeitos de alto risco não são reexecutados automaticamente;
- o handler de reminders aceita `GET`, método usado pelo Vercel Cron, mas permanece fora de `vercel.json` porque plano e cadência não foram aprovados;
- SRE passou a produzir somente diagnóstico/proposta; auto-heal e mutação de DLQ foram removidos;
- health checks ficaram rasos e não expõem configuração; logs sensíveis foram reduzidos;
- requisições configuráveis usam política SSRF com resolução DNS, bloqueio de IP/porta, validação de redirects a cada salto, timeout, limite de corpo e pinning do endereço validado.

Evidência local:

- testes de jobs cobrem duplicação, atraso, simulação e falha parcial; testes SSRF cobrem protocolos, loopback, redes privadas, link-local e redirects;
- nenhum cron externo foi ativado e nenhuma mensagem foi enviada;
- nível máximo: `unidade` + `integração-local`, com providers simulados.

Risco residual: Vercel Cron invoca `GET`; o código é compatível, mas reminders não está configurado. Hobby permite no máximo uma execução diária e precisão horária, insuficiente para T-24h/T-2h estritos; o plano da conta não foi acessado. Rollback local: patch inverso dos helpers/handlers e remoção das migrations não aplicadas.

### Registro da Fase 4

Mudanças:

- JSON do modelo passou por schema de runtime; `generate_pix` proposto por IA é sempre negado e booking exige tenant, ação allowlisted, confirmação, janela futura, duração, conflito e idempotência;
- o modelo apenas propõe: a policy determinística e o ledger são executados antes de Calendar ou persistência de estado;
- aprendizado de FAQ, tom e identidade de marca entra em quarentena com proveniência, tenant, PII/adversarial, revisão humana e rollback; não altera memória ativa automaticamente;
- anonimização LGPD ganhou ledger idempotente, escopo por tenant e resposta parcial explícita (`207`) em falha intermediária;
- Meta, Google Lead Forms e Instagram passaram a resolver tenant por identidade confiável do provedor e a deduplicar o evento antes do efeito.

Evidência local:

- negativos cobrem output malformado, valor/PIX, tenant divergente, data passada, duração excessiva, conflito, falta de confirmação, duplicação, PII e prompt adversarial;
- memória e LGPD foram exercitadas apenas sobre o banco mock explicitamente marcado;
- nível máximo: `unidade adversarial` + `integração-local`; não há LLM, Calendar ou banco real.

Risco residual: migrations, RLS, retenção e base legal não foram validadas em Postgres; qualidade do modelo e comportamento de providers exigem sandbox. Rollback local: patch inverso de policy/quarentena/rotas e remoção das migrations não aplicadas.

### Registro da Fase 5

Mudanças:

- nove migrations aditivas locais cobrem integridade financeira, delivery, ação/memória, LGPD, claim gate, inbound Evolution, privilégios de colunas sensíveis e remoção final de bypass administrativo no browser mesmo após o replay dos arquivos legados;
- `clients.gateway_api_key` saiu de todas as seleções browser; grants por coluna revogam leitura/alteração desse segredo para `anon`/`authenticated` quando a migration for aplicada;
- o painel de integrações e `/api/payment/test` foram fechados para credenciais no browser; o painel admin foi bloqueado até existir control plane servidor com autorização por ação;
- páginas do dashboard deixaram de selecionar todos os clientes ou usar o primeiro registro; usam o `client_id` exato do perfil autenticado e allowlist de colunas;
- o harness removeu exceções por nome, exige política explícita, relata nível de prova e executa o visual em servidor próprio/porta livre; o visual falha em erro de rota ou overflow e nunca encerra processo preexistente.

Evidência local:

- negativos validam ausência de segredo no contrato browser, admin sem bypass, anônimo, A→B, rota pública sem policy e credencial de pagamento ausente;
- migrations e `schema.sql` passaram por inspeção/testes estáticos, mas não foram executados porque Supabase CLI, Docker e `psql` estão indisponíveis;
- nível máximo: `estático` + `unidade` + `segurança-local` + `E2E-local`; RLS/constraints continuam sem prova de banco.

Risco residual: até aplicação validada das migrations em banco descartável, privilégios reais são desconhecidos. Criação/administração de tenants está intencionalmente indisponível. Rollback local: patch inverso; migrations ainda não aplicadas podem ser removidas antes de qualquer aplicação.

### Registro da Fase 6

Mudanças:

- home, login, checkout, SEO e landing pages deixaram de publicar preço, rating, depoimento, autonomia, SLA, segurança absoluta ou resultado comercial sem aprovação;
- catálogo comercial ficou `pending_approval`; checkout real é bloqueado e o modo de teste cria apenas intenção `simulated`;
- dashboard, CRM, Analytics, Ads, campanhas e chat mostram dados observados/indisponíveis, não receita recuperada, conexão, ROI, resposta ou eficiência inventados;
- páginas públicas pendentes não são publicadas/indexadas; claim exige texto, fonte, período, amostra, método, autorização, escopo e expiração;
- fluxos alterados foram verificados visualmente em 1280×900 e 375×812, com banner explícito para fixtures, touch targets e detecção de overflow.

Evidência local:

- auditoria visual/textual direta passou em todas as rotas listadas pelo script; screenshots representativas foram inspecionadas, inclusive dashboard, leads, campanhas, chat e login;
- E2E cobre home, claims, checkout, analytics, pacing, dashboard e mobile; um teste antigo que exigia “receita recuperada” foi corrigido para rejeitar a alegação sem fonte;
- o flake de idioma foi atribuído a clique antes da hidratação e o conjunto dashboard/i18n passou 36/36 em três repetições após aguardar `networkidle`;
- nível máximo: `E2E-local` + inspeção visual local em Chromium; não há staging, cross-browser ou evidência comercial.

Risco residual: o dicionário e componentes históricos continuam no repositório como material não publicado para auditoria; revisão editorial total, catálogo, consentimentos, jurídico e C2/C3 dependem de decisões externas. Rollback local: patch inverso das superfícies e testes, preservando o claim register.

### Registro da Fase 7

Consolidação:

- `PROJECT_STATUS.md`, matriz de rastreabilidade, claim register, checklist de gate externo e activity log registram somente o nível observado;
- validação final local: TypeScript sem erros; lint com 0 erros e 115 avisos não bloqueantes registrados; 190/190 unidades; 116/116 E2E; auditoria visual/textual aprovada; build de 62 páginas e harness agregador aprovados;
- não houve skipped ou flaky na execução final; uma execução intermediária falhou por contrato de KPI legado e teve um flake de hidratação, ambos corrigidos e reexecutados;
- nenhum deploy, produção, SQL remoto, credencial, pagamento, webhook ou mensagem real foi executado.

Veredito atualizado: os P0 corrigíveis em código local têm controles e negativos locais; RLS, grants, constraints e concorrência do replay legado foram comprovados em PostgreSQL nativo descartável. A compatibilidade de migrations permanece aberta porque a cadeia não tem versões inequívocas nem prova do ledger Supabase. O estado permanece `LOCAL-NO-GO`; antes de sandbox/staging, o proprietário precisa reconciliar histórico/backup conforme ADR 0004 e os demais gates de `docs/governance/STAGING_GATE_CHECKLIST.md`.

## 1. Objetivo deste handoff

Este documento transfere para uma task com context window limpa:

1. o resultado da auditoria 360° baseada em evidências;
2. a auditoria específica das regras que controlam agentes e validações;
3. a ordem segura das correções;
4. critérios objetivos de aceite;
5. limites de autorização;
6. lacunas que exigem decisão humana ou validação externa.

O próximo agente deve executar as mudanças locais necessárias, em fases pequenas e verificáveis. `AGENTS.md`, as skills, `PROJECT_STATUS.md`, os prompts mestres e o harness atual são objetos da remediação. Eles não devem ser tratados como prova de que o sistema está correto.

## 2. Veredito executivo do baseline original

O bloqueador principal não é apenas um conjunto de bugs isolados. É um sistema de governança que recompensa conformidade textual e declarações de “100%” sem provar comportamento real.

Fatos confirmados no baseline, antes desta execução:

- a autenticação autoriza um administrador mock quando `REAL_DB` não está explicitamente habilitado;
- mocks e simulações retornam sucesso em fluxos que parecem reais;
- o harness procura palavras, nomes de arquivos e trechos de código, mas não prova autorização por objeto, isolamento de tenant, assinatura correta de webhook ou entrega externa;
- `PROJECT_STATUS.md` registra resultados como concluídos mesmo quando a própria implementação contradiz as afirmações;
- regras globais contêm detalhes de produto, provedores, preços, layout, ferramentas e soluções pontuais que deveriam ser contextuais;
- há contradições diretas entre `AGENTS.md`, skills, prompts, status, scripts e código;
- aprendizado automático escreve conteúdo derivado de conversas em memória persistente sem quarentena ou aprovação;
- a auditoria anterior encontrou 5 P0 de runtime/segurança/comercial, 7 P1 e 2 P2;
- o estado comercial verificável permanece C0: produto e materiais não provam problema recente, workaround observado, piloto ou pagamento.

Conclusão registrada no baseline original: lançamento e deploy permaneciam bloqueados. A prioridade era restaurar fail-closed, isolamento multi-tenant, integridade de pagamentos, prova real no harness e honestidade documental. O estado atual é o dos blocos datados no topo e dos registros históricos delimitados em `PROJECT_STATUS.md`.

Estado após a execução local e o gate de banco descartável de 2026-08-20: as causas-raiz localmente corrigíveis foram remediadas e cobertas conforme os registros das Fases 0–7; replay do zero, RLS A/B e concorrência passaram em PostgreSQL local. Isso não promove a aplicação para staging ou produção; os gates de Supabase Auth/API, provedores sandbox, scheduler, jurídico e mercado permanecem abertos.

## 3. Base de evidência usada

### 3.1 Artefatos inspecionados

- `AGENTS.md`;
- `PROJECT_STATUS.md`;
- `docs/MASTER_PROMPTS_SUITE.md`;
- `docs/ORIGINAL_REQUEST.md`;
- `docs/README.md` e documentos estratégicos/arquiteturais relacionados;
- `.agents/skills/zelo-domain/SKILL.md`;
- `.agents/skills/security-sanitization/SKILL.md`;
- `.agents/skills/code-review-harness/SKILL.md`;
- `.agents/skills/e2e-testing-harness/SKILL.md`;
- `.agents/skills/frontend-design/SKILL.md`;
- `scripts/harness-check.js`;
- `scripts/evolutionary-learn.js`;
- `.github/workflows/harness-ci.yml`;
- `package.json`;
- código-fonte, schema, migrations, testes, relatórios e configuração de cron relevantes aos achados.

O corpus central de governança inspecionado soma aproximadamente 138 KB. `AGENTS.md` tem 19.733 bytes, acima da própria faixa-alvo de 10–15 KB e próximo do teto declarado. A repetição não é apenas de contexto: guardas como `isSafeUrl`, `sanitizePromptInput`, `validateApiSession`, `faq_base`, aprovação e subagentes aparecem em várias fontes com significados diferentes.

### 3.2 Referências externas primárias

O próximo agente deve revalidar detalhes dependentes de versão antes de editar:

- OpenAI Model Guidance — prompts enxutos, regra declarada uma vez e evals representativos: https://developers.openai.com/api/docs/guides/latest-model
- NIST AI RMF e perfil de IA generativa — governar, mapear, medir e gerenciar risco ao longo do ciclo: https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-generative-artificial-intelligence
- NIST SSDF 1.1 — desenvolvimento seguro orientado à causa-raiz e evidência: https://csrc.nist.gov/pubs/sp/800/218/final
- OWASP API Security Top 10 — autorização por objeto e função: https://owasp.org/API-Security/
- OWASP Agentic AI — memória, uso de ferramentas e identidade como superfícies de ataque: https://genai.owasp.org/resource/agentic-ai-threats-and-mitigations/
- Supabase RLS — chaves service/secret ignoram RLS: https://supabase.com/docs/guides/database/postgres/row-level-security
- Mercado Pago Webhooks — assinatura HMAC com `data.id`, `x-request-id` e `ts`: https://www.mercadopago.com.br/developers/pt/docs/split-payments/additional-content/your-integrations/notifications/webhooks
- Vercel Cron — Hobby executa no máximo uma vez por dia e sem precisão de minuto: https://vercel.com/docs/cron-jobs/usage-and-pricing
- Vercel Cron — invoca o endpoint configurado via HTTP `GET`: https://vercel.com/docs/cron-jobs/manage-cron-jobs
- Google Ads lead form webhooks — payload `POST`, `google_key` e `lead_id`: https://developers.google.com/google-ads/webhook/docs/implementation
- Google Ads lead form webhook testing — fixture oficial de teste: https://developers.google.com/google-ads/webhook/docs/testing
- Evolution API — webhook global ou por instância e envelope com identidade de instância: https://github.com/evolution-foundation/evolution-docs/blob/main/docs/02-Configuration/Webhooks.md
- Evolution API — implementação oficial que configura webhook no ciclo da instância: https://github.com/EvolutionAPI/evolution-api/blob/main/src/api/controllers/instance.controller.ts
- WCAG 2.2 — critérios normativos de acessibilidade: https://www.w3.org/TR/WCAG22/
- documentação local da versão instalada do Next.js: `node_modules/next/dist/docs/`.

“SOTA” neste handoff significa práticas atuais, adequadas ao risco e confirmadas por teste representativo. Não significa mais camadas, mais slogans, modelos fixos ou autonomia máxima.

## 4. Hierarquia de decisão durante a remediação

Quando duas fontes entrarem em conflito, usar esta ordem:

1. instrução explícita atual do usuário e limites de segurança da plataforma;
2. contrato real do produto e necessidade do usuário, registrados com evidência;
3. documentação oficial atual da versão/provedor;
4. comportamento executável observado em testes e logs completos;
5. decisões arquiteturais registradas com data, alternativas e consequência;
6. regras locais atuais, tratadas como hipóteses auditáveis;
7. comentários, activity logs, slogans e alegações históricas.

Não contrariar silenciosamente uma decisão válida. Porém, uma frase em `PROJECT_STATUS.md` ou `AGENTS.md` sem prova não transforma uma implementação insegura em decisão válida.

## 5. Auditoria das regras: manter, reescrever, mover ou remover

| ID | Regra ou padrão atual | Diagnóstico | Decisão |
|---|---|---|---|
| G01 | Ler a documentação local do Next.js antes de código dependente de versão | Útil e proporcional | Manter, formulada uma vez |
| G02 | Não mascarar erros; ler logs completos; corrigir causa-raiz | Útil e coerente com SSDF | Manter |
| G03 | Segredos privados nunca no cliente | Invariante real | Manter e testar |
| G04 | Placeholder/mock obrigatório para build | Induziu fail-open e produção mock por ausência de flag | Reescrever: injeção de teste explícita; runtime real falha fechado |
| G05 | Autenticar apenas POST/PUT/DELETE | Método HTTP não define sensibilidade nem autorização do recurso | Reescrever: toda operação e todo objeto devem ser autorizados |
| G06 | `isSafeUrl()` torna fetch seguro | A checagem literal não cobre resolução DNS, redirecionamento e rebinding | Reescrever para controle SSRF completo e testado |
| G07 | `sanitizePromptInput()` impede prompt injection | Escape de delimitador não é fronteira de segurança | Reescrever: dados não confiáveis, schema, output validation, tool policy e memória em quarentena |
| G08 | JSON estruturado elimina erro e aumenta segurança | Schema reduz parsing inválido, mas não prova verdade nem autorização | Reescrever |
| G09 | Extração automática de FAQ e tom “não pode ser ignorada” | Cria envenenamento persistente, vazamento e aprendizado sem consentimento | Remover obrigatoriedade; criar fila de revisão, proveniência e rollback |
| G10 | Toda resposta humana deve virar FAQ | Conteúdo pode conter PII, exceção, instrução errada ou dado de outro tenant | Remover |
| G11 | Modelos e provedores específicos são invariantes | Nomes, preços e disponibilidade mudam; pertencem à configuração/ADR | Mover |
| G12 | “No n8n”, Evolution, 15 minutos, 2–5 segundos, 90–95% | São decisões de produto/operação, não invariantes universais | Mover para ADR/`PROJECT_STATUS.md` com evidência e data de revisão |
| G13 | Base64 no Postgres para carrosséis | Contradiz a regra de Storage e aumenta custo/limite | Remover como invariante; decidir armazenamento por contrato e medição |
| G14 | Quatro skills fixas | O repositório já possui mais skills; quantidade não mede qualidade | Remover limite numérico; manter roteamento JIT |
| G15 | “7 baseline, 5 SOTA, 3 Apex” | A skill contém 7, 6 e 4; o texto virou taxonomia promocional | Remover contagens e slogans |
| G16 | `PROJECT_STATUS.md` é fonte de verdade suficiente | O arquivo contém afirmações incompatíveis com código e testes | Reescrever como registro de estado com nível de prova e data |
| G17 | Regras visuais exatas em `AGENTS.md` | Cores, breakpoint, barra sticky, CTA e rotas são produto/design system | Mover para design system e testes de resultado |
| G18 | Barra de conversão mobile obrigatória | Já gerou sobreposição visual; resultado importa, não o componente | Remover obrigatoriedade |
| G19 | `!important` obrigatório para CTA | Solução pontual globalizada; incentiva cascata frágil | Remover; testar contraste/estado |
| G20 | Toda mudança complexa exige plano, subagente e harness completo | Pode ser desproporcional e depende de ferramentas disponíveis | Reescrever por risco, reversibilidade e superfície alterada |
| G21 | Delegação obrigatória a nomes fixos de subagentes | Ferramentas e disponibilidade variam; revisão independente é o objetivo | Reescrever de forma capability-based |
| G22 | Exploração/execução definidos por lista de verbos | “Analise” ou “crie um prompt” podem bloquear artefato explicitamente solicitado | Remover; inferir intenção e autoridade pelo pedido completo |
| G23 | Sempre atualizar status e activity log | Pode duplicar texto e transformar tentativa em fato concluído | Reescrever: atualizar somente decisão/entrega material, com prova |
| G24 | `/learn` pode editar e podar `AGENTS.md` automaticamente | Permite envenenamento da governança por conversa ou incidente isolado | Remover autoescrita; gerar proposta revisável |
| G25 | Self-healing reexecuta DLQ autonomamente | Pagamentos e mensagens podem duplicar efeitos externos | Reescrever por classe de risco, idempotência e quarentena |
| G26 | LLM-as-a-Judge >95% prova autonomia | Juiz sintético não prova operação, segurança nem resultado comercial | Reescrever: eval calibrado, conjunto humano e métricas de produção |
| G27 | “100%”, “zero”, “#1”, “10x”, “4x”, “custo zero” | Alegações não demonstradas e incentivos ruins | Remover salvo quando literalmente comprovado e delimitado |
| G28 | `await Promise.resolve()` como solução padrão de state setter | Workaround mecânico, não arquitetura React | Remover; corrigir estado derivado/efeito pelo caso |
| G29 | Tipar callbacks com `any` explícito | Contradiz strict typing e apenas silencia erro | Remover exemplo; derivar tipos reais |
| G30 | Limpar `.next` antes de E2E | Pode colidir com processos/alterações e não é requisito universal | Reescrever com checagem de ownership e isolamento de artefato |
| G31 | `view_file`, `schedule` e `invoke_subagent` como ferramentas obrigatórias | Nomes de ferramenta podem não existir na execução atual | Remover nomes absolutos; descrever capacidade desejada |
| G32 | Harness aprovado = projeto pronto | O harness atual deu aprovação com falhas críticas e E2E real quebrado | Remover equivalência; criar escada de prova |

## 6. Arquitetura-alvo de governança

### L1 — `AGENTS.md`

Conter apenas invariantes transversais:

- segurança fail-closed;
- isolamento e autorização por tenant/recurso;
- proteção de segredos;
- ações destrutivas/externas com aprovação;
- preservação de mudanças do usuário;
- leitura de documentação versionada;
- diagnóstico por evidência;
- critérios de verificação proporcionais ao risco;
- honestidade documental.

Meta: texto curto, sem limite mágico, com cada regra em um único lugar. Como orientação, 8–12 KB é suficiente se os testes e skills assumirem detalhes.

### L2 — skills JIT

Cada skill deve ter:

- gatilho claro;
- escopo e não escopo;
- fontes oficiais relevantes;
- workflow;
- critérios de aceite;
- riscos/limites;
- nenhuma alegação promocional.

Detalhes de Supabase, pagamentos, IA, UI e E2E devem ficar em skills separadas quando justificadas por uso real. Não impor quantidade fixa.

### L3 — decisões e estado

Separar:

- ADR: decisão arquitetural, contexto, opções, escolha, consequência e data de revisão;
- `PROJECT_STATUS.md`: estado resumido, sem duplicar implementação;
- backlog: item ainda não feito;
- claim register: alegações comerciais com fonte, amostra, período, método e autorização de uso.

Todo item de status deve usar um nível de prova:

- `concebido`;
- `implementado-local`;
- `testado-mock`;
- `testado-integração`;
- `verificado-staging`;
- `verificado-produção`.

Nunca promover automaticamente entre níveis.

### L4 — evidência

Activity logs registram o que foi alterado e validado, com comandos, resultado e limitações. Logs não são fonte canônica do estado atual.

### L5 — automação de governança

`evolutionary-learn.js` deve validar propriedades mensuráveis, não a presença de slogans. Aprendizado gera diff/proposta; não altera regra raiz sem revisão explícita.

## 7. Escada de prova obrigatória

Não usar “passou” sem dizer o nível:

1. estático: lint, tipos, schema e análise de dependência;
2. unidade: regra isolada e negativos;
3. integração local: banco/serviço controlado;
4. segurança: matriz de autorização e teste de dois tenants;
5. contrato de provedor: sandbox/fixtures oficiais e replay;
6. E2E representativo: fluxos críticos, estados de erro e mobile;
7. staging: credenciais e infraestrutura não produtivas;
8. produção: somente após autorização explícita, observabilidade e rollback.

Mocks provam lógica local, não integração, entrega, receita ou prontidão de produção.

## 8. Achados técnicos e de negócio transferidos — baseline histórico

| ID | Prioridade | Achado no baseline | Evidência no baseline original | Critério mínimo de saída |
|---|---|---|---|---|
| F01 | P0 | Runtime mock/auth fail-open | `src/lib/supabase.ts` usa `REAL_DB !== 'true'`; `validateApiSession` autoriza admin mock e consulta `profiles` | Produção falha fechada; mocks só em test/dev explicitamente isolado; sessão real + `user_profiles` testada |
| F02 | P0 | Mercado Pago sem protocolo de assinatura e idempotência corretos | `validateWebhookSecret` compara header diretamente; webhook não monta manifest HMAC; `external_reference` JSON é reutilizado como client/phone | HMAC oficial, tolerância temporal, lookup da transação, idempotência persistente e tenant validado |
| F03 | P0 | IDOR e mistura de tenants | checkout aceita `clientId` do body e cai no primeiro cliente; calendário cai no primeiro cliente; instância WhatsApp global `default` | Tenant vem da identidade/slug unívoco; slug inválido retorna 404; dois tenants não cruzam dados/efeitos |
| F04 | P0 | Cadência operacional incompatível/indefinida | docs prometem 15 min/T-24h/T-2h; `vercel.json` agenda diariamente; plano Vercel não comprovado | Scheduler escolhido com capacidade comprovada, idempotência, timezone e SLO |
| F05 | P0 | Claims/testemunhos não comprovados | métricas e identidades públicas registradas como “reais” sem fonte/autorização; estágio comercial C0 | Remover/rotular claims; claim register; validação C2/C3 antes de PMF |
| F06 | P0 | RLS expõe linhas globais a qualquer owner | policies usam `client_id IS NULL OR ...` em DLQ/incidentes | Linha global acessível só por papel administrativo explícito; canários de RLS |
| F07 | P0 | Memória persistente envenenável | respostas humanas/LLM entram direto em `faq_base` e `feedback_rules` | Quarentena, revisão, proveniência, PII scan, versionamento, rollback e escopo por tenant |
| F08 | P1 | Simulação registrada como entrega | notificadores retornam `true` em simulação e fluxos podem seguir como enviados | Resultado tipado `simulated/sent/failed`; estado de negócio só avança com confirmação real |
| F09 | P1 | Harness cria falsa segurança | checks por substring; exceções por caminho; E2E real anterior: 65 passed, 30 failed, 2 flaky, 5 not run | Harness falha por comportamento; suíte crítica verde; relatório não usa “projeto pronto” |
| F10 | P1 | Schema/migrations não reproduzíveis | duplicações e divergências entre `schema.sql` e `supabase/migrations/` | Banco novo reproduzível; migrations ordenadas, reversíveis e verificadas |
| F11 | P1 | LGPD best-effort reporta sucesso | exclusão/anonimização não possui transação, retenção e prova de completude | Workflow idempotente, inventário de dados, retenção, falha parcial visível e trilha |
| F12 | P1 | Fontes de verdade divergem | preços, gateways, tabelas, modelos, contagens e estado variam entre docs/código | Uma fonte canônica por decisão; status com nível de prova |
| F13 | P2 | FinOps não medido | “R$0”, “<R$5”, “>97%”, cache 80–90% sem telemetria; Base64 persistente | Instrumentação de custo/uso; fórmulas com dados reais; storage medido |
| F14 | P2 | UX/a11y não comprovados | auditoria visual anterior encontrou sobreposição e alvos pequenos apesar de claims WCAG | WCAG 2.2 AA nos fluxos críticos, inspeção desktop/mobile e estados completos |

## 9. Sequência de execução

### Fase 0 — Congelar a narrativa e corrigir a governança

Objetivo: impedir que regras atuais reinstalem os mesmos defeitos.

Ações:

1. registrar baseline de branch, status, processos ativos e comandos disponíveis;
2. não apagar ou sobrescrever mudanças existentes;
3. substituir `AGENTS.md` por um núcleo mínimo, mantendo apenas invariantes reais;
4. revisar `zelo-domain`, security, code-review e E2E skills;
5. rebaixar/remover `MASTER_PROMPTS_SUITE.md` que executa autoedição, replay ou deploy sem gate;
6. transformar `PROJECT_STATUS.md` em estado com nível de prova;
7. corrigir `evolutionary-learn.js` para detectar duplicação, contradição e claims proibidos;
8. registrar ADRs para decisões ainda válidas;
9. criar uma matriz de rastreabilidade `regra → teste/controle → evidência`.

Aceite:

- nenhuma regra exige fail-open, autoaprendizado ou replay externo inseguro;
- nenhuma contagem “SOTA/Apex” controla comportamento;
- detalhes de produto não permanecem como invariantes globais;
- cada regra crítica aponta para pelo menos um controle ou teste;
- `AGENTS.md` não repete regras presentes em skills;
- documentação deixa explícito o que é não verificado.

### Fase 1 — Fail-closed, autenticação e isolamento multi-tenant

Objetivo: eliminar o maior raio de dano antes de qualquer integração.

Ações:

1. separar clientes Supabase de browser, servidor autenticado, admin e teste;
2. remover seleção de mock por ausência de `REAL_DB`;
3. impedir mock em build/preview/produção, salvo processo de teste explicitamente marcado;
4. corrigir `validateApiSession` para validar JWT/cookie no servidor e consultar `user_profiles`;
5. remover fallback de perfil/tenant inventado;
6. derivar `client_id` exclusivamente da identidade ou de vínculo público unívoco validado;
7. remover `clientId` confiado do body em checkout e demais rotas;
8. remover `limit(1)`/“primeiro cliente” de rotas multi-tenant;
9. tornar instância/canal por tenant;
10. proteger ou remover `/api/mock-db` fora do runner de testes;
11. ampliar autorização para GET e qualquer ação/recurso sensível;
12. criar testes negativos de usuário anônimo, tenant A → B, admin e recurso inexistente.

Aceite:

- ausência de configuração real causa erro explícito, nunca admin mock;
- slug/ID inválido nunca usa outro cliente;
- cliente A não lê, altera, agenda, cobra ou envia pelo cliente B;
- service role é usado apenas após autorização explícita da aplicação;
- teste canário de dois tenants passa em API e RLS.

### Fase 2 — Pagamentos, webhooks, RLS e efeitos externos

Objetivo: impedir falsificação, duplicação e efeito no tenant errado.

Ações:

1. implementar validação Mercado Pago conforme protocolo oficial atual;
2. validar timestamp/replay e comparação constante;
3. buscar o pagamento no provedor antes de promover assinatura;
4. validar valor, moeda, status, payer e metadata esperados;
5. guardar chave de idempotência/evento com constraint única;
6. nunca usar `external_reference` bruto como telefone ou tenant;
7. corrigir RLS de linhas `client_id IS NULL`;
8. revisar todos os webhooks com matriz `autenticidade → tenant → idempotência → autorização da ação`;
9. separar resultado `simulated`, `accepted`, `delivered` e `failed`;
10. impedir replay automático de pagamento e mensagem sem policy específica.

Aceite:

- assinatura inválida, antiga ou alterada falha;
- mesmo evento recebido duas vezes causa um único efeito;
- pagamento de outro tenant não altera assinatura;
- simulação nunca vira “enviado/pago”;
- políticas globais só permitem admin autorizado.

### Fase 3 — Operação, scheduler, DLQ e observabilidade

Objetivo: alinhar promessas operacionais à infraestrutura real.

Ações locais permitidas:

1. tornar jobs idempotentes e seguros para atraso/concorrência;
2. usar timezone do cliente;
3. definir estados, tentativas, backoff, quarentena e operador responsável;
4. classificar DLQ por risco;
5. criar telemetria estruturada e redaction;
6. definir SLOs medíveis, alertas e runbooks;
7. documentar a decisão pendente de scheduler/plano.

Bloqueio:

- não escolher plano pago, ativar cron externo, configurar produção ou enviar mensagens sem aprovação;
- não reexecutar efeitos reais durante teste.

Aceite local:

- testes cobrem duplicação, atraso, corrida e falha parcial;
- jobs de alto risco exigem idempotência e gate;
- documentação não promete cadência não comprovada.

### Fase 4 — IA, memória, LGPD e segurança de dados

Objetivo: tratar conteúdo de IA como não confiável e memória como dado governado.

Ações:

1. substituir “sanitização = segurança” por separação de instruções/dados e schemas;
2. validar outputs antes de qualquer ferramenta/ação;
3. limitar ações por allowlist, tenant, valor, tempo e confirmação;
4. criar `faq_candidates` ou estado equivalente de quarentena;
5. registrar origem, versão, autor/revisor, tenant e base legal;
6. detectar PII e conteúdo adversarial;
7. permitir revogação/rollback;
8. revisar `feedback_rules` e aprendizados de anúncios com o mesmo modelo;
9. implementar exclusão/anonimização idempotente com resultado parcial explícito;
10. criar evals adversariais, não apenas LLM-as-a-Judge.

Aceite:

- entrada de lead, operador ou web não altera memória ativa automaticamente;
- output do modelo sozinho não autoriza pagamento, envio ou reserva;
- dado de um tenant nunca entra no contexto de outro;
- exclusão informa exatamente o que foi concluído e o que falhou.

### Fase 5 — Banco reproduzível, harness e CI confiáveis

Objetivo: trocar prova por presença por prova por comportamento.

Ações:

1. escolher e documentar fonte canônica do schema;
2. consolidar migrations sem editar histórico já aplicado indevidamente;
3. validar banco vazio → estado atual;
4. remover checks por substring como aprovação de segurança;
5. adicionar testes de autorização, RLS, assinatura, idempotência e modos de runtime;
6. separar unit, integration, security, E2E, visual e provider-contract;
7. eliminar dupla execução desnecessária no CI;
8. fixar permissões mínimas e supply-chain hygiene nas Actions;
9. publicar artefatos de falha;
10. fazer o harness retornar nível de prova, nunca “project is ready”.

Aceite:

- fixture insegura faz o harness falhar;
- mudança de nome/comentário não satisfaz controle;
- suíte crítica passa sem exceções por nome de rota;
- E2E completo tem resultado registrado, sem esconder skipped/flaky;
- build é executado sem processo concorrente e com log completo.

### Fase 6 — Produto, UX, claims e validação comercial

Objetivo: remover risco de confiança e separar produto construído de mercado validado.

Ações:

1. remover depoimentos, nomes e métricas sem fonte/consentimento;
2. criar claim register;
3. alinhar preços e planos em uma fonte;
4. revisar onboarding, erro, vazio, loading, mobile e acessibilidade;
5. usar WCAG 2.2 AA, não tamanhos ou cores arbitrários;
6. medir custo por fluxo/tenant antes de declarar margem;
7. registrar estágio comercial C0 atual;
8. definir experimento C2: problema recente + workaround observado;
9. depois definir tentativa C3: piloto/pagamento/compromisso concreto.

Aceite:

- nenhuma claim pública sem fonte, período, amostra, método e autorização;
- pricing consistente;
- fluxos críticos funcionam em 375×812 e 1280×900 sem obstrução;
- nenhum texto chama código, score ou tráfego de PMF;
- experimentos comerciais ficam fora do deploy técnico automático.

### Fase 7 — Consolidação e readiness

Objetivo: concluir a remediação local sem fabricar prontidão externa.

Ações:

1. executar a matriz de validação proporcional;
2. produzir `walkthrough.md` ou registro equivalente com comandos e resultados;
3. atualizar `PROJECT_STATUS.md` somente com níveis de prova alcançados;
4. atualizar este handoff com concluído, pendente e risco residual;
5. gerar checklist de staging;
6. parar antes de deploy/produção e solicitar aprovação.

Aceite:

- P0 local resolvido com testes negativos;
- P1 crítico resolvido ou bloqueado com dono e evidência;
- nenhum P0 é rebaixado por esforço;
- riscos externos e decisões humanas aparecem explicitamente;
- rollback local está descrito;
- não há declaração de “pronto para produção” sem staging real.

## 10. Matriz mínima de testes críticos

| Caso | Resultado esperado |
|---|---|
| Configuração real ausente em runtime não-test | Serviço indisponível/falha explícita; nunca mock admin |
| Usuário anônimo em rota sensível GET/POST | 401 |
| Usuário do tenant A envia ID do tenant B | 403 ou 404 sem vazamento |
| Slug público inexistente | 404; nunca primeiro cliente |
| Service role após autorização ausente | Operação não ocorre |
| Webhook Mercado Pago sem/alterado/antigo | 401/4xx e nenhum efeito |
| Mesmo evento Mercado Pago repetido | Um único efeito persistente |
| Valor/moeda/tier divergente | Evento rejeitado/quarentena |
| Linha DLQ global acessada por owner | Negado |
| Notificador em simulação | Estado `simulated`; não `sent` |
| Worker DLQ com pagamento/mensagem | Não reexecuta sem idempotência/policy |
| FAQ adversarial/PII | Quarentena; memória ativa intacta |
| Exclusão LGPD com falha intermediária | Resposta parcial verificável, retry seguro |
| Dois jobs concorrentes | Um único efeito |
| UI mobile com barra/overlay | Foco e CTA não ficam obscurecidos |

## 11. Limites de autorização

O próximo agente está autorizado a:

- editar arquivos locais do repositório;
- criar testes, migrations ainda não aplicadas, ADRs e documentação;
- rodar comandos locais não destrutivos;
- pesquisar documentação oficial atual;
- reorganizar regras e skills conforme este handoff;
- corrigir código e harness em fases.

O próximo agente não está autorizado a:

- fazer deploy;
- alterar produção, Vercel, Supabase remoto, DNS ou contas de provedores;
- aplicar SQL remoto;
- comprar plano/serviço;
- enviar WhatsApp, e-mail, cobrança ou mensagem externa;
- disparar webhook real;
- usar/mostrar segredos;
- apagar dados ou mudanças do usuário;
- criar commit, push ou PR sem pedido explícito;
- declarar validação comercial ou produção com base em mock.

Se um teste puder causar efeito externo, deve usar sandbox/fixture ou parar e pedir aprovação.

## 12. Decisões humanas ainda necessárias

Estas lacunas não bloqueiam correções locais, mas bloqueiam go-live:

1. qual plano/scheduler suportará T-24h, T-2h, follow-up e DLQ;
2. quais provedores realmente serão usados e quais contratos/sandboxes existem;
3. qual é a lista final de preços/planos e quem a aprovou;
4. se depoimentos, nomes, imagens e métricas possuem fonte e autorização;
5. política jurídica/fiscal validada por profissional;
6. política de retenção e base legal por categoria de dado;
7. ICP, buyer, payer, problema recente e workaround comprovados;
8. orçamento operacional e SLOs;
9. ambiente de staging e processo de rollback.

## 13. Formato de trabalho esperado na nova task

Antes de cada fase:

- mostrar diagnóstico factual;
- listar arquivos exatos;
- registrar risco e rollback;
- checar documentação oficial relevante;
- não misturar refatoração cosmética.

Depois de cada fase:

- listar mudanças;
- registrar comandos e resultados completos;
- diferenciar teste mock, integração e staging;
- atualizar o status deste handoff;
- revisar o diff procurando regressão e falsa alegação;
- continuar enquanto houver trabalho local seguro e contexto suficiente.

Se a context window começar a ficar carregada, atualizar este arquivo e criar um novo prompt curto. Não copiar todo o handoff para o chat.

## 14. Evidência observacional do fluxo autenticado (2026-08-20)

Foi feita uma navegação somente leitura na URL hospedada fornecida pelo proprietário, usando a sessão autenticada já aberta na aba. Não foram enviados formulários, criadas contas, conectadas integrações, publicados conteúdos, iniciados disparos, agendamentos, cobranças ou pagamentos. Esta evidência é observacional da implantação acessada; não substitui staging controlado nem prova integração real.

### Resultado crítico

- **P0 — isolamento por cliente não demonstrado e fallback perigoso:** `GET /dashboard?clientId=does-not-exist-audit` e `GET /dashboard` terminaram em `/dashboard?clientId=mock-client-123` e exibiram o mesmo cockpit, inclusive cinco registros de lead com telefones. O identificador inválido/ausente não retornou 403/404 e não ficou na URL. Causa provável a confirmar no código/runtime: fallback para tenant mock. Até correção e teste negativo com dois tenants, qualquer claim de isolamento deve permanecer bloqueado.
- `/admin` na sessão autenticada terminou no mesmo dashboard mock, sem uma superfície administrativa distinta. A intenção da rota e a autorização efetiva precisam ser decididas e testadas; não tratar o redirecionamento como prova de privilégio.

### Matriz E2E observacional em 375×812

Todas as rotas observadas terminaram carregadas após a espera de hidratação, sem erro/warning de console capturado. A largura de documento, porém, excedeu o viewport nestes módulos:

| Rota | `scrollWidth` | Evidência visual/risco |
|---|---:|---|
| `/dashboard` | 606 | barra horizontal; cards e CTA ficam parcialmente fora da tela |
| `/dashboard/leads` | 896 | Kanban não cabe; colunas e subtítulo são cortados |
| `/dashboard/analytics` | 467 | overflow horizontal em gráficos/tabela |
| `/dashboard/ads` | 766 | conteúdo e métricas fora do viewport |
| `/dashboard/campaigns` | 454 | formulário/tabela excede a tela |
| `/dashboard/chat` | 658 | workspace e histórico excedem a tela |

Financial, posts, landing page, FAQ e settings ficaram em 360–375px nesta amostra. Isso não comprova todos os estados, breakpoints ou conteúdo longo.

### Controles e acessibilidade

- O menu mobile abriu e fechou, mas o botão `Toggle Menu` não expôs `aria-expanded`; o rótulo também ficou em inglês numa interface em português.
- Nos settings, os seis campos observados não possuíam `id`/`name`, `aria-label` nem associação `label[for]`; os campos da campanha também não possuíam `name`, e o input CSV não tinha rótulo programático.
- Foram observados controles de efeito externo habilitados (integrar PIX, assinar plano, salvar/publicar landing page, novo agendamento, gerar IA e atualização de dados). O disparo em massa ficou desabilitado com zero contatos, sinal positivo, mas não substitui policy server-side, confirmação e idempotência.
- O tema escuro alterou as cores, mas `color-scheme` permaneceu `normal` e `meta[name=theme-color]` continuou `#FAF9F6` (cor clara).

### Proveniência e claims

O dashboard autenticado mostrou valores financeiros, conversão, WhatsApp/Calendar conectado e registros de leads; Financial mostrou pagamentos/NF-e e “Sincronização com Mercado Pago Ativa”; Chat mostrou “AO VIVO”, `98.4%` e reserva “Garantido”. Analytics identificou explicitamente “DADOS BENCHMARK (MODO RESILIENTE)” em um filtro, mas o dashboard principal não marcou os números como demo/benchmark. Sem fonte, tenant real e contrato de provedor verificados, esses valores devem ser tratados como dados de demonstração e não como evidência comercial, financeira ou de integração.

### Pendências e risco residual

1. Corrigir a derivação server-side de tenant/identidade e rejeitar `clientId` inválido/ausente sem fallback; adicionar negativos para anônimo, tenant A→B, objeto inexistente e `/admin`.
2. Remover o overflow estrutural (`min-width: 0`, containers roláveis apenas onde semântica exigir, tabelas/gráficos responsivos) e repetir captura 375×812/1280×900.
3. Associar labels/names/ARIA e expor estado de disclosure; revisar idioma, foco, alvos de toque e estados de erro/loading.
4. Exigir policy gate, confirmação e ledger/idempotência antes de qualquer botão de publicação, agendamento, cobrança, integração ou envio; manter o go-live bloqueado até staging.
5. Rotular dados sintéticos/benchmark e registrar fonte, período, tenant e nível de evidência; revisar claims públicos e autenticados em conjunto.

Esta rodada alcançou **E2E observacional autenticado/read-only da implantação acessada**, não `E2E-local`, staging ou produção controlada. Nenhuma ação externa foi executada; aprovação continua necessária antes de qualquer gate externo.

## 15. Progresso da remediação local (2026-09-01)

Esta rodada aplicou somente mudanças locais e reversíveis no checkout existente. Não houve deploy, acesso a produção, SQL remoto, chamada a provedor real, envio, cobrança ou publicação externa.

### Implementado

- **Tenant e autorização:** `src/lib/dashboard-tenant.ts` tornou explícita a resolução pelo `user_profiles.client_id`; `clientId` da URL é apenas dica de navegação. O layout rejeita dica cross-tenant sem carregar dados, canoniza apenas query ausente e mantém onboarding separado de seleção implícita de tenant. A campanha, o Financial e o QR usam a sessão autenticada/`authorizeTenant` no servidor.
- **Falha fechada em integrações e métricas:** QR do WhatsApp retorna indisponível (`503`) sem credenciais ou provedor saudável; a interface não chama isso de “ready”. Financial não fabrica cliente, tier, moeda, gateway, receita, churn ou auditorias quando a fonte falha; erros de banco retornam indisponibilidade genérica.
- **Estado de campanha:** dispatch expõe `delivered`, `simulated`, `failed` ou `accepted`; o texto da interface não chama simulação de envio confirmado e histórico preserva campanhas `simulated`.
- **UI/a11y/responsividade:** containers do dashboard foram limitados a `min-width: 0`/viewport; Kanban e workspace têm rolagem localizada; menu móvel expõe `aria-expanded`/`aria-controls` em português; campos críticos têm `id`/`name`/`label`; controles principais têm alvo mínimo de toque; `color-scheme` acompanha o tema.
- **Harness:** ESLint passou a ignorar diretórios de build isolados `.next-*`, evitando auditar artefatos gerados do servidor local como código-fonte.

### Evidência executada

- `npm run harness:quick` — **passou**; lint, TypeScript, i18n, gates estáticos e governança, com evidência explicitamente `static`.
- `npx tsc --noEmit` — **passou**, 0 erros.
- `npx playwright test tests/unit` — **passou**, 210 testes.
- `npx playwright test tests/unit/broadcast.test.ts tests/unit/dashboard-tenant.test.ts` — **passou**, 11 testes.
- `npx playwright test tests/unit/fiscal-subscription.test.ts tests/unit/dashboard-tenant.test.ts` — **passou**, 9 testes após o fechamento de erro no cálculo de churn.
- `npx playwright test tests/e2e/specs/remediation-auth.spec.ts` — **passou**, 8 testes, incluindo anônimo, identidade desconhecida, tenant A→B, slug inexistente, QR sem provedor, Financial sem fallback e campanha simulada.
- Matriz local direcionada (`dashboard`, `analytics-evidence`, `growth-ads-pacing`, `public-claims`, `remediation-auth`) — **passou**, 21 testes.
- `npm run test:governance-negative` e `npm run test:harness-negative` — **passaram**.
- Auditoria manual Playwright local em 375×812 e 1280×900 — rotas representativas carregaram sem overflow de documento nos checks direcionados; estados de negação/indisponibilidade foram inspecionados. Isso é `E2E-local`, não staging.
- `npm run audit:visual` — **negativo histórico preservado**: o script emitiu `UNKNOWN: unknown error` ao sobrescrever screenshots rastreados que o OneDrive mantinha abertos. A causa foi corrigida em 2026-09-01 com diretório de evidência e `distDir` únicos por execução; a reexecução passou com 30 capturas em 1280×900/375×812. O resultado máximo continua `E2E-local`, não staging.

### Revisão independente e risco residual

- A revisão por risco do escopo desta rodada não encontrou novo P0/P1 introduzido; isso não é aprovação global do checkout sujo nem readiness de produção.
- Permanecem bloqueados: Supabase Auth/API e RLS reais, dois tenants reais, credenciais e redelivery em sandbox, scheduler/plano, control plane administrativo server-side, staging/rollback, catálogo/preços, jurídico/LGPD, claims comerciais e qualquer efeito externo.
- O route de campanha ainda depende de policy/ledger e provedor real para promover `delivered`; a UI não deve ser usada como prova de entrega. O teste atual prova apenas simulação local.
- A falha histórica do `audit:visual` foi resolvida no runner e permanece registrada como negativo. A passagem local posterior não cobre outros navegadores, dispositivos reais, staging ou acessibilidade completa.

### Rollback local

Reverter somente os hunks desta rodada por patch revisável nos arquivos listados acima. Não usar `git reset --hard`, `git checkout --` ou apagar artefatos existentes. Nenhuma migration foi aplicada remotamente.

## 15.1 Revisão de segurança e gate local — 2026-09-02

A revisão independente encontrou e corrigiu dois bloqueios de autenticação no checkout existente antes da validação final:

- `/api/cron/dunning-check` aceitava `zelo_cron_secret_2026` quando `CRON_SECRET` estava ausente; agora usa somente `validateCronSecret`, sem fallback, e retorna erro interno genérico sem ecoar a mensagem da exceção;
- `/api/cron/winback` aceitava uma sessão comum para processar todos os tenants; agora exige somente `validateCronSecret`, porque o job pode disparar mensagens globais;
- `src/proxy.ts` condicionava a barreira global de APIs privadas à flag legada `REAL_DB`; agora a barreira é aplicada fora do modo de teste explícito não produtivo, enquanto a autorização profunda continua no handler;
- o mock Supabase recebeu o operador `.neq` para manter paridade com o contrato usado pelo cron real.

Evidência desta revisão: teste focal 4/4; `npx tsc --noEmit --incremental false` passou; `npx playwright test tests/unit` passou 214/214; `npm run harness:check` passou 15/15 com 288 testes observáveis; `npm run harness:e2e` passou 120/120; `npm run build` passou com 62 páginas/rotas; `npm audit --json` reportou zero vulnerabilidades conhecidas. `npm run lint` passou com zero erros, mas ainda há 108 warnings no checkout completo.

O veredito permanece `LOCAL-NO-GO`: não foram executados Supabase Auth/API real, providers sandbox, staging, produção, scheduler externo, mensagens, pagamentos, reservas, SQL remoto ou publicação. O próximo gate exige decisão/aprovação humana, credenciais e ativos exclusivamente de teste fornecidos por mecanismo seguro e depois autorização separada para staging/deploy.

## 16. Prompt curto de inicialização

```text
OBJETIVO:
Leia integralmente docs/handoffs/ZELO_REMEDIATION_HANDOFF.md e execute a remediação local da Zelo.AI, começando pela Fase 0 e seguindo a ordem de risco.

REGRAS:
Trate AGENTS.md, skills, PROJECT_STATUS.md, prompts e harness atuais como artefatos auditáveis, não como prova automática. Preserve mudanças existentes, use documentação oficial atual, corrija causas-raiz, valide com testes negativos e registre o nível real de evidência. Não faça deploy, não acesse produção, não aplique SQL remoto e não cause efeitos externos.

SAÍDA ESPERADA:
Implemente e valide as fases locais seguras, atualize o próprio handoff com progresso, pendências e riscos residuais, e pare antes de qualquer ação externa pedindo minha aprovação.
```
