# ADR 0001 — Governança enxuta e níveis de evidência

> Data: 2026-08-19
> Status: aceito para remediação local
> Revisão: após conclusão da Fase 7

## Contexto

Regras, skills, prompts, status e harness repetiam detalhes de produto e claims absolutos. O harness aprovava presença textual enquanto P0 permaneciam no runtime.

## Decisão

- `AGENTS.md` contém somente invariantes transversais.
- Skills contêm workflow e critérios de aceite por domínio.
- ADR registra decisão e consequência; `PROJECT_STATUS.md` resume estado com nível de prova.
- Activity log registra execução e limitações.
- Harness reporta apenas o nível executado e nunca readiness de produção.
- Aprendizado de governança produz proposta revisável e não edita artefatos canônicos.

## Consequências

A documentação fica menor e conflitos ficam visíveis. Mudanças exigem testes representativos; conformidade textual deixa de ser aceite suficiente.

## Rollback

Aplicar patch inverso aos arquivos da Fase 0. Não usar reset destrutivo.

## Evidência

`npm run test:governance-negative` e `npm run harness:governance` validam propriedades estáticas; não provam runtime.
