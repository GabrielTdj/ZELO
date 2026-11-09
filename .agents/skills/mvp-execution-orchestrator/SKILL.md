---
name: mvp-execution-orchestrator
description: Coordinate Zelo.AI MVP work across multiple chats or tasks until the current action is actually complete, while separating local evidence, external waiting states, MVP GO and production authorization.
---

# Orquestração de execução do MVP

Use esta skill quando o usuário estiver executando uma sequência de prompts do MVP, retomando trabalho em outro chat ou reclamando que o executor terminou com uma lacuna.

## Estado canônico

- Use `MVP_EXECUTION_STATE.md` na raiz do checkout como ledger de continuidade. Aceite `docs/handoffs/MVP_EXECUTION_STATE.md` somente para compatibilidade legada.
- Verifique o Git e o comportamento executável antes de confiar no texto do estado.
- Não confunda branch unificada com árvore limpa: `git status` continua obrigatório.
- Registre branch, HEAD, escopo, evidência, gates externos, rollback e pergunta pendente sem segredos.

## Estados obrigatórios

Distinga sempre:

- `ACTION_DONE`: a ação atual terminou;
- `LOCAL_PASS`: provas locais selecionadas passaram;
- `WAITING_USER`: falta login, autorização imediata ou decisão material;
- `WAITING_EXTERNAL`: falta evidência de Auth gerenciado, provider, staging ou serviço externo;
- `LOCAL_NOT_READY`: existe falha local corrigível ou evidência incompleta;
- `MVP_GO`: o fluxo vertical real passou sem mock e os gates necessários foram comprovados;
- `PRODUCTION_NOT_AUTHORIZED`: produção ainda não foi autorizada.

Nunca escreva `CONCLUÍDO` sem qualificar a camada. `LOCAL_PASS` não é `MVP_GO`.

## Loop de execução

Para a ação atual:

1. Leia o estado e confirme branch, HEAD e diff.
2. Execute todo trabalho local, pesquisa oficial, correção e teste que não dependa do usuário.
3. Aguarde comandos longos e confirme o resultado; não abandone uma execução em andamento.
4. Reexecute somente após mudança ou quando a primeira execução terminou.
5. Atualize o estado após cada marco relevante.
6. Só então classifique a ação como concluída ou aguarde o usuário.

Não devolva apenas “próximo passo”, “falta X” ou uma checklist se ainda houver trabalho seguro possível.

### Preservação sem paralisia

- “Preservar o que já existe” significa não descartar alteração de usuário sem inventário e rollback; não significa manter todo artefato, histórico ou escopo posterior dentro do candidato ativo.
- Depois de uma classificação inicial, consolide um único candidato do MVP: mantenha ativos apenas código, configuração, testes e evidências necessários ao fluxo vertical; isole de forma reversível artefatos gerados, screenshots, handoffs legados, documentação histórica e funcionalidades pós-MVP.
- Se a árvore suja estiver impedindo o candidato, faça uma única consolidação local e reversível, registrando o manifesto e o rollback no estado. Não repita inventários nem peça autorização arquivo a arquivo.
- Só descarte algo quando estiver comprovadamente gerado e reconstruível. Alteração de origem ou item desconhecido permanece preservado fora do candidato até ser classificado.

### Autonomia operacional obrigatória

- A autorização padrão do usuário é suficiente para todo trabalho local, reversível e dentro do escopo: ler/editar o checkout, corrigir código, executar testes, iniciar servidores locais, preparar arquivos de ambiente sem valores secretos e atualizar evidências.
- Não peça confirmação para cada arquivo, comando, teste, correção ou decisão de implementação já contida no objetivo. Decida e execute; registre a escolha e o rollback.
- Agrupe bloqueios no primeiro gate real. Faça no máximo uma interrupção por gate externo e não repita a mesma pergunta depois que o usuário já autorizou a etapa.
- Quando uma ação humana for indispensável, use o rótulo `AÇÃO HUMANA` e descreva uma única ação concreta. Não peça senha, token, OTP ou confirmação genérica. Depois que a ação for feita, retome do estado salvo e continue até o próximo gate.
- “Aprovação” não é sinônimo de login. Para login/2FA, o usuário digita os dados na tela; para criação de chave, permissão, recurso remoto ou publicação, peça confirmação somente imediatamente antes do efeito.
- Se o gate externo ainda não puder ser executado, deixe o máximo preparado localmente e termine com `WAITING_USER` ou `WAITING_EXTERNAL` acompanhado de causa objetiva; nunca use o gate como motivo para interromper trabalho local pendente.

