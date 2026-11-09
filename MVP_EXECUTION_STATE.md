# Zelo.AI — MVP execution state

Snapshot: 2026-09-22

## Ação 5 — gate do provider Evolution sandbox (2026-09-21, execução atual)

- `ACTION_STATUS=WAITING_EXTERNAL`: o preflight Evolution terminou bloqueado antes da rede; nenhum provider adicional foi configurado e Meta, Asaas, Mercado Pago, Calendar e Gemini permaneceram fora desta missão.
- `PROVIDER=evolution`.
- `PROVIDER_DRY_RUN=BLOCKED`: `npm.cmd run preflight:sandbox -- --provider=evolution` saiu com código 1 porque o ativo dedicado não está configurado/atestado no `.env.sandbox.local`.
- `PROVIDER_READONLY=NOT_RUN_BLOCKED`: a probe não foi executada, pois o dry-run não passou. O contrato local permite somente `GET /instance/connectionState/{instance}`, com HTTPS, host exato, redirects desabilitados e resposta limitada.
- `CONTRACT_FIXTURE=PASS`: o teste isolado de contrato Evolution passou (`1 passed`), sem rede e sem efeito externo.
- `EVIDENCE=estático + contrato-fixture + segurança-local`; não há evidência `provider-sandbox-readonly`.
- `BLOCKER=EVOLUTION_SANDBOX_DEDICATED_ASSET_NOT_CONFIGURED`: falta um ativo Evolution dedicado/atestado, com host HTTPS/host esperado, instância nomeada válida e chave de API dedicada. Este é o único bloqueio real desta ação; nenhum valor secreto foi lido, impresso ou alterado.
- Rollback: não houve mudança externa, criação de conta/instância/chave, login, QR, contato, mensagem, webhook ou efeito de negócio; para desfazer esta retomada local, remover somente esta seção do ledger e preservar todo o restante da árvore.
- `NEXT_PROMPT=5`.
- Estado da máquina desta ação: `providerSandbox=WAITING_EXTERNAL`, `mvpStatus=WAITING_EXTERNAL`, `productionStatus=NOT_AUTHORIZED`.

## Retomada da Ação 5 — confirmação de ausência de sandbox (2026-09-22)

- `ACTION_STATUS=WAITING_USER`; o proprietário confirmou que não possui instância Evolution sandbox dedicada existente.
- `PROVIDER=evolution`; Meta, Asaas, Mercado Pago, Calendar e Gemini continuam fora do escopo.
- `PROVIDER_DRY_RUN=BLOCKED`: repetido `npm.cmd run preflight:sandbox -- --provider=evolution`, saída 1, sem rede. Faltam atestação de instância dedicada, URL HTTPS, chave, nome válido da instância e host esperado.
- `PROVIDER_READONLY=NOT_RUN_BLOCKED`: sem probe; somente o GET read-only de estado de conexão permanece permitido após dry-run aprovado.
- `BLOCKER=EVOLUTION_SANDBOX_DEDICATED_ASSET_NOT_CONFIGURED`: não existe ativo dedicado/atestado com host HTTPS, instância e chave próprios. É o único bloqueio do gate Evolution.
- A página de cadastro Oracle Always Free foi aberta apenas como possível infraestrutura auxiliar sem domínio; nenhum dado foi enviado, conta ou VM criada, nem plano pago selecionado. O usuário deve preencher dados pessoais diretamente na página e parar antes da criação da conta; confirmação será solicitada imediatamente antes desse passo. Isso não altera o provider do MVP.
- Rollback: nenhuma alteração local de credencial nem efeito externo; fechar a aba de cadastro encerra a preparação. Não houve criação de conta/instância/chave, túnel, QR, contato, mensagem ou webhook.
- `NEXT_PROMPT=5`; produção continua `NOT_AUTHORIZED`.

## Retomada gerenciada — RLS liberado, tenant A/B e APIs protegidas (2026-09-21)

- `ACTION_STATUS=DONE`: o proprietário executou no `Zelo Auth Sandbox` o grant mínimo preparado: `grant execute on function private.get_user_client_id(uuid) to authenticated;`. O SQL Editor confirmou `Success. No rows returned`. Não foram criadas tabelas, funções, contas, redirects ou providers adicionais.
- `AUTH_LOCAL=PASS`: TypeScript passou; os 8 testes focados de Auth/tenant/segredo passaram; o dashboard foi ajustado para falhar fechado e o endpoint de métricas passou a usar o bearer autenticado para leituras tenant-scoped, sem fallback para uma chave administrativa incompatível.
- `AUTH_MANAGED=PASS`: login real, refresh, logout, perfil sem fallback anônimo, `/account`, `/admin`, primeira empresa e isolamento A/B foram observados no sandbox existente, sem mock.
- `PROVISIONING=PASS_PERSISTED`: o RPC real `provision_first_company` respondeu `201` para dados sintéticos; após o grant, o dashboard carregou o tenant pertencente à sessão, confirmando persistência e vínculo do perfil sem mock.
- `FIRST_COMPANY=PASS`: primeira empresa persistida no sandbox e visível somente pela sessão autenticada correspondente.
- `APIS_PROTECTED=PASS_FOCAL`: `/account` abriu autenticado e `/api/dashboard/stats?clientId=<tenant da sessão>` respondeu `200` duas vezes; acesso sem sessão já havia sido bloqueado. O endpoint agora usa cliente request-scoped com RLS.
- Lacuna separada, fora do gate Auth/tenant: rotas administrativas antigas que ainda usam `supabaseAdmin` receberam `Invalid API key` do sandbox. Nenhum valor de chave foi lido ou exposto; a rota focal foi corrigida sem depender desse segredo. Essas rotas não foram promovidas a PASS nesta ação.
- O schema mínimo não contém `chat_sessions`; o dashboard não inventa sessões e informa explicitamente essa lacuna, enquanto as métricas disponíveis continuam carregando. Isso não bloqueia Auth/tenant, mas limita a prova da função de atendimento.
- `TENANT_AB=PASS`: foi criado o tenant sintético B (`auth-sandbox-b`) no sandbox; a sessão autenticada de A tentou acessar B e recebeu `Cliente não encontrado`, sem carregar dados do outro tenant. O retorno foi restaurado ao tenant A, que continuou carregando normalmente.
- Recuperação de senha: `USER_REPORTED` pelo proprietário; nenhum e-mail, token, senha ou OTP foi lido ou registrado.
- Rollback remoto, somente se necessário e com aprovação: `revoke execute on function private.get_user_client_id(uuid) from authenticated;` e remoção do tenant sintético B por seu slug, se a limpeza for desejada. Rollback local limitado aos arquivos alterados desta retomada, preservando mudanças preexistentes.
- `NEXT_PROMPT=4`; o MVP continua separado dos gates de provider Evolution, staging e produção, que permanecem fora desta ação.

## Retomada gerenciada — sessão real, provisioning persistido e bloqueio RLS (2026-09-21)

