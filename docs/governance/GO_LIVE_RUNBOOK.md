# Runbook completo de go-live — Zelo.AI

> Atualizado em 2026-09-02. Este roteiro parte do estado real do checkout e não autoriza, por si só, deploy, produção, SQL remoto, pagamento, mensagem, reserva ou publicação.

## 0. Ponto de partida

O checkout já alcançou evidência local forte, mas ainda não está aprovado para produção:

- unitários: 214/214;
- harness local: 15/15 checks e 288 testes observáveis;
- E2E local: 120/120;
- build Next.js 16.3.1: passou;
- next start local e /api/healthz: passaram;
- visual local: 30 capturas em desktop e mobile;
- npm audit: nenhuma vulnerabilidade conhecida no snapshot instalado;
- .env.sandbox.local: ausente; nenhum provider foi chamado;
- readiness atual: LOCAL-NO-GO.

O go-live somente pode ser marcado como concluído depois de todos os gates abaixo alcançarem evidência de staging e, quando aplicável, produção. Mock, fixture, build ou harness local não elevam automaticamente o nível de prova.

## 1. Regras de execução

1. Execute as fases em ordem. Um item bloqueado interrompe a fase seguinte.
2. Use recursos separados para local, sandbox, staging e produção.
3. Nunca cole segredo, token, chave privada, conteúdo de .env.local ou .env.sandbox.local no chat, issue, commit ou log.
4. Não use dados reais de clientes para testes. Crie tenants, usuários, calendários, telefones e sellers de teste dedicados.
5. Um teste de leitura não prova entrega, pagamento, reserva, webhook end-to-end ou reconciliação.
6. Toda escrita externa precisa de aprovação específica antes da execução.
7. Não use git add -A, git reset --hard, git checkout --, supabase db reset --linked ou equivalentes destrutivos.
8. Registre comando, data, ambiente, resultado, nível de evidência e limitação; nunca registre payload sensível.

### Responsabilidade por tipo de ação

| Ação | Responsável principal | Motivo |
|---|---|---|
| Decidir escopo, preço, claims, jurídico, orçamento e rollback | Você e responsáveis do negócio | exige decisão e responsabilidade externa |
| Criar/autorizar contas, domínios, plano e credenciais | Você ou administrador autorizado | exige acesso a contas e consentimento |
| Corrigir código, testes, documentação e checks locais | Codex | operação local reversível |
| Executar probes read-only com credenciais de teste | Codex, após gate aceito | chamada externa controlada |
| Enviar, cobrar, reservar, publicar ou alterar produção | Você autoriza explicitamente; Codex só prossegue com escopo confirmado | efeito externo de alto risco |

## 2. Gate A — decisões que você deve fechar

Registre uma resposta objetiva para cada linha. Não marque como resolvida apenas porque existe código.

| Decisão | Resposta mínima |
|---|---|
| Escopo do lançamento | páginas e capacidades que entram; capacidades desligadas |
| Buyer/payer/ICP | quem compra, usa e paga; problema recente e workaround observado |
| Provedores | Mercado Pago, WhatsApp/Evolution ou Meta, Google Calendar, Ads, fiscal e IA escolhidos |
| Catálogo | planos, add-ons, preços, moeda, impostos, limites e aprovador |
| Claims | fonte, período, amostra, método e autorização para cada claim |
| Jurídico/LGPD | termos, privacidade, retenção, base legal, direitos e revisão profissional |
| Operação | horário, timezone UTC, SLO, alertas, runbook e responsável |
| Orçamento | plano Vercel, Supabase, providers, IA, e-mail e monitoramento |
| Rollback | responsável, janela, critério de abortar e deployment conhecido |
| Autorização | quem aprova staging, testes de escrita e produção, com escopo e data |

Se qualquer item continuar indefinido, o resultado é NO-GO.

## 3. Gate B — congelar e preparar o release candidate

No PowerShell, na raiz do projeto:

~~~powershell
Set-Location 'C:\Users\bielm\OneDrive\Desktop\Zelo'
git status --short --branch
git diff --stat
git diff --check
git check-ignore -v .env.local .env.sandbox.local
git ls-files .env.local .env.sandbox.local
~~~

Critérios:

- as alterações existentes devem ser entendidas e preservadas;
- git ls-files não pode listar arquivos de segredo;
- git diff --check termina sem erro; avisos LF/CRLF do Windows não são falhas;
- o release contém somente arquivos revisados;
- não use git add -A;
- crie uma branch de release depois de identificar o conteúdo;
- gere um commit revisado e anote o SHA.

Revalide o candidato:

