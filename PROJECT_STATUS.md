# Zelo.AI — estado, decisões e nível de prova

> Snapshot principal: 2026-11-30; blocos anteriores são históricos.
> Remediação canônica: `docs/handoffs/ZELO_REMEDIATION_HANDOFF.md`
> Código, harness, prompts e documentos não provam integração, produção, conformidade jurídica ou validação comercial.

## Decisões aprovadas do proprietário e fechamento local — 2026-11-30

- **Páginas públicas e i18n:** preservadas as alterações locais do proprietário em `src/app/page.tsx`, `src/app/experiencia/page.tsx`, `src/components/HomeHero.tsx`, `src/components/navbar.tsx`, `src/lib/i18n.ts`, `tests/e2e/specs/public-claims.spec.ts` e `tests/e2e/specs/i18n-language-switcher.spec.ts`, integradas ao catálogo aprovado e sem fabricação de prova comercial ou métricas externas.
- **Pagamentos e Assinatura (Mercado Pago único / BRL):**
  - Aprovada explicitamente a versão `2026-11-30-approved-v1` em `src/lib/pricing-catalog.ts` (`basic` R$ 199, `intermediate` R$ 399, `premium` R$ 799, `growth_media_ads` R$ 299 e add-ons R$ 49/R$ 99).
  - Liberado `/checkout` (`POST /api/checkout/mercadopago`), preservando `?plan=` e `?addon=` entre `/login`, `/admin` e `/checkout`.
  - Mantido `/api/webhooks/asaas` em modo fail-closed (`503`) e removidas referências de Asaas/BYOK e o link de `/dashboard/settings/integrations` da UI; o backend permanece protegido.
  - Adicionado cancelamento em 1 clique em `POST /api/subscription/cancel` e `/dashboard/settings` seguindo CDC Art. 49 (arrependimento até 7 dias com reembolso/simulação explícita e 0 multa; após 7 dias mantém acesso até o fim do ciclo e retenção de 30 dias para dados/registros fiscais).
- **Marketing, Instagram, Ads, LPs, Memória & Endpoints:**
  - Instagram (`/dashboard/posts` + `POST /api/content/publish`): download PNG em `basic`/`intermediate` e publicação automática via Meta Graph API restrita a `premium` (`REAL_INSTAGRAM=true`, `outbound_delivery_effects`). Webhook `/api/webhooks/instagram` atualizado com `inbound_webhook_events` (`20261130120000_instagram_inbound_webhook_provider.sql`).
  - Ads (`/dashboard/ads` + `src/lib/ads-metrics-adapter.ts`): conectado `/api/ads/funnel-analysis` e adaptador fail-closed Meta/Google Ads (`REAL_ADS_METRICS=true`, retorna `unavailable` sem inventar métricas quando ausente).
  - Landing Pages (`/dashboard/landing-page`, `POST /api/landing-page/review`, `/admin`, `/lp/[slug]`): fluxo completo de submissão de 5 evidências auditáveis e aprovação/rejeição/despublicação restrita a `admin`; URL canônica baseada em `NEXT_PUBLIC_APP_URL`.
  - Memória e endpoints operacionais: adicionado `GET /api/memory/review` + UI em `/dashboard/faq`; conectado `/api/lead/anonymize` em `/dashboard/leads`; `/admin` expandido para `admin` com `preflight-status`, `sre/inspect`, reconciliação manual sem auto-replay (`POST /api/admin/dlq`) e revisão de `/lp`; conectados `/api/campaigns/winback`, `/api/chat/stream`, `/api/whatsapp/simulate` (somente modo teste) e `/api/onboarding/check`.
- **Relatório Semanal & Renderer Serverless ($0 infra):**
  - `/dashboard/analytics`: visualização dos últimos 7 dias observados separada da estimativa do operador, com download CSV e JSON no navegador sem SMTP.
  - `src/lib/renderer.ts`: removido `@playwright/test` (`chromium`) do runtime da aplicação e migrado para `next/og` `ImageResponse` (compatível com Vercel Serverless).
- **Hardening, Observabilidade & Crons:**
  - `whatsapp/webhook` migrado para `sendWhatsAppText` com ledger `outbound_delivery_effects`; `whatsapp/qr` atualizado para respeitar `ZELO_TEST_MODE`/`REAL_WHATSAPP`/`ZELO_PILOT_MODE`; corrigido bloqueio SSRF em `content/update`.
  - Adicionado `src/instrumentation.ts` (`@sentry/nextjs` v10 para Next 16) com scrubbing LGPD; CSP em `next.config.ts` sem domínios Stripe; `vercel.json` com crons diários Hobby-compatíveis (`dunning-check`, `growth-ads-pacing`) e `.github/workflows/reminders-cron.yml` documentando a limitação do Vercel Hobby (1x/dia) para disparo horário opcional de `/api/cron/reminders`.
  - Tipagem estrita aplicada às 8 tabelas em `src/types/database.types.ts` conforme `schema.sql`.
- **Gate remoto pendente:** nenhuma alteração remota (Supabase SQL/push, commits/push Git ou chamadas reais a provedores) foi executada; reconciliação remota e deploy continuam aguardando credenciais de ambiente e confirmação explícita do proprietário (`WAITING_EXTERNAL` / `PRODUCTION_NOT_AUTHORIZED`).

## Orquestrador de readiness do MVP — 2026-09-20

- Adicionado `npm.cmd run mvp:readiness`, com estados separados para `ACTION_DONE`, `LOCAL_PASS`, `WAITING_EXTERNAL`, `MVP_GO` e `PRODUCTION_NOT_AUTHORIZED`. O comando não acessa rede, credenciais ou serviços remotos.
- Adicionados `mvp:readiness:strict` e `mvp:readiness:run-local`; o modo estrito retorna espera externa como estado distinto de falha local. O relatório é salvo em `artifacts/mvp/mvp-readiness.json`.
- O harness agora registra branch, HEAD e quantidade de entradas sujas no relatório imutável, permitindo detectar evidência legada não vinculada ao checkout atual.
- Criada a skill local `mvp-execution-orchestrator` para continuidade entre chats; ela coordena o trabalho sem relaxar as skills de segurança, domínio ou E2E.
- Validação: `npm.cmd run harness:unit` e `npm.cmd run test:harness-negative` passaram. O perfil completo `npm.cmd run mvp:readiness:run-local` também passou com core **15/15 checks**, build isolado **67/67 páginas** e E2E **155/155 testes**; os relatórios agora carregam o HEAD atual e o agregador reporta `EVIDENCE_FRESHNESS=FRESH_CURRENT_HEAD`. O readiness permanece corretamente em `MVP_STATUS=WAITING_EXTERNAL`, com `RELEASE_STATUS=NOT_CANDIDATE` e `PRODUCTION_STATUS=NOT_AUTHORIZED`.

