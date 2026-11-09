# Zelo.AI — suíte híbrida de 9 prompts para concluir e publicar o MVP

Status: rota canônica atual.
Última revisão: 2026-09-21.

Esta versão conserva os critérios importantes do roteiro detalhado anterior, mas organiza tudo em 9 missões. As regras comuns ficam aqui uma vez para evitar repetição; os critérios específicos, testes, riscos e rollback continuam dentro de cada missão.

## Estado atual

- Prompts 1 e 2: executados. Não repetir a consolidação nem a auditoria read-only do Supabase; retomar apenas pelo estado salvo se surgir uma divergência nova.
- Prompt 3: já executado pelo proprietário. Não recriar sandbox, conta, schema, redirect, exposição de função ou autorização; retomar pelo estado salvo somente se houver uma lacuna concreta.
- Próximo prompt da execução atual: **Prompt 4 — Evolution sandbox**.
- Provider escolhido: **Evolution**. Não incluir Meta ou outros providers no MVP.
- O MVP só será considerado pronto depois do fluxo real sem mock, persistência, negativo A/B, operação/rollback, `MVP_GO=SIM` e publicação autorizada.

## Regras comuns

- Trabalhe somente em `<WORKSPACE_ROOT>` e na branch registrada em `MVP_EXECUTION_STATE.md`.
- Não crie branch, worktree, clone ou cópia paralela. Preserve alterações existentes, mas não deixe tudo misturado no candidato: depois do inventário, mantenha ativo apenas o que pertence ao MVP e isole de forma reversível artefatos gerados, screenshots, históricos e escopo pós-MVP.
- Não use `reset`, `checkout` destrutivo, `stash`, `rebase`, `git clean`, `push`, deploy ou SQL remoto fora do escopo explícito da missão.
- Não descarte alteração de origem ou item desconhecido. Só remova algo quando estiver comprovadamente gerado e reconstruível; registre o inventário e o rollback antes de isolar qualquer coisa.
- Execute autonomamente todo trabalho local, reversível e necessário: ler, editar, corrigir, testar, iniciar servidor local, preparar arquivos sem segredo e atualizar evidências. Não peça autorização arquivo a arquivo.
- Não leia, imprima ou peça senha, token, cookie, OTP, chave API ou PII no chat. O proprietário digita login e 2FA na janela segura. Valores secretos ficam somente na máquina e nunca entram em logs ou evidências.
- Não repita testes válidos, auditorias completas, recursos remotos ou sandboxes já existentes. Leia `MVP_EXECUTION_STATE.md`, confirme o estado real e avance a partir dele.
- Não transforme mock, fixture, CI histórico, build isolado ou código presente em prova de provider, Supabase gerenciado, staging ou produção.
- Continue em ciclos de observar → confirmar causa → corrigir → testar → atualizar estado. Se uma falha local for corrigível, corrija-a na mesma missão.
- Pare somente no limite exato de login/2FA, criação de recurso persistente, efeito externo, decisão material ou publicação. Faça no máximo uma pergunta objetiva por gate e retome depois da ação.
- Toda missão termina com `MVP_EXECUTION_STATE.md` atualizado, evidência, bloqueio real, risco e rollback.

## Formato obrigatório de saída

Comece a resposta em linguagem simples:

```text
STATUS: PRONTO PARA CONTINUAR | PRECISO DE VOCÊ | NÃO PRONTO
FASE: local | sandbox | MVP/piloto | publicação
MVP: AINDA NÃO | PRONTO PARA PILOTO | PRONTO PARA PUBLICAR
FEITO: uma frase
FALTA PARA O MVP: uma frase com apenas os bloqueios reais
PRÓXIMO PASSO: um único prompt ou ação
PERGUNTA: Nenhuma ou uma única pergunta objetiva
```

Depois do resumo, informe os estados técnicos exigidos pela missão. `PRONTO PARA CONTINUAR` significa apenas que aquela missão acabou; nunca significa que o MVP já está pronto.

---

## Prompt 1 — consolidar o candidato atual

> Estado: concluído. Mantenha para rastreabilidade; não reenvie na execução atual.

