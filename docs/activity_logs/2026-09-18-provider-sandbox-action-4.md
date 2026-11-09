# Ação 4 — Provedores sandbox do MVP

Data: 2026-09-18  
Branch: `main`  
Escopo: triagem do release candidate, documentação oficial e dry-run local; alterações pré-existentes preservadas.

## Decisão de escopo

O release candidate local conservador inclui entrada/login, onboarding/primeira empresa, leads/conversa e WhatsApp simulado. Pagamentos, Ads/Meta Lead Ads, calendário, IA real, scheduler/redelivery e efeitos externos permanecem fora do piloto até gates próprios. O código do caminho de WhatsApp usa a Evolution API para envio, QR e webhook.

O menor conjunto para testar a promessa principal é, portanto, somente `evolution`. Asaas e Mercado Pago foram adiados porque cobrança automática não entra no piloto; Meta foi adiado porque aquisição/Lead Ads e Cloud API não entram no candidato, enquanto a linha de atendimento existente usa Evolution; Google Calendar foi adiado porque agenda permanece fora do piloto conservador; Gemini permanece bloqueado pelo contrato sem sandbox isolado.

## Contrato oficial consultado

- A documentação oficial atual da Evolution descreve uma API hospedada pelo operador, com host/API key e instância nomeada; a instalação oficial v2 é self-hosted e requer infraestrutura própria.
- O endpoint oficial de estado é `GET /instance/connectionState/{instance}`. O create-instance oficial permite configurar webhook por instância, mas não foi executado.
- O runner Zelo restringe a probe a `GET`, HTTPS, host exato, sem redirects e valida a identidade da instância sem registrar o corpo da resposta.

Fontes: [instalação oficial v2](https://github.com/evolution-foundation/docs-evolution/blob/main/v2/en/install/docker.mdx), [create instance](https://github.com/evolution-foundation/evolution-docs/blob/main/docs/03-Instance%20contoller/00-create-instance.md), [connection state](https://github.com/evolution-foundation/evolution-api/blob/main/src/api/routes/instance.router.ts).

## Verificação executada

- `.env.sandbox.local` existe e permanece ignorado pelo Git. O runner leu o arquivo somente para validar o gate; seus valores não foram exibidos, copiados ou registrados.
- `npm.cmd run preflight:sandbox -- --provider=evolution` — **bloqueado antes de rede**:
  - `EVOLUTION_SANDBOX_ATTESTATION` não identifica uma instância de teste dedicada;
  - `EVOLUTION_SANDBOX_URL` ausente;
  - `EVOLUTION_SANDBOX_API_KEY` ausente;
  - `EVOLUTION_SANDBOX_INSTANCE_NAME` inválido/placeholder;
  - `EVOLUTION_SANDBOX_EXPECTED_HOST` ausente.
- `--execute-readonly` não foi executado porque o dry-run não foi aprovado.

Não houve login, OTP, CAPTCHA, criação de conta, criação/salvamento de chave, alteração de permissões, geração de QR, configuração de webhook, envio de mensagem, chamada de modelo, cobrança, reserva ou outro efeito externo.

## Nível e bloqueio

Nível máximo desta ação: **estático + contrato-fixture + segurança-local**. Nenhum provider alcançou `provider-sandbox-readonly`.

O bloqueio externo exige que o proprietário disponibilize, por mecanismo seguro, um host Evolution HTTPS dedicado, sua chave de API dedicada e uma instância de teste sem conversas reais. Criar conta ou chave persistente em painel exigirá confirmação imediatamente antes do clique final, conforme a autorização desta ação. Depois disso, os valores devem ser preenchidos diretamente em `.env.sandbox.local`, o dry-run deve passar e uma confirmação separada será necessária antes da probe read-only.

### Rollback local

Remover somente este registro e os hunks de status/handoff desta ação. Nenhum ativo externo ou arquivo de segredo foi alterado.