~~~powershell
npm ci --ignore-scripts
npx tsc --noEmit --incremental false
npm run lint
npm run test:unit
npm run harness:check
npm run harness:e2e
npm run test:harness-negative
npm run test:governance-negative
npm run build
npm audit --audit-level=high
~~~

Se o TypeScript no OneDrive produzir TS5033, repita com --incremental false. Não remova assertions nem converta falha em aviso.

## 4. Gate C — separar ambientes e contas

### 4.1 Vercel

1. Confirme acesso ao projeto e defina o domínio de produção.
2. Defina a branch de produção e uma forma de staging: Preview isolado ou Custom Environment, conforme o plano.
3. Configure variáveis separadamente para Preview/Staging e Production.
4. Use NEXT_PUBLIC_* somente para valores públicos. Service role, tokens, chaves privadas e CRON_SECRET são server-only.
5. Defina NEXT_PUBLIC_APP_URL como a URL HTTPS exata de cada ambiente.
6. Gere CRON_SECRET aleatório com pelo menos 16 caracteres e defina rotação/revogação.
7. Não habilite cron antes de aprovar cadência. O vercel.json atual agenda DLQ, follow-up, winback e report; reminders ainda não estão agendados.
8. Confirme o plano: Vercel Hobby limita cron a uma execução diária e precisão horária. T-24h/T-2h estritos exigem outro plano ou scheduler compatível.
9. O CLI vercel não está instalado neste checkout. Use o Dashboard ou instale o CLI somente após decisão sua; não coloque token no repositório.

### 4.2 Supabase

1. Crie ou escolha um projeto de staging separado de produção, sem dados reais.
2. Configure Auth, e-mail/SMTP e providers sociais somente para os métodos do lançamento.
3. Em URL Configuration, defina o Site URL e permita exatamente https://DOMINIO/auth/callback; adicione URLs de Preview com padrão restrito.
4. Mantenha SUPABASE_SERVICE_ROLE_KEY somente no backend/Vercel.
5. Confirme buckets, políticas, extensões, Realtime, retenção e limites de custo.
6. Faça backup ou confirme recuperação antes de migration remota.

### 4.3 Identidade e ativos de teste

Crie antes dos testes:

- um usuário de teste por papel;
- dois tenants de teste para A→A e A→B;
- seller de teste Mercado Pago;
- WABA/telefone de teste Meta, se usado;
- instância Evolution isolada, sem conversas reais;
- calendário Google vazio e dedicado;
- telefone de teste com opt-in controlado;
- ativos de storage sem PII;
- conta/limite de IA aprovados.

Gemini permanece bloqueado nesta etapa porque o projeto não possui probe sandbox isolado.

## 5. Gate D — sandbox read-only

O runner lê somente .env.sandbox.local. Sem --execute-readonly, não abre rede.

Crie sem sobrescrever arquivo existente:

~~~powershell
if (-not (Test-Path '.env.sandbox.local')) {
  Copy-Item '.env.sandbox.example' '.env.sandbox.local'
}
~~~

Preencha por gerenciador de segredos ou editor local seguro, com um provider por vez. Use os nomes exatos de .env.sandbox.example e nunca credenciais de produção.

| Provider | Dados exigidos | Probe |
|---|---|---|
| Asaas | atestação dedicada e chave com prefixo sandbox $aact_hmlg_ | GET do saldo sandbox |
| Mercado Pago | atestação do painel, token de teste e ID numérico do seller | GET /users/me, conferindo seller |
| Meta | WABA/telefone de desenvolvedor, token de teste e versão Graph | GET dos telefones do WABA |
| Evolution | URL HTTPS, host esperado, chave e instância dedicada | GET do estado da instância |
| Google Calendar | token curto read-only e calendário vazio | GET dos metadados |
| Gemini | nenhum contrato sandbox isolado | permanecer bloqueado |

Dry-run primeiro:

~~~powershell
npm run preflight:sandbox -- --provider=asaas
~~~

Use mercadopago, meta, evolution ou google-calendar conforme o caso. Só se o dry-run aceitar a configuração:

~~~powershell
npm run preflight:sandbox -- --provider=asaas --execute-readonly
~~~

Critério de aprovação:

- saída PASS para o provider;
- host, identidade, schema e status HTTP aceitos;
- nenhum redirect, escrita, mensagem, cobrança, reserva, registro de telefone ou chamada de modelo;
- evidência registrada sem token, corpo de resposta ou PII.

Se houver FAIL, seller/WABA/calendário divergente ou resposta inesperada, pare. Não use credencial parecida, bypass ou migration repair para obter verde.

## 6. Gate E — aplicar banco de staging

Use somente o projeto de staging, com backup confirmado.

