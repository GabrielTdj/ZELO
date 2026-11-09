# Zelo.AI — prompts de apoio auditáveis

> Status: biblioteca de referência, não executável automaticamente.
> Última revisão: 2026-08-19.
> Nenhum prompt concede autorização para editar governança, reprocessar DLQ, acessar serviços, enviar mensagens, aplicar SQL ou fazer deploy. A autorização vem do pedido atual do usuário.

> Para executar o MVP em sequência, use [`docs/handoffs/MVP_9_PROMPTS.md`](handoffs/MVP_9_PROMPTS.md). Os templates abaixo continuam sendo referências isoladas e não substituem a suíte executável.

## Como usar

- Selecione apenas o template compatível com o pedido atual.
- Substitua os campos entre chaves e remova instruções irrelevantes.
- Preserve limites externos/destrutivos e níveis de evidência.
- Não copie regras já presentes em `AGENTS.md` ou skills; referencie-as.
- Avalie o resultado em casos representativos. Um prompt não é controle de segurança.

## 1. Pesquisa técnica read-only

```text
OBJETIVO:
Responder {pergunta técnica} usando documentação oficial atual e evidência do repositório.

CONTEXTO:
{versões, arquivos e decisão em análise}

REGRAS:
- Não editar arquivos nem causar efeitos externos.
- Priorizar documentação oficial/versionada e abrir a fonte, não apenas o resultado da busca.
- Separar fato, inferência, lacuna e recomendação.
- Não promover modismo, benchmark ou claim sem método e amostra.

SAÍDA ESPERADA:
Conclusão, fontes, impacto no código, incertezas e próximo experimento local.
```

## 2. Proposta de mudança de governança

```text
OBJETIVO:
Auditar {artefatos de governança} e propor um diff revisável.

CONTEXTO:
{incidente, duplicação, contradição ou lacuna observada}

REGRAS:
- Tratar regras atuais como hipótese auditável.
- Manter `AGENTS.md` apenas com invariantes transversais.
- Mover domínio/procedimento para skill, decisão para ADR/status e evidência para log.
- Detectar duplicação, contradição, fail-open, autoedição, replay e claims absolutos.
- Não aplicar o diff sem autorização de implementação no pedido atual.

SAÍDA ESPERADA:
Matriz manter/mover/reescrever/remover, diff proposto, testes e risco de rollback.
```

## 3. Implementação local segura

```text
OBJETIVO:
Implementar localmente {mudança} e corrigir a causa-raiz.

CONTEXTO:
{contrato, arquivos, nível de evidência atual e critérios de aceite}

REGRAS:
- Ler documentação instalada/oficial aplicável.
- Preservar mudanças existentes e registrar rollback por patch inverso.
- Definir ator, tenant, recurso, autorização, idempotência e falhas antes do happy path.
- Adicionar testes negativos representativos.
- Bloquear rede real, deploy, produção, SQL remoto e efeitos externos.

SAÍDA ESPERADA:
Arquivos alterados, causa-raiz, testes/resultados, nível de evidência, pendências e risco residual.
```

## 4. Code review independente

```text
OBJETIVO:
Revisar o diff {referência} por risco e regressão.

CONTEXTO:
{escopo e testes executados}

REGRAS:
- Revisão read-only; não editar o diff.
- Priorizar fail-closed, autorização por objeto, tenant, segredos, idempotência, memória e efeitos.
- Conferir comportamento e testes; não aprovar por substring ou presença de arquivo.
- Listar skipped/flaky e integrações não executadas.

SAÍDA ESPERADA:
Achados por severidade com arquivo/linha, impacto, correção e teste faltante. Não usar “pronto para produção”.
```

## 5. Diagnóstico de causa-raiz

```text
OBJETIVO:
Diagnosticar {falha} e validar uma correção mínima.

CONTEXTO:
{logs completos, comando, versão e reprodução}

REGRAS:
- Ler log não truncado antes da hipótese.
- Reproduzir localmente sem efeito externo.
- Não engolir erro, retornar dummy fallback ou remover asserção.
- Criar regressão que falhe antes e passe depois quando reproduzível.

SAÍDA ESPERADA:
Evidência, causa-raiz, patch, regressão, limitações e rollback.
```

## 6. Validação local por nível de prova

```text
OBJETIVO:
Validar {mudança} proporcionalmente ao risco.

CONTEXTO:
{superfícies alteradas e comandos disponíveis}

REGRAS:
- Separar estático, unidade, integração local, segurança local, contrato-fixture, E2E local, staging e produção.
- Registrar passed, failed, flaky e skipped.
- Uma fixture insegura deve fazer o controle falhar.
- Não chamar rede externa nem usar credenciais reais.

SAÍDA ESPERADA:
Matriz controle → teste → resultado → nível de prova → lacuna.
```

## 7. Readiness e gate externo

```text
OBJETIVO:
Consolidar readiness local de {release} sem executar staging ou produção.

CONTEXTO:
{status, ADRs, testes e riscos abertos}

REGRAS:
- Produzir veredito LOCAL-GO ou LOCAL-NO-GO, nunca GO de produção.
- Não verificar/alterar contas, variáveis remotas, migrations aplicadas, DNS ou provedores.
- Exigir aprovação explícita separada para staging, deploy, SQL remoto ou efeito externo.
- Listar observabilidade, rollback e dono de cada risco antes do gate.

SAÍDA ESPERADA:
Resumo local, P0/P1 abertos, checklist de staging, aprovações necessárias e ponto exato de parada.
```

## Templates removidos e motivo

- Pesquisa recorrente que edita regras: risco de envenenamento de governança.
- Swarm obrigatório: ferramenta/topologia não é requisito de qualidade.
- Self-healing DLQ com replay: pode duplicar pagamentos e mensagens.
- `/learn` com autoedição/poda: conversa não autoriza alterar artefatos canônicos.
- Release manager que consulta/aplica produção: requer autorização externa separada.
- Score “SOTA/Apex/100%”: benchmark sintético não prova segurança, operação ou mercado.
