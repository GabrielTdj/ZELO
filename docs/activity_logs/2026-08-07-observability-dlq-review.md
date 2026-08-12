# Activity Log: SRE Health Observability & DLQ System Review

**Data:** 2026-08-07  
**Tags:** #sre #observability #dlq #security #healthcheck

## Resumo das Ações Executadas

1. **Proteção Contra Vazamento de Credenciais (`src/lib/security.ts`):**
   - Implementadas as funções `redactCredentials(input)` e `redactObject(obj)` para censura de API Keys (`GEMINI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `EVOLUTION_API_KEY`, `CRON_SECRET`), tokens Bearer e parâmetros sensíveis em logs públicos e telemetria de produção.

2. **Refatoração do Endpoint de Saúde (`src/app/api/health/route.ts`):**
   - Atualizado para executar checagens síncronas paralelas com limites de tempo para o Supabase Postgres Database e Google Gemini AI Engine.
   - Retorna métricas completas de tempo de resposta (`latency_ms` total e por serviço em `services.database` e `services.gemini_ai`).
   - Garante resposta com código HTTP **200 OK** para probes de monitoramento e integra o loop de diagnósticos do `runSreInspection()`.

3. **Reprocessamento Automático da Fila DLQ (`src/lib/dlq.ts` & `/api/cron/dlq-retry/route.ts`):**
   - Adicionada a função `retryMercadoPagoWebhook()` para cobrir webhooks de pagamento na DLQ além de WhatsApp, Instagram, Meta Ads e Google Lead Ads.
   - Atualizada a cron de retentativa da DLQ para sanitizar erros e disparar alertas via `adminNotifier.sendAlert()` quando um item atinge o limite máximo de 5 tentativas e torna-se `abandoned`.

4. **Testes de Unidade (`tests/unit/health-observability.test.ts`):**
   - Criada suíte de testes cobrindo HTTP 200 OK da rota de saúde com métricas, funções de redação de credenciais e ciclo de vida da DLQ.