- `ACTION_STATUS=WAITING_USER`: o próximo passo exige somente executar um grant mínimo já preparado no SQL Editor do projeto existente `Zelo Auth Sandbox`; nenhuma alteração remota foi executada nesta retomada.
- `AUTH_LOCAL=PASS`: `next dev` permanece em `127.0.0.1:3005`; TypeScript passou; os 8 testes focados de Auth/tenant/segredo passaram; o fallback local de erro de tenant foi corrigido para falhar fechado.
- `AUTH_MANAGED=PARTIAL`: login real por senha observado; refresh preservou a sessão; logout e retorno a `/login` já observados; perfil `user_profiles` presente sem fallback anônimo; `/account` e `/admin` abriram autenticados. Ainda não é `PASS` porque a leitura do tenant está bloqueada pelo Supabase.
- `PROVISIONING=PARTIAL_PERSISTED`: o envio sintético da primeira empresa `Auth Sandbox A` retornou HTTP `201` pelo RPC gerenciado `provision_first_company`, com resultado persistido/reutilizável no contrato da API. A confirmação visual pós-criação ficou bloqueada pela leitura RLS; nenhuma gravação parcial ou segredo foi exposto.
- `FIRST_COMPANY=PARTIAL`: criação real aceita pelo sandbox, mas a tela não pode confirmar o tenant até a política RLS voltar a executar.
- `TENANT_AB=NOT_RUN_BLOCKED`: o negativo A→B ainda não foi executado; depende da leitura do tenant A e de uma segunda identidade/tenant somente quando isso for indispensável.
- O erro atual é fechado e reproduzível: `42501 permission denied for function get_user_client_id` ao consultar `public.clients` como `authenticated`. Antes dele, dois campos opcionais incompatíveis (`logo_url` e `brand_identity`) foram removidos do select local; o schema remoto não foi recriado nem alterado.
- Correção local adicional: `src/app/dashboard/layout.tsx` não mostra mais “sua conta não tem empresa” quando a consulta falha; informa que a sessão é válida, mas a leitura do tenant está bloqueada, sem dados de outra empresa.
- Preflight offline atual: `0 aceitas, 18 não verificadas, 0 inválidas`; o runner não carrega `.env.local` nem faz rede. Isso é somente evidência estática e não contradiz o runtime autenticado carregado pelo servidor.
- Gap externo mínimo preparado, sem execução: `grant execute on function private.get_user_client_id(uuid) to authenticated;`. Esse grant não cria tabela, função, conta, redirect ou provider; é necessário para as políticas RLS existentes poderem autorizar o próprio tenant.
- Rollback: nenhuma alteração remota para desfazer; localmente, reverter apenas `src/app/dashboard/layout.tsx` e `src/lib/client-safe-fields.ts` se a correção precisar ser retirada, preservando todas as mudanças anteriores do usuário.

## Machine status

- `actionStatus`: `DONE`
- `localEvidence`: `PASS`
- `evidenceFreshness`: `FRESH_CURRENT_HEAD`
- `releaseStatus`: `NOT_CANDIDATE`
- `mvpRealFlow`: `PARTIAL`
- `mvpStatus`: `WAITING_EXTERNAL`
- `productionStatus`: `NOT_AUTHORIZED`
- `requiredProvider`: `Evolution`
- `supabaseRemote`: `PASS`
- `authManaged`: `PASS`
- `providerSandbox`: `WAITING_EXTERNAL`
- `staging`: `WAITING_EXTERNAL`

## Retomada gerenciada — diagnóstico seguro do erro de login (2026-09-21)

- A tela local exibiu a mensagem genérica de falha depois de uma tentativa com o usuário; a mensagem não prova senha incorreta, porque `src/app/login/page.tsx` descartava o motivo retornado pelo Supabase e tratava qualquer exceção como credencial inválida.
- Foi adicionada classificação segura em `src/lib/auth-error.ts` para distinguir credencial/conta do sandbox, e-mail não confirmado, limite de tentativas, chave pública rejeitada, rede e runtime não configurado. Nenhuma mensagem bruta, e-mail, token ou chave é renderizada ou registrada; o log de desenvolvimento retém somente categoria, status e código limitado do provedor.
- A tela de login foi recarregada em `http://127.0.0.1:3005/login`; não há erro pendente e a configuração pública já havia sido recarregada pelo `next dev` sem imprimir `.env.local`.
- Evidência local da correção: teste focal `tests/unit/auth-error.test.ts` — 3/3; ESLint focal — 0 erros (o arquivo de teste é ignorado pela configuração); TypeScript sem erros. Nível: `unidade + estático`.
- Próximo gate único: o proprietário precisa repetir o login uma vez na tela, sem enviar credenciais ao chat. A nova mensagem determinará a causa real; até lá `AUTH_MANAGED=WAITING_USER`, `FIRST_COMPANY=NOT_RUN` e `TENANT_AB=NOT_RUN` permanecem corretos.
- Rollback: reverter somente a alteração local de diagnóstico em `src/lib/auth-error.ts`, `src/app/login/page.tsx` e `tests/unit/auth-error.test.ts`; nenhum estado remoto foi alterado.

## Retomada gerenciada — Auth sandbox rejeita credencial (2026-09-22)

- Após a nova tentativa na tela, a mensagem classificada foi `invalid_credentials`: a requisição alcançou o Auth gerenciado do sandbox e recebeu rejeição de e-mail/senha, não erro de rede, runtime ou chave pública.
- O resultado prova o endpoint/Auth ativo e torna improvável a hipótese de URL/chave incompatíveis; não prova, sozinho, que o endereço usado exista no sandbox. As hipóteses abertas são conta criada em outro projeto ou senha diferente da cadastrada no sandbox.
- Não foi lido, registrado ou repetido o endereço informado na tela; nenhum token, senha ou chave foi acessado. Nenhuma conta, senha, schema, redirect ou configuração remota foi criada/alterada.
- Próximo gate humano único: conferir na dashboard do `Zelo Auth Sandbox` em **Authentication → Users** se a própria conta aparece. Se aparecer, usar manualmente **Esqueci minha senha** na aplicação para redefinição; se não aparecer, parar antes de criar nova conta e relatar a ausência. `AUTH_MANAGED=WAITING_USER`, `FIRST_COMPANY=NOT_RUN` e `TENANT_AB=NOT_RUN` permanecem corretos.
- Rollback: sem efeito remoto; manter a classificação segura local e o sandbox preservado.

## Retomada gerenciada — recuperação informada pelo proprietário (2026-09-22)

- O proprietário informou que concluiu a recuperação da senha. Nenhuma senha, token, link ou conteúdo de e-mail foi lido ou registrado pelo agente.
- A tela local foi deixada em `http://127.0.0.1:3005/login` para a nova tentativa com a senha recém-definida.
- A recuperação permanece `USER_REPORTED`, não `PASS`: ainda falta observar login real, sessão, perfil, criação da empresa e isolamento A/B. `AUTH_MANAGED=WAITING_USER`, `FIRST_COMPANY=NOT_RUN` e `TENANT_AB=NOT_RUN` continuam corretos.
- Rollback: nenhum efeito remoto adicional; preservar o sandbox e a classificação segura local.

## Workspace

- Workspace: `<WORKSPACE_ROOT>`
- Branch: `codex/mvp-unified-20260920`
- HEAD at branch creation: `01c80fb82b6ee3e0cf6cd1237b3ed419aa9ac7c6`
- `origin/main` at inspection: `01c80fb82b6ee3e0cf6cd1237b3ed419aa9ac7c6`
- Release-candidate reference for comparison: `7df9fc9f1d87ea49bd10f0d1fbad4ed6aa7f86ef`
- Worktrees: only the current workspace worktree was present.

## Objetivo do MVP

Fechar um candidato local conservador para um piloto fechado, com um único fluxo vertical demonstrável e sem efeitos externos:

1. login real ou Auth gerenciado de teste;
2. criação da primeira empresa;
3. entrada no tenant correto;
4. função principal do produto no tenant;
5. persistência real no runtime local controlado;
6. negativo explícito de tenant A tentando acessar dados de tenant B;
7. provider indispensável somente se existir sandbox dedicado, atestado e aprovado.

O candidato não promove mock, fixture ou código presente a Supabase gerenciado, provider, staging, produção, receita ou conformidade jurídica.

## Ação 1 — consolidação do release candidate (2026-09-20)

### Inventário observado

- Branch confirmada: `codex/mvp-unified-20260920`; `HEAD` e `origin/main`: `01c80fb82b6ee3e0cf6cd1237b3ed419aa9ac7c6`.
- `git worktree list` confirmou somente este worktree; não foi criado branch, worktree, clone ou pasta paralela.
- Árvore por arquivo: 191 modificados, 1 deletado e 1.336 não rastreados — 1.528 entradas em `git status --porcelain=v1 --untracked-files=all`; não há mudanças staged. O `mvp:readiness` agrega a mesma árvore em 347 entradas colapsadas.
- `git diff --stat`: 192 arquivos rastreados, 8.877 inserções e 11.051 remoções; nenhum arquivo foi descartado.
- `7df9fc9f1d87ea49bd10f0d1fbad4ed6aa7f86ef` resolve para `codex/ci-sandbox-validation-20260913`, quatro commits à frente de `HEAD` (`5191ec9`, `8d521cb`, `12e12d9` e `7df9fc9`). É referência histórica; não houve merge, cherry-pick ou promoção.
- Arquivos `.env*` não foram lidos nem impressos. A reexecução de `npm.cmd run mvp:readiness` em `2026-09-20 20:38:53 -03:00` terminou com `ACTION_STATUS=DONE`, `LOCAL_EVIDENCE=PASS`, `EVIDENCE_FRESHNESS=FRESH_CURRENT_HEAD`, `RELEASE_STATUS=NOT_CANDIDATE`, `MVP_STATUS=WAITING_EXTERNAL` e `PRODUCTION_STATUS=NOT_AUTHORIZED`.

### Escopo incluído no MVP conservador

- Login/Auth local explicitamente isolado, callback PKCE, entrada no dashboard e resolução do tenant pelo perfil autenticado.
- Criação da primeira empresa com aceite/idempotência, persistência local controlada e negativo explícito de tenant A tentando acessar tenant B.
- Função principal de atendimento/conversa em modo simulado, com estados de entrega explícitos; Evolution só pode entrar como provider essencial depois de sandbox dedicado, atestado e aprovado.
- Rollback e operação mínima documentados, sem promover mocks, fixtures, screenshots ou código presente a integração externa.

### Escopo excluído do primeiro lançamento

- Ads autônomo, analytics, pagamentos automáticos, checkout, calendário, campanhas autônomas, fiscal, múltiplos providers, memória automática, scheduler/redelivery real e modernizações arquiteturais não necessárias.
- OAuth publicado, Auth/Supabase gerenciado, provider Evolution real, staging, produção, mensagens reais, webhooks reais, reservas, cobrança, publicação e validação jurídica/comercial/receita.
- A camada comercial da homepage permanece preservada — `src/app/page.tsx`, `src/components/HomeHero.tsx`, `src/components/CommercialPreview.tsx`, `src/components/LandingPageTemplate.tsx`, componentes de Ads, copy, carrosséis, conversas, agenda e CTAs — mas não é prova nem gate funcional do MVP.

### Arquivos candidatos

- Produto vertical: `src/app/login/`, `src/app/auth/`, `src/app/dashboard/page.tsx`, `src/app/dashboard/layout.tsx`, `src/app/dashboard/onboarding/`, `src/app/api/admin/companies/`, `src/app/api/onboarding/`, `src/app/api/dashboard/stats/`, `src/app/api/mock-db/` e `src/app/api/whatsapp/`.
- Contratos de runtime e tenant: `src/lib/auth.ts`, `src/lib/company-provisioning-*.ts`, `src/lib/dashboard-tenant.ts`, `src/lib/runtime-mode.ts`, `src/lib/supabase*.ts`, `src/lib/whatsapp-notifier.ts` e `src/lib/delivery-result.ts`.
- Prova correspondente: `tests/e2e/pages/LoginPage.ts`, `tests/e2e/pages/DashboardPage.ts`, `tests/e2e/specs/auth.spec.ts`, `tests/e2e/specs/company-provisioning.spec.ts`, `tests/e2e/specs/onboarding.spec.ts`, `tests/e2e/specs/dashboard.spec.ts`, `tests/e2e/specs/whatsapp.spec.ts`, `tests/unit/company-provisioning.test.ts`, `tests/unit/dashboard-tenant.test.ts`, `tests/unit/request-session.test.ts` e `tests/database/`.
- Persistência/migration específica: `supabase/migrations/20260915180000_first_company_provisioning.sql`; as demais migrations só são suporte de integridade local e não estão reconciliadas remotamente.

### Arquivos preservados fora do candidato

- Segurança/operação: `src/lib/security.ts`, `src/lib/safe-http.ts`, ledgers, memória em quarentena, políticas de Auth/webhook/SSRF, `src/proxy.ts`, `scripts/`, `supabase/config.toml`, `supabase/migration-history-manifest.json`, `schema.sql`, `playwright.config.ts`, `.github/workflows/harness-ci.yml`, testes negativos e `docs/adr/`, `docs/governance/`, `docs/activity_logs/` e `docs/handoffs/`.
- Produto posterior: rotas e páginas de Ads, analytics, campanhas, calendário, pagamentos/checkout, fiscal, conteúdo, landing pages, integrações de terceiros, páginas comerciais e seus testes/documentação; tudo permanece no checkout para decisão posterior.
- Gerados/privados/históricos: `artifacts/` (1.129 arquivos), `tests/screenshots/` (39 arquivos), `tsconfig.tsbuildinfo`, cópia local de skill, handoffs `docs/handoffs/production-*`, relatórios/SQL de produção e demais arquivos `.env*`; nada foi lido, promovido ou removido.

### Desconhecida ou conflitante

- `supabase/migrations/20260820_*`, `supabase/migrations/zzzz_20260820_remove_browser_admin_bypass.sql` e `supabase/migrations/zzzzz_20260820_browser_privilege_hardening.sql` preservam legado, colisões e nomes fora do formato; o gate continua bloqueado e nenhuma normalização foi feita.
- Skills já modificadas em `.agents/skills/` e mudanças amplas de produto/documentação não foram atribuídas automaticamente ao candidato; permanecem preservadas para decisão posterior.
- A antiga `src/app/auth/callback/route.ts` foi deletada junto da nova `src/app/auth/callback/page.tsx`, que concentra o callback PKCE e estados de falha; foi classificada como Auth/segurança do candidato, sem pergunta ao proprietário.
- Não há arquivo ambíguo que exija decisão do proprietário nesta ação. O remoto Supabase, o sandbox Evolution e qualquer documento de produção continuam estados externos/desconhecidos, não resolvidos por inferência.

### Riscos e rollback