### 6.1 Gate local obrigatório antes de autenticar ou vincular

O diretório atual é legado: o runner próprio aplica 15 SQL por ordem lexical, mas quatro nomes não têm versão numérica, oito compartilham `20260820` e o histórico remoto é desconhecido. Não execute `link`, `reset`, `migration repair` ou `db push` enquanto este gate estiver bloqueado.

~~~powershell
npm run migrations:inventory
npm run migrations:supabase-cli-local
npm run migrations:supabase-gate
npx supabase --version
~~~

O primeiro comando confirma os hashes preservados. O segundo usa o Supabase CLI `2.117.0` contra PostgreSQL descartável de loopback: reproduz a colisão real da pasta legada, gera o baseline candidato apenas em workdir temporário, aplica uma vez, reexecuta sem DDL pendente e compara o catálogo ao runner. O terceiro continua com código 2 enquanto o histórico remoto estiver `unknown`; esse bloqueio é esperado e impede push acidental.

Docker não é necessário para esse teste de ledger porque o CLI aceita `--db-url`. Ele só volta a ser requisito para a stack Supabase completa (Auth/API/Storage). Não o instale nesta máquina sem reavaliar hardware: foram observados 5,7 GB de RAM utilizável, abaixo dos 8 GB exigidos atualmente pelo Docker Desktop.

### 6.2 Reconciliação do histórico e staging

O proprietário confirma migrations realmente aplicadas, backup e estratégia de transição descrita no ADR 0004. O CLI já está fixado como dependência do projeto; só então autentique/vincule e prossiga:

~~~powershell
npx supabase --version
npx supabase login
npx supabase link --project-ref <STAGING_PROJECT_REF>
npx supabase migration list
npx supabase db push --dry-run
~~~

Revise a lista. Depois de confirmar projeto, branch e backup:

~~~powershell
npx supabase db push
npx supabase migration list
~~~

Critérios:

- cada migration da cadeia aprovada tem versão única e aparece aplicada em ordem;
- a segunda execução usa o histórico e não repete DDL;
- não há arquivo ignorado, versão duplicada, divergência ou migration pulada;
- RLS está ativo em todas as tabelas expostas;
- testes com tenant A, tenant B, anônimo, papel insuficiente, objeto inexistente e service_role têm resultado esperado;
- LGPD, ledgers e constraints são exercitados com sucesso, falha parcial e retry;
- nenhum dado de produção foi usado.

Se o gate local ou `db push` indicar histórico divergente, pare e preserve o diagnóstico. Não use `supabase db reset --linked` nem `migration repair` como atalho. Corrija a divergência em decisão documentada.

## 7. Gate F — publicar e validar staging

1. Faça push somente do commit/branch revisado.
2. Gere Preview ou ambiente de staging apontando para Supabase e providers de teste.
3. Verifique build e logs; nenhum segredo pode aparecer.
4. Confira o health check:

~~~powershell
$response = Invoke-WebRequest -UseBasicParsing 'https://<STAGING_DOMAIN>/api/healthz'
[int]$response.StatusCode
$response.Content
~~~

200 e external_dependencies: not_checked significam apenas health superficial; cada integração precisa de seu próprio teste.

5. Faça smoke de:

- home, login, cadastro, recuperação e /auth/callback;
- anônimo bloqueado no dashboard;
- tenant A sem acesso a B;
- papel sem privilégio sem acesso administrativo;
- objeto inexistente sem vazamento;
- claims públicas com fonte/autorização;
- QR/Calendar/Financial mostrando indisponibilidade, não sucesso fabricado;
- estados simulated, accepted, delivered, failed e manual_review distintos;
- mobile 375×812, desktop 1280×900, foco, contraste, loading, vazio, erro e overflow.

A configuração Playwright atual aponta fixamente para 127.0.0.1:3015 e força modo de teste. Não aponte essa configuração para staging. Para automação em staging, crie configuração separada, com escopo aprovado e sem mocks.

### 7.1 Testes de escrita em staging

Somente após aprovação específica:

- Mercado Pago: operação de teste, webhook assinado, lookup, valor/moeda, idempotência e reconciliação;
- Meta/Instagram/Google Lead Ads: ativos de teste, assinatura, identidade, deduplicação e redelivery;
- Evolution/WhatsApp: telefone de teste, segredo por instância, envelope, ID, concorrência e ledger;
- Calendar: calendário vazio, reserva de teste, conflito, duplicação e rollback;
- IA: modelo aprovado, schema, limites, PII, custo, timeout e falha;
- fiscal: conta de teste, sem documento fiscal real;
- cron: GET, Authorization Bearer, atraso, duplicação, backoff e observabilidade.