## Gate local de migrations e provider — 2026-09-20

- `npm.cmd run migrations:inventory` passou a integridade do manifesto e do snapshot local: 16 arquivos preservados, baseline controlado configurado e hashes conferidos. O relatório mantém `applicationState: unknown`.
- `npm.cmd run migrations:supabase-gate` permaneceu **BLOCKED** como esperado: quatro nomes não numéricos, oito arquivos com a versão `20260820`, onze nomes numéricos fora do formato timestamp gerado e histórico aplicado não confirmado. O bloqueio é deliberado; não houve `link`, `repair`, `push`, reset ou SQL remoto.
- `npm.cmd run preflight:sandbox -- --provider=evolution` bloqueou antes de rede por configuração dedicada incompleta: faltam atestação, URL/host esperado, chave e nome de instância válido. Nenhum valor privado foi exibido e nenhum probe foi executado.
- A leitura autorizada no painel Supabase mostrou o ledger vazio (tela “Run your first migration”), 22 tabelas públicas e RLS habilitado nas 22; os nomes coincidem com o catálogo histórico local. Duas tabelas estão com Data API desabilitada e `inbound_webhook_events` não tem policy visível. A tela de Backups informa que o plano Free não inclui backups.
- Essa observação confirma catálogo/RLS visíveis, mas não reconcilia cada arquivo de migration nem autoriza promoção: o CLI não estava autenticado, nenhum login/token foi automatizado e `applicationState` permanece `unknown`.
- Evidência máxima desta ação: `estático + segurança-local + contrato-fixture`. O próximo gate exige reconciliação autorizada do catálogo/histórico remoto com backup confirmado e, separadamente, ativo Evolution dedicado configurado por mecanismo seguro. Isso não autoriza promoção, staging ou produção.

## Reconciliação read-only do Supabase — 2026-09-20

- A consulta read-only do CLI não encontrou sessão/projeto visível e não havia painel autenticado disponível; o estado remoto atual permanece `unknown`. Os catálogos históricos locais não foram promovidos a estado atual.
- `npm.cmd run harness:database` passou **2/2** em PostgreSQL descartável, cobrindo replay local, RLS/concorrência e contrato do ledger CLI; isso não prova o projeto Supabase gerenciado.
- Nenhuma credencial, cookie ou token foi lido/registrado; não houve `link`, `repair`, `reset`, `push`, `db push`, SQL remoto ou deploy. Próximo passo mínimo: o proprietário abrir uma sessão somente leitura no projeto correto e confirmar backup/export verificável antes de qualquer comparação ou decisão de promoção.

## Candidato local conservador — 2026-09-17 (snapshot anterior à revalidação de 19/09)

- Base do candidato: checkout na branch `main`, HEAD `01c80fb`, com alterações pré-existentes preservadas. A branch está quatro commits atrás de `7df9fc9` (`main...7df9fc9 = 0 4`); não houve merge, cherry-pick, commit, push ou deploy. A comparação da árvore do código com o commit aprovado não encontrou arquivo-fonte ausente; diferenças restantes concentram-se em documentação e artefatos gerados.
- MVP de piloto fechado incluído: páginas públicas de entrada/login/checkout/termos/privacidade; dashboard, onboarding e primeira empresa no caminho local; recuperação e exclusão da própria conta com estados explícitos; chat/WhatsApp simulado; contratos locais de autenticação, tenant, RLS e migrations. O piloto não assume cliente, dado, cobrança, mensagem ou provedor real.
- Segurança/operação incluídas: autenticação e autorização por objeto/tenant, políticas de runtime e mock explícito, webhooks com verificação/idempotência local, ledger/DLQ, gates de cron, preflight sem rede, runners isolados e evidência redigida. A correção mantida em `tests/visual-audit.js` só remove a espera posterior por `load` depois de resposta/DOM/fontes prontos; não altera comportamento do produto.
- Fora do MVP conservador: integração Supabase/Auth gerenciada e histórico remoto de migrations; OAuth publicado e redirects reais; provedores e sandbox com credencial válida; scheduler/redelivery real; pagamentos, mensagens, reservas, webhooks reais; staging/rollback; publicação; validação jurídica, comercial ou de receita. Ads, analytics, campanhas, fiscal e integrações de calendário permanecem fora do piloto até gates específicos.
- Desconhecido/arriscado: estado remoto e credenciais não foram validados; `.env.local`, `.env` e `.env.sandbox.local` não foram lidos; a CI aprovada em `7df9fc9` é histórica para essa branch e não substitui a execução local do checkout atual. O lint padrão do core passou sem erros; o `--no-ignore` focal do script visual ainda aponta oito imports CommonJS e um parâmetro de `catch` não usado, preexistentes no harness ignorado.
- Evidência atual do checkout: `harness:ci-core` **15/15 checks, 398 testes**, `artifacts/harness/runs/1789692922266-37936.json`; `build:isolated` **67/67 páginas**, `artifacts/build/1789692942605-24708-0d2dee17/summary.json`; `audit:visual` aprovado em desktop/mobile, `artifacts/visual-audit/2026-09-18T00-47-39-694Z-42828`; WhatsApp focal final **19/19**, sem retry/skip/flaky.
- Bloqueio de aceite observado naquele snapshot: a regressão global local terminou **reprovada** com 134 testes, child WhatsApp `3221226505` e `EPERM` no cleanup. A revalidação de 19/09, registrada abaixo, substitui essa evidência histórica para o checkout atual.
- Suposições e rollback: o piloto usa somente caminhos locais explicitamente simulados e nenhum efeito externo. Para desfazer o incremento desta rodada, remova somente a espera `page.waitForLoadState('load')` substituída no diff de `tests/visual-audit.js`; isso reabre o timeout falso observado em `dashboard-ads` sem alterar o produto. As alterações pré-existentes permanecem intocadas.

## Ação 3 — Auth/OAuth/recuperação — 2026-09-18