- A árvore é um conjunto de trabalho misto e não é release candidate publicável. `MVP_REAL_FLOW=NOT_RUN`; Auth/Supabase gerenciado, histórico remoto de migrations, provider sandbox, staging e produção continuam `WAITING_EXTERNAL`.
- A única alteração desta ação é este ledger; `npm.cmd run mvp:readiness` apenas atualizou artefatos locais de evidência. Para desfazer a continuidade desta ação, aplicar patch inverso somente em `MVP_EXECUTION_STATE.md`; preservar todos os demais arquivos.
- Não houve commit, push, merge, deploy, link/repair/push de Supabase, SQL remoto, leitura de segredo ou efeito externo.

## Ação 2 — reconciliação read-only do Supabase (2026-09-20, execução atual)

### Escopo e evidência

- Branch/HEAD confirmados antes e depois da execução: `codex/mvp-unified-20260920` / `01c80fb82b6ee3e0cf6cd1237b3ed419aa9ac7c6`. `git worktree list --porcelain` mostrou somente `<WORKSPACE_ROOT>`; a árvore permaneceu preservada, com 1.528 entradas sujas, nenhuma staged e 192 entradas modificadas/novas no índice de trabalho.
- Executados em sequência: `npm.cmd run migrations:inventory` — **PASS**; `npm.cmd run migrations:supabase-gate` — **BLOCKED esperado**, exit code 1; `npm.cmd run harness:database` — **PASS**, 2/2 checks, relatório imutável `artifacts/harness/runs/1789937517331-14064.json`.
- O inventário atual encontrou 16 SQL em ordem lexical; manifesto e `schema.sql` passaram integridade, com `applicationState: unknown`, 4 nomes não numéricos, 1 versão duplicada (`20260820` em 8 arquivos) e 11 nomes numéricos fora do formato UTC gerado. O gate bloqueou deliberadamente; nenhuma migration foi renomeada, removida ou normalizada.
- O harness local passou replay do banco vazio, catálogo/RLS A-B, grants de tabela/coluna, constraints, índices, policies, triggers, funções privadas, RPC de primeira empresa e contenção concorrente em PostgreSQL descartável de loopback; o CLI reproduziu a colisão legada e validou o baseline controlado somente em workdir descartável. Nível: `integração-local + segurança-local + contrato-cli`.
- Computer Use somente leitura confirmou organização/projeto `Zelo`, ref `<SUPABASE_PROD_PROJECT_REF>`, branch `main` marcada `PRODUCTION`. Não foram usados SQL Editor, CLI `link`, `migration list`, `repair`, `reset`, `push`, `db push`, SQL remoto, backup/restore, deploy ou qualquer escrita.
- A documentação oficial atual do Supabase CLI foi consultada: `migration list` compara arquivos locais com `supabase_migrations.schema_migrations`; `db pull` registra um baseline como aplicado; `migration repair` altera somente o ledger; `db push` aplica migrations remotas. Esses fluxos não foram executados porque exigiriam histórico/backup reconciliados e estão fora da autorização desta ação.

### Matriz de reconciliação

| Objeto/migration | Estado local | Estado remoto observado | Divergência | Risco | Ação necessária | Rollback |
|---|---|---|---|---|---|---|
| Cadeia `supabase/migrations/` e ledger | 16 arquivos preservados; 4 nomes não numéricos; 8 arquivos com versão `20260820`; 11 nomes fora de `YYYYMMDDHHMMSS`; gate local bloqueado | Tela Database Migrations mostra `Run your first migration` no projeto `Zelo`/`main`/`PRODUCTION` | Ledger visual vazio coexistindo com schema remoto já existente; não há reconciliação arquivo a arquivo | Reaplicar ou marcar migrations pode duplicar objetos, quebrar constraints ou registrar histórico falso | Manter `applicationState: unknown`; obter catálogo/histórico completo e backup verificável antes de qualquer decisão de baseline/repair/push | Nenhuma alteração remota foi feita; preservar os 16 bytes e o manifesto |
| `schema.sql` e catálogo de tabelas | Snapshot íntegro; 23 tabelas; replay independente igual ao runner nas superfícies auditadas | 22 tabelas públicas listadas no Table Editor, com RLS visível em todas | Falta no remoto `company_provisioning_requests`, migration local aditiva de 2026-09-15 | Fluxo local de primeira empresa não pode ser promovido como se existisse no remoto | Tratar `company_provisioning_requests`/RPC como candidato local não aplicado; só planejar staging após reconciliação | Patch inverso apenas no checkout se o candidato local for descartado; não remover migration preservada |
| `supabase/migration-history-manifest.json` | Hashes/ordem e hash do snapshot passam; snapshot marcado `not-a-migration`; estado permanece `unknown` | Observações do painel registradas no manifesto, mas não provam aplicação individual | Manifesto é evidência local/histórica, não ledger remoto | Falsa confiança em “ledger vazio = banco vazio” | Manter o manifesto sem promover observações a certeza; atualizar somente com nova observação verificável | Reverter apenas patch documental do manifesto, se houver; nenhum efeito remoto |
| RLS e policies | 23 tabelas com RLS no snapshot; 22 grupos de policy; `inbound_webhook_events` sem policy intencionalmente; harness A/B passou | 22 tabelas com `Disable RLS` visível; policies visíveis para as tabelas esperadas; `inbound_webhook_events` sem policy; `clients` e `inbound_webhook_events` com API desabilitada | O remoto corresponde ao catálogo histórico salvo, mas a nova tabela local ainda não existe | Diferença de autorização entre fluxo local e remoto; policy histórica pode não refletir todos os bytes locais | Não aplicar correção remota; reconciliar definição completa de policies após backup/export aprovado | Nenhuma policy remota foi criada/alterada |
| Grants, API e roles | Snapshot/migrations revogam acesso browser a segredo e a inbound; grants explícitos para colunas públicas de `clients` e para a futura receipt table | UI marca API desabilitada em `clients` e `inbound_webhook_events`; role `authenticated` não bypassa RLS; `service_role` bypassa RLS | Grants brutos de tabela/coluna não ficam completamente expostos nas telas permitidas; não há prova remota integral | Least privilege e grants de coluna continuam parcialmente desconhecidos | Obter catálogo read-only de grants por recurso aprovado, sem SQL Editor; não usar `service_role` para inferir autorização de aplicação | Nenhum grant remoto foi alterado |
| Funções/RPC | 4 funções privadas no snapshot (`get_user_client_id`, `handle_new_user`, `is_admin`, `restrict_client_update`) + `public.provision_first_company` local | Schema `private` mostra as 4 funções privadas; schema `public` mostra nenhuma função | `provision_first_company` ainda não existe no remoto; funções privadas coincidem por nome/assinatura observável | Endpoint local de primeira empresa falharia se apontado ao remoto; aplicar sem histórico pode conflitar | Manter RPC como migration local candidata; comparar definição/SECURITY/privileges somente antes de staging autorizado | Não executar `GRANT/REVOKE` remoto; patch inverso local se o candidato for substituído |
| Triggers | `trg_restrict_client_update` em `public.clients` e `on_auth_user_created` em `auth.users`; nenhum trigger de evento esperado | Painel mostra `trg_restrict_client_update` e `on_auth_user_created`; tela de event triggers sem registros | Nenhuma divergência observável nesses objetos | Mudança silenciosa de função/privilege ainda não é coberta por uma tela de nomes | Reconciliar definições e grants no catálogo completo antes de promoção; manter comportamento local comprovado | Nenhum trigger remoto foi alterado |
| `src/types/database.types.ts` | Cobre as 23 tabelas do snapshot, mas também possui aliases `webhook_dlq`/`sre_incidents` fora do schema e 8 entradas `Record<string, any>` | Painel não fornece tipos TypeScript | Divergência local de contrato/precisão, não prova de schema remoto | Consultas podem perder verificação de colunas; aliases podem ocultar drift | Após escolher fonte canônica, regenerar/endurecer tipos e testar usos; não fazer essa mudança de contrato no meio da reconciliação | Patch revisável somente em `src/types/database.types.ts`; nenhum rollback remoto |
| Backup/rollback | ADR 0004 exige backup/recuperação antes de qualquer promoção ou marcação | Tela Backups informa: plano Free não inclui project backups; nenhum backup agendado disponível | Não há backup gerenciado confirmado | Sem restauração verificável, qualquer ação remota teria rollback insuficiente | Não promover, não reparar e não aplicar; obter decisão/backup ou staging dedicado antes de ação externa | Estado seguro atual é não alterar o remoto |