## Saída para o proprietário

Depois de concluir ou interromper uma ação, comece a resposta com um resumo humano curto, em linguagem simples. O resumo precisa deixar explícito que terminar uma ação não significa que o MVP está pronto:

```text
STATUS: PRONTO PARA CONTINUAR | PRECISO DE VOCÊ | NÃO PRONTO
FASE: <local | staging | MVP/piloto | publicação>
MVP: AINDA NÃO | PRONTO PARA PILOTO | PRONTO PARA PUBLICAR
FEITO: <o que terminou>
FALTA PARA O MVP: <o que ainda falta para o fluxo real do MVP>
PRÓXIMO PASSO: <um único prompt ou ação>
PERGUNTA: <"Nenhuma" ou uma única pergunta objetiva>
```

Não mostre logs, caminhos, hashes, contagens ou listas técnicas nesse resumo, salvo quando forem necessários para uma autorização. Detalhes técnicos e estados de máquina podem vir depois, de forma compacta, e devem continuar registrados em `MVP_EXECUTION_STATE.md`.

Use `PRONTO PARA CONTINUAR` quando a ação terminou e o próximo prompt pode ser enviado; isso não autoriza dizer que o MVP está pronto. Use `PRECISO DE VOCÊ` somente para login, 2FA, autorização, decisão material ou efeito externo. Use `NÃO PRONTO` somente para falha local corrigível ou evidência incompleta.

## Caminho obrigatório até o MVP

Mantenha visível o caminho completo, mesmo quando uma ação intermediária terminar:

1. evidência local atual;
2. migrations/Supabase e Auth gerenciado reconciliados em ambiente controlado;
3. provider Evolution sandbox validado;
4. fluxo vertical real sem mock, com persistência e negativo A/B;
5. operação mínima, rollback e piloto definidos;
6. `MVP_GO` explícito;
7. publicação somente em uma ação posterior e autorizada.

Se qualquer item de 1 a 5 estiver pendente, escreva `MVP: AINDA NÃO` e liste somente esses itens em `FALTA PARA O MVP`. Não trate `PRONTO PARA CONTINUAR` como aprovação de staging, piloto ou produção.

## Perguntas ao usuário

Faça uma única pergunta quando faltar:

- login, OTP ou 2FA que o usuário deve digitar na tela;
- criação de chave, permissão ou recurso persistente no clique final;
- efeito externo, financeiro, destrutivo ou publicação;
- decisão material de produto, provider, escopo ou preço.

A pergunta deve conter ação, ambiente, efeito, risco e resposta esperada. Não peça senha, token, cookie ou PII no chat. Depois da resposta, retome pelo estado salvo; não reinicie a auditoria.

Não transforme uma ação humana já autorizada em uma nova pergunta de permissão. Se o usuário apenas precisa fazer login, inserir um valor secreto diretamente na máquina ou clicar no botão final, informe isso uma vez, aguarde a conclusão e continue; não peça justificativa, confirmação intermediária ou decisão arquivo a arquivo.

## Evidência

- `npm.cmd run harness:check` e seus perfis provam somente a camada indicada pelo relatório.
- Fixtures, mocks e E2E local não provam provider, staging ou produção.
- Use `npm.cmd run mvp:readiness` para agregar o estado; use `--strict` somente quando um gate deve falhar o processo.
- Preserve `LOCAL-NO-GO` enquanto houver gate externo não comprovado.

## Segurança

Esta skill coordena o trabalho, mas não concede autorização para efeitos externos. Continue até o limite seguro e pare somente na fronteira exata da ação que requer autorização. Mantenha as skills de domínio, segurança e E2E como critérios de validação.