- Correção local aplicada: `checkAuthSession` agora confirma `getUser()` e a correspondência identidade/perfil; perfis ausentes ou inválidos falham fechado; logout usa escopo local; o cliente real explicita persistência/renovação; a expiração é modelada somente no fixture de teste explícito.
- OAuth/cadastro usam redirect único e allowlisted em `/auth/callback`; recuperação usa `/auth/reset-password`. A allowlist aceita loopback local para testes/desenvolvimento e, fora dele, a origem HTTPS exata de `NEXT_PUBLIC_APP_URL`. Callback rejeita rota/hash/parâmetros/código inválidos, remove parâmetros do histórico, verifica identidade/perfil e não provisiona conta, tenant ou consentimento. `/admin` exige perfil `admin` verificado.
- Unidade focal pós-patch **56/56**, SDK PKCE/recuperação **9/9**, TypeScript passou e ESLint focal terminou com **0 erros/7 warnings** preexistentes. Negativos E2E de 401/403, tenant A→B, slug 404, replay, perfil ausente, expiração/logout e estados simulados foram executados; o slug 404 passou após import tardio de `googleapis`, QR/broadcast **2/2**.
- Limitação de evidência: lotes longos do Next dev/webpack esgotaram memória e geraram cascatas `ECONNREFUSED`; OAuth isolado **1/1** passou, recuperação ficou **7/8** no lote (cold-start desktop; repetição isolada encerrou child `3221226505`) e o E2E agregado permanece parcial/reprovado. Detalhes: `docs/activity_logs/2026-09-18-auth-action-3.md`.
- Essa limitação foi superada pela Ação 5 em 2026-09-19: o foco de recuperação passou **8/8** e a suíte completa passou **155/155**, sem failed/skipped/flaky; o registro acima permanece histórico da primeira execução da Ação 3.
- Na data da Ação 3, Auth gerenciado continuava sem prova: redirect/state/nonce efetivos, providers, SMTP/e-mail, expiração/revogação/refresh, multiaba e perfil/RLS remoto. Nenhuma conta, credencial, e-mail, staging, produção, deploy ou configuração externa foi alterada. O nível então registrado era `E2E-local parcial`; a Ação 5 atualizou a prova local, mas não o bloqueio de staging/produção.

## Ação 4 — sandbox do MVP — 2026-09-18

- O release candidate conservador inclui WhatsApp somente como caminho simulado e exclui pagamentos, Ads/Meta Lead Ads, calendário e IA real. Como o código do caminho principal usa Evolution API, o menor conjunto necessário para testar a promessa principal é somente `evolution`; Asaas, Mercado Pago, Meta, Google Calendar e Gemini foram adiados ou bloqueados por não entrarem no candidato.
- A documentação oficial consultada descreve Evolution como API self-hosted com host, chave e instância nomeada; o runner local usa apenas a probe `GET /instance/connectionState/{instance}` com host exato e sem redirects.
- Dry-run local: `npm.cmd run preflight:sandbox -- --provider=evolution` **bloqueado antes de rede** por ausência de atestação dedicada, URL/host esperados, chave e nome de instância válidos. `.env.sandbox.local` existe e é ignorado pelo Git; nenhum valor foi exposto ou registrado. Nenhuma chave, conta, QR, webhook, mensagem ou outro efeito externo foi criado.
- Nível máximo: `estático + contrato-fixture + segurança-local`; `provider-sandbox-readonly` continua pendente. O próximo passo exige ativo Evolution HTTPS dedicado configurado por mecanismo seguro; depois do dry-run aprovado, a probe read-only ainda requer confirmação no momento da execução.

## Revalidação local da navegação de recuperação — 2026-09-19

- Causa reproduzida: o primeiro cenário desktop clicava no link de recuperação antes de o login terminar a hidratação. A rota era requisitada, mas o teste não observava a navegação principal e permanecia em `/login`; não foi uma falha de autorização ou de rota de recuperação.
- Correção localizada em `tests/e2e/specs/password-recovery.spec.ts`: aguardar o marcador observável `login-email` habilitado e sincronizar clique com `waitForURL('/auth/forgot-password', waitUntil: 'domcontentloaded')`. Não houve aumento arbitrário de timeout, retry de teste, fallback de produto ou alteração final no componente de login.
- Evidência atual: foco de recuperação **8/8**, E2E completo **155/155 em 25 specs**, sem failed/skipped/flaky, incluindo WhatsApp; `artifacts/harness/runs/1789842995002-21180.json` e `artifacts/e2e/1789841223414-19912-f84bc635/summary.json`. O child `3221226505` e o `EPERM` não reapareceram nesta execução.
- Regressão posterior: `harness:ci-core` **15/15 checks e 404 testes**, `artifacts/harness/runs/1789843384384-19136.json`; lint focal do teste passou; `build:isolated` **67/67 páginas**, `artifacts/build/1789843419849-8804-dd2e76ef/summary.json`.
- Limite preservado: a evidência é `E2E-local`/`build-local`; não prova Auth gerenciado, OAuth publicado, providers, scheduler/redelivery, staging, produção, operação comercial ou conformidade jurídica. Nenhum segredo, e-mail real, conta ou efeito externo foi usado.

## Regressão e CI atual — 2026-09-17