```text
Trabalhe em <WORKSPACE_ROOT>, usando a branch registrada em MVP_EXECUTION_STATE.md. Preserve alterações existentes e não crie branch, worktree, clone ou cópia.

Leia AGENTS.md, PROJECT_STATUS.md e MVP_EXECUTION_STATE.md. Execute npm.cmd run mvp:readiness e confirme branch, HEAD, status, diff, arquivos novos/deletados, worktrees e referências relevantes. Não leia valores de .env*.

Classifique o checkout em cinco grupos: necessário ao MVP; segurança/operação; posterior; gerado/privado/histórico; desconhecido ou conflitante. Não descarte item desconhecido.

Defina um único candidato funcional com:
- login/Auth de teste;
- primeira empresa;
- tenant derivado da identidade;
- função principal do produto;
- persistência;
- negativo explícito de tenant A tentando acessar B;
- Evolution somente se indispensável;
- operação mínima e rollback.

Preserve Ads, copy, carrosséis, conversas, agenda e CTAs como camada comercial, mas não os trate como gate funcional do MVP.

Se a árvore suja impedir a identificação do candidato, faça uma consolidação local reversível: registre o inventário e o rollback, mantenha alterações de origem fora do candidato até classificá-las e isole artefatos gerados, históricos e pós-MVP. Não peça autorização arquivo a arquivo.

Corrija localmente o que for necessário ao candidato. Rode somente os testes afetados; se houver mudança, rode npm.cmd run mvp:readiness:run-local. Quando a causa exigir, execute TypeScript, lint focal, core, build isolado e E2E, sem repetir uma prova válida sem mudança.

Não faça commit, push, deploy, SQL remoto, link, repair, migration push ou alteração de produção nesta missão.

Atualize MVP_EXECUTION_STATE.md com escopo, evidência, risco e rollback. Só marque ACTION_STATUS=DONE quando não houver classificação local pendente.

Saída técnica: ACTION_STATUS=DONE ou LOCAL_NOT_READY; RELEASE_STATUS; LOCAL_EVIDENCE; bloqueio real; rollback; NEXT_PROMPT=2.
```

## Prompt 2 — reconciliar Supabase e migrations

> Estado: executado. Não reenvie na execução atual; só retome se o estado registrar uma divergência nova e concreta.

```text
Continue no checkout e branch registrados em MVP_EXECUTION_STATE.md. Não repita a consolidação do candidato e não altere o histórico de migrations.

Leia AGENTS.md, PROJECT_STATUS.md, MVP_EXECUTION_STATE.md, ADRs de banco e o manifesto de migrations. Não leia nem imprima segredos.

Execute e aguarde:
npm.cmd run migrations:inventory
npm.cmd run migrations:supabase-gate
npm.cmd run harness:database

Compare migrations, schema.sql, migration-history-manifest.json, database.types.ts, ADRs e o catálogo remoto disponível. Use painel/CLI somente em leitura para projeto/ref, tabelas, RLS, policies, funções, triggers, grants, API e backup.

Não use link, repair, reset, push, db push, SQL remoto, baseline ou renomeação de migration. Não invente histórico e não trate ledger visual vazio como banco vazio.

Se login/2FA for indispensável para uma leitura autorizada, peça uma única ação: o proprietário faz login na janela e responde SUPABASE_PRONTO. Não peça senha, token ou OTP no chat. Depois continue automaticamente.

Produza plano aditivo, divergências, risco e rollback. Se o remoto não puder ser comprovado, marque SUPABASE_REMOTE=WAITING_EXTERNAL; não repita a mesma auditoria.

Atualize MVP_EXECUTION_STATE.md.

Saída técnica: ACTION_STATUS=DONE, WAITING_USER ou WAITING_EXTERNAL; DATABASE_LOCAL; SUPABASE_REMOTE; divergências; bloqueio real; rollback; NEXT_PROMPT=3.
```

## Prompt 3 — fechar Auth e identidade

> Estado: já executado pelo proprietário. Não recrie sandbox, schema, redirect, conta, chave ou autorização. Só retome pelo estado salvo se houver uma lacuna concreta.

