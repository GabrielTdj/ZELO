# ADR 0003 — Provedores e scheduler são decisões revisáveis

> Data: 2026-08-19
> Status: pendente de confirmação humana/externa
> Revisão: antes de contratar ou configurar staging

## Contexto

Mercado Pago, Evolution API, Vercel, provedores de IA e cadências foram tratados como invariantes. Disponibilidade, preço, limites e contrato mudam e não foram verificados nesta remediação.

## Decisão provisória

- Preservar escolhas históricas como preferências, não como fatos operacionais.
- Não alterar conta, plano ou provedor sem aprovação.
- Não prometer T-24h/T-2h/follow-up/DLQ até scheduler, timezone, idempotência e SLO serem validados.
- Implementação local deve ser provider-aware e falhar fechado.

## Opções a decidir

1. Plano/scheduler capaz de executar a cadência necessária.
2. Sandboxes e contratos de Mercado Pago, Evolution, Meta, Google e fiscal.
3. Catálogo canônico de preços, moedas e países.
4. Staging, observabilidade e rollback.

## Consequência

Go-live permanece bloqueado; correções locais podem prosseguir sem compras ou configuração remota.
