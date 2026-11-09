---
name: code-review-harness
description: Use when reviewing or auditing a Zelo.AI diff or change set for correctness, security, tenant isolation, external effects, evidence quality, and regressions. Not for implementation-only requests.
---

# Revisão independente por risco

## Escopo

Revise o diff real, o comportamento afetado e os testes relevantes. Em pedidos somente de revisão, não edite arquivos. Separe problemas introduzidos pelo diff de riscos preexistentes ou fora do escopo.

Leia `AGENTS.md` e as skills aplicáveis como critérios, nunca como prova. Consulte `PROJECT_STATUS.md` apenas para estado e lacunas atuais. Para APIs dependentes de versão, valide a documentação instalada ou oficial antes de concluir.

## Método

1. Identifique intenção, superfície alterada, dados confiáveis e não confiáveis e possíveis efeitos.
2. Siga os caminhos de chamada até autenticação, autorização, persistência e efeito externo; não avalie apenas a rota ou o componente visível.
3. Verifique a causa-raiz e se o controle fica perto da fonte de dados ou do efeito.
4. Confira testes, logs completos e o nível real de evidência; skipped, flaky e mocks permanecem limitações.
5. Procure regressões de contrato público, schema, tenant, idempotência, falha parcial e rollback.

Use `security-sanitization` para controles sensíveis, `zelo-domain` para contratos de produto e dados e `e2e-testing-harness` para prova em navegador/API local.

## Lentes obrigatórias quando aplicáveis

- Runtime: configuração ausente falha explicitamente; mock é opt-in de teste e não promove estado de negócio.
- Auth/tenant: identidade, papel, tenant e objeto são verificados em todos os métodos sensíveis; não há fallback de primeiro cliente.
- Efeitos: autenticidade, autorização, idempotência, concorrência, retry e resultado tipado precedem pagamento, mensagem, reserva ou exclusão.
- Dados/IA/LGPD: input e output permanecem não confiáveis; memória derivada fica em quarentena; falha parcial e redaction são observáveis.
- Framework/schema/UI: documentação da versão, migrations/types, estados da interface e desktop/mobile concordam com a mudança.
- Evidência: o teste observa comportamento; harness, fixture, substring ou arquivo presente não provam integração viva nem readiness.

## Severidade

- `P0`: perda, corrupção, acesso indevido ou efeito externo amplo/irreversível com caminho viável.
- `P1`: falha plausível de segurança, tenant, cobrança, privacidade ou integridade que bloqueia promoção.
- `P2`: regressão funcional ou lacuna de proteção com impacto delimitado.
- `P3`: manutenção ou clareza sem falha atual demonstrada.

Não eleve severidade por hipótese abstrata: descreva um caminho concreto e o impacto demonstrável.

## Saída

Apresente achados primeiro, em ordem de severidade. Cada achado inclui arquivo/linha, impacto, cenário concreto, causa, correção específica e teste faltante. Depois registre perguntas abertas e lacunas de validação.

Se não houver achados, diga isso explicitamente e liste os riscos residuais da cobertura executada. P0/P1 não resolvido bloqueia o aceite do diff. Ausência de achados nunca significa prontidão de produção.
