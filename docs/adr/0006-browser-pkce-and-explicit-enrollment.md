# ADR 0006 — PKCE no browser e cadastro separado de provisioning

> Data: 2026-09-14
> Status: aceito para implementação e validação local; ativação externa bloqueada
> Revisão: antes de configurar OAuth em staging e antes de implementar provisioning administrativo

## Contexto observado

O login usava um cliente Supabase browser com fluxo implícito padrão, mas o callback era um Route Handler de servidor que esperava `code` e não tinha o verifier do navegador. O callback mock aceitava código arbitrário, inventava uma sessão e o callback real tentava criar perfil/aceite por administração. O cadastro por senha também fazia `upsert` de perfil pelo browser, incluindo role e hostname como se fosse IP de aceite. A conta admin real sem tenant encontra um onboarding que apenas edita empresas existentes.

## Decisão local

- Manter a arquitetura existente de sessão browser + Bearer por requisição. `flowType: pkce`, `detectSessionInUrl: false`; a página client `/auth/callback` faz a troca uma única vez por montagem e verifica usuário/perfil antes de navegar. APIs continuam autenticando e aplicando RLS por requisição, sem singleton administrativo no browser.
- Rejeitar código ausente, duplicado, expirado, reutilizado, verifier ausente/incorreto e retorno de erro; nunca cair numa sessão anterior quando a troca falha. Parâmetros do callback são removidos do histórico de navegação. O destino é local/allowlisted, e o tenant vem do perfil verificado.
- O callback autorizado é `/auth/callback`. Redirects são gerados somente para loopback local durante desenvolvimento/teste ou para a origem HTTPS exata de `NEXT_PUBLIC_APP_URL`; `next` não escolhe tenant e `/admin` exige perfil `admin` já verificado. O `state`/nonce do provedor fica sob responsabilidade do endpoint OAuth do Supabase; a aplicação valida localmente o verifier PKCE e não inventa uma API de inspeção do state que o SDK instalado não oferece.
- Validar a URL de autorização contra o endpoint HTTPS `/auth/v1/authorize` do Supabase configurado. Google/Azure/Apple só aparecem quando declarados em `NEXT_PUBLIC_AUTH_SOCIAL_PROVIDERS`. Ausência/valor inválido desabilita todos; fixtures habilitam explicitamente, build isolado desabilita.
- Cadastro por e-mail solicita retorno ao mesmo callback e não grava perfil, papel, empresa ou aceite. A UI informa a dependência de liberação do perfil. O checkbox não é prova persistida de consentimento; o fluxo auditável de aceite é uma pendência, não algo completado pelo OAuth.
- Mock de OAuth emite código temporário de uso único, mas não sessão na iniciação. Mock de cadastro simula confirmação pendente sem criar perfil/sessão. Isso melhora a fidelidade do teste, sem equivaler a Auth real.

## Alternativas e consequências

Migrar a aplicação inteira para `@supabase/ssr` e cookies seria outra arquitetura, exigindo adaptação conjunta de middleware/proxy, renovação, CSRF, Server Components e APIs. Não introduzir apenas um cliente servidor em um callback enquanto o resto depende de localStorage. Não usar fluxo implícito/fallback de identidade para mascarar a falta de PKCE.

PKCE exige iniciar e concluir no mesmo navegador com acesso ao verifier. O armazenamento browser continua sujeito ao modelo de ameaça de XSS; esta decisão não elimina esse risco nem implementa sessão httpOnly. Fluxos multiaba simultâneos, perda de storage, browser/dispositivo diferente e falhas prolongadas de rede exigem ensaios adicionais. Não há prazo total de rede no controlador do callback; um serviço que não responde pode prolongar o estado de espera.

Novas contas sem perfil falham fechado. Provisioning transacional de perfil/primeira empresa, consentimento persistido, configuração de redirect e envio de e-mail real não estão entregues por este ADR. Nenhuma configuração de Supabase/Vercel ou migration remota foi aplicada.

## Evidência e rollback

Testes locais em `tests/unit/oauth-boundary.test.ts`, `oauth-sdk-contract.test.ts` e `tests/e2e/specs/auth.spec.ts`: políticas, SDK instalado com transportes-fixture, sessão, negativos e UI. Resultados datados no activity log de 14/09. Nenhum login Google/Azure/Apple real foi exercitado.

Rollback por patch revisado; não restaurar callback que inventa sessão ou consentimento. Para impedir nova iniciação social, manter a allowlist vazia. Um rollback publicado/configuração remota exige aprovação específica. Login por senha de contas já provisionadas permanece o caminho independente.

## Fontes

- [Supabase PKCE](https://supabase.com/docs/guides/auth/sessions/pkce-flow) e [exchangeCodeForSession](https://supabase.com/docs/reference/javascript/auth-exchangecodeforsession).
- [Cadastro e confirmação por senha](https://supabase.com/docs/guides/auth/passwords), [Google](https://supabase.com/docs/guides/auth/social-login/auth-google) e [Azure/email scope](https://supabase.com/docs/guides/auth/social-login/auth-azure).
- Documentação Next instalada: `01-app/01-getting-started/03-layouts-and-pages.md`; SDK instalado `@supabase/supabase-js` e `@supabase/auth-js` consultados em 14/09/2026.
