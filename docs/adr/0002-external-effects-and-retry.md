# ADR 0002 — Efeitos externos, idempotência e retry

> Data: 2026-08-19
> Status: aceito como boundary local
> Revisão: antes de staging

## Contexto

Pagamentos, mensagens, reservas e exclusões podem ser duplicados por replay, concorrência ou DLQ. Sanitizar payload não torna repetição segura.

## Decisão

- Todo efeito classifica autenticidade, ator, tenant, autorização e chave de idempotência.
- Estado distingue `simulated`, `accepted`, `delivered` e `failed`.
- Retry automático só é permitido quando a classe de efeito tem policy e idempotência demonstradas.
- Pagamento, mensagem, reserva e exclusão permanecem em quarentena/revisão quando o contrato não estiver provado.
- Testes locais bloqueiam rede real.

## Consequências

Alguns fluxos deixarão de aparentar sucesso em desenvolvimento e poderão exigir intervenção explícita. Isso é preferível a duplicação silenciosa.

## Rollback

Reverter por patch apenas após demonstrar que o contrato anterior não causa duplicação ou mistura de tenant.