### Classificação final da Ação 2

- Local corrigível nesta ação: **concluído**; inventário, gate negativo esperado e harness database foram reexecutados no HEAD atual. A divergência de tipos foi registrada como dívida de contrato dependente da escolha da fonte canônica, não mascarada nem corrigida por uma edição ampla.
- Remoto: **parcialmente observado, ainda `WAITING_EXTERNAL`**. Projeto/ref, branch, ledger visual, tabelas, RLS, policies, API flags, funções, triggers e ausência de backup foram observados sem escrita; histórico individual de migrations e grants completos permanecem não reconciliados.
- Risco residual: o remoto é um banco existente/preservável, não staging descartável. A tabela/RPC de primeira empresa permanece somente local. O gate deliberadamente impede promoção até catálogo/histórico/backup serem reconciliados.
- Rollback da ação: nenhuma mudança externa; preservar branch, migrations, manifesto, schema, tipos e artefatos. Se necessário, aplicar somente patch inverso nesta seção de `MVP_EXECUTION_STATE.md`.

## Ação 3 — validar Auth e identidade (2026-09-20, execução atual)

### Escopo e revisão

- Branch/HEAD confirmados: `codex/mvp-unified-20260920` / `01c80fb82b6ee3e0cf6cd1237b3ed419aa9ac7c6`; o checkout continua com as alterações existentes preservadas, sem nova branch, worktree, clone, stash, reset, checkout destrutivo, limpeza ou commit.
- Foram lidos `AGENTS.md`, `MVP_EXECUTION_STATE.md`, `PROJECT_STATUS.md`, `docs/handoffs/ZELO_REMEDIATION_HANDOFF.md`, ADRs 0006/0007/0009 e as skills locais de segurança, domínio, E2E e orquestração.
- A revisão estática cobriu login/cadastro, callback, PKCE/verifier, redirects, sessão por requisição, logout, expiração/refresh, recuperação, perfil ausente, APIs protegidas e derivação/negação de tenant. Nenhuma senha, token, cookie, OTP, telefone, e-mail, PII ou arquivo `.env*` foi lido ou registrado.
- A documentação oficial atual consultada foi: Supabase PKCE, Redirect URLs, Password-based Auth, User sessions, `getUser`, `getSession`, `refreshSession`, `signOut` e `onAuthStateChange`; e Next.js 16 instalado para Authentication, Proxy, Route Handlers e `cookies`.

### Controles observados

- Login por senha só navega depois de Auth retornar usuário e perfil existente com papel permitido; perfil ausente/inválido encerra a sessão local. Cadastro por e-mail não cria perfil, empresa, papel ou consentimento.
- O cliente real usa PKCE, `detectSessionInUrl: false`, persistência e renovação automáticas; o callback `/auth/callback` troca o código uma única vez, rejeita hash/erros/parâmetros/código inválidos, verifica `getUser()` e perfil correspondente, não faz provisioning e limpa apenas a sessão local em falha.
- Redirects aceitos são loopback local ou a origem HTTPS exata configurada; o destino pós-login não seleciona tenant e `/admin` exige papel `admin` verificado. Providers sociais só aparecem por allowlist explícita e a URL de autorização precisa pertencer ao Supabase configurado.
- APIs reais usam Bearer por requisição em cliente Supabase novo, `getUser(token)` e consulta do perfil com o mesmo Bearer; `authorizeTenant` deriva o tenant do perfil e nega ausência/cross-tenant. O Proxy faz apenas presença de credencial; a autorização profunda permanece no handler. Mock/teste é opt-in explícito e não existe como fallback de runtime real.
- Recuperação usa cliente isolado, PKCE, redirect fixo `/auth/reset-password`, resposta que não revela existência da conta, evento `PASSWORD_RECOVERY` ligado à sessão/identidade trocada, verificação antes de `updateUser`, uma única atualização e limpeza local sem retry cego.

### Evidência local

- `npm.cmd run test:unit -- tests/unit/oauth-boundary.test.ts tests/unit/oauth-sdk-contract.test.ts tests/unit/password-recovery.test.ts tests/unit/password-recovery-sdk.test.ts tests/unit/request-session.test.ts tests/unit/dashboard-tenant.test.ts --retries=0` — suíte unitária isolada atual: **339 passed**, sem retry e sem web server.
- `npx.cmd tsc --noEmit --incremental false` — **PASS**.
- Evidência local vigente reutilizada sem repetir a suíte completa: recuperação **8/8**, E2E **155/155 em 25 specs**, core **15/15 checks e 404 testes**, build isolado **67/67 páginas/rotas**, sem failed/skipped/flaky. Os testes usam runtime/fixtures explicitamente simulados quando aplicável e não provam Auth gerenciado.
- Nível máximo local: `unidade + segurança-local + E2E-local + build-local`; `AUTH_LOCAL=PASS`. Não houve correção de código adicional nesta execução; somente este ledger será atualizado.

### Limite gerenciado observado

- Computer Use abriu o painel geral do Supabase na organização `Zelo` em modo somente leitura. Há apenas um projeto, já classificado no estado do checkout como preservável/produção; não foi aberto, alterado ou usado para teste Auth.
- Não foi encontrado projeto vazio de sandbox/staging. Não houve clique em criação de projeto, configuração de redirect/provider/chave/permissão, login automatizado, leitura de segredo, envio de e-mail ou qualquer efeito externo.
- `AUTH_MANAGED=WAITING_EXTERNAL`: redirect efetivo, state/nonce do provider, SMTP/e-mail, expiração, refresh/revogação, multiaba, OAuth real, perfil/RLS remoto e isolamento A/B gerenciado permanecem não verificados.

### Pergunta pendente e rollback

- Para continuar na Ação 3, é necessário um projeto separado e vazio de Auth sandbox/staging. Antes do clique final de criação, aguarda-se autorização explícita do proprietário conforme a pergunta final desta execução.
- Rollback atual: nenhum efeito externo e nenhuma alteração de código; preservar o checkout. Se a autorização não for dada, manter `authManaged: WAITING_EXTERNAL` e `mvpStatus: WAITING_EXTERNAL`.

### Retomada gerenciada — sandbox criado (2026-09-21)

