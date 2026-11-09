# Envio 5 — identidade Supabase por requisição

Data: 2026-09-09  
Escopo: mudança local reversível, sem segredo, rede externa, SQL remoto, deploy, instalação ou commit.  
Estado final: aceite local demonstrado; `LOCAL-NO-GO` preservado.

## Causa confirmada

`validateApiSession` validava o Bearer com `auth.getUser(token)`, mas consultava `user_profiles` pelo singleton público. Portanto, a identidade validada não era necessariamente a identidade aplicada à consulta RLS. Consumidores protegidos no browser também chamavam APIs sem transportar explicitamente a sessão.

## Correção

- `src/lib/supabase-request.ts` cria um cliente Supabase novo para cada requisição, sem sessão persistida ou refresh automático, e fixa o Bearer em Auth e PostgREST.
- `src/lib/security.ts` aceita somente Bearer estrito no runtime real, valida-o com Auth e usa o mesmo cliente/credencial para buscar `user_profiles`. Ausência, token inválido/expirado e perfil ausente falham fechados.
- `src/lib/supabase-browser.ts` e `src/lib/supabase-admin.ts` separam as capabilities de browser e administração. O módulo administrativo é `server-only`; o módulo compartilhado não contém nem exporta service role.
- `src/lib/auth.ts` oferece `authenticatedFetch`, que transporta o access token no runtime real e só usa a identidade sintética no modo de teste explícito. Consumidores protegidos do dashboard e do copilot foram alinhados; Calendar público permaneceu sem Bearer.
- `src/proxy.ts` deixou de aceitar cookie apenas como prova de presença para APIs protegidas e exige Bearer bem formado fora do teste explícito.
- Imports administrativos foram movidos para o módulo exclusivo de servidor. A consulta administrativa da rota de preflight só ocorre após o papel `admin` já ter sido obtido pelo perfil autenticado; service role não decide o papel.
- O Playwright usa o compilador webpack documentado pelo Next 16 instalado para evitar o IPC dinâmico do Turbopack bloqueado pelo guard de rede. Respostas de Google Fonts no ambiente isolado vêm de fixture local, sem saída externa.

Nenhum fluxo OAuth foi reimplementado e nenhuma política RLS foi afrouxada.

## Ciclos de diagnóstico

- A primeira tentativa de E2E com Turbopack foi bloqueada pelo guard de rede ao abrir o IPC dinâmico do PostCSS. A configuração foi alinhada à opção `next dev --webpack` documentada na versão instalada; a suíte passou sem liberar portas adicionais nem rede externa.
- O primeiro build isolado confirmou compilação, mas a tipagem parcial de `Database` inferiu `never` nos call sites administrativos após a separação. A correção manteve o contrato frouxo legado exclusivamente dentro do módulo `server-only`, sem mascarar erros no restante do código; TypeScript e build passaram depois.
- Uma tentativa de executar runtime e E2E em paralelo disputou a porta local `3015` e foi descartada como evidência. As suítes foram repetidas em sequência, com o modo sem web server correto para unidades; ambas passaram e a porta ficou livre ao final.

## Evidência executada

- Envios 1 e 4 foram revalidados antes da alteração: controles locais de auth/tenant continuavam presentes; inventário e CLI local de migrations passaram, enquanto `migrations:supabase-gate` bloqueou corretamente o histórico remoto desconhecido.
- `tests/unit/request-session.test.ts`: 6/6. Cobre Bearer no browser, cliente real do SDK contra fixture HTTP de Auth + PostgREST, mesma credencial na consulta do perfil, token ausente/malformado/inválido/expirado, perfil ausente, chamada direta, concorrência A/B e limite administrativo.
- `tests/unit/agent-policy-memory.test.ts` + `tests/unit/data-security-remediation.test.ts`: 12/12. Cobre anônimo, papel insuficiente e tenant A tentando recurso B.
- `tests/unit/runtime-boundary.test.ts --zelo-no-web-server`: 11/11. Cobre ambiente fail-closed, rede, identidades independentes e capability pública/admin separada.
- Suíte unitária completa: 233/233, sem retry.
- `tests/e2e/specs/remediation-auth.spec.ts`: 9/9, sem retry. Inclui chamada de API pelo browser com identidade autenticada, anônimo, identidade desconhecida e A→B.
- TypeScript estrito: 0 erros.
- Build local isolado: Next 16.3.1 com webpack, compilação, tipos e 62 páginas concluídos.
- `npm run harness:quick`: 9/9 checks selecionados; relatório `artifacts/harness/runs/1788990229868-19480.json`.
- `git diff --check`: executado ao final; avisos de normalização CRLF não representam erro de patch.

Nível de prova: `estático` + `unidade` + `contrato-fixture` + `segurança-local` + `E2E-local`. A fixture usa o cliente oficial Supabase e observa as requisições HTTP, mas não é Supabase Auth/API real. O fluxo sem mock e tokens reais permanece obrigatório no Envio 32.

## Risco residual e rollback

Uma sessão antiga sem `access_token`, um consumidor protegido ainda não catalogado ou divergência do contrato em Supabase real pode produzir 401 e exigir novo login. OAuth/callback não foi redesenhado. O schema TypeScript administrativo continua parcial e mantém o contrato frouxo legado dentro do único módulo `server-only`.

Rollback seguro: reverter apenas este patch local mantendo o comportamento fail-closed. Não restaurar fallback anônimo, cookie como autenticação suficiente, singleton mutável para sessão de requisição nem acesso administrativo implícito. Não há migration ou estado remoto para desfazer.