- Resultado terminal `7df9fc9`: [CI 35246665917](https://github.com/GabrielTdj/ZELO/actions/runs/35246665917) **aprovado**, 13m27s. Linux/Node 24: core **15/15 checks, 398 testes**; E2E **153/153 em 25 specs**, sem failed/skipped/flaky. Build isolado Next 16.3.1/webpack aprovado, 67/67 páginas, confirmado no log do job. Artefato baixado com SHA256 conferido em `artifacts/github-ci-35246665917`. CI encerrado para esse commit; os relatos de pendência abaixo são históricos. Lint global ainda registra 94 warnings dentro do limite vigente. Main/índice preservados, sem merge/deploy/SQL remoto. Integrações reais continuam pendentes.
- Snapshot `12e12d9` enviado à branch autorizada sem autodeploy; [CI 35185229139](https://github.com/GabrielTdj/ZELO/actions/runs/35185229139) **reprovado**: core 15/15 e 398 testes passaram; E2E 142 passaram/9 falharam, todas as falhas em auth; build não executado. Artefato baixado com hash conferido. Main/HEAD e índice real preservados, sem merge/deploy.
- CI revelou controles de login habilitados antes da hidratação. Negativo com JavaScript retido reproduziu em desktop/mobile (2 falhas antes da correção). Componente corrigido; lint/TypeScript aprovados; regressão focal **22/22 E2E**, sem failed/skipped/flaky/retry (`artifacts/e2e/1789662141134-9780-fcbfb3ea/summary.json`). Não declarar o CI corrigido antes da reexecução remota.
- E2E global de 16/09 terminou reprovado: 132 testes passaram nos primeiros 24 specs; o último (WhatsApp) não produziu testes e o runner encerrou com `EPERM` na limpeza da cópia temporária. Relatório preservado: `artifacts/harness/runs/1789589029253-9428.json`.
- Corrigido o runner para registrar o resultado do subprocesso antes do cleanup, preservar falhas originais e reprovar cleanup persistente. Remoção da cópia usa retry limitado do filesystem, sem repetir testes. **8 testes locais do runner passaram**, lint estrito e TypeScript passaram.
- Reexecução focal WhatsApp: **19 passed / 0 failed / 0 skipped / 0 flaky, retry 0**, `artifacts/e2e/1789621996244-23280-a4c54fb2/summary.json`. Evidência composta: 132 anteriores + 19 focais; não reclassifica o agregado histórico. Novo CI do snapshot completo ainda pendente.
- Banco descartável/CLI aprovados após remover somente uma linha vazia final da migration nova de primeira empresa e atualizar seu hash (`73F99B299ADFA4D4698EBEFC5429BF79257D80403DA4D3AD1927D339F317DBFF`): `artifacts/harness/runs/1789588098365-10980.json`. Nenhuma migration remota aplicada.
- `.env.sandbox.local` existe; existência não prova credenciais válidas nem integração. Permanecem reconciliação Supabase, sandbox real de provedores/Auth, scheduler/redelivery e versão publicada. Detalhes: `docs/activity_logs/2026-09-17-regression-ci.md`.
- Preflight local atual, sem rede: Meta bloqueado por token ausente; Mercado Pago/Asaas/Evolution/Calendar sem configuração sandbox completa. Gemini bloqueado pelo contrato sem sandbox isolado. Não há probe real aprovado.

## Recuperação de senha — 2026-09-16, validada localmente

- Implementados solicitação/reset por PKCE, sessão isolada do painel e fixture de senha sintética. Contrato e rollback: ADR 0009. Nenhum e-mail ou senha real alterados.
- **59 testes de unidade/contrato/OAuth/sessão e 28 E2E passaram**, sem failed/skipped/flaky/retry nos testes; TypeScript aprovado. Rodada comportamental `artifacts/harness-commands/1789587082373-40236-5233c023/summary.json`. Seu agregado ficou reprovado no lint por arquivos de teste ignorados; runner corrigido e lint estrito aprovado separadamente em `1789587412567-11796-5718fc4e`, sem reclassificar a rodada anterior. Corrigidos evento SDK, payload de fixture, hidratação e asserção de destino tenant; falhas preservadas no log.
- Build isolado posterior ao ajuste da aplicação passou (67 páginas). Core terminou **14/15 checks, 392 testes aprovados, status geral failed** durante suspensão por bateria. Auditoria visual posterior passou nas 30 combinações (`artifacts/harness/runs/1789587624591-39876.json`); não reclassificar o agregado histórico. E2E global em execução (`artifacts/e2e/1789587644076-20984-fec1ca55`), CI atual pendente. Evidências e limites em `docs/activity_logs/2026-09-16-password-recovery.md`; gates remotos preservados.

## Exclusão da própria conta — 2026-09-16

- Corrigido o falso sucesso em `DELETE /api/user/delete`: sem alteração antecipada do perfil, escopo próprio confirmado, preflight e verificação Auth/perfil/recibo. Resultados distinguem `deleted`, `simulated`, `failed`, `indeterminate` e `partial`; sem claim de conformidade LGPD. Empresas, assinaturas/provedores e auditoria não são apagados pela ação. ADR 0008 registra contrato, retenção, limites e rollback.
- Tela `/account` implementada, inclusive para conta sem tenant: confirmação explícita, navegação, foco no resultado e tratamento de falhas sem repetição automática. **24 testes de unidade/contrato/sessão e 6 E2E focais passaram**, 0 failed/skipped/flaky, retry 0; TypeScript e lint focal aprovados. Artefato final: `artifacts/harness-commands/1789538155183-33116-a47217c8/summary.json`. Revisão visual desktop/mobile: `ship`, com badge Next identificado como interferência somente de desenvolvimento, não de produto publicado.
- PostgreSQL 18.4 descartável passou novamente 16 SQL/10 superfícies, com negativos adicionais: cascata perfil/recibo, preservação da empresa/outro ator, repetição sem efeito e ator excluído sem acesso via RLS. Não equivale a exclusão no Supabase Auth gerenciado.
- Permanecem: recuperação de senha, regressão global/build/CI do diff atual, reconciliação remota, provedores/OAuth/scheduler/redelivery e fluxo publicado. Exclusão real exclusivamente sandbox, retenção operacional e revisão de resultados parciais ainda exigem validação; a entrega não inclui recibo persistente de exclusão nem eliminação global de dados empresariais. Nenhum efeito externo nesta rodada. Detalhes: `docs/activity_logs/2026-09-16-own-account-deletion.md`.

## Primeira empresa e validação pendente — 2026-09-15 (histórico)

- Implementados API/RPC e formulário para primeira empresa do administrador sem vínculo, com aceite transacional e idempotência; nenhum plano/canal é ativado. Migration somente local, histórico remoto continua `unknown`. ADR 0007 e `docs/activity_logs/2026-09-15-first-company.md` delimitam contrato, rollback e evidência.
- PostgreSQL descartável e CLI passaram, incluindo RLS A/B, rollback, concorrência e equivalência do novo RPC; 25 testes de API/sessão passaram. Clique nativo revelou ciclo de estado no Copilot, corrigido. Rodada focal final: **10/10 E2E**, sem retry/failed/skipped/flaky, e TypeScript aprovado em `artifacts/harness-commands/1789513793751-31544-2ad3e4ff/summary.json`. Fluxo cadastro → configuração → painel validado com mock explícito, desktop/mobile. Não equivale ao E2E global ou site publicado.
- Build de 15/09 às 17:05 UTC passou **antes** deste incremento. Os 133 testes do agregado anterior terminaram verdes após timeout do controlador; não equivalem a execução supervisionada aprovada. CI remoto ainda corresponde aos commits antigos abaixo.
- Inspeção atual contradiz conclusão global de exclusão de conta: `DELETE /api/user/delete` pode responder sucesso após falha. Correção/negativos ainda necessários, além de reset de senha, OAuth/provedores, scheduler/redelivery e reconciliação remota.

## Continuação autorizada dos itens 1–4 — 2026-09-14 (histórico)

- Incremento local posterior aos dois CI: OAuth/cadastro corrigidos conforme ADR 0006, com PKCE browser, usuário/perfil verificados, allowlist de provedores e remoção de provisioning/consentimento fictício. Passaram 45 testes focais e 20 E2E de auth, sem retry; desktop/mobile e recuperação por teclado inspecionados. E2E/auditor visual agora usam cópia temporária sem `.env*`/gerados do checkout. Evidência e resultado agregado final em `docs/activity_logs/2026-09-14-oauth-local.md`. Novo diff ainda não está nos CI remotos citados abaixo.
- Regressão do incremento: core **15/15 e 332 testes** passou antes dos últimos ajustes; E2E completo posterior **132 passed / 1 failed**, reprovado. Detalhe perdido por truncamento/reuso de artefatos; harness corrigido com logs integrais redigidos e artefatos exclusivos por spec, negativos passaram. Nova execução completa em andamento; build final pendente. Auth final passou novamente **20/20**, com cadastro desktop/mobile inspecionado. Não promover o CI anterior a prova do novo diff.
- Meta: portfólio **Zelo AI**, app **Zelo AI Sandbox** (`938820199291383`, **não publicado**) e telefone de teste criados após os aceites específicos. Token temporário gerado após confirmação, sem expor seu valor. Arquivo `.env.sandbox.local` preparado com IDs de teste e token vazio; aguarda preenchimento direto, não via chat, e probe GET. Não houve mensagem, número real, publicação, verificação empresarial ou migração do envio Evolution para Cloud API. A existência dos recursos não prova integração sandbox.

- CI Linux/Node v24.20.0 aprovado no run [34785645259](https://github.com/GabrielTdj/ZELO/actions/runs/34785645259): core 15/15 checks, 300 passed; E2E 123 passed; ambos com 0 failed/skipped/flaky; build isolado e upload concluídos. Os JSON foram inspecionados no artefato baixado, com digest conferido. Prova de testes isolados em GitHub, não integração externa.
- Branch `codex/ci-sandbox-validation-20260913`, sem autodeploy, preserva main/índice/checkout. O follow-up `8d521cb` atualiza actions para Node 24 e reprova ausência de artefatos; run [34809963936](https://github.com/GabrielTdj/ZELO/actions/runs/34809963936) **Success**, 14m17s, sem anotação de depreciação. Artefato conferido: core 15/15 e 300 testes, E2E 123, ambos com 0 failed/skipped/flaky; build 62/62 e upload aprovados. Nenhum merge ou deploy desta rodada; documentação final ainda local.
- Supabase read-only: 22 tabelas com RLS, ledger vazio, amostra DLQ tenant-scoped. A observação não reconcilia individualmente as migrations: manifesto continua `unknown`, gate bloqueado, sem SQL remoto.
- Login por senha real funcionou, mas admin sem tenant encontra ciclo no CTA de onboarding e CRUD administrativo indisponível. Google/Azure/Apple estão desabilitados; Site URL localhost e redirects vazios. Nenhuma configuração alterada. OAuth tem agora prova local, não publicada; provisioning administrativo/primeira empresa e consentimento persistido continuam pendentes.
- A primeira tentativa Meta foi rejeitada por conta nova; o resultado posterior está no incremento acima. Mercado Pago/Asaas aguardam login. Nenhum provider sandbox foi validado e nenhum token ou mensagem foi usado. Quatro crons configurados observados na Vercel; reminders ausente e nenhuma execução disparada.
- Evidência e riscos: `docs/handoffs/2026-09-13-account-readonly-validation.md`. Leitura de produção não equivale a validação comportamental completa; as mudanças de hosting/schema de 10/09 e Auth/API/RLS de 12/09 continuam delimitadas aos registros históricos.

## Fechamento local de CI e build — 2026-09-13

- O workflow de evidência foi corrigido para executar o perfil core sem duplicar a sanidade E2E, a suíte E2E completa uma única vez e um build isolado. Tem `contents: read`, checkout sem persistir credenciais, nenhum placeholder global, concorrência/cancelamento, timeout e actions fixadas por SHA; artefatos redigidos são preservados por sete dias em toda execução.
- O primeiro build negativo comprovou que sanitizar `process.env` não bastava: o Next ainda descobria `.env.local`. O runner agora compila uma cópia temporária sem qualquer `.env*`, em `NODE_ENV=production`, com mocks desligados e rede externa bloqueada inclusive em processos filhos/Workers; a cópia e o vínculo de `node_modules` são removidos ao final.
- O mesmo build revelou exports não suportados em `route.ts` e uma assinatura opcional de contexto incompatível com o contrato Next 16. As políticas públicas foram movidas para módulos `policy.ts` adjacentes e o wrapper passou ao contrato de um argumento realmente usado.
- Evidência: lint focal e TypeScript passaram; 235/235 unidades; `harness:ci-core` 15/15 checks e 300 testes no relatório `artifacts/harness/runs/1789320281692-12604.json`; E2E final 123/123, 0 failed/skipped/flaky, no relatório `artifacts/harness/runs/1789321185748-29628.json`; build isolado Next 16.3.1/webpack gerou 62 rotas sem carregar `.env*` e sem rede externa.
- O YAML foi parseado e os componentes foram reproduzidos localmente, mas o workflow não foi enviado nem executado no GitHub. Nível máximo adicional: `build-local`; compatibilidade do runner Linux/Node 20 permanece uma hipótese até execução autorizada.
- O limite não mudou: nenhum deploy, produção, SQL remoto, segredo ou provider foi acessado. Provider sandbox, histórico Supabase remoto e stack Supabase completa continuam pendentes.

## Revalidação local segura — 2026-09-12

- Sem acessar produção ou aplicar SQL remoto, `harness:database` repetiu com sucesso migrations, catálogo, RLS A/B/negações, constraints e contenção concorrente em PostgreSQL descartável; o Supabase CLI reproduziu a colisão legada e validou o baseline controlado apenas em workdir temporário.
- O gate de promoção continua bloqueado pelo histórico remoto `unknown`, quatro nomes sem versão e oito migrations `20260820`. Isso é um bloqueio deliberado de promoção, não falha do replay local.
- Provider fixtures passaram 65/65 com credenciais externas desabilitadas. O preflight Asaas falhou fechado antes de rede porque `.env.sandbox.local` está ausente; nenhum provider sandbox foi chamado.
- O harness visual deixou de aceitar HTTP 500 como sucesso e agora reprova status HTTP, erro de página, overflow e falha de texto em runtimes/artefatos isolados. Passou nas 30 combinações de rota/viewport auditadas.
- O E2E completo passou 123/123, sem failed/skipped/flaky, no relatório `artifacts/harness/runs/1789233054291-42688.json`. Cada um dos 22 specs roda em runtime Next isolado, sem retry; o agregador e o próprio harness falham para resumo ausente, skipped ou flaky.
- A reexecução final de `npm run harness:check` passou 16/16 checks e agregou 307 testes, com 0 failed/skipped/flaky, no relatório `artifacts/harness/runs/1789233597153-17984.json`. Esse perfil não inclui a suíte E2E completa, registrada separadamente acima.
- Nível máximo desta revisão: `segurança-local + integração-local + contrato-cli + contrato-fixture + E2E-local`. Ela não revalida nem altera os registros de produção abaixo.

## Envio 5 — concluído com prova real — 2026-09-12

- 34/34 verificações passaram em Supabase Auth/PostgREST reais e na API publicada: sessões A/B, perfil, RLS, negações de acesso, papel e 12 chamadas concorrentes. Registros sintéticos controlados; nenhum mock nesta execução.
- O mesmo JWT assinado naturalmente expirado foi rejeitado pelo Auth (403) e pela API (401); um novo login recuperou acesso ao tenant correto. Não houve alteração do TTL ou relógio.
- Resultado final em 2026-09-12 06:50:48 Brasília: phase=passed, cleanup.complete=true, três usuários e duas empresas temporários removidos e ausência verificada pelo runner, sem erros. Listeners locais encerrados.
- Deployment exercitado: <VERCEL_DEPLOYMENT_ID>, Ready na conferência. Cinco arquivos centrais conferem com o manifesto publicado.
- Evidência: docs/handoffs/envio-5-production-2026-09-11/validation-result.json e README.md. Nível produção para os contratos Auth/API/RLS exercitados; não equivale à validação de todos os módulos.
- Próximo envio técnico: 6 — OAuth/callback. Browser E2E completo, vínculo operacional da conta do proprietário e provedores continuam pendentes. Nenhuma nova publicação ou mudança de schema nesta validação.

## Produção direta publicada — 2026-09-10

- Proprietário escolheu produção direta sem staging. Destino: zelo.ia / https://zeloai.vercel.app. Outro projeto Vercel e única worktree preservados.
- Deployment <VERCEL_DEPLOYMENT_ID> READY e promovido. Build Next 16.3.1/webpack, TypeScript e 62 páginas passaram. 308 arquivos enviados, sem .env* ou backups.
- Supabase <SUPABASE_PROD_PROJECT_REF>: COMMIT confirmado, 22 tabelas, oito superfícies equivalentes e registros anteriores preservados. SQL hash: 42929eda271a5bce54099d95db24b6f76d87346dbded2b59028794a29caf1724.
- Candidato de 09/09 não aplicado: continha sintaxe NOT NULL de PG18. Final passou dez grupos e restore de public/private/auth do backup real em PostgreSQL 17.11; remoto 17.6.
- Novo backup completo com TLS verify-full imediatamente antes da aplicação. Restore local não cobre todos os serviços gerenciados/Storage.
- Produção HTTP: home/login/termos/privacidade/healthz 200; dashboard/admin/cron sem credencial 401; mock-db 404. Home/login abertos no navegador. Naquele snapshot, sessão autenticada e prova Auth/API A/B estavam pendentes; a fronteira Auth/API foi verificada em 12/09, conforme bloco acima.
- GEMINI_API_KEY, NEXT_PUBLIC_APP_URL e CRON_SECRET existem, corrigindo lista parcial de 09/09. REAL_AI, REAL_WHATSAPP, EVOLUTION_WEBHOOK_SECRETS_JSON e MERCADOPAGO_WEBHOOK_SECRET não apareceram. Provedores não disparados/validados.
- Quatro crons constam do deployment; execução/entrega não comprovadas. Não foram disparados manualmente.
- Versão publicada inclui mudanças locais sem commit; manifesto preservado. Redeploy do Git antigo não reproduz esta versão. Migrations históricas e gate mantidos.
- Nível produção para hosting/schema e HTTP sem sessão; segurança-local/integração-local para A/B e restore. Integrações e operação comercial pendentes.
- Evidências: docs/handoffs/production-2026-09-10. Sequência: docs/handoffs/ZELO_PRODUCTION_DB_PLAN.md. Blocos históricos abaixo não reimpõem staging nem bloqueiam o deploy já concluído.

## Envio 5 — identidade Supabase por requisição — 2026-09-09

- APIs protegidas agora recebem `Authorization: Bearer <access_token>` dos consumidores de browser. Fora do modo de teste explícito, ausência, formato inválido, token rejeitado/expirado ou perfil ausente falham fechados.
- `validateApiSession` cria um cliente Supabase sem sessão persistida para cada requisição. O mesmo Bearer validado por Auth é propagado à consulta RLS de `user_profiles`; o tenant continua derivado desse perfil, sem singleton de sessão compartilhado.
- Clientes de browser, sessão de servidor e administração foram separados. A capability administrativa está em módulo `server-only`, não é reexportada pelo cliente compartilhado/browser e continua dependente de autorização da aplicação.
- Evidência focal: 6/6 testes de contrato Auth + PostgREST por Bearer (incluindo inválido, expirado, ausente, perfil ausente e concorrência A/B), 12/12 negativos de tenant/papel, 11/11 de isolamento de runtime, 233/233 unidades e 9/9 E2E de autenticação; TypeScript, build Next 16.3.1/webpack e `harness:quick` passaram.
- Nível máximo: `contrato-fixture` + `segurança-local` + `E2E-local` em runtime mock explícito. Supabase Auth/API sem mock e tokens reais continuam reservados ao Envio 32; OAuth não foi reimplementado. O estado permanece `LOCAL-NO-GO`.

## Atualização do gate de migrations — 2026-09-08

- O replay de 15 SQL em PostgreSQL descartável permanece verde para tabelas, colunas, constraints, RLS, policies, índices, grants, triggers, funções privadas e concorrência, mas foi reclassificado corretamente como **runner legado lexical**, sem ledger de migrations.
- O inventário preservado encontrou quatro nomes sem versão numérica e oito arquivos com a versão repetida `20260820`; a procedência do schema remoto continua desconhecida.
- Supabase CLI `2.117.0` está fixado como `devDependency`; `supabase/config.toml` inicializa o projeto. `npm run migrations:supabase-cli-local` reproduziu a falha real da pasta legada: quatro arquivos ignorados e colisão `schema_migrations_pkey` na segunda versão `20260820`.
- O mesmo comando gerou um baseline controlado somente em workdir temporário, aplicou-o uma vez, confirmou segunda execução sem pendências e comparou o catálogo final ao runner nas oito superfícies auditadas. Docker não foi necessário; ele não foi instalado porque 5,7 GB de RAM utilizável ficam abaixo do requisito atual de 8 GB.
- `npm run migrations:supabase-gate` continua bloqueando com código 2 pelo histórico remoto `unknown`. F10 está resolvido no escopo local/CLI, mas promoção ou marcação do baseline, `migration repair`, link, reset, push e aplicação remota dependem de reconciliação, backup e decisão do proprietário conforme ADR 0004.
- Inspeção read-only do único projeto `Zelo` no painel: ledger de migrations vazio, mas 13 tabelas já existem em `public`; há 10 usuários estimados no Auth e um perfil administrativo. As tabelas operacionais amostradas (`clients`, pagamentos, conversas, agenda, campanhas e FAQ) estão vazias e Storage não possui bucket. Como o plano Free/NANO não inclui backups agendados, o projeto foi classificado como **existente e preservável, não staging descartável**. Não deve receber baseline, repair, reset ou push; staging deve ser um projeto separado, vazio e dedicado.

## Atualização da remediação local — 2026-09-02

- Tenant do dashboard agora é derivado do perfil autenticado; `clientId` cross-tenant é rejeitado sem vazamento e query ausente é apenas canonizada para o tenant do perfil.
- Financial e QR deixaram de fabricar estado quando fonte/provedor não está disponível. Dispatch distingue `delivered`, `simulated`, `failed` e `accepted` também na interface.
- UI crítica recebeu limites de largura, rótulos/nomes/ARIA, alvos de toque e sincronização de `color-scheme`.
- Evidência local final: `npx playwright test tests/unit` passou com 214 testes; `npm run harness:check` passou 15/15 checks com 288 testes observáveis; `npm run harness:e2e` passou 120/120 testes E2E completos.
- O negativo do `audit:visual` foi reproduzido como colisão de artefato no OneDrive, não como aprovação visual: screenshots e `distDir` agora são únicos por execução, a configuração de teste não altera `tsconfig.json` e a auditoria subsequente passou com 30 capturas em 1280×900/375×812. Isso permanece `E2E-local`, não staging.
- Correção adicional de segurança: `/api/cron/dunning-check` deixou de aceitar segredo hardcoded/fallback, `/api/cron/winback` deixou de aceitar sessão comum para um job global e o `proxy` passou a exigir credencial de presença para APIs privadas fora do modo de teste explícito; há negativos locais para essas fronteiras. O mock Supabase também passou a implementar `.neq`, usado pelo cron.
- Evidência agregada canônica: `artifacts/harness/runs/1788379304675-36188.json`, perfil `local-core`, com 15/15 checks e 288 testes observáveis; a execução registrou todos os testes sem falha, skipped ou flaky. O E2E completo está em `artifacts/harness/runs/1788379489001-42052.json` com 120/120. Os artefatos separam níveis de prova e não promovem provider sandbox, staging ou produção.
- Roteiro operacional completo para os gates restantes: `docs/governance/GO_LIVE_RUNBOOK.md`; ele separa decisões humanas, sandbox read-only, Supabase, Vercel, staging, produção, observabilidade e rollback.
- Checklist curto para execução do proprietário: `docs/governance/GO_LIVE_USER_CHECKLIST.md`, com links de acesso, telas de configuração, variáveis centrais e o retorno de status esperado.

## Escala de evidência

| Nível | Significado |
|---|---|
| `concebido` | Descrito, sem implementação verificada. |
| `implementado-local` | Código presente e inspecionado. |
| `testado-mock` | Aprovado apenas com mock/fixture local. |
| `testado-integração` | Integração controlada real, fora de produção. |
| `verificado-staging` | Verificado em ambiente não produtivo. |
| `verificado-produção` | Observado em produção com autorização. |

A promoção entre níveis é manual e exige evidência registrada.

## Veredito atual — atualizado em 2026-09-14

- Readiness: hosting/schema e os contratos Auth/API/RLS descritos no Envio 5 têm evidência de produção delimitada; integrações de providers, OAuth completo, schedules e operação comercial permanecem pendentes.
- Estágio comercial: `C0`. Não há evidência auditável de problema recente com workaround observado (C2), piloto/pagamento/acesso (C3) ou PMF.
- Nenhum segredo foi aberto ou impresso. O preflight padrão é offline e `.env.sandbox.local` está ausente; nenhum probe autenticado de provedor foi executado. A continuação externa se limitou à observação autenticada, CI isolado e tentativa aprovada de portfólio Meta rejeitada. O build usa cópia sem arquivos `.env*`.
- Riscos principais remanescentes: credenciais/ativos e flags de provedores incompletos, OAuth/callback operacional, execução dos schedules não comprovada, política jurídica/comercial pendente e texto público técnico a revisar.
- Envio 2 — cache de renderização privada: correção local verificada por handler com fixture; prova E2E com Auth/API locais sem mock permanece pendente e obrigatória no Envio 32. Cache efetivo no hosting também depende de ambiente aprovado.

## Estado por capacidade

| Capacidade | Nível máximo confirmado no início | Lacuna material |
|---|---|---|
| UI pública, login e dashboard | `E2E-local` em Chromium + auditoria visual/textual local 1280×900/375×812 | Staging, outros navegadores/dispositivos, acessibilidade completa e catálogo comercial não verificados. |
| Supabase auth/perfis | `segurança-local`; papéis/RLS exercitados em PostgreSQL nativo descartável | Supabase Auth/API e tokens reais não foram exercitados. |
| Multi-tenant | `segurança-local` em rotas críticas + matriz A/B em PostgreSQL descartável | Inventário completo via Supabase API/staging permanece pendente. |
| WhatsApp/Instagram/Lead Ads | `contrato-fixture` + gate sandbox read-only testado localmente | Ativos de teste, entrega e redelivery não verificados em sandbox. |
| Calendário/reminders | `unidade` + `integração-local` simulada + gate de calendário dedicado | Token/calendário dedicado e scheduler/cadência não aprovados. |
| Mercado Pago | `contrato-fixture` + concorrência real do ledger + gate de identidade do seller de teste | Credencial/ID de teste ausentes; sandbox e reconciliação não executados. |
| Conteúdo/ads/LP | `E2E-local`; publicação protegida por claim gate | Storage/custo, RLS e publicação de staging pendentes. |
| IA de atendimento | `unidade adversarial` + mock | Modelo/provedor real, qualidade operacional e autonomia não comprovados. |
| FAQ/tone learning | `unidade` + `integração-local`; RLS de quarentena em PostgreSQL descartável | Retenção e revisão operacional/jurídica pendentes. |
| LGPD | `unidade` + `integração-local` parcial; constraints reproduzidas em PostgreSQL descartável | Fluxo completo com falha parcial/retry, política de retenção e revisão jurídica pendentes. |
| DLQ/observabilidade | `unidade`; análise read-only | SLO, alertas, scheduler e runbook em staging pendentes. |
| Harness/CI | perfis explícitos + relatório imutável; duas execuções core/E2E/build isolado aprovadas no GitHub/Linux/Node 24; artefatos conferidos | Branch testada não mesclada; checks estáticos continuam inventário; provider sandbox, Supabase API e demais ambientes externos não fazem parte desta evidência. |

## Remediação por risco

| ID | Prioridade | Estado inicial | Próximo gate |
|---|---|---|---|
| F01 runtime/auth fail-open | P0 | corrigido e testado localmente, incluindo cron/proxy | staging/session real |
| F02 Mercado Pago | P0 | contrato-fixture + migration/constraint/concorrência em PostgreSQL descartável | sandbox/reconciliação do provedor |
| F03 IDOR/tenant | P0 | negativos locais + RLS A/B em PostgreSQL descartável | Supabase Auth/API + inventário de staging |
| F04 scheduler/cadência | P0 operacional | efeitos locais idempotentes; cron não ativado | decisão humana de plano/cadência |
| F05 claims/testemunhos | P0 confiança | superfícies públicas bloqueadas/neutralizadas | aprovação comercial; limpar rascunho legado |
| F06 RLS global | P0 | SQL legados e baseline candidato equivalentes; ledger Supabase CLI local verificado | Supabase Auth/API e staging |
| F07 memória/ações de IA | P0 | schema/policy/quarentena + migration/RLS/concorrência local | provedor sandbox |
| F08 simulação como entrega | P1 | estados tipados, gates e probe sandbox restrito a leitura | confirmação em provider sandbox |
| F09 harness falso positivo | P1 | perfis, rejeição de resumo ausente/skip/flaky, relatório imutável concorrência-safe, E2E por spec isolado e build sem `.env*`; duas execuções de CI remoto aprovadas | ampliar somente com gates externos autorizados; CI não prova fluxo operacional nem provider |
| F10 schema/migrations | P1 | falha legada real reproduzida; baseline candidato único aplicado e reexecutado pelo ledger CLI com catálogo equivalente | proprietário reconcilia histórico/backup e decide promoção do baseline antes de staging |
| F11 LGPD best-effort | P1 | ledger parcial + constraints locais | fluxo DB completo de falha/retry + jurídico/retenção |
| F12 fontes divergentes | P1 | ADRs/status/handoff alinhados localmente | decisões comerciais externas |
| F13 FinOps | P2 | somente uso observado; claims removidas | custos reais por provider/tenant |
| F14 UX/a11y | P2 | E2E e auditor visual/textual local em desktop/mobile | staging, dispositivos reais e cobertura cross-browser |

## Decisões registradas

Escolhas históricas não provam configuração ou operação. Alteração que muda produto/custo externo exige justificativa e aprovação.

| Decisão | Escolha histórica | Evidência atual | Revisão necessária |
|---|---|---|---|
| Gateway | Mercado Pago, 2026-07-26 | `concebido`; código local existe | Contrato, sandbox, países, moedas e protocolo. |
| Hosting | Vercel, 2026-06 | `concebido`; config local existe | Plano, cron e staging. |
| Webhooks | Next.js nativo | `implementado-local` | Revalidar custo/latência sem claim “zero”. |
| WhatsApp | Evolution API histórica; Meta Cloud API sob revisão | `implementado-local` para Evolution; gate read-only suporta instância dedicada e ativo Meta de teste | Decidir ADR de migração; validar contrato/custo/redelivery sem mensagem real. |
| Rendering | Canvas no cliente | `implementado-local` | Storage e medição de tamanho/custo. |
| IA | Estratégia híbrida histórica | `concebido/não verificado` | Modelos, preço, fallback e privacidade em ADR. |
| Expansão LatAm | Após validar Brasil | `concebido` | ICP, pricing, jurídico/fiscal e operação. |
| Jurídico/fiscal | SLU/Simples/exportação históricos | `não verificado` | Validação profissional obrigatória. |
| Pricing | Valores divergentes | `não decidido` | Aprovar catálogo canônico. |

## Claim register

Nenhuma claim quantitativa possui, neste snapshot, fonte, período, amostra, método e autorização completos.

| Claim histórica | Estado/ação |
|---|---|
| “100%”, “#1”, “zero lead leakage/latency/custo” | Não comprovada; remover ou qualificar como objetivo. |
| “90–95%+ de resolutividade” | Meta histórica, não resultado medido. |
| Margem >97%, custo <R$5, cache 80–90% | Não medido; instrumentar antes de publicar. |
| Depoimentos, identidades, imagens e métricas | Fonte/consentimento não demonstrados; remover até autorização. |
| WCAG/SEO/Core Web Vitals absolutos | Não revalidado; testar critérios/páginas específicos. |
| KPIs operacionais do dashboard (receita, conexão, resposta, volume) | Fallbacks inventados removidos; só dado persistido ou indisponível. |

## Decisões humanas que bloqueiam go-live

1. Scheduler/plano e SLO para reminders, follow-up e DLQ.
2. Provedores, contas e sandboxes disponíveis.
3. Catálogo final de preços/planos/add-ons.
4. Autorização de nomes, imagens, depoimentos e métricas.
5. Política jurídica/fiscal e base legal/retensão.
6. ICP, buyer, payer, problema recente e workaround observado.
7. Orçamento, staging e rollback externo.

## Próximos gates

1. Banco descartável aprovado e concluído localmente: replay em banco vazio, RLS A/B, privilégios e concorrência passaram em PostgreSQL 18.4 nativo, limitado a loopback.
2. Copiar `.env.sandbox.example` para `.env.sandbox.local` e preencher, por meio seguro, somente um provider/ativo dedicado de teste; o exemplo versionado e variáveis de produção são rejeitados.
3. Rodar primeiro o dry-run `npm run preflight:sandbox -- --provider=<nome>`; somente depois usar `--execute-readonly`. Pagamentos, mensagens, reservas, registro de telefone e chamadas de modelo continuam bloqueados.
4. Só depois pedir autorização separada para staging/deploy; produção e SQL remoto permanecem bloqueados.
