# CI e build isolado da remediação — 2026-09-13

## Escopo e limite

Correção e revalidação locais do CI, do build de produção e das fronteiras do harness. Nenhum push, GitHub Actions remoto, deploy, produção, SQL remoto, segredo, provider ou efeito externo foi executado.

## Negativos que revelaram as causas

- O workflow ainda chamava o E2E compartilhado antigo, repetia trabalho e não compilava o candidato em modo produção.
- O primeiro build controlado imprimiu que o Next carregara `.env.local`; a mera sanitização de `process.env` não impedia a descoberta automática de arquivos pelo framework.
- O compilador do Next rejeitou exports auxiliares `publicApiPolicy` nos módulos `route.ts` e a assinatura opcional de contexto exposta pelo wrapper de erro.

## Correções

- O workflow passou a usar `harness:ci-core`, E2E completo separado e único, build isolado, nenhum placeholder global, permissões mínimas, concorrência, timeout, actions fixadas por SHA e retenção de sete dias para evidência redigida em toda execução.
- O build passou a ocorrer em cópia temporária validada sem qualquer `.env*`, `.git`, `.vercel` ou artefato. O runtime é `production`, sem mocks, com rede externa bloqueada também em filhos/Workers, e a cópia é removida ao final.
- As políticas públicas foram movidas para `policy.ts` adjacente; o scanner estático e os testes importam esses módulos. O wrapper de rotas passou a declarar somente o argumento que realmente usa.
- Testes negativos provam que o ambiente isolado de build não propaga configuração externa, não seleciona mock e mantém o bloqueio de rede nos processos filhos.

## Evidência executada

- lint focal: passou com zero warnings;
- `npx tsc --noEmit --incremental false`: passou;
- `npm run test:unit`: 235/235;
- `npm run harness:quick`: passou;
- `npm run test:harness-negative`: passou;
- `npm run harness:ci-core`: 15/15 checks, 300 testes, 0 failed/skipped/flaky; `artifacts/harness/runs/1789320281692-12604.json`;
- `npm run harness:e2e`: 123/123, 0 failed/skipped/flaky; `artifacts/harness/runs/1789321185748-29628.json`;
- `npm run build:isolated`: Next 16.3.1/webpack, 62 rotas, cópia sem `.env*`, rede externa bloqueada e limpeza concluída;
- YAML do workflow: parse local concluído; componentes executados localmente em sequência.

## Nível real e pendências

Nível máximo: `estático + unidade + segurança-local + integração-local + contrato-cli + contrato-fixture + E2E-local + build-local`. Isso não prova o workflow em GitHub Actions, provider sandbox, stack Supabase completa, staging ou produção.

Continuam pendentes: credenciais/ativos exclusivamente sandbox por mecanismo seguro; reconciliação do histórico aplicado do Supabase antes de qualquer promoção; execução do CI remoto após autorização de push; OAuth, scheduler/redelivery, dispositivos/cross-browser, acessibilidade completa, jurídico e validação comercial. Nenhuma dessas lacunas autoriza efeito externo.
