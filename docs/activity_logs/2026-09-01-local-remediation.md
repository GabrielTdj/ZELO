# Remediação local — 2026-09-01

## Escopo

Aplicada a continuação local do handoff `docs/handoffs/ZELO_REMEDIATION_HANDOFF.md`, preservando o checkout já modificado. Nenhum deploy, acesso a produção, SQL remoto ou efeito externo foi executado.

## Mudanças verificáveis

- Tenant do dashboard passa a ser resolvido pelo perfil autenticado; `clientId` divergente é negado sem carregar dados.
- Financial e QR falham fechados quando a fonte/provedor não está disponível; Financial não devolve fallback sintético e não expõe erro interno.
- Dispatch e UI distinguem `delivered`, `simulated`, `failed` e `accepted`.
- Dashboard recebeu correções locais de overflow, labels/names/ARIA, alvos de toque e `color-scheme`.
- Builds isolados `.next-*` foram excluídos do escopo do ESLint.

## Validação

- `npm run harness:quick`: passou; evidência estática.
- `npx tsc --noEmit`: passou, 0 erros.
- `npx playwright test tests/unit`: passou, 210 testes.
- `npx playwright test tests/unit/fiscal-subscription.test.ts tests/unit/dashboard-tenant.test.ts`: passou, 9 testes após o hardening do churn.
- `npx playwright test tests/e2e/specs/remediation-auth.spec.ts`: passou, 8 testes.
- Matriz E2E local direcionada: passou, 21 testes.
- `npm run test:governance-negative` e `npm run test:harness-negative`: passaram.
- `npm run audit:visual`: parcial; dois screenshots desktop emitiram `UNKNOWN`, registrados no handoff como risco residual.

## Limites

Os resultados são locais/mocks/fixtures. Supabase/Auth real, provedores, scheduler, staging, produção, jurídico e validação comercial continuam bloqueados e exigem aprovação separada.
