# Fronteira de provider sandbox — 2026-08-28

## Achado

O preflight carregava arquivos de segredo e fazia probes externos implícitos. Também vazava fragmentos de segredo no mascaramento, dizia “pronto para deploy” com base em conectividade e chamava uma consulta administrativa de prova de RLS.

## Mudança local

- preflight padrão convertido em inspeção offline, sem `.env` e sem rede;
- rota admin deixou de pingar Gemini/Evolution e relata configuração como não verificada;
- criado gate sandbox por provider, somente GET, com atestação, host exato, redirect bloqueado, timeout, limite de resposta e relatório redigido;
- adicionado `.env.sandbox.example`, intencionalmente não executável;
- Asaas, Mercado Pago, Meta, Evolution e Google Calendar têm contratos read-only; Gemini é bloqueado por não possuir sandbox isolado;
- harness ganhou perfil de preflight offline e os negativos de sandbox entraram na suíte de provider fixtures.

## Evidência até este ponto

- `npx tsc --noEmit`: passou;
- 17 negativos/unidades de preflight+sandbox passaram, incluindo a prova de que o exemplo versionado não é executável;
- `npm run preflight`: terminou offline com 18 itens não verificados no processo atual e nenhum valor de segredo exibido;
- `npm run preflight:sandbox -- --provider=asaas`: falhou fechado porque `.env.sandbox.local` não existe;
- `npm run harness:preflight`: passou e gerou relatório do perfil `local-static`;
- `npm run harness:providers`: 65 passed, 0 failed/skipped/flaky, com credenciais externas desabilitadas;
- uma primeira reexecução focal encontrou a porta 3015 ocupada por um `next dev` órfão da suíte anterior; a cadeia de processos deste repositório foi verificada antes do encerramento, o webServer passou a invocar o CLI instalado sem o wrapper `npx`, e a nova execução liberou a porta ao final;
- nenhuma chamada externa foi feita por esses comandos.

## Risco residual

Nenhum provider alcançou `provider-sandbox-readonly`: faltam credenciais/IDs dedicados de teste. Mercado Pago e Meta dependem também de atestação humana porque seus endpoints/tokens não distinguem tecnicamente todos os ativos reais dos de teste. Efeitos de escrita continuam fora de escopo.