- Após autorização explícita `AUTORIZAR_AUTH_SANDBOX`, foi criado via Computer Use o projeto separado `Zelo Auth Sandbox` na organização `Zelo`; a tela confirmou status **Healthy**, plano/compute Nano e nenhum repositório GitHub conectado. O projeto existente `Zelo` não foi aberto nem alterado.
- O sandbox foi criado com Data API habilitada, exposição automática de novas tabelas desabilitada e RLS automático habilitado. A senha gerada pelo Supabase não foi lida, copiada ou registrada.
- A inspeção inicial da tela de usuários do sandbox confirmou **No users in your project**. A inspeção inicial de URLs confirmou Site URL padrão `http://localhost:3000` e **No Redirect URLs**; nenhum provider, chave, permissão, usuário ou e-mail foi criado nessa etapa.
- O app local usa `127.0.0.1:3005` e `/auth/callback`; portanto a validação gerenciada requeria uma entrada de redirect permitida, o schema/perfil/tenant mínimo no projeto vazio e uma conta de teste ou login provido pelo proprietário. A cadeia histórica de migrations não foi executada; qualquer efeito externo adicional exigia autorização específica.
- Nenhum segredo, token, cookie, OTP, telefone, e-mail, PII ou chave do sandbox foi lido/registrado. A evidência gerenciada permanece `AUTH_MANAGED=WAITING_EXTERNAL`; não houve alteração de código, produção, migration histórica ou provider.
- Rollback: o sandbox separado pode permanecer como ambiente de teste; qualquer remoção futura do projeto ou de recursos deve ser autorizada explicitamente. O checkout local permanece preservado.

### Retomada gerenciada — configuração Auth mínima (2026-09-21)

- Após autorização do proprietário, o Site URL do sandbox foi ajustado para `http://127.0.0.1:3005` e foram adicionados somente os redirects `http://127.0.0.1:3005/auth/callback` e `http://127.0.0.1:3005/auth/reset-password`. A tela confirmou sucesso para os três ajustes.
- No SQL Editor do projeto separado foi executado um schema mínimo, não a cadeia histórica de migrations: `public.clients`, `public.user_profiles`, `public.company_provisioning_requests`, funções privadas de identidade, trigger `on_auth_user_created`, RLS/policies de perfil/tenant e `public.provision_first_company`. A consulta de verificação retornou zero linhas de negócio e a função presente; nenhum e-mail, token, chave ou dado pessoal foi usado.
- O formulário de criação de usuário está aberto com auto-confirmação habilitada para que o proprietário digite um endereço de teste e uma senha diretamente na tela. Nenhum usuário foi criado ainda; nenhum valor de credencial foi lido ou registrado.
- Estado atual: `AUTH_LOCAL=PASS`; `AUTH_MANAGED=WAITING_EXTERNAL` até o usuário criar a conta de teste, configurar o runtime local sem expor a chave pública no chat e responder `AUTH_PRONTO`. Login/callback/logout/refresh/recuperação/perfil/isolamento A-B ainda não têm prova gerenciada.

### Retomada gerenciada — usuário sandbox criado (2026-09-21)

- A tela de usuários confirmou um único usuário no projeto sandbox; o endereço e o identificador não foram registrados. A promoção SQL retornou `promoted_count = 1`, elevando somente o perfil sem tenant inicial para `admin`.
- `npm.cmd run preflight` passou como diagnóstico offline, sem carregar `.env` ou fazer rede, mas confirmou `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` ausentes no runtime atual. Nenhum valor de chave foi lido ou exibido.
- O próximo limite é local/operacional: o proprietário deve preencher as variáveis públicas do sandbox diretamente no arquivo de ambiente local, reiniciar o servidor e fazer login na tela. Sem isso não há prova gerenciada de callback, sessão por requisição, logout, refresh, recuperação, perfil ou isolamento A/B.
- A tela `API Keys` do projeto sandbox foi deixada aberta para cópia manual pelo proprietário. O agente não leu, copiou, registrou ou exibiu a chave; a URL pública do projeto não é segredo. Não copiar `service_role` para o navegador ou para variáveis `NEXT_PUBLIC_`.

### Retomada gerenciada — primeiro fluxo de sessão (2026-09-21)

- Com o `.env.local` configurado pelo proprietário, `npm.cmd run dev` iniciou Next.js 16.3.1 em `http://127.0.0.1:3005` e carregou `.env.local`; nenhum valor foi impresso.
- Login por senha no Auth sandbox foi concluído na tela. O dashboard reconheceu a sessão e exibiu o estado de perfil sem empresa, sem fallback anônimo; o usuário não foi provisionado automaticamente como tenant.
- O refresh da página preservou a sessão e o mesmo estado sem empresa. A rota protegida `/account` também carregou após validação de sessão e exibiu somente o fluxo de gerenciamento de acesso, sem expor PII.
- Logout pela UI retornou a `/login`. Acesso direto anônimo a `/dashboard` exibiu o estado de carregamento e redirecionou para `/login`. Evidência gerenciada atual: login + refresh + perfil presente + logout + bloqueio anônimo.
- A rota administrativa protegida `/admin` abriu o formulário de primeira empresa e confirmou que a conta não possui tenant. O formulário ficou intacto; nenhum nome, aceite ou criação foi enviado.
- Permanecem pendentes, sem nova alteração de código: expiração/revogação, recuperação, callback OAuth, criação de empresa/tenant, negativo A/B e prova gerenciada de APIs protegidas. Esses itens exigem recurso/ação adicional no sandbox ou uma segunda identidade/tenant; não foram inventados dados nem enviados e-mails.

### Retomada gerenciada — provisioning bloqueado por exposição do Data API (2026-09-21)

- Por ordem explícita do proprietário, foi preenchido o tenant sintético `Auth Sandbox A` com slug `auth-sandbox-a` e aceite de documentos no formulário local. O envio falhou fechado com `PGRST202`; consultas de contagem confirmaram zero cliente e zero recibo gravados, portanto não houve gravação parcial.
- A investigação somente leitura confirmou no sandbox: um perfil admin sem tenant, a função RPC `public.provision_first_company` presente como `SECURITY DEFINER`, seis parâmetros de entrada esperados, oito colunas do recibo e execução permitida para `authenticated`. Não houve leitura de identidade, e-mail, token ou segredo.
- O Data API do sandbox mostrou `0 de 5 funções expostas` e `0 de 3 tabelas expostas`. A função `public.provision_first_company` foi apenas selecionada como uma mudança pendente na tela; o botão de salvar a permissão não foi acionado. Nenhuma tabela foi exposta.
- `NOTIFY pgrst, 'reload schema'`, `pg_notify('pgrst', 'reload schema')` e grants explícitos mínimos de uso/execução foram aplicados no sandbox, mas a chamada continuou em `PGRST202`. A causa restante é a função ainda não estar exposta no Data API; o próximo clique deve salvar somente essa função.

### Retomada gerenciada — endpoint alinhado ao sandbox (2026-09-21)

- A tela do Data API confirmou o salvamento da exposição mínima: `1 de 5 funções expostas` e `0 de 3 tabelas expostas`; nenhuma tabela foi aberta.
- A causa final do `PGRST202` era o runtime local apontar para o host do projeto preservável/produção enquanto a configuração pública usada para o sandbox era distinta. Sem ler ou registrar a chave, a URL pública em `.env.local` foi alinhada ao projeto `Zelo Auth Sandbox` e o servidor Next.js foi reiniciado com `.env.local`.
- A sessão anterior foi invalidada ao trocar o projeto, e o app retornou à tela `/login`. O proprietário precisa autenticar novamente na tela para continuar; nenhuma senha, token, OTP, cookie ou e-mail foi lido ou registrado.

