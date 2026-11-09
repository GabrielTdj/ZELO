# Revalidação local segura da remediação — 2026-09-12

## Escopo

Banco descartável, RLS A/B, concorrência, contratos-fixture, E2E e harness. Sem produção, deploy, SQL remoto ou efeito externo. `.env.sandbox.local` ausente; nenhuma credencial foi aberta ou impressa.

## Achados e correções

- O audit visual podia receber HTTP 500 sem falhar e usava uma configuração de proxy que também bloqueava a porta local dinâmica. Passou a exigir status abaixo de 400, capturar `pageerror`, usar bypass exato de loopback, uma página por rota e `next dev --webpack` em `distDir` próprio.
- Sem página limpa, o seed de sessão em `/login` concorria com o redirecionamento autenticado. O seed passou a ocorrer em `/`, tanto no audit visual quanto no helper E2E.
- A suíte E2E completa compartilhava um runtime Next por mais de cinco minutos, sofria com HMR/manifest e era morta pelo timeout genérico. O novo runner executa os 22 specs sequencialmente, cada um em runtime isolado, com retries desabilitados e resumo agregado.
- O harness agora reprova resumo Playwright ausente e qualquer `failed`, `skipped` ou `flaky`; o self-test negativo cobre esses casos.
- Quatro suítes E2E ainda assinavam webhooks com segredos sintéticos históricos. Google, Instagram, Evolution e Mercado Pago passaram a usar somente os segredos do ambiente isolado atual.
- Um teste exigia que um PNG simulado fosse salvo como cache real. A expectativa foi invertida para comprovar `X-Zelo-Render-Status: simulated` e ausência de `rendered_slides` persistido.

## Negativos preservados

- `migrations:supabase-gate`: bloqueado por quatro nomes não numéricos, oito versões `20260820` e `applicationState: unknown`.
- `preflight:sandbox -- --provider=asaas`: bloqueado antes de rede pela ausência de `.env.sandbox.local`.
- Primeira suíte completa: timeout de cinco minutos e falhas de segredos hardcoded.
- Rodada agregada intermediária: 122 passed/1 failed expôs a assinatura antiga do Mercado Pago.
- Rodada seguinte: página financeira revelou a corrida no helper e o limite de 20 minutos encerrou o último arquivo; nenhum processo ficou órfão.

## Evidência final

- `npm run harness:database`: passou replay/RLS/constraints/concorrência e baseline CLI em PostgreSQL descartável.
- `npm run harness:providers`: 65/65 fixtures, credenciais externas desabilitadas.
- `npm run audit:visual`: 30 capturas desktop/mobile, HTTP e erros de página verificados.
- `npm run test:harness-negative`: passou contrato, confinamento do relatório e rejeição de skipped/flaky/resumo ausente.
- `npx tsc --noEmit --incremental false`: passou.
- `tests/unit/runtime-boundary.test.ts`: 11/11.
- `npm run harness:e2e`: 123/123, 0 failed, 0 skipped, 0 flaky; `artifacts/harness/runs/1789233054291-42688.json`.
- `npm run harness:check`: 16/16 checks, 307 testes agregados, 0 failed/skipped/flaky; `artifacts/harness/runs/1789233597153-17984.json`. O perfil core declara que o E2E completo é uma execução separada.

## Limites e rollback

Evidência máxima: `segurança-local + integração-local + contrato-cli + contrato-fixture + E2E-local`. Sem Docker, não houve stack Supabase local completa. Sem arquivo/ativos de sandbox dedicados, não houve probe real. Rollback é o patch inverso dos arquivos desta atividade; nenhum dado externo foi criado ou alterado.