```text
Continue a Ação 3 no estado atual, sem repetir auditoria local completa. O projeto Supabase separado Zelo Auth Sandbox já existe. Verifique o estado real antes de agir; não crie outro sandbox.

Leia AGENTS.md, PROJECT_STATUS.md e MVP_EXECUTION_STATE.md. Não leia nem mostre valores de .env.local. Verifique apenas presença, host/projeto e resultado de preflight sem expor chaves.

Confirme no sandbox existente:
- login, refresh e logout;
- perfil correspondente à identidade e ausência de fallback anônimo;
- callback PKCE, redirects e sessão por requisição;
- /account e APIs protegidas;
- primeira empresa com dados sintéticos;
- tenant correto e rejeição de A tentando acessar B;
- recuperação de senha somente se puder ser testada sem e-mail real;
- falha fechada para perfil ausente, sessão inválida e objeto inexistente.

O erro PGRST202 anterior não autoriza recriar o sandbox. Se a exposição mínima da função já estiver salva, tente novamente o provisioning. Se houver falha, leia o erro completo, corrija localmente ou ajuste somente o sandbox já existente e autorizado.

Não crie provider OAuth: o MVP usa senha. Não peça AUTORIZAR_AUTH_SANDBOX novamente. Só peça ação humana se surgir uma identidade/tenant novo ou um efeito persistente novo, consolidando tudo em uma única pergunta.

Atualize MVP_EXECUTION_STATE.md com AUTH_LOCAL, AUTH_MANAGED, FIRST_COMPANY, TENANT_AB, testes, lacunas e rollback. Só marque AUTH_MANAGED=PASS com login, sessão, primeira empresa e isolamento A/B comprovados sem mock.

Saída técnica: ACTION_STATUS=DONE, WAITING_USER ou WAITING_EXTERNAL; AUTH_LOCAL; AUTH_MANAGED; FIRST_COMPANY; TENANT_AB; bloqueio real; rollback; NEXT_PROMPT=4.
```

## Prompt 4 — validar o sandbox Evolution

```text
Continue a execução do MVP usando exclusivamente o provider Evolution. Não configure Meta, Asaas, Mercado Pago, Calendar, Gemini ou outro provider nesta missão.

Leia MVP_EXECUTION_STATE.md e confirme que não será recriado o Auth sandbox nem repetida a Ação 3. Inspecione o contrato local do provider, os adaptadores, o preflight e os testes relevantes. Corrija localmente qualquer falha de contrato antes de tocar no painel.

Use o sandbox Evolution dedicado já existente, se houver. Não use produção, instância compartilhada, número pessoal ou credencial de terceiros. Não crie conta, instância ou chave nova sem chegar ao clique final.

Verifique sem imprimir valores:
- URL HTTPS dedicada e host esperado;
- nome/identificador da instância de teste;
- atestação de que é sandbox dedicado;
- presença da chave na configuração local protegida;
- origem, timeout, allowlist e modo de execução;
- ausência de segredo em logs, bundles ou evidências.

Execute primeiro:
npm.cmd run preflight:sandbox -- --provider=evolution

Se o dry-run falhar, corrija tudo que for local. Se faltar URL, host, atestação, instância ou chave, informe um único bloqueio agrupado e deixe o restante preparado. Não peça a chave no chat; o proprietário insere o valor diretamente na máquina.

Quando o dry-run passar, execute somente a probe read-only permitida pelo script. Não envie mensagem, gere QR, crie contato, altere uma instância, dispare webhook real ou produza efeito de negócio.

Se a probe exigir criação de um recurso persistente ou clique de efeito externo, pare imediatamente antes do clique e faça uma única pergunta contendo recurso, ambiente, efeito e rollback. Depois retome sem repetir o preflight.

Atualize MVP_EXECUTION_STATE.md com provider, dry-run, probe, limitações, evidência e rollback. Não marque delivery ou fluxo de negócio como comprovado por uma probe read-only.

Saída técnica: ACTION_STATUS=DONE, WAITING_USER ou WAITING_EXTERNAL; PROVIDER=evolution; PROVIDER_DRY_RUN; PROVIDER_READONLY; bloqueio real; rollback; NEXT_PROMPT=5.
```

## Prompt 5 — executar o MVP REAL FLOW

