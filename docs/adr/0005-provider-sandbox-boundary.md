# ADR 0005 — fronteira explícita para contratos de provider sandbox

- Data: 2026-08-28; revisão: 2026-09-01
- Estado: aceito para validação local/sandbox read-only
- Nível de evidência atual: `segurança-local` + `contrato-fixture`

## Contexto

O preflight histórico carregava `.env.local`/`.env`, fazia chamadas externas ao Supabase, Gemini, Evolution, Google, Meta e Mercado Pago sem um gate de ambiente e exibia prefixo/sufixo de segredos. Uma resposta HTTP positiva era apresentada como readiness; uma consulta com `service_role`, que ignora RLS, era descrita como prova de RLS.

Além disso, nem todo provedor oferece um sandbox tecnicamente distinguível:

- Asaas tem host e prefixo de chave exclusivos para sandbox;
- Mercado Pago usa `APP_USR-` tanto em credenciais de teste quanto de produção;
- Meta usa o mesmo Graph API para ativos de teste e reais;
- Google Calendar exige um calendário dedicado de teste, não oferece sandbox geral;
- Evolution depende da instalação/instância escolhida;
- Gemini `models.list` consulta a API real e pode consumir quota.

## Decisão

1. `npm run preflight` é estritamente offline: não carrega arquivo `.env`, não abre rede e não declara readiness.
2. `npm run preflight:sandbox -- --provider=<nome>` lê somente `.env.sandbox.local`, um provider por vez.
3. Execução de rede exige também `--execute-readonly`, confirmação global exata e atestação específica do ativo de teste.
4. Probes são somente `GET`, sem redirects, com host exato, DNS/IP público validado, timeout e limite de resposta. Corpo/credenciais/IDs não entram no relatório.
5. Variáveis de produção não são reutilizadas; o runner aceita apenas nomes `*_SANDBOX_*`.
6. Asaas exige host `api-sandbox.asaas.com` e chave `$aact_hmlg_`; o probe usa `GET /v3/finance/balance` para validar autenticação/schema sem listar clientes ou trazer PII desnecessária.
7. Mercado Pago exige atestação do painel de credenciais de teste e correspondência do seller de teste; o prefixo `APP_USR-` sozinho é insuficiente.
8. Meta exige WABA/telefone de teste atestados e confirma o vínculo por leitura.
9. Evolution exige host e instância dedicados, com leitura apenas de `connectionState` da instância declarada.
10. Google Calendar exige calendário vazio dedicado e token curto read-only; o probe lê apenas metadata.
11. Gemini permanece bloqueado até existir ambiente isolado ou autorização separada para API real/quota.

## Consequências

- A ausência de `.env.sandbox.local`, qualquer marcador de produção, placeholder, host divergente, identidade divergente ou resposta fora do schema bloqueia a execução.
- Uma aprovação de sandbox read-only não autoriza criar pagamento, enviar mensagem, registrar telefone, alterar calendário ou chamar modelo.
- Sucesso eleva apenas o provider selecionado a `provider-sandbox-readonly`; não prova webhook end-to-end, entrega, pagamento, staging ou produção.
- A migração de Evolution/Baileys para Meta Cloud API continua uma decisão arquitetural separada. O runner suporta validar ativos oficiais da Meta sem executar essa migração.

## Fontes oficiais consultadas

- Mercado Pago — credenciais de teste e produção: https://www.mercadopago.com.br/developers/pt/docs/credentials
- Mercado Pago — tokens de teste também usam `APP_USR`: https://www.mercadopago.com.br/developers/pt/docs/checkout-pro/create-application
- Asaas — autenticação e host/prefixo sandbox: https://docs.asaas.com/docs/authentication
- Asaas — leitura de saldo em sandbox: https://docs.asaas.com/reference/recuperar-saldo-da-conta
- Meta — coleção oficial WhatsApp Cloud API: https://www.postman.com/meta/whatsapp-business-platform/overview
- Meta — leitura de telefones do WABA: https://www.postman.com/meta/whatsapp-business-platform/request/86mq7mn/get-phone-numbers
- Evolution — leitura de estado da instância: https://docs.evolutionfoundation.com.br/evolution-api/get-connection-state
- Google Calendar — leitura de metadata: https://developers.google.com/workspace/calendar/api/v3/reference/calendars/get
- Gemini — `models.list` é endpoint da API real: https://ai.google.dev/api/models
