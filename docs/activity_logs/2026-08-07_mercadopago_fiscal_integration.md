# Log de Atividade: Validação de Cobranças Mercado Pago & Notificação Fiscal (NF-e)

**Data:** 2026-08-07
**Tags:** #MercadoPago #NFe #eNotas #NFeIO #PlanTiers #FiscalNotifier #ZeloAI

## Resumo Executivo
Implementação e validação completa do fluxo de cobranças recorrentes via Mercado Pago com atualização dinâmica dos privilégios de clientes (Tiers: Basic, Intermediate, Premium) e disparo automatizado de notificações fiscais (NFS-e e Invoices de Exportação LatAm) via [[src/lib/fiscal-notifier.ts]].

## Alterações Realizadas
1. **Fiscal Notifier (`src/lib/fiscal-notifier.ts`)**:
   - Integração do provedor NFe.io (`NFEIO_API_KEY`) ao lado do e-Notas (`ENOTAS_API_KEY`).
   - Suporte ao modo de simulação (`mock`) para ambiente de desenvolvimento local.
   - Aplicação de proteção SSRF (`isSafeUrl`) nos endpoints de emissão fiscal.
   - Estruturação de snapshots de payload para notas fiscais nacionais (`NFS-e`) e exportações de serviços LatAm (`ExportacaoServico`).

2. **Fiscal & Subscription Agent (`src/lib/fiscal-subscription-agent.ts`)**:
   - Integração da função `emitFiscalInvoiceNotification` dentro de `processPaymentApproved`.
   - Propagação de nome, e-mail e documento fiscal (CPF/CNPJ) do pagador para a nota fiscal eletrônica.

3. **Webhook Mercado Pago (`src/app/api/webhooks/mercadopago/route.ts`)**:
   - Refinamento da extração de metadados do pagador (`email`, `name`, `taxId`).
   - Validação de assinatura com header `x-signature` / `x-mp-secret` (`validateWebhookSecret`).

4. **Suite de Testes Unitários (`tests/unit/mercadopago-webhook.test.ts`)**:
   - Rejeição de webhooks não autorizados (401).
   - Teste de liberação de permissões (`getPlanPermissions`) nos tiers Basic (300 msgs/mês), Intermediate (1.500 msgs/mês) e Premium (10.000 msgs/mês + Brand Engine).
   - Teste de estruturação de notificação fiscal para BRL e USD/MXN.

5. **Atualização de Documentação & Status**:
   - Atualizado [[PROJECT_STATUS.md]] com o novo status de emissão fiscal e Mercado Pago.