### Retomada gerenciada — conta confirmada, login ainda falha (2026-09-21)

- Consulta somente de contagens no sandbox retornou `auth_user_count=1`, `confirmed_user_count=1` e `active_ban_count=0`; nenhuma identidade foi lida ou registrada.
- Após o alinhamento para o sandbox e reinício do app, uma nova tentativa na tela de login continuou exibindo somente a mensagem genérica de falha. O app não foi alterado para revelar detalhes de credenciais; a causa restante é credencial não correspondente ou chave pública local pertencente a outro projeto.
- Próximo passo seguro: o proprietário deve tentar com a senha criada para o usuário do sandbox e, se persistir, recopiá-la manualmente da tela de API Keys do sandbox para `.env.local`, sem enviar a chave ao chat, e responder `AUTH_PRONTO`.

### Retomada gerenciada — sandbox reconciliado e tela pronta (2026-09-21)

- Verificação somente leitura na dashboard confirmou o projeto existente `Zelo Auth Sandbox`, ref `<SUPABASE_STAGING_PROJECT_REF>`, host público correspondente, status `Healthy`, compute `nano`, redirects `http://127.0.0.1:3005/auth/callback` e `http://127.0.0.1:3005/auth/reset-password`, e Data API ativa. Nenhuma configuração remota foi criada, recriada ou alterada nesta retomada.
- A configuração local foi inspecionada sem imprimir chaves: `.env.local` está presente; a URL pública aponta para o host/ref do sandbox; as variáveis públicas/administrativas esperadas estão presentes. O preflight offline (`npm.cmd run preflight`) deliberadamente não carrega `.env.local`, não faz rede e retornou `0 aceitas, 18 não verificadas, 0 inválidas`; isso não contradiz o runtime carregado pelo servidor.
- O servidor existente continua escutando somente em `127.0.0.1:3005`; a tela `/login` está aberta e interativa. Nenhuma credencial foi lida, registrada ou digitada pelo agente. A prova gerenciada está pausada antes do login, portanto `authManaged: WAITING_USER` e `mvpRealFlow: NOT_RUN` permanecem corretos.
- Próximo marco após login: verificar refresh/logout, perfil sem fallback anônimo, `/account`, APIs protegidas, retry da primeira empresa sintética e negativo A→B. Recuperação só será tentada se houver caminho sem e-mail real; OAuth permanece fora do MVP.
- Rollback: nenhuma alteração remota nesta retomada; preservar sandbox, redirects, schema, exposição mínima da função e checkout. Se o login falhar, registrar somente a mensagem não sensível e parar antes de qualquer nova configuração.

### Retomada gerenciada — causa do erro de credenciais corrigida localmente (2026-09-21)

- Diagnóstico sem ler `.env.local`: a porta 3005 estava servindo `next start`; a árvore `.next/server` continha referências do projeto anterior, enquanto o bundle `.next/dev` já continha o ref do sandbox. O erro genérico de credenciais era compatível com o navegador autenticar contra o projeto errado, apesar da conta e da senha estarem corretas.
- O processo `next start` que ocupava 3005 foi identificado pelo caminho do checkout e encerrado; nenhum processo inesperado foi tocado. `npm.cmd run dev` foi iniciado no mesmo checkout, carregou `.env.local` conforme o log não sensível do Next e ficou pronto em `http://127.0.0.1:3005`.
- A página `/login` foi recarregada e voltou ao estado interativo. Nenhuma senha, e-mail, token, cookie ou chave foi lida/digitada pelo agente. A prova gerenciada continua `WAITING_USER` até o usuário repetir o login no runtime corrigido.
- A aba anterior não permaneceu disponível entre turnos; a abertura atual em `127.0.0.1:3005/login` mostra formulário interativo, sem evidência de sessão persistida. Nenhuma conclusão de login foi inferida dessa ausência.
- Rollback local: o servidor pode ser parado e o processo anterior restaurado somente se necessário; não houve alteração de código, build publicado ou estado remoto. O sandbox, redirects, schema, conta e exposição da função permanecem preservados.

### Retomada gerenciada — hipótese URL/chave pública ainda não reconciliada (2026-09-21)

- O host/ref público usado pelo runtime corresponde ao sandbox, mas a chave pública não foi lida nem comparada. Portanto ainda não há prova de que URL e chave pertencem ao mesmo projeto; o erro genérico da UI é compatível tanto com chave incompatível quanto com credencial Auth rejeitada.
- Não restaurar a chave do projeto preservável/produção e não enviar chave pelo chat. Se o erro persistir no runtime `next dev`, a única ação local necessária é recopiá-la manualmente da área pública de API Keys do `Zelo Auth Sandbox` para a máquina, reiniciar o servidor e repetir o login.

### Retomada gerenciada — sessão ainda não comprovada (2026-09-21)

- A aba local foi reaberta após a última tentativa e permanece em `/login`, sem sessão persistida observável. Não é possível inferir sucesso, falha de senha ou pertencimento da chave sem o usuário autenticar novamente na tela.
- Estado: `AUTH_LOCAL=PASS`, `AUTH_MANAGED=WAITING_USER`, `FIRST_COMPANY=NOT_RUN`, `TENANT_AB=NOT_RUN`. Provisioning, APIs protegidas, refresh/logout gerenciado, recuperação e negativos A/B continuam sem nova execução porque exigem primeiro uma sessão real.
- Ação humana pendente: recopiar, se necessário, somente os valores públicos do sandbox diretamente na máquina, reiniciar o servidor e concluir o login na aba local. Não enviar valores ao chat e não alterar o sandbox remoto.
- Rollback: nenhum efeito remoto; manter `Zelo Auth Sandbox`, schema, redirects, conta e exposição mínima da função. Localmente, o runtime correto é `next dev` em `127.0.0.1:3005`.

## Ações concluídas

