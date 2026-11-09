---
request_feedback: true
status: executing
date: 2026-08-19
source: docs/handoffs/ZELO_REMEDIATION_HANDOFF.md
---

# Plano local de remediação

## Limites

- Somente arquivos, processos e testes locais.
- Sem deploy, produção, SQL remoto, chamadas a provedores ou efeitos externos.
- Mudanças existentes serão preservadas; rollback será feito por patch inverso.
- Cada resultado será rotulado pelo nível real de evidência: estático, unidade, integração local, segurança local, contrato de fixture, E2E local, staging ou produção.

## Sequência

1. Fase 0: reduzir a governança a invariantes auditáveis; reescrever skills e prompts; reclassificar o status; tornar o learning/harness honestos; registrar ADRs e rastreabilidade.
2. Fase 1: tornar runtime e autenticação fail-closed; derivar tenant da identidade; remover fallbacks de primeiro cliente; adicionar negativos de anonimato, tenant cruzado e recurso inexistente.
3. Fase 2: implementar contrato local de assinatura/idempotência de Mercado Pago, separar estados de entrega e preparar RLS sem aplicar SQL remoto.
4. Fase 3: classificar DLQ/jobs por risco, idempotência e aprovação; documentar scheduler pendente.
5. Fase 4: colocar memória derivada em quarentena e tornar LGPD idempotente com falha parcial explícita.
6. Fase 5: trocar checks por substring por testes comportamentais, registrar divergências de schema e separar níveis da suíte.
7. Fase 6: remover/rotular claims não comprovados e inspecionar UX crítica em desktop/mobile.
8. Fase 7: executar validação proporcional, revisão isolada, walkthrough e atualização final do handoff.

## Gate de parada

Qualquer etapa que exija credenciais reais, serviço externo, banco remoto, compra, mensagem, webhook real, staging ou produção permanece pendente e exige aprovação explícita do usuário.
