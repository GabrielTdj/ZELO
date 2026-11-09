# Próxima ação — Evolution sandbox do MVP

## O que está acontecendo

O Zelo está funcionando localmente, mas o gate não encontrou um ativo Evolution de teste dedicado e atestado. Por segurança, o sistema parou antes de qualquer chamada de rede.

Nesta missão entra somente `evolution`. Não configure Meta, Asaas, Mercado Pago, Calendar ou Gemini.

## O que você precisa fazer

### Se o sandbox Evolution já existe

Confirme, no painel ou no mecanismo seguro que você já usa, que ele é:

- um host HTTPS dedicado de teste, não produção e não compartilhado;
- uma instância nomeada somente para o teste do Zelo;
- uma chave de API dedicada a essa instância;
- um ativo que você consegue atestar como sandbox/teste.

Se o painel pedir login ou 2FA, faça você mesmo na janela. Não envie senha, token, OTP ou chave pelo chat.

### Se o sandbox ainda não existe

Não clique em criar conta, instância ou chave ainda. Chegue somente até a tela imediatamente anterior ao clique final e avise; nesse momento farei uma única pergunta objetiva antes de qualquer criação ou salvamento persistente.

## Onde colocar os dados

Depois que o ativo dedicado já estiver disponível, preencha os valores diretamente em:

`<WORKSPACE_ROOT>\.env.sandbox.local`

Use estes nomes exatos. O valor da chave fica somente nesse arquivo e nunca deve ser enviado no chat:

```dotenv
ZELO_SANDBOX_CONFIRM=SANDBOX_ONLY_READONLY_V1
EVOLUTION_SANDBOX_ATTESTATION=DEDICATED_TEST_INSTANCE
EVOLUTION_SANDBOX_URL=https://seu-host-https-dedicado
EVOLUTION_SANDBOX_EXPECTED_HOST=seu-host-https-dedicado
EVOLUTION_SANDBOX_API_KEY=chave-dedicada-do-sandbox
EVOLUTION_SANDBOX_INSTANCE_NAME=zelo-contract-test
```

Não use URL de produção, porta explícita, usuário/senha na URL, credencial compartilhada ou instância com conversas reais.

## O que acontece depois

Quando terminar, diga apenas `pronto` — sem colar nenhum valor secreto. Eu executarei:

```text
npm.cmd run preflight:sandbox -- --provider=evolution
```

Se o dry-run passar, executarei somente a probe read-only permitida pelo contrato:

```text
GET /instance/connectionState/{instance}
```

Não haverá envio de mensagem, QR, contato, webhook, cobrança ou outro efeito de negócio. Se o dry-run continuar bloqueado, o único bloqueio será o ativo Evolution dedicado ainda não configurado/atestado.

## Resumo para você

1. Use ou prepare um Evolution dedicado de teste.
2. Pare antes do clique final se for criar algo novo.
3. Preencha `.env.sandbox.local` localmente, sem compartilhar a chave.
4. Diga `pronto`.
