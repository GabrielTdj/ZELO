# Log de Atividade: Auditoria & Validação de Webhooks Meta (Instagram DM & Lead Ads)

**Data:** 2026-08-07
**Tags:** #MetaWebhooks #InstagramDM #MetaLeadAds #HMACSHA256 #PhoneNormalizer #SanitizePromptInput #DLQ #ZeloAI

## Resumo Executivo
Auditoria, refatoração e fortificação completa das rotas de webhook da Meta Graph API ([[src/app/api/webhooks/instagram/route.ts]] e [[src/app/api/webhooks/meta-lead-ads/route.ts]]). Foram consolidadas a verificação de token GET (`hub.verify_token`), validação HMAC SHA-256 (`x-hub-signature-256` via `META_APP_SECRET`), normalização de telefones LatAm (`normalizePhoneNumber`), sanitização estrita de inputs (`sanitizePromptInput`), e captura resiliente de exceções com envio para Dead Letter Queue (`webhook_dlq`) e notificação administrativa ([[src/lib/admin-notifier.ts]]).

## Alterações Realizadas
1. **Webhook Instagram DM (`src/app/api/webhooks/instagram/route.ts`)**:
   - Atualizado o GET de handshake para aceitar variáveis `META_VERIFY_TOKEN`, `META_WEBHOOK_VERIFY_TOKEN` e `INSTAGRAM_VERIFY_TOKEN`.
   - Suporte a busca flexível de assinatura (`x-hub-signature-256` ou `x-hub-signature`).
   - Normalização de telefones via `normalizePhoneNumber` quando presentes nos metadados de contato do usuário.
   - Sanitização via `sanitizePromptInput` de IDs de remetente, destinatário, texto de mensagens e parâmetros `slug`.

2. **Webhook Meta Lead Ads (`src/app/api/webhooks/meta-lead-ads/route.ts`)**:
   - Envolvido com o wrapper `withApiErrorHandler` para relatórios Sentry não-bloqueantes.
   - Atualizada verificação GET com fallback flexível entre tokens cadastrados.
   - Validação da chave `META_PAGE_ACCESS_TOKEN` / `META_ACCESS_TOKEN` para requisições de detalhes de leads no Meta Graph API (`v19.0`).
   - Normalização obrigatória de telefones de formulários instantâneos via `normalizePhoneNumber`.
   - Sanitização de todos os atributos do formulário (`leadName`, `leadEmail`, `utmSource`, `utmMedium`, `utmCampaign`, `fbclid`).

3. **Validador de Assinatura Meta (`src/lib/security.ts`)**:
   - Otimizada a função `validateMetaSignature` para verificação case-insensitive de prefixo `sha256=`.

4. **Verificação & Harness**:
   - `npx tsc --noEmit` compilado sem erros de tipo.
   - `npm run harness:check` executou auditoria de segurança, typecheck, ESLint, unit tests e e2e specs com 100% de aprovação (36 tests passed).
   - Atualizado [[PROJECT_STATUS.md]] refletindo a conformidade dos webhooks Meta.
