# Activity log — correção da navegação E2E de recuperação — 2026-09-19

## Contexto

O snapshot anterior registrava falha no primeiro cenário desktop de recuperação: o heading da tela não aparecia após o clique em “Esqueci minha senha”. A reprodução isolada mostrou que o login ainda não tinha terminado a hidratação; a requisição podia ser emitida, mas o teste avançava sem observar a navegação principal. O cenário mobile e os demais casos passavam.

## Correção

Em `tests/e2e/specs/password-recovery.spec.ts`, o teste agora aguarda o input `login-email` ficar habilitado e sincroniza o clique do link com `page.waitForURL(/\\/auth\\/forgot-password$/, { waitUntil: 'domcontentloaded' })`. A asserção do heading permanece. Não houve aumento arbitrário de timeout, retry, fallback de produto ou alteração final em `src/app/login/page.tsx`; a instrumentação temporária foi removida.

## Verificação

- Foco `password-recovery.spec.ts`: **8 passed**, saída 0, retry 0.
- `npm.cmd run harness:e2e`: **155 passed / 0 failed / 0 skipped / 0 flaky**, 25 specs. Relatório: `artifacts/harness/runs/1789842995002-21180.json`; resumo E2E: `artifacts/e2e/1789841223414-19912-f84bc635/summary.json`.
- `npm.cmd run harness:ci-core`: **15/15 checks; 404 testes; 0 failed/skipped/flaky**. Relatório: `artifacts/harness/runs/1789843384384-19136.json`.
- `npm.cmd run build:isolated`: **67/67 páginas**, status aprovado. Resumo: `artifacts/build/1789843419849-8804-dd2e76ef/summary.json`.
- Lint focal `tests/e2e/specs/password-recovery.spec.ts --no-ignore --max-warnings=0`: passou.

## Limites

Esta é evidência local de Playwright/build; não prova Auth gerenciado, OAuth publicado, SMTP, providers, scheduler/redelivery, staging, produção, conformidade jurídica ou validação comercial. A execução permaneceu sem rede externa, sem leitura/exposição de segredo e sem efeitos externos. O rollback é remover apenas a espera de hidratação e a sincronização de URL adicionadas ao teste; isso reabre a condição de corrida, sem tocar nas alterações pré-existentes.