## 8. Gate G — aprovar produção

Monte um pacote de sign-off com:

- SHA exato do commit testado;
- relatórios de build, testes e migrations;
- resultado de cada provider sandbox;
- smoke de Auth e tenant A/B;
- backup/restore ou recuperação validada;
- custo, plano, SLO, alertas e runbook;
- revisão jurídica, catálogo e claims;
- responsável e janela de rollback;
- aprovação explícita para produção.

Se houver P0/P1 sem mitigação, falha de Auth/RLS, migration divergente, provider sem identidade de teste, cron incompatível ou rollback não ensaiado, permaneça NO-GO.

## 9. Gate H — configurar e promover produção

Após a aprovação de produção:

1. Faça backup do Supabase e confirme o ponto de restauração.
2. Configure variáveis Production separadas das de Preview/Staging.
3. Aponte NEXT_PUBLIC_APP_URL para o domínio HTTPS de produção.
4. Configure Site URL e callback exato de produção no Supabase.
5. Rode migration list e db push --dry-run; após autorização final, rode db push.
6. Promova exatamente o deployment correspondente ao SHA aprovado.
7. Confirme domínio, TLS, headers, robots/sitemap e páginas públicas.
8. Faça smoke read-only com usuário de teste.
9. Cadastre webhooks com assinatura, identidade e URLs de produção.
10. Ative crons por último e confirme UTC, plano, cadência e logs.
11. Execute o canário de negócio aprovado e observe entrega, ledger, erros, custo e duplicação.
12. Declare GO somente com data, hora, SHA, evidência e janela de observação registrados.

## 10. Rollback

### Aplicação

- interrompa o rollout e desabilite crons/webhooks novos;
- volte pelo Dashboard Vercel ao deployment aprovado anterior;
- confirme health, login, Auth, tenant A/B e ausência de duplicação;
- revise crons manualmente, pois rollback de deployment não necessariamente atualiza sua agenda.

### Banco

- não faça rollback destrutivo automático;
- preserve logs e histórico de migration;
- use backup/PITR ou migration corretiva revisada;
- valide RLS e ledgers antes de reabrir tráfego.

### Credenciais e providers

- revogue tokens suspeitos;
- desative webhooks e integrações afetadas;
- deixe pagamentos, mensagens e reservas em revisão manual;
- reconcilie ledger antes de reprocessar.

## 11. Checklist final copiável

~~~text
[ ] escopo, ICP, buyer e payer decididos
[ ] provedores escolhidos e contratos aprovados
[ ] catálogo, preços, impostos e limites aprovados
[ ] claims, imagens, nomes e depoimentos autorizados
[ ] jurídico, LGPD, retenção e base legal revisados
[ ] orçamento, plano, SLO, alertas e runbook aprovados
[ ] release candidate revisado e SHA anotado
[ ] nenhum segredo rastreado pelo Git
[ ] testes locais finais verdes
[ ] credenciais e ativos sandbox dedicados criados
[ ] dry-run sandbox aprovado para cada provider
[ ] probes read-only aprovados
[ ] backup de staging confirmado
[ ] migrations aplicadas em staging e histórico íntegro
[ ] Auth, RLS e tenant A/B validados em staging
[ ] testes de escrita em staging aprovados individualmente
[ ] smoke visual e fluxos críticos aprovados em staging
[ ] rollback de aplicação e banco definido/ensaiado
[ ] backup de produção confirmado
[ ] variáveis Production separadas e server-only
[ ] callback/Auth/domínio/webhooks conferidos
[ ] migrations de produção autorizadas
[ ] deployment aprovado promovido sem alteração de SHA
[ ] crons ativados por último e observados
[ ] canário observado sem duplicação
[ ] GO registrado pelo responsável
~~~

## 12. Referências oficiais e artefatos

- Vercel Cron: https://vercel.com/docs/cron-jobs e https://vercel.com/docs/cron-jobs/usage-and-pricing
- Vercel variáveis: https://vercel.com/docs/environment-variables
- Supabase migrations: https://supabase.com/docs/guides/deployment/database-migrations e https://supabase.com/docs/reference/cli/supabase-db-push
- Supabase Auth redirects: https://supabase.com/docs/guides/auth/redirect-urls
- Supabase backups/produção: https://supabase.com/docs/guides/platform/backups e https://supabase.com/docs/guides/deployment/going-into-prod
- Estado atual: PROJECT_STATUS.md
- Gate externo: docs/governance/STAGING_GATE_CHECKLIST.md
- Evidência local: artifacts/harness/runs/1788379304675-36188.json e artifacts/harness/runs/1788379489001-42052.json