```text
Não faça nova auditoria geral. Use o Auth sandbox e o Evolution sandbox já validados nas missões anteriores. Se algum deles não estiver PASS no estado, conclua o trabalho local e reporte o gate exato; não invente sucesso.

Execute o fluxo vertical sem mock, com dados sintéticos e ambiente controlado:
1. usuário de teste entra pelo Auth gerenciado;
2. cria ou recebe a primeira empresa;
3. entra no tenant correto;
4. executa a função principal de atendimento/conversa;
5. persiste o resultado;
6. consulta o resultado novamente;
7. tenant A tenta acessar um objeto do tenant B e é rejeitado;
8. repetição da mesma operação não duplica o resultado;
9. falhas retornam estado explícito e não sucesso fictício.

Verifique sessão por requisição, perfil, tenant, autorização por objeto, RLS, persistência, idempotência, logs redigidos, estados de erro e rollback. Não aceite fixture ou tela bonita como fluxo real.

Se a função principal precisar enviar uma mensagem Evolution, prepare tudo até o limite seguro. Só no momento do efeito faça uma única pergunta para autorizar uma mensagem destinada ao número de teste, em sandbox, sem produção. Não envie campanha, mensagem para contato real, QR ou webhook de negócio.

Se o fluxo puder ser comprovado com probe/read-only sem envio, use essa alternativa e registre claramente a limitação; não marque delivery como PASS.

Corrija localmente qualquer falha encontrada e repita apenas o cenário afetado. Atualize MVP_EXECUTION_STATE.md.

Só marque MVP_REAL_FLOW=PASS com Auth, persistência real no ambiente controlado, negativo A/B real e provider no nível exigido pelo fluxo. Caso contrário, registre a lacuna exata e o rollback.

Saída técnica: ACTION_STATUS=DONE, WAITING_USER ou LOCAL_NOT_READY; MVP_REAL_FLOW; TENANT_AB; PROVIDER_FLOW; PERSISTENCE; IDEMPOTENCY; bloqueio real; rollback; NEXT_PROMPT=6.
```

## Prompt 6 — operação, jobs, retries, DLQ e rollback

```text
Feche apenas o que pode impedir um piloto seguro. Não faça nova auditoria geral e não ative cron de produção.

Leia o estado e inspecione somente os jobs, rotas, workers e contratos relacionados ao fluxo real do MVP. Verifique health checks, logs redigidos, correlation/request ID, retries, backoff, timeout, concorrência, DLQ, replay manual, idempotência e rollback.

Corrija localmente e teste, em ambiente controlado:
- banco indisponível;
- provider indisponível;
- timeout;
- falha parcial;
- repetição da mesma solicitação;
- corrida entre dois workers;
- item preso em DLQ;
- recuperação após falha;
- rollback do candidato.

Confirme que simulated, accepted, delivered, failed e indeterminate são estados distintos. Nenhuma mensagem, pagamento, reserva ou exclusão pode ser reexecutada sem idempotência e policy explícitas.

Não ative cron de produção, não envie campanha, não cobre e não faça mensagem real nesta missão. Se staging exigir um clique final, deixe tudo preparado e faça uma única pergunta concreta com ambiente, jobs, efeito e rollback.

Atualize MVP_EXECUTION_STATE.md com OPERATIONS, JOBS, ROLLBACK, risco residual e limitações. Não declare backup/restore ou alerta como comprovados sem executar a verificação.

Saída técnica: ACTION_STATUS=DONE ou WAITING_EXTERNAL; OPERATIONS; JOBS; RETRIES; DLQ; ROLLBACK; bloqueio real; NEXT_PROMPT=7.
```

## Prompt 7 — fechar piloto, escopo comercial e claims

```text
Feche o MVP para um piloto pequeno sem reduzir a Zelo a um CRM. Não faça publicação externa nesta missão.

Preserve Ads, copy, carrosséis, conversas, agenda e CTAs como camada comercial. Corrija ou rotule claims sem fonte, métricas inventadas, depoimentos não comprovados e estados de UI que confundam simulação com entrega.

Defina no estado e na documentação, com fatos comprovados:
- usuário-alvo e usuário do piloto;
- fluxo vendido;
- incluído e excluído;
- limite de uso;
- suporte manual;
- opt-out;
- retenção e exclusão;
- tratamento de incidente;
- critério de sucesso;
- rollback;
- dependências externas;
- o que ainda é simulado.

Corrija localmente a documentação e a UI quando necessário, sem apagar a camada comercial. Não declare integração, entrega, receita, economia, SLA ou resultado que não tenha evidência delimitada.

Não publique preço, campanha, contrato ou claim externo. Se faltar uma decisão material de produto, provider, público, preço ou promessa principal, faça uma única pergunta consolidada com recomendação. Não espalhe perguntas.

Atualize MVP_EXECUTION_STATE.md e PROJECT_STATUS.md somente com fatos observados. Registre o risco residual e o rollback do piloto.

Saída técnica: ACTION_STATUS=DONE ou WAITING_USER; PILOT_SCOPE; CLAIMS; LIMITS; ROLLBACK; bloqueio real; NEXT_PROMPT=8.
```

