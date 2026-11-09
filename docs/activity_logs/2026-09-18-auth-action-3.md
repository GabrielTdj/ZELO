# Ação 3 — Auth, OAuth e recuperação

Data: 2026-09-18  
Branch: `main`  
Escopo: somente checkout local; alterações pré-existentes preservadas.

## Resultado da implementação local

- `checkAuthSession` agora valida `getUser()` antes de aceitar o perfil, exige correspondência entre identidade e perfil e encerra somente a sessão local quando o perfil está ausente ou inválido. O dashboard também usa `signOut({ scope: 'local' })`.
- OAuth continua no browser com PKCE e troca única no callback `/auth/callback`. O callback rejeita URL malformada, rota incorreta, hash, parâmetros inesperados, código ausente/duplicado/longo ou erro do provedor; verifica novamente a identidade e o perfil existente antes de navegar; não provisiona perfil, tenant ou consentimento. Destino `/admin` só é aceito para perfil `admin` verificado.
- OAuth e cadastro por e-mail agora geram redirect somente para `/auth/callback` por política comum. Recuperação usa somente `/auth/reset-password`, sem `next`, tenant ou identidade na URL; o cliente valida a mesma política antes de pedir o link.
- O cliente real explicita persistência e renovação da sessão. A expiração adicionada em `src/lib/supabase.ts` pertence somente ao fixture de teste explícito; não cria identidade sintética no runtime real.
- O import pesado de `googleapis` em `/api/calendar/book` foi adiado até existir cliente configurado. Isso permite que slug desconhecido responda 404 sem compilar uma integração externa no caminho que deve ser fail-closed.

## Contrato de redirects e callback

| Fluxo | Caminho | Regra local |
|---|---|---|
| OAuth/cadastro | `/auth/callback` | origem loopback local (`localhost`, `127.0.0.1` ou `[::1]`) ou origem HTTPS exata de `NEXT_PUBLIC_APP_URL`; sem destino externo. |
| Recuperação | `/auth/reset-password` | mesma allowlist; sem query/hash no redirect configurado; o link recebido pode conter somente o código de uso único. |
| Navegação pós-OAuth | dashboard/admin | `next` é relativo e allowlisted; tenant vem do perfil verificado; usuário comum nunca é promovido a `/admin`. |

O callback remove parâmetros do histórico antes da troca. PKCE exige o mesmo navegador/dispositivo e o código é de uso único/curta duração segundo o contrato do Supabase. `state`/nonce é gerenciado pelo endpoint OAuth do Supabase; o SDK instalado expõe a verificação local do PKCE, mas não oferece uma API para inspecionar o `state` do provedor. Isso permanece uma lacuna de Auth gerenciado, não uma prova local de OAuth publicado.

## Verificação executada

Todos os comandos abaixo foram executados sem retry automático e sem rede externa real:

- Unidade focal pós-patch: `oauth-boundary`, `password-recovery`, `request-session` — **56/56**.
- Contratos SDK/PKCE: `oauth-sdk-contract` + `password-recovery-sdk` — **9/9**.
- TypeScript: `npx tsc --noEmit --incremental false` — **passou**.
- ESLint focal — **0 erros**, 7 warnings preexistentes na implementação do mock/adapter.
- E2E local: 401 anônimo, 403 de usuário sem papel admin, A→B tenant, slug desconhecido 404, replay/perfil ausente, expiração local, logout, QR indisponível e estados simulados foram executados. O slug desconhecido passou isoladamente após o import tardio; QR/broadcast passaram **2/2**.
- O servidor Next dev/webpack esgotou memória durante lotes longos e gerou cascatas `ECONNREFUSED`; um teste isolado de OAuth passou **1/1**, os negativos de callback/replay/perfil passaram no lote focal e a recuperação passou **7/8** (o primeiro cenário desktop sofreu cold-start; a repetição isolada terminou com o child Windows `3221226505`). Esses resultados não promovem o E2E agregado a verde.

## Lacunas separadas

Não houve login, 2FA, OTP, conta, credencial, configuração de provider, SMTP, e-mail real, alteração remota, staging, produção ou deploy. Ainda não está comprovado no Auth gerenciado: allowlist efetiva de redirects, state/nonce do provedor, consentimento/conta confirmada, expiração/revogação/refresh reais, SMTP e entrega/expiração de recuperação, multiaba e integração OAuth Google/Azure/Apple. Nível máximo desta ação: **estático + unidade/contrato-fixture + segurança-local + E2E-local parcial**; **LOCAL-NO-GO para staging/produção**.