- Instruções transversais, estado do projeto e handoff de remediação foram lidos.
- Skills de domínio, segurança, E2E e revisão por risco foram lidas.
- Estado real do Git foi inspecionado antes de confiar no estado histórico.
- Branch única `codex/mvp-unified-20260920` criada a partir do HEAD atual, preservando alterações locais.
- `origin/main` e `7df9fc9` foram resolvidos; não houve cherry-pick, merge, push ou deploy.
- TypeScript passou com `npm.cmd exec -- tsc --noEmit --incremental false`.
- O lint focal dos runners passou. O lint completo passou sem erros, com 109 warnings preexistentes fora do bloqueio do candidato; o único erro local do runner foi corrigido adicionando a supressão específica para CommonJS em `scripts/run-isolated-node.cjs`.
- `npm.cmd run harness:ci-core` passou: 15/15 checks, 404 testes, 0 failed/skipped/flaky, no run imutável `artifacts/harness/runs/1789926685793-23188.json`.
- O core confirmou replay/RLS/concorrência em PostgreSQL descartável, ledger do Supabase CLI local, unidade, fixtures de provider sem credenciais externas e auditoria visual/textual local. O perfil registrou limitações explícitas: não é staging, produção, provider delivery ou integração Supabase gerenciada.
- `npm.cmd run build:isolated` passou em cópia temporária sem arquivos `.env*` e com rede externa bloqueada: Next.js 16.3.1/webpack compilou e gerou 67/67 páginas/rotas.
- `npm.cmd run harness:e2e` passou: 155/155 testes em 25 specs, 0 failed/skipped/flaky, evidência `E2E-local`, run imutável `artifacts/harness/runs/1789927986181-18888.json`. As specs de primeira empresa, dashboard e WhatsApp simulado também terminaram `passed` nos artefatos 09, 12 e 25.
- `npm.cmd run mvp:readiness:run-local` reexecutou o perfil completo no HEAD atual: core 15/15 checks, build isolado 67/67 páginas e E2E 155/155 testes, sem failed/skipped/flaky. `npm.cmd run mvp:readiness` confirmou `LOCAL_EVIDENCE=PASS`, `EVIDENCE_FRESHNESS=FRESH_CURRENT_HEAD`, `MVP_STATUS=WAITING_EXTERNAL`, `RELEASE_STATUS=NOT_CANDIDATE` e `PRODUCTION_STATUS=NOT_AUTHORIZED`.
- Nesta retomada, `npm.cmd run mvp:readiness` gerou `artifacts/mvp/mvp-readiness.json` em `2026-09-20T19:50:24.846Z`, com branch/HEAD conferidos, `dirtyEntries=347`, core/e2e/database/build em `PASS` e nenhuma rede, credencial ou mutação remota usada; os gates externos permanecem `WAITING_EXTERNAL`.
- `npm.cmd run migrations:inventory` passou a integridade do manifesto e snapshot local; registrou `applicationState: unknown`.
- `npm.cmd run migrations:supabase-gate` foi executado e bloqueou como esperado por 4 nomes não numéricos, colisão em `20260820`, 11 nomes fora do formato timestamp e histórico remoto não confirmado. Não houve push/reset/link/repair ou SQL remoto.

## Comparação com `7df9fc9`

A comparação foi feita contra os quatro commits entre `main` e `7df9fc9` e contra os caminhos efetivamente presentes no checkout. Como parte da implementação local está não rastreada, a classificação não trata `git diff <commit>` isolado como inventário completo.

### Necessária ao MVP

- Login local de teste explicitamente isolado, hidratação e ação de entrada: `src/app/login`, `tests/e2e/specs/auth.ts`, `tests/e2e/pages/LoginPage.ts`.
- Primeira empresa e aceite versionado: `src/app/dashboard/onboarding`, `src/app/api/admin/companies`, `src/lib/company-provisioning-*`, `tests/e2e/specs/company-provisioning.ts`, `tests/unit/company-provisioning.test.ts`, `supabase/migrations/20260915180000_first_company_provisioning.sql`.
- Resolução do tenant derivada do perfil e função principal de atendimento/conversa em modo simulado: `src/lib/dashboard-tenant.ts`, `src/app/dashboard`, `src/app/api/whatsapp`, `src/lib/whatsapp-notifier.ts`, `tests/e2e/specs/whatsapp.ts` e negativos A/B correspondentes.
- Persistência local controlada e contratos do runtime de teste: `src/lib/supabase*`, `src/app/api/mock-db`, `src/lib/runtime-mode.ts`, `tests/database`, `tests/unit/request-session.test.ts` e `tests/unit/dashboard-tenant.test.ts`.

### Segurança/operação

- Autorização por sessão/objeto, RLS, webhooks/idempotência, entrega/DLQ, memória em quarentena, SSRF e separação de clientes: `src/lib/security.ts`, `src/lib/safe-http.ts`, `src/lib/*ledger*`, `src/lib/memory-*`, policies de rotas e testes negativos.
- Isolamento de execução, bloqueio de rede, evidência e limpeza no Windows/OneDrive: `scripts/run-isolated-*`, `scripts/test-environment.cjs`, `scripts/test-network-guard.cjs`, `scripts/owned-node-process.cjs`, `scripts/evidence-output.cjs`, `playwright.config.ts` e `scripts/harness-check.js`.
- Migrations e banco descartável, preflight de provider e limites de CI: `supabase/migrations`, `supabase/migration-history-manifest.json`, `scripts/migration-inventory.mjs`, `scripts/provider-sandbox-check.ts`, `tests/database`, `.github/workflows/harness-ci.yml` e ADRs/handoffs de governança.
- Recuperação/exclusão da própria conta e contratos de Auth são controles de segurança/operação; permanecem no candidato local quando cobertos sem e-mail, OAuth publicado ou efeito externo.

### Fora do MVP conservador

- Ads, analytics, campanhas, calendário, pagamentos, fiscal, landing pages, geração de conteúdo, integrações de terceiros e páginas comerciais não são necessários para o fluxo vertical mínimo; permanecem preservados para escopo posterior.
- Claims visuais, branding, screenshots e artefatos gerados não são prova adicional de integração ou produção. A camada comercial é preservada, mas não é gate do MVP funcional.

### Desconhecida ou conflitante

- O checkout contém arquivos não rastreados, artefatos históricos e documentos de produção; eles foram preservados e não foram promovidos automaticamente ao release candidate.
- O catálogo/histórico remoto de migrations continua não reconciliado (`applicationState: unknown`), há legado de nomes/versões conflitantes no conjunto local e o provider Evolution não tem sandbox dedicado atestado. Nenhum desses pontos foi resolvido por inferência, cherry-pick ou ação remota.
- A referência `7df9fc9` é evidência histórica de outra árvore/execução. Somente os resultados executados no checkout desta branch poderão fechar o candidato local.

## Fechamento desta execução

- Comparação com `7df9fc9` concluída e classificada por escopo acima; nenhum cherry-pick automático foi feito.
- Fluxo vertical mínimo confirmado no código e nos testes: Auth de teste isolado, primeira empresa, tenant correto, conversa/atendimento simulado, persistência local e negativos A/B.
- TypeScript, lint focal/completo, core harness, build isolado, E2E completo e gates locais de migrations foram executados.
- Falhas locais encontradas nesta execução foram corrigidas: apenas a regra de lint específica para o runner CommonJS `scripts/run-isolated-node.cjs`.
- Ações locais pendentes: nenhuma.
- Gates externos deliberadamente pendentes: Auth/Supabase gerenciado, reconciliação remota de migrations, sandbox/provider indispensável, staging, produção e publicação. Eles exigem autorização/ativos/evidência separados.

## Evidências

- Nível inicial: `estático`.
- Nível final local: `E2E-local + build-local + integração-local + segurança-local + contrato-fixture`.
- O checkout iniciou em `main` com alterações staged/unstaged e arquivos não rastreados; nenhuma alteração foi descartada.
- O estado remoto do Supabase permanece `unknown` conforme o estado do projeto; nenhum SQL remoto, link, repair, push ou deploy será executado nesta ação.
- O provider Evolution permanece fora do fluxo até existir sandbox dedicado e passar o preflight seguro; nenhum segredo foi lido.

## Bloqueios reais

- Integração Supabase gerenciada, catálogo/histórico remoto de migrations e provider sandbox não são comprovados localmente nesta etapa.
- O candidato só pode ser aceito como comportamento local controlado; qualquer promoção externa exige autorização separada e evidência adicional.

## Rollback

- Preservar a branch e as alterações locais existentes.
- Para desfazer apenas a continuidade desta execução, remover o arquivo `MVP_EXECUTION_STATE.md` por patch revisável; não usar reset, checkout destrutivo ou limpeza ampla.
- Nenhuma migration remota ou efeito externo foi executado.