## Prompt 8 — gate final do MVP real

```text
Este prompt executa o gate final; não é somente relatório. Leia MVP_EXECUTION_STATE.md, confirme branch/HEAD/diff e rode apenas as provas necessárias no candidato atual.

Se encontrar falha local corrigível, corrija, teste novamente e continue. Não aceite mock, fixture, CI histórico, screenshot ou build isolado como fluxo real.

Confirme o fluxo vertical inteiro sem mock:
- Auth gerenciado e sessão válida;
- primeira empresa persistida;
- tenant correto;
- função principal funcionando;
- resultado persistido e recuperável;
- tenant A rejeitado ao tentar acessar B;
- Evolution sandbox no nível exigido pelo fluxo;
- logs redigidos e estados de entrega corretos;
- retries/DLQ/idempotência sem duplicidade;
- rollback disponível;
- usuário autorizado exercitando o cenário.

Verifique também migrations e banco no ambiente controlado, variáveis obrigatórias sem imprimir valores, limites do piloto e evidência real de cada critério. Não promova a produção só porque a prova local passou.

Se faltar login ou uma ação externa indispensável, conclua tudo independente e faça uma única pergunta concreta. Depois retome sem reiniciar a auditoria.

Marque MVP_GO=SIM somente quando todos os critérios reais estiverem comprovados. Se faltar uma ação do proprietário, use MVP_GO=AGUARDANDO_VOCÊ com uma única pergunta. Se houver falha técnica reproduzível sem correção segura, use MVP_GO=NÃO e registre causa e rollback.

Não faça deploy nesta missão. Atualize MVP_EXECUTION_STATE.md com EVIDENCE_LEVEL, RELEASE_CANDIDATE, MVP_GO, bloqueios e rollback.

Saída técnica: MVP_GO; EVIDENCE_LEVEL; RELEASE_CANDIDATE; fluxo real; bloqueio real; rollback; NEXT_PROMPT=9 somente se MVP_GO=SIM.
```

## Prompt 9 — publicar o MVP

```text
Publique somente se MVP_GO=SIM estiver registrado no estado atual. Esta é a única missão de publicação.

Confirme antes de qualquer efeito externo:
- branch e HEAD/candidato exatos;
- diff revisado;
- testes do commit atual;
- migrations e schema reconciliados;
- variáveis obrigatórias presentes sem imprimir segredos;
- backup/rollback definidos;
- domínio e ambiente corretos;
- smoke test definido;
- usuário autorizado e limites do piloto definidos.

Faça toda preparação local sem me interromper. Não peça senha, token ou chave no chat; o proprietário digita login/2FA na janela.

Se faltar somente o clique final de publicação, faça uma única pergunta objetiva contendo commit, ambiente, efeito, smoke test e rollback. Não faça perguntas intermediárias.

Depois da autorização final:
1. fixe o commit candidato;
2. execute a verificação correspondente ao commit exato;
3. publique no ambiente correto;
4. aguarde o término;
5. execute smoke test sem mock;
6. valide login, tenant, persistência, Evolution e logs;
7. compare o resultado com os critérios do Prompt 8.

Se falhar, não esconda a falha. Execute o rollback previamente definido, aguarde terminar e confirme o estado anterior. Não faça cobrança, campanha, reserva ou mensagens fora do teste autorizado.

Atualize MVP_EXECUTION_STATE.md e PROJECT_STATUS.md com URL, commit, horário, evidência, smoke test, rollback e risco residual.

Saída técnica: DEPLOY_STATUS=PASS, WAITING_USER ou FAIL; MVP_STATUS; URL; SMOKE_TEST; ROLLBACK; único bloqueio real.
```

## Ordem de uso agora

Os Prompts 1–3 ficam documentados para rastreabilidade, mas não devem ser repetidos. Envie o **Prompt 4**, responda somente a eventual ação humana objetiva, depois envie 5, 6, 7 e 8. Envie o **Prompt 9 somente quando o Prompt 8 retornar `MVP_GO=SIM`**.
