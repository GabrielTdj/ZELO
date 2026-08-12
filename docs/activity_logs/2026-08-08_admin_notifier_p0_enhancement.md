# Log de Atividade: Aprimoramento do Admin Notifier (P0 Alerts & Credential Redaction)

**Data:** 2026-08-08  
**Componente:** [[src/lib/admin-notifier.ts]]  
**Tags:** #observability #security #p0-alerts #ssrf #dlq #zelo-domain

## Resumo das Modificações

1. **Alertas P0 de Alta Prioridade:**
   - Adicionado suporte a múltiplos motivos de disparo de prioridade P0:
     - Escalonamento humano em chats (`triggerReason = 'escalated'`)
     - Exaustão de retentativas na DLQ (`triggerReason = 'failed_permanent'` ou `'dlq_exhaustion'`)
   - Formatador rico de payloads compatível com Discord (Embeds vermelhos `0xFF0000`), Slack (Attachments `#EF4444`) e Telegram/Webhooks Genéricos.

2. **Suporte a Variáveis de Ambiente:**
   - Suporte primário à env `ADMIN_NOTIFIER_WEBHOOK_URL` com fallback para `ADMIN_NOTIFICATION_WEBHOOK_URL` e `payload.adminWebhookUrl`.

3. **Validação de Segurança & SSRF:**
   - Integração da função `isSafeUrl()` antes do disparo HTTP para impedir SSRF.
   - Timeout de 5s via `AbortController` para evitar travamento de funções serverless na Vercel.

4. **Sanitização de Credenciais:**
   - Uso de `redactCredentials()` e `redactObject()` do módulo [[src/lib/security.ts]] para impedir vazamento acidental de tokens, chaves de API e cabeçalhos de autorização em alertas administrativos ou logs.

5. **Tratamento Assíncrono e Não Bloqueante:**
   - Todo o ciclo envelopado em `try/catch` para garantir que falhas no notificador administrativo jamais interrompam o fluxo principal de respostas da API.

6. **Validação Harness & Testes Unitários:**
   - Expandidos os testes unitários em [[tests/unit/admin-notifier.test.ts]] cobrindo 100% dos novos casos de uso.
   - Auditoria completa `npm run harness:check` executada com sucesso.
