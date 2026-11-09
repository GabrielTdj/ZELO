# Zelo AI — o que enviar e em qual ordem

Atualizado em 12 de setembro de 2026.

> **Rota atual:** este documento de 33 envios é legado/histórico. Para o MVP atual, use [`MVP_9_PROMPTS.md`](MVP_9_PROMPTS.md), que substitui esta sequência e inclui o estado atual do Auth sandbox. Não misture os dois roteiros.

**Foco: deixar a Zelo.AI funcional, bem acabada e preparada para um go-live controlado.** Siga a ordem abaixo a partir da etapa atual; não repita envios concluídos.

**Decisão do proprietário em 9 de setembro: lançar diretamente em produção, sem criar staging.** O próximo passo é preparar a compatibilidade do banco existente e uma mudança revisável. O gate de migrations continua ativo até que sua causa esteja resolvida; ele não deve ser apagado para obter PASS.

**O que enviar agora: Envio 6 — Completar o contrato de OAuth e callback, com gpt-5.6-sol / high.** O Envio 5 foi concluído com 34/34 verificações reais de Auth/API/RLS, incluindo expiração natural e limpeza dos dados temporários. [Evidência final](envio-5-production-2026-09-11/README.md). SQL e publicação já concluídos; não repetir esses passos nem o Envio 5. Os provedores e demais módulos continuam no backlog.

Caminho escolhido:
- **Preparar o banco existente:** confirmar o projeto, comparar o schema real com o exigido pela aplicação, definir backup/recuperação e produzir somente a diferença necessária, preservando usuários e dados.
- **Preparar a versão candidata:** resolver P0/P1 críticos da versão e comprovar os fluxos relevantes, build/start, identidade, isolamento, credenciais, efeitos externos e rollback com as ferramentas disponíveis.
- **Aprovar e aplicar a mudança de produção:** revisar operações exatas, versão, projeto, backup, janela, responsáveis e critérios de abortar antes da execução.
- **Verificar e acompanhar o lançamento:** exercitar os fluxos autorizados na versão publicada, observabilidade e recuperação. Pagamentos, mensagens e outros efeitos reais precisam de autorização própria; simulação não prova entrega.

Os 33 envios são o backlog técnico. Preserve a plataforma ampla e seus critérios de segurança; priorize os bloqueadores da versão. As referências antigas a staging em documentos históricos não exigem criar esse ambiente nesta estratégia. Preserve evidências históricas com o ambiente correto e adapte as verificações futuras ao caminho aprovado, sem renomear prova local como produção.

A observação de schema/ledger do banco descrita em PROJECT_STATUS.md é um registro anterior, a revalidar pelo executor com acesso autorizado. O trabalho local de migrations concluído não comprova que o banco remoto já é compatível. A preparação do lançamento não autoriza apagar dados, aplicar o baseline sobre tabelas existentes nem marcar migrations como aplicadas sem reconciliação.

**Regra de execução:** cada implementação deve concluir o resultado funcional da etapa e corrigir as dependências locais necessárias. Arquivos listados são pontos de partida. Falhas de teste pedem diagnóstico e correção na mesma tarefa. Revisões e relatórios conservam seu papel; não autorizam mudanças de produto por si só.

1. Selecione o **modelo** e o **esforço** indicados.
2. Use o projeto Zelo em modo **Local**, na pasta abaixo, e envie **somente o bloco de texto** da etapa. Se a interface oferecer criar um worktree, escolha trabalhar na pasta local existente.
3. Espere a execução terminar. Se a resposta disser **PRONTO PARA O PRÓXIMO ENVIO**, siga para o número seguinte.
4. Traga um bloqueio para esta conversa somente quando exigir uma decisão sua, acesso/infraestrutura indisponível ou houver três ciclos consecutivos sem progresso verificável. Um novo erro local corrigível deve ser tratado na própria tarefa.

**Pasta única para todos os envios:** <WORKSPACE_ROOT>, branch **main**. Execute **uma tarefa por vez** nessa pasta.

Conferência em 8 de setembro de 2026: o Git registra um único worktree e as alterações dos Envios 1 e 2 já estão nele. Há alterações sem commit; isso não significa várias versões separadas. Preserve essas alterações. O diretório antigo de worktree encontrado está vazio e não precisa ser usado.

Os blocos de implementação autorizam o resultado local descrito e as correções de dependências necessárias **quando você os enviar para execução**. Incluem ajustes locais de configuração, testes e código diretamente relacionados ao aceite. Deploy, escritas remotas, efeitos reais, segredos, instalações e alterações irreversíveis mantêm os limites definidos. A inspeção remota de metadados está autorizada somente no escopo explícito do Envio 4 quando ele for enviado. A edição deste documento não executou correções no site.

São **33 envios principais**, mais o reparo **3A**, colocado logo após o Envio 3. A sequência abaixo organiza o backlog técnico; os marcos acima orientam o avanço até produção. As revisões com Astra ficam reservadas às fronteiras críticas. Copie somente o bloco da etapa atual. As constatações da auditoria de 5 de setembro devem ser confirmadas pelo executor antes de editar.

## Envio 1 — Isolar os testes de provedores reais

**Modelo:** gpt-5.6-sol  
**Esforço:** high

Copie e envie:

```text
BASE DE TRABALHO: use exclusivamente <WORKSPACE_ROOT>, branch main, no modo local. Confira a raiz e a branch antes de operar. Não crie worktree, clone, branch ou stash; não troque de branch. Alterações sem commit já existentes devem ser preservadas e, sozinhas, não são bloqueio nem evidência de outras cópias. Se estiver em outra pasta, use a raiz indicada, sem copiar arquivos daquela pasta. Só pare por conflito concreto, edição simultânea no mesmo arquivo ou outro requisito obrigatório desta etapa.

AUTONOMIA PARA CONCLUIR:
O objetivo é entregar o comportamento desta etapa funcionando e verificado. Estão autorizadas correções locais reversíveis em configuração, preparação dos testes e código diretamente necessário ao aceite, mesmo fora da lista inicial de arquivos. Revalide a causa e preserve os limites de segurança; não enfraqueça controles para obter verde. Uma falha local ou dependência preexistente não é, sozinha, motivo para parar ou pedir um novo prompt. Restrições a refatorações/módulos não impedem a correção de uma dependência demonstrada. Limites externos, segredos, histórico de migrations, instalações e ações irreversíveis continuam valendo.

Conclua este resultado local: Impedir saída para provedores reais em todos os processos usados pelos testes.

Projeto: <WORKSPACE_ROOT>
Esta é a primeira correção; não rode suítes potencialmente conectadas antes de comprovar o isolamento.

Ponto de partida a confirmar:
A auditoria encontrou herança de process.env no harness e no Playwright. Alguns adaptadores escolhem o ramo real antes do ramo de teste. Limpar algumas variáveis ou marcar mock não demonstra isolamento.

Inspecione:
- <WORKSPACE_ROOT>/playwright.config.ts
- <WORKSPACE_ROOT>/scripts/harness-check.js
- <WORKSPACE_ROOT>/src/lib/runtime-mode.ts
- <WORKSPACE_ROOT>/src/lib/fiscal-notifier.ts
- <WORKSPACE_ROOT>/src/lib/whatsapp-notifier.ts
- <WORKSPACE_ROOT>/tests/unit/fiscal-subscription.test.ts
- <WORKSPACE_ROOT>/tests/unit/runtime-boundary.test.ts
Os arquivos listados são pontos de partida. Siga e corrija as dependências locais diretamente necessárias ao aceite, explicando a causa e a relação com o fluxo. Não pare só porque o arquivo não estava listado. Preserve contratos e mudanças existentes; evite módulos novos ou refatoração geral. Se precisar de migration, use mudança aditiva; não edite nem renomeie histórico possivelmente aplicado.

O que fazer:
Mapeie servidor, workers e processos filhos. Defina ambiente de teste por allowlist e bloqueio de saída que cubra fetch, HTTP/HTTPS, SDKs e navegador. Use somente configuração sintética nos testes adversariais. Impeça adapters reais no modo de teste antes da seleção por credenciais. O próprio teste de isolamento deve ser lançado em processo já seguro; não execute primeiro uma suíte potencialmente conectada.

Regras específicas:
Configuração ausente em produção continua falhando explicitamente. Nenhuma chave herdada é lida, impressa ou copiada para evidências. Permissões de rede locais devem ser delimitadas por host, porta e processo.

O que verificar:
Regressão para configuração sintética REAL_* e nomes de credenciais herdados; tentativa de saída bloqueada antes da conexão; destino local explicitamente permitido funciona; filhos e workers não escapam; processo de produção não seleciona mock. Não basta interceptar apenas fetch.
Se alterar UI, inspecione desktop 1280x900 e mobile 375x812, incluindo foco, contraste, overflow e estados de erro, loading e vazio.

Só considere esta etapa pronta quando:
Evidência demonstra bloqueio efetivo dos caminhos exercitados e lista os não cobertos. Nenhuma suíte potencialmente conectada é liberada sem essa prova.

Não inclua nesta correção:
Não instalar proxy, firewall, containers ou dependências; não alterar configuração global do computador; não testar conectividade externa.

Risco e rollback:
Bloqueio apenas em uma API de rede deixa caminhos alternativos. Rollback deve manter as suítes inseguras impedidas de executar, sem restaurar acesso implícito a provedores.

Decisões ou ações reservadas ao proprietário:
Infraestrutura ou ferramenta de isolamento ausente exige decisão do proprietário. Não instalar para completar o gate.
Pendências externas podem continuar registradas para depois, desde que não impeçam o aceite local. Não execute essas ações por conta própria.

Limites e ciclo de trabalho:
Trabalhe somente no projeto local. Leia AGENTS.md e a skill aplicável; inspecione git status e preserve alterações existentes. Não faça commit, deploy, instalação, chamada externa, pagamento, mensagem, reserva real ou webhook real. Não leia segredos; de .env.example, somente nomes. Preserve a plataforma ampla, tenant, RLS e estados simulados explícitos. Não crie agentes, tarefas ou automações.
Trabalhe em ciclos de observar a falha, confirmar causa, corrigir e verificar o comportamento. Continue na mesma tarefa enquanto houver progresso verificável, inclusive quando surgir outra causa local que impeça o mesmo aceite. Não encerre só porque um teste falhou ou uma segunda alteração é necessária. Após três ciclos consecutivos sem evidência nova nem avanço, entregue diagnóstico reutilizável e a menor decisão necessária; não repita a auditoria nem escale o modelo automaticamente. Rode os testes pertinentes e amplie a verificação quando houver motivo. Não remova asserções, oculte falhas ou use mocks para declarar integração real. Para Next/React, consulte a documentação instalada. Contrato de provedor sem fonte oficial disponível offline exige uma pendência explícita, não inferência.

Ao terminar, informe o comportamento que passou a funcionar, arquivos alterados, testes/resultados, nível de prova, risco residual e rollback seguro. Não reverta alterações preexistentes. Se o aceite estiver demonstrado, termine com PRONTO PARA O PRÓXIMO ENVIO. Isso não aprova go-live nem substitui a revisão prevista. Use PARE NESTE ENVIO somente para decisão do proprietário, ação externa/destrutiva não autorizada, infraestrutura essencial indisponível, conflito concreto com trabalho alheio ou três ciclos consecutivos sem progresso. Falha local corrigível exige continuar o trabalho, não devolver ao usuário a escolha de cada arquivo. Não avance sozinho para outro envio.
```

## Envio 2 — Impedir cache compartilhado de conteúdo privado

**Modelo:** gpt-5.6-terra  
**Esforço:** medium

Copie e envie:

```text
BASE DE TRABALHO: use exclusivamente <WORKSPACE_ROOT>, branch main, no modo local. Confira a raiz e a branch antes de operar. Não crie worktree, clone, branch ou stash; não troque de branch. Alterações sem commit já existentes devem ser preservadas e, sozinhas, não são bloqueio nem evidência de outras cópias. Se estiver em outra pasta, use a raiz indicada, sem copiar arquivos daquela pasta. Só pare por conflito concreto, edição simultânea no mesmo arquivo ou outro requisito obrigatório desta etapa.

AUTONOMIA PARA CONCLUIR:
O objetivo é entregar o comportamento desta etapa funcionando e verificado. Estão autorizadas correções locais reversíveis em configuração, preparação dos testes e código diretamente necessário ao aceite, mesmo fora da lista inicial de arquivos. Revalide a causa e preserve os limites de segurança; não enfraqueça controles para obter verde. Uma falha local ou dependência preexistente não é, sozinha, motivo para parar ou pedir um novo prompt. Restrições a refatorações/módulos não impedem a correção de uma dependência demonstrada. Limites externos, segredos, histórico de migrations, instalações e ações irreversíveis continuam valendo.

Conclua este resultado local: Aplicar política de cache privado à resposta autenticada de renderização de conteúdo.

Projeto: <WORKSPACE_ROOT>
Antes de implementar, confira o resultado local necessário dos envios 1. Não presuma conclusão apenas pelo texto do plano.

Ponto de partida a confirmar:
A rota content/render autentica e verifica tenant, mas envia Cache-Control public, max-age alto e immutable. A exposição por cache depende do ambiente; o cabeçalho permissivo é a causa local a corrigir.

Inspecione:
- <WORKSPACE_ROOT>/src/app/api/content/render/route.ts
- <WORKSPACE_ROOT>/src/lib/security.ts
- <WORKSPACE_ROOT>/tests/e2e/specs/content.spec.ts
- <WORKSPACE_ROOT>/tests/unit/data-security-remediation.test.ts
Os arquivos listados são pontos de partida. Siga e corrija as dependências locais diretamente necessárias ao aceite, explicando a causa e a relação com o fluxo. Não pare só porque o arquivo não estava listado. Preserve contratos e mudanças existentes; evite módulos novos ou refatoração geral. Se precisar de migration, use mudança aditiva; não edite nem renomeie histórico possivelmente aplicado.

O que fazer:
Remova a permissão de cache compartilhado e defina política explícita de não armazenamento para a resposta privada. Cubra todos os retornos relevantes sem mudar o contrato de imagem.

Regras específicas:
A verificação de sessão e propriedade do post permanece próxima da leitura. Resposta de erro também não pode ser compartilhada entre identidades.

O que verificar:
Neste envio, execute verificação direcionada do handler real, em processo isolado: resposta autorizada de A, tentativa de B e de anônimo sobre a mesma URL, inclusive depois do acesso de A. Verifique cabeçalhos e respostas de erro. Dependências de autenticação/banco podem ser substituídas por fixtures nesta verificação, desde que isso seja explícito e que o comportamento do handler e suas decisões sejam exercitados. Não use apenas comparação de strings do código nem resposta inteiramente fabricada como prova.
A prova E2E com Auth/API locais sem mock pertence ao envio 32. Não a exija como pré-condição para concluir esta correção local. Registre essa prova como pendente e obrigatória; não a marque aprovada, não a remova e não transforme um teste falho em skipped para obter verde.
Se alterar UI, inspecione desktop 1280x900 e mobile 375x812, incluindo foco, contraste, overflow e estados de erro, loading e vazio.

Só considere esta etapa pronta quando:
A política de não armazenamento dos retornos privados está implementada, os testes direcionados do handler passaram e os resultados identificam o nível de prova e as fixtures utilizadas. Registre: correção local verificada; E2E sem mock pendente no envio 32; cache efetivo do hosting pendente de ambiente aprovado.
Se faltar apenas a prova futura do envio 32, isso não bloqueia o próximo envio. Se o teste local direcionado falhar, não puder executar com segurança ou não houver evidência suficiente para este aceite local, pare. Não declare isolamento real, cache do hosting ou go-live comprovados com base nessa verificação.

Não inclua nesta correção:
Não redesenhar CDN, storage ou estratégia pública de mídia; não acessar hosting.

Risco e rollback:
Cabeçalhos locais não provam a configuração efetiva do hosting. Rollback não pode reintroduzir cache público; mantenha endpoint indisponível se necessário.

Decisões ou ações reservadas ao proprietário:
Verificação posterior do cache no hosting exige ambiente e acesso aprovados.
Pendências externas podem continuar registradas para depois, desde que não impeçam o aceite local. Não execute essas ações por conta própria.

Limites e ciclo de trabalho:
Trabalhe somente no projeto local. Leia AGENTS.md e a skill aplicável; inspecione git status e preserve alterações existentes. Não faça commit, deploy, instalação, chamada externa, pagamento, mensagem, reserva real ou webhook real. Não leia segredos; de .env.example, somente nomes. Preserve a plataforma ampla, tenant, RLS e estados simulados explícitos. Não crie agentes, tarefas ou automações.
Trabalhe em ciclos de observar a falha, confirmar causa, corrigir e verificar o comportamento. Continue na mesma tarefa enquanto houver progresso verificável, inclusive quando surgir outra causa local que impeça o mesmo aceite. Não encerre só porque um teste falhou ou uma segunda alteração é necessária. Após três ciclos consecutivos sem evidência nova nem avanço, entregue diagnóstico reutilizável e a menor decisão necessária; não repita a auditoria nem escale o modelo automaticamente. Rode os testes pertinentes e amplie a verificação quando houver motivo. Não remova asserções, oculte falhas ou use mocks para declarar integração real. Para Next/React, consulte a documentação instalada. Contrato de provedor sem fonte oficial disponível offline exige uma pendência explícita, não inferência.

Ao terminar, informe o comportamento que passou a funcionar, arquivos alterados, testes/resultados, nível de prova, risco residual e rollback seguro. Não reverta alterações preexistentes. Se o aceite estiver demonstrado, termine com PRONTO PARA O PRÓXIMO ENVIO. Isso não aprova go-live nem substitui a revisão prevista. Use PARE NESTE ENVIO somente para decisão do proprietário, ação externa/destrutiva não autorizada, infraestrutura essencial indisponível, conflito concreto com trabalho alheio ou três ciclos consecutivos sem progresso. Falha local corrigível exige continuar o trabalho, não devolver ao usuário a escolha de cada arquivo. Não avance sozinho para outro envio.
```

## Envio 3 — Eliminar sucesso fictício na renderização

**Modelo:** gpt-5.6-terra  
**Esforço:** medium

Copie e envie:

```text
BASE DE TRABALHO: use exclusivamente <WORKSPACE_ROOT>, branch main, no modo local. Confira a raiz e a branch antes de operar. Não crie worktree, clone, branch ou stash; não troque de branch. Alterações sem commit já existentes devem ser preservadas e, sozinhas, não são bloqueio nem evidência de outras cópias. Se estiver em outra pasta, use a raiz indicada, sem copiar arquivos daquela pasta. Só pare por conflito concreto, edição simultânea no mesmo arquivo ou outro requisito obrigatório desta etapa.

AUTONOMIA PARA CONCLUIR:
O objetivo é entregar o comportamento desta etapa funcionando e verificado. Estão autorizadas correções locais reversíveis em configuração, preparação dos testes e código diretamente necessário ao aceite, mesmo fora da lista inicial de arquivos. Revalide a causa e preserve os limites de segurança; não enfraqueça controles para obter verde. Uma falha local ou dependência preexistente não é, sozinha, motivo para parar ou pedir um novo prompt. Restrições a refatorações/módulos não impedem a correção de uma dependência demonstrada. Limites externos, segredos, histórico de migrations, instalações e ações irreversíveis continuam valendo.

Conclua este resultado local: Fazer falha do renderer produzir resultado de falha em vez de uma imagem mínima apresentada como sucesso.

Projeto: <WORKSPACE_ROOT>
Antes de implementar, confira o resultado local necessário dos envios 1. Não presuma conclusão apenas pelo texto do plano.

Ponto de partida a confirmar:
O renderer possui fallback de PNG mínimo e heurística de placeholder. A presença de bytes não comprova que o conteúdo solicitado foi renderizado.

Inspecione:
- <WORKSPACE_ROOT>/src/lib/renderer.ts
- <WORKSPACE_ROOT>/src/lib/runtime-mode.ts
- <WORKSPACE_ROOT>/src/app/api/content/generate/route.ts
- <WORKSPACE_ROOT>/src/app/api/content/render/route.ts
- <WORKSPACE_ROOT>/tests/e2e/specs/content.spec.ts
Os arquivos listados são pontos de partida. Siga e corrija as dependências locais diretamente necessárias ao aceite, explicando a causa e a relação com o fluxo. Não pare só porque o arquivo não estava listado. Preserve contratos e mudanças existentes; evite módulos novos ou refatoração geral. Se precisar de migration, use mudança aditiva; não edite nem renomeie histórico possivelmente aplicado.

O que fazer:
Modele sucesso, simulação e falha de forma explícita. Remova fallback silencioso em runtime real e propague resultado até os chamadores. Preserve simulação local identificada. Não misture aqui sanitização de HTML, tratada no envio 23.

Regras específicas:
Simulação só existe em ambiente explicitamente permitido e permanece tipada. Falha não aprova, publica ou conclui um post.

O que verificar:
Falha de lançamento do navegador, timeout e erro de página não retornam sucesso; placeholder em runtime real não ativa mock; simulação explícita não promove estado de negócio; caminho de renderização válido funciona.
Se alterar UI, inspecione desktop 1280x900 e mobile 375x812, incluindo foco, contraste, overflow e estados de erro, loading e vazio.

Só considere esta etapa pronta quando:
Todo chamador distingue falha de imagem válida e de simulação; nenhuma falha é convertida em sucesso persistido.

Não inclua nesta correção:
Não redesenhar templates, instalar navegador ou alterar publicação de conteúdo.

Risco e rollback:
Novas falhas explícitas podem revelar indisponibilidade antes mascarada. Rollback conserva a indisponibilidade honesta, sem reinstalar sucesso fictício.

Decisões ou ações reservadas ao proprietário:
Instalação ou ajuste da infraestrutura de navegador e validação no hosting dependem do proprietário.
Pendências externas podem continuar registradas para depois, desde que não impeçam o aceite local. Não execute essas ações por conta própria.

Limites e ciclo de trabalho:
Trabalhe somente no projeto local. Leia AGENTS.md e a skill aplicável; inspecione git status e preserve alterações existentes. Não faça commit, deploy, instalação, chamada externa, pagamento, mensagem, reserva real ou webhook real. Não leia segredos; de .env.example, somente nomes. Preserve a plataforma ampla, tenant, RLS e estados simulados explícitos. Não crie agentes, tarefas ou automações.
Trabalhe em ciclos de observar a falha, confirmar causa, corrigir e verificar o comportamento. Continue na mesma tarefa enquanto houver progresso verificável, inclusive quando surgir outra causa local que impeça o mesmo aceite. Não encerre só porque um teste falhou ou uma segunda alteração é necessária. Após três ciclos consecutivos sem evidência nova nem avanço, entregue diagnóstico reutilizável e a menor decisão necessária; não repita a auditoria nem escale o modelo automaticamente. Rode os testes pertinentes e amplie a verificação quando houver motivo. Não remova asserções, oculte falhas ou use mocks para declarar integração real. Para Next/React, consulte a documentação instalada. Contrato de provedor sem fonte oficial disponível offline exige uma pendência explícita, não inferência.

Ao terminar, informe o comportamento que passou a funcionar, arquivos alterados, testes/resultados, nível de prova, risco residual e rollback seguro. Não reverta alterações preexistentes. Se o aceite estiver demonstrado, termine com PRONTO PARA O PRÓXIMO ENVIO. Isso não aprova go-live nem substitui a revisão prevista. Use PARE NESTE ENVIO somente para decisão do proprietário, ação externa/destrutiva não autorizada, infraestrutura essencial indisponível, conflito concreto com trabalho alheio ou três ciclos consecutivos sem progresso. Falha local corrigível exige continuar o trabalho, não devolver ao usuário a escolha de cada arquivo. Não avance sozinho para outro envio.
```

## Envio 3A — Corrigir os contextos HTTP do Playwright

**Modelo:** gpt-5.6-terra  
**Esforço:** medium

Continue na mesma tarefa com Terra/medium. Conclua os quatro contratos HTTP e corrija as dependências locais que impedirem esse resultado, preservando o isolamento. Este bloco substitui os limites artificiais dos reparos anteriores; não é necessário obter outro prompt a cada erro local.

Copie e envie:

```text
Retome o Envio 3A nesta mesma tarefa. Use gpt-5.6-terra, esforço medium.

Objetivo:
Corrigir a configuração compartilhada do Playwright que encaminha APIRequestContext ao proxy do navegador e pode fazer o contexto anônimo herdar a identidade do owner. Concluir os quatro contratos HTTP pendentes, preservando os controles de segurança.

BASE DE TRABALHO:
<WORKSPACE_ROOT>, branch main, modo local. Confira raiz, branch e git status. Preserve as alterações existentes. Não crie worktree, clone, branch, stash, tarefa, agente ou automação; não troque de branch.

Autorização deste envio:
Você pode corrigir configuração do Playwright, contextos, testes, helpers e código local diretamente necessário para cumprir os quatro contratos HTTP com segurança. As listas abaixo orientam o diagnóstico; não são uma lista fechada de arquivos autorizados. Se a causa demonstrada envolver outra dependência local, corrija-a e teste os efeitos. Preserve os controles do guard; defeito no guard deve ser corrigido com negativos representativos, nunca contornado por permissões indiscriminadas. Não pare por proibição de arquivos dos prompts antigos ou porque a tarefa foi marcada bloqueada. Esta autorização substitui esses limites. Ações externas continuam fora do escopo.

Estado anterior a preservar:
- Marcadores NEXT_PRIVATE_WORKER, __NEXT_DEV_SERVER e TURBOPACK foram corrigidos com valores permitidos em filhos guardados.
- webServer.url já usa http://127.0.0.1:3015/api/healthz; mantenha essa sonda, use.baseURL, porta 3015, distDir exclusivo, comando Next, ambiente sintético e reuseExistingServer:false.
- O último retorno relatou TypeScript aprovado, 10/10 negativos e quatro testes de conteúdo selecionados, mas 4/4 falharam antes das rotas: apiRequestContext.get: ZELO_TEST_NETWORK_BLOCKED: tcp 127.0.0.1:9.
- A falha IPC/CSS do Turbopack é uma pendência separada de interface. Não a declare corrigida por estes testes HTTP; ela continua no Envio 32 e bloqueia qualquer verificação visual anterior que dependa dela.

Evidência atual para não redescobrir a causa:
1. <WORKSPACE_ROOT>/playwright.config.ts configura use.proxy com server http://127.0.0.1:9 e bypass 127.0.0.1:3015.
2. <WORKSPACE_ROOT>/node_modules/playwright-core/lib/coreBundle.js:8147-8157 compara o bypass do cliente HTTP com url.hostname, sem porta. Portanto a entrada host:porta não corresponde e o cliente segue ao proxy.
3. <WORKSPACE_ROOT>/node_modules/playwright/lib/index.js:129-139 injeta _combinedContextOptions tanto no contexto do navegador quanto em novos APIRequestContext. Isso explica por que use.proxy alcança também request e playwrightRequest.newContext.
4. Nesse mesmo arquivo, linhas 203-208, launchOptions alimenta as opções de lançamento do navegador. A opção proxy está documentada na interface LaunchOptions em node_modules/playwright-core/types/types.d.ts:23347-23360.
5. <WORKSPACE_ROOT>/tests/e2e/specs/content.spec.ts:160 cria anonymous apenas com baseURL; o hook acima também pode injetar extraHTTPHeaders do owner. O contexto tenant B já declara seu próprio header.
6. O caminho HTTP direto para IP literal usa net.createConnection em coreBundle.js:8067-8070, interceptado pelo guard atual. Ainda é obrigatório provar esse comportamento e os negativos com o APIRequestContext real.

Inspecione:
- <WORKSPACE_ROOT>/AGENTS.md e as skills E2E/segurança aplicáveis.
- <WORKSPACE_ROOT>/playwright.config.ts
- <WORKSPACE_ROOT>/scripts/run-isolated-tests.cjs
- <WORKSPACE_ROOT>/scripts/test-environment.cjs
- <WORKSPACE_ROOT>/scripts/test-network-guard.cjs
- <WORKSPACE_ROOT>/tests/unit/runtime-boundary.test.ts
- <WORKSPACE_ROOT>/tests/e2e/specs/content.spec.ts
- Os arquivos instalados do Playwright citados, somente para leitura.

Arquivos provavelmente alterados:
Comece por playwright.config.ts, tests/unit/runtime-boundary.test.ts e pela criação dos contextos em tests/e2e/specs/content.spec.ts. Inclua helpers ou código diretamente relacionado se a execução demonstrar necessidade. Não enfraqueça asserções nem contratos. Todos ficam sob <WORKSPACE_ROOT>.

Implementação esperada:
1. Remova o proxy das opções compartilhadas use.proxy/contextOptions.proxy e configure o mesmo proxy em use.launchOptions.proxy, preservando os args existentes. O navegador continua com server http://127.0.0.1:9 e bypass exato 127.0.0.1:3015. Não troque o bypass compartilhado simplesmente por 127.0.0.1: isso abriria outras portas locais no navegador.
2. request e os APIRequestContext independentes devem usar HTTP direto sob o guard do Node. Não use proxy:null, casts ou APIs não suportadas para esconder erro de tipo; verifique o contrato instalado. Não reintroduza proxy via outro nível de configuração.
3. Torne o contexto anônimo explicitamente sem extraHTTPHeaders herdados (objeto vazio) e sem cookies/storageState autenticados. Preserve a identidade explícita do tenant B e o owner da fixture. Não altere os resultados esperados 200/404/401 nem substitua autenticação real de produto.
4. Acrescente regressões comportamentais da configuração efetiva. Um teste que passa proxy explicitamente em browser.newContext não prova que a configuração padrão do navegador continua protegida; exercite também o padrão.
5. Se transporte, guard, renderer ou endpoint apresentarem outra falha local que impeça o mesmo aceite, diagnostique e corrija a causa mantendo os contratos e negativos. Não edite node_modules. Uma decisão de compilador ou IPC exige justificar a necessidade e provar que preserva o isolamento; não libere portas indiscriminadamente. Não altere código de negócio apenas para contornar um problema de teste.

Testes obrigatórios de transporte e identidade:
- Com servidor HTTP sintético pertencente ao teste e porta explicitamente permitida, o request padrão e APIRequestContext independente chegam ao servidor local. Pode usar 3015 dentro da execução unitária sem webServer se estiver livre; confirme ownership, não mate processo alheio. O fixture local deve ser fechado ao terminar.
- O servidor sintético observa somente a identidade sintética esperada: owner, tenant B e nenhum header de identidade/cookie no anônimo. Não imprima segredos ou cookies reais.
- Um segundo listener local de teste em porta não permitida permanece inacessível pelo cliente HTTP; conte acessos/conexões para distinguir bloqueio do guard de um mero ECONNREFUSED.
- Um redirect do listener permitido para esse destino não permitido também é bloqueado antes de atingi-lo.
- O navegador com a configuração padrão mantém o proxy e o bypass exato: alcança a porta permitida e não alcança o segundo listener. Use HTML sintético para essa regressão; não precisa compilar a interface/Turbopack.
- Mantenha os negativos existentes de rede externa, filhos/workers e credenciais sintéticas adversariais. Destinos e fixtures são sintéticos; nenhuma chamada real pode escapar.
- Preserve cleanup de contextos, listeners e processos em finally. Não substitua bloqueios por route.abort ou mocks nos testes que devem provar o transporte real.

Ordem de execução:
1. Confirme a causa no código instalado e faça as alterações locais descritas.
2. node ./node_modules/typescript/bin/tsc --noEmit --incremental false -p tsconfig.next-test.json
3. node scripts/run-isolated-tests.cjs tests/unit/runtime-boundary.test.ts --zelo-no-web-server --retries=0 --reporter=list
4. node scripts/run-isolated-tests.cjs tests/e2e/specs/content.spec.ts --grep "Test 6[.](3([.]1)?|4|5):" --list
5. node scripts/run-isolated-tests.cjs tests/e2e/specs/content.spec.ts --grep "Test 6[.](3([.]1)?|4|5):" --retries=0 --workers=1 --reporter=list
Use só executáveis instalados. Execute sequencialmente; a seleção de conteúdo deve continuar com exatamente quatro testes. Não considere a contagem antiga de 10 um teto: as regressões novas também devem rodar.

Contratos de conteúdo, sem alteração de asserções:
6.3: tipo image/png, simulação identificada e private/no-store.
6.3.1: owner 200, tenant B 404 e anônimo 401, sem compartilhar imagem pela mesma URL e com private/no-store.
6.4: simulação não persistida como renderização real.
6.5: parâmetros ausentes, post inexistente e índice inválido rejeitados.
Não substitua chamadas HTTP por invocação direta de handler. Se houver falha funcional após corrigir transporte e contextos, preserve a asserção, corrija a causa local e verifique novamente. Relate um bloqueio somente quando ele não puder ser resolvido dentro das autorizações e ferramentas disponíveis.

Loop com limite de custo:
Observe -> confirme a causa -> corrija -> verifique o comportamento. Continue enquanto houver progresso concreto até cumprir o aceite; um novo erro local na cadeia não exige novo prompt. Não repita execução sem evidência nova. Só interrompa por decisão do proprietário, ação não autorizada, conflito real ou três ciclos consecutivos sem progresso. Nesse caso entregue diagnóstico reutilizável, sem reauditar tudo. Não troque modelo automaticamente. Amplie testes quando a alteração exigir; após o aceite, encerre.

Critério de aceite:
TypeScript, regressões novas e negativos existentes passam; exatamente os quatro cenários de conteúdo executam e passam sem skips/retries. O proxy continua protegendo o navegador; as APIs locais chegam à rota sob o guard; contexto anônimo não herda identidade. Não basta remover a mensagem tcp :9: comprove também os bloqueios.
Classifique como integração-local/HTTP de APIs com fixtures, executada na suíte E2E. Não é prova de interface, renderização real, Auth/RLS sem mock ou produção. Mantenha explícita a pendência IPC/CSS do Envio 32 e não promova go-live.

Invariantes e fora de escopo:
Preserve plataforma ampla, tenant, RLS, contratos e estados simulados. Não leia segredos; em .env.example, somente nomes. Não instale, faça commit, deploy, acesso remoto, pagamento, mensagem, reserva ou webhook real. Não libere porta 9, localhost inteiro ou portas efêmeras indiscriminadamente; não desative guard/DNS/proxy do navegador. Não abra uma remediação geral de Turbopack, fontes ou módulos independentes; corrija dependências comprovadamente necessárias ao aceite e registre as demais pendências sem confundi-las com sucesso.

Risco e rollback:
Mover o proxy incorretamente pode expor o navegador; retirar identidade herdada incorretamente pode invalidar o teste. Os negativos obrigatórios protegem esses limites. Reverta somente o diff desta continuação se necessário, preservando a sonda /api/healthz e os marcadores internos já corrigidos. Encerre apenas os processos desta execução.

Gates do proprietário:
Nenhum gate externo é necessário para o reparo local autorizado. Instalação, credencial real, serviço remoto ou ação irreversível dependem de autorização específica e não devem ser executados aqui.

Entrega:
Registre o comportamento funcionando, arquivos alterados, comandos, contagens passed/failed/skipped/retries, fixtures, causa demonstrada e risco residual. Atualize somente os registros afetados. Com todo aceite cumprido, termine com PRONTO PARA O PRÓXIMO ENVIO. Se ainda houver falha local corrigível, continue. Use PARE NESTE ENVIO somente para os bloqueios definidos no ciclo de trabalho, com o primeiro erro exato e diagnóstico reutilizável. Não avance sozinho ao Envio 4.
```

## Envio 4 — Preparar produção no banco existente, sem staging

**Modelo:** gpt-5.6-sol  
**Esforço:** high

Continue na mesma tarefa que concluiu o teste local de migrations. Envie somente o bloco abaixo. Esta continuação prepara a mudança para aprovação; não aplica SQL nem publica o site.

Copie e envie:

```text
Prepare o lançamento da Zelo.AI diretamente no projeto Supabase existente, sem criar staging.

Modelo: gpt-5.6-sol. Esforço: high.
BASE: <WORKSPACE_ROOT>, branch main. Confirme raiz/branch/git status. Preserve todas as alterações existentes. Não crie worktree, clone, branch ou stash; não troque de branch, não faça commit e não delegue.

Objetivo:
Entregar uma proposta executável e revisável para compatibilizar o banco existente com a versão da aplicação, preservando usuários e dados. Mantenha migrations:supabase-gate bloqueado enquanto as condições reais não estiverem resolvidas.

Contexto:
- O proprietário decidiu dispensar staging e preparar lançamento direto em produção.
- A tarefa anterior concluiu a prova local/CLI do baseline candidato. Não refaça o trabalho concluído sem uma divergência nova.
- O gate verifica integridade do manifesto, histórico confirmado, nomes numéricos e versões únicas. Atualmente o legado tem nomes incompatíveis e versões duplicadas; simplesmente trocar unknown ou retirar o exit code não resolve isso.
- PROJECT_STATUS.md e ADR 0004 registram um projeto Zelo já com tabelas e usuários, apesar de ledger vazio. Revalide o estado atual; não trate ledger vazio como banco vazio nem aplique o baseline inteiro por conveniência.

Autorização explícita ao receber este prompt:
Pode inspecionar remotamente SOMENTE metadados do projeto Supabase existente destinado ao lançamento, por acesso autenticado já disponível. Confirme nome e id/ref antes de consultar. Essa autorização substitui a proibição anterior de leitura remota apenas nesse escopo.
Pode ler catálogo de schema, colunas, índices, constraints, triggers, policies RLS, grants, assinaturas/configuração de funções, ledger de migrations e informações sobre backup/recuperação. Use hashes quando possível para comparar definições sem expor conteúdo sensível.
Não leia linhas de tabelas de negócio/Auth, dados pessoais, logs com payloads, valores de credenciais ou segredos. Não abra telas de chaves nem arquivos .env; em .env.example, somente nomes.
Não execute link/reset/push/repair, DDL, alteração de ledger, backup/exportação de dados reais, deploy, compra, instalação, mensagem, pagamento, reserva ou webhook. O único acesso externo autorizado nesta etapa é a leitura de metadados descrita. Se o acesso ou a identidade do projeto estiverem indisponíveis/ambíguos, peça somente a informação ou o acesso necessário, sem solicitar segredos por chat.

Inspecione primeiro:
- <WORKSPACE_ROOT>/AGENTS.md e skill zelo-domain.
- <WORKSPACE_ROOT>/PROJECT_STATUS.md
- <WORKSPACE_ROOT>/docs/adr/0004-migrations-e-banco-descartavel.md
- <WORKSPACE_ROOT>/scripts/migration-inventory.mjs
- <WORKSPACE_ROOT>/supabase/migration-history-manifest.json
- <WORKSPACE_ROOT>/supabase/migrations/
- <WORKSPACE_ROOT>/tests/database/supabase-cli-migrations.mjs
- <WORKSPACE_ROOT>/tests/database/disposable-postgres.mjs
- Somente os consumidores em src/ necessários para confirmar divergências de contrato.

Implementação/preparação esperada:
1. Identifique o projeto de destino sem expor segredos. Registre data e procedência dos metadados observados.
2. Compare o catálogo real ao contrato exigido pela aplicação: o que já existe, está ausente ou diverge. Diferencie problema de schema, problema de histórico e problema de código. Não invente migrations para objetos que já estão corretos.
3. Prepare uma reconciliação apropriada ao banco existente. Preserve o legado e os hashes; não renomeie/apague migrations possivelmente aplicadas. Qualquer futura marcação de histórico precisa de correspondência comprovada.
4. Produza SQL candidato contendo apenas as alterações necessárias, em área local de revisão que não seja consumida automaticamente por push. Não promova o baseline descartável nem o marque como aplicado. Se nenhuma alteração de schema for necessária, demonstre a equivalência e prepare somente a reconciliação de histórico cabível.
5. Defina backup/recuperação verificável antes de qualquer aplicação real. Se não houver backup confirmado, registre essa condição e prepare o procedimento; não crie/exporte dados reais nesta etapa.
6. Teste o candidato em PostgreSQL descartável local com uma reprodução somente da estrutura observada e dados exclusivamente sintéticos. Preserve o ambiente de testes offline. Avalie preservação de dados, ordem, constraints, RLS/grants e reexecução conforme a estratégia escolhida.
7. Prepare os comandos exatos de aplicação futura, projeto/workdir/arquivos, verificações antes/depois, risco, rollback ou recuperação e critérios de abortar. Não execute esses comandos remotamente.
8. Ajuste a proposta de governança para produção direta, sem exigir staging. Não remova o gate: descreva quais condições comprováveis permitirão sua passagem depois da transição.

Arquivos provavelmente alterados/criados:
Um pacote local revisável em <WORKSPACE_ROOT>/docs/handoffs/ZELO_PRODUCTION_DB_PLAN.md e, se necessário, SQL candidato em diretório de revisão explicitamente excluído do pipeline ativo. Atualize somente os registros/ADR pertinentes com fatos novos e com a decisão do proprietário de não usar staging. Helpers/testes locais podem ser adaptados para verificar a proposta. Não altere o histórico ativo nem falseie o manifesto.

Invariantes:
Preservar plataforma ampla, dados, usuários, tenant/RLS, least privilege, privacidade, contratos de pagamento e idempotência. Não usar reset, DROP, CASCADE ou marcação cega de migrations para limpar divergências. Operação potencialmente destrutiva necessária deve aparecer como decisão explícita na proposta, nunca ser executada por este envio.

Testes obrigatórios:
Integridade do legado/manifesto; aplicação candidata sobre a estrutura atual reproduzida localmente; conservação de registros sintéticos; A acessa A e não B; anônimo e papel insuficiente negados; grants e service role conforme contrato; reaplicação ou segunda execução sem efeito indevido; verificação de recuperação em ambiente descartável para a estratégia proposta. Rode apenas os testes afetados. Não apresente esses testes como produção verificada.

Aceite:
Projeto identificado, comparação auditável, diferenças necessárias delimitadas, candidato testado localmente e pacote de aplicação/recuperação pronto para revisão. Se o banco já estiver compatível, isso deve ser demonstrado. O gate pode continuar bloqueado nesta fase: o objetivo é preparar a transição, não fabricar PASS.

Fora de escopo:
Criar staging, refatorar a plataforma inteira, acessar dados reais, modificar produção, aplicar SQL remoto, alterar ledger, publicar site, ativar integrações ou dispensar outros bloqueadores críticos do lançamento.

Risco/rollback:
O principal risco é aplicar estrutura ou histórico incorretos em um banco existente. Todos os candidatos permanecem fora do pipeline ativo. Reverta somente os arquivos de preparação desta tarefa se necessário, preservando o trabalho anterior. Nunca afirme que rollback recupera dados sem prova adequada.

Loop e custo:
Continue diagnosticando, preparando e verificando dependências locais enquanto houver progresso. Não volte ao inventário completo nem repita testes sem motivo. Após três ciclos sem progresso, entregue o diagnóstico e a menor informação faltante. Não troque modelo automaticamente.

Gate final do proprietário:
Antes de qualquer escrita remota/deploy, apresente o pacote concreto: projeto, alterações, arquivos e hashes, evidência dos testes, backup/recuperação, janela, impacto e comandos exatos. Peça aprovação específica para esse conjunto somente quando estiver revisável. A aprovação de leitura deste envio não autoriza aplicar a proposta.

Entrega:
Resuma: mudanças realmente necessárias no banco, o que já está compatível, prova alcançada e decisão necessária para aplicar. Linke o pacote local. Termine com PLANO DE PRODUÇÃO PRONTO PARA REVISÃO se o aceite estiver cumprido, ou BLOQUEADO POR <informação/acesso necessário> se não estiver. Não declare go-live concluído nem aplique mudanças por conta própria.
```

## Envio 5 — Estabelecer sessão por requisição nas APIs

**Concluído em 12/09/2026.** Aceite local anterior complementado por 34/34 verificações reais de Auth/API/RLS e cleanup completo. [Resultado](envio-5-production-2026-09-11/README.md). Bloco preservado como histórico; o próximo envio é o 6.

**Modelo:** gpt-5.6-sol  
**Esforço:** high

Copie e envie:

```text
BASE DE TRABALHO: use exclusivamente <WORKSPACE_ROOT>, branch main, no modo local. Confira a raiz e a branch antes de operar. Não crie worktree, clone, branch ou stash; não troque de branch. Alterações sem commit já existentes devem ser preservadas e, sozinhas, não são bloqueio nem evidência de outras cópias. Se estiver em outra pasta, use a raiz indicada, sem copiar arquivos daquela pasta. Só pare por conflito concreto, edição simultânea no mesmo arquivo ou outro requisito obrigatório desta etapa.

AUTONOMIA PARA CONCLUIR:
O objetivo é entregar o comportamento desta etapa funcionando e verificado. Estão autorizadas correções locais reversíveis em configuração, preparação dos testes e código diretamente necessário ao aceite, mesmo fora da lista inicial de arquivos. Revalide a causa e preserve os limites de segurança; não enfraqueça controles para obter verde. Uma falha local ou dependência preexistente não é, sozinha, motivo para parar ou pedir um novo prompt. Restrições a refatorações/módulos não impedem a correção de uma dependência demonstrada. Limites externos, segredos, histórico de migrations, instalações e ações irreversíveis continuam valendo.

Conclua este resultado local: Usar identidade autenticada por requisição nas APIs e separar clientes Supabase de browser, sessão de servidor e administração.

Projeto: <WORKSPACE_ROOT>
Antes de implementar, confira o resultado local necessário dos envios 1, 4. Não presuma conclusão apenas pelo texto do plano.

Ponto de partida a confirmar:
validateApiSession verifica um Bearer por getUser(token), mas a consulta de perfil usa o singleton público. Essa verificação não estabelece por si só a sessão usada nas consultas REST. Há chamadas da UI sem transporte explícito da sessão esperada.

Inspecione:
- <WORKSPACE_ROOT>/src/lib/security.ts
- <WORKSPACE_ROOT>/src/lib/supabase.ts
- <WORKSPACE_ROOT>/src/lib/auth.ts
- <WORKSPACE_ROOT>/src/proxy.ts
- <WORKSPACE_ROOT>/src/app/dashboard/posts/page.tsx
- <WORKSPACE_ROOT>/src/app/dashboard/settings/page.tsx
- <WORKSPACE_ROOT>/tests/e2e/specs/remediation-auth.spec.ts
Os arquivos listados são pontos de partida. Siga e corrija as dependências locais diretamente necessárias ao aceite, explicando a causa e a relação com o fluxo. Não pare só porque o arquivo não estava listado. Preserve contratos e mudanças existentes; evite módulos novos ou refatoração geral. Se precisar de migration, use mudança aditiva; não edite nem renomeie histórico possivelmente aplicado.

O que fazer:
Escolha transporte coerente com o contrato existente e a documentação instalada. Crie cliente de servidor por requisição com credencial propagada à consulta RLS. Isole administração em módulo exclusivamente servidor. Ajuste os consumidores afetados de forma consistente; não enfraqueça RLS para fazer o perfil aparecer.

Regras específicas:
Tenant deriva do perfil autenticado. Service role não substitui autorização e nunca entra no browser. Nenhuma sessão mutável é compartilhada entre requisições.

O que verificar:
Sessão válida, expirada, ausente e inválida; A/B e papel insuficiente; concorrência de sessões A/B; perfil ausente; chamada direta fora da UI; importação de cliente administrativo no browser impedida. Confirme fluxo sem mock no envio 32.
Se alterar UI, inspecione desktop 1280x900 e mobile 375x812, incluindo foco, contraste, overflow e estados de erro, loading e vazio.

Só considere esta etapa pronta quando:
APIs recebem identidade correta, consultas do perfil usam essa identidade e não há vazamento entre sessões. Testes somente com x-zelo-test-user-id não encerram a prova real local.

Não inclua nesta correção:
Não reimplementar OAuth nesta tarefa nem migrar provedor de autenticação.

Risco e rollback:
Mudança de transporte pode invalidar sessão existente e consumidores. Rollback não permite fallback anônimo ou acesso administrativo implícito.

Decisões ou ações reservadas ao proprietário:
Mudança material no contrato de sessão e validação em ambiente externo exigem decisão explícita.
Pendências externas podem continuar registradas para depois, desde que não impeçam o aceite local. Não execute essas ações por conta própria.

Limites e ciclo de trabalho:
Trabalhe somente no projeto local. Leia AGENTS.md e a skill aplicável; inspecione git status e preserve alterações existentes. Não faça commit, deploy, instalação, chamada externa, pagamento, mensagem, reserva real ou webhook real. Não leia segredos; de .env.example, somente nomes. Preserve a plataforma ampla, tenant, RLS e estados simulados explícitos. Não crie agentes, tarefas ou automações.
Trabalhe em ciclos de observar a falha, confirmar causa, corrigir e verificar o comportamento. Continue na mesma tarefa enquanto houver progresso verificável, inclusive quando surgir outra causa local que impeça o mesmo aceite. Não encerre só porque um teste falhou ou uma segunda alteração é necessária. Após três ciclos consecutivos sem evidência nova nem avanço, entregue diagnóstico reutilizável e a menor decisão necessária; não repita a auditoria nem escale o modelo automaticamente. Rode os testes pertinentes e amplie a verificação quando houver motivo. Não remova asserções, oculte falhas ou use mocks para declarar integração real. Para Next/React, consulte a documentação instalada. Contrato de provedor sem fonte oficial disponível offline exige uma pendência explícita, não inferência.

Ao terminar, informe o comportamento que passou a funcionar, arquivos alterados, testes/resultados, nível de prova, risco residual e rollback seguro. Não reverta alterações preexistentes. Se o aceite estiver demonstrado, termine com PRONTO PARA O PRÓXIMO ENVIO. Isso não aprova go-live nem substitui a revisão prevista. Use PARE NESTE ENVIO somente para decisão do proprietário, ação externa/destrutiva não autorizada, infraestrutura essencial indisponível, conflito concreto com trabalho alheio ou três ciclos consecutivos sem progresso. Falha local corrigível exige continuar o trabalho, não devolver ao usuário a escolha de cada arquivo. Não avance sozinho para outro envio.
```

## Envio 6 — Completar o contrato de OAuth e callback

**Modelo:** gpt-5.6-sol  
**Esforço:** high

Copie e envie:

```text
BASE DE TRABALHO: use exclusivamente <WORKSPACE_ROOT>, branch main, no modo local. Confira a raiz e a branch antes de operar. Não crie worktree, clone, branch ou stash; não troque de branch. Alterações sem commit já existentes devem ser preservadas e, sozinhas, não são bloqueio nem evidência de outras cópias. Se estiver em outra pasta, use a raiz indicada, sem copiar arquivos daquela pasta. Só pare por conflito concreto, edição simultânea no mesmo arquivo ou outro requisito obrigatório desta etapa.

AUTONOMIA PARA CONCLUIR:
O objetivo é entregar o comportamento desta etapa funcionando e verificado. Estão autorizadas correções locais reversíveis em configuração, preparação dos testes e código diretamente necessário ao aceite, mesmo fora da lista inicial de arquivos. Revalide a causa e preserve os limites de segurança; não enfraqueça controles para obter verde. Uma falha local ou dependência preexistente não é, sozinha, motivo para parar ou pedir um novo prompt. Restrições a refatorações/módulos não impedem a correção de uma dependência demonstrada. Limites externos, segredos, histórico de migrations, instalações e ações irreversíveis continuam valendo.

Conclua este resultado local: Garantir que o fluxo de OAuth escolhido produza sessão persistida e protegida contra replay.

Projeto: <WORKSPACE_ROOT>
Antes de implementar, confira o resultado local necessário dos envios 5. Não presuma conclusão apenas pelo texto do plano.

Ponto de partida a confirmar:
O login chama signInWithOAuth e o callback espera code e executa exchangeCodeForSession no singleton. É necessário demonstrar compatibilidade entre fluxo, armazenamento de verifier e propagação da sessão.

Inspecione:
- <WORKSPACE_ROOT>/src/app/login/page.tsx
- <WORKSPACE_ROOT>/src/app/auth/callback/route.ts
- <WORKSPACE_ROOT>/src/lib/auth.ts
- <WORKSPACE_ROOT>/src/lib/supabase.ts
- <WORKSPACE_ROOT>/tests/e2e/specs/auth.spec.ts
- <WORKSPACE_ROOT>/tests/e2e/specs/remediation-auth.spec.ts
Os arquivos listados são pontos de partida. Siga e corrija as dependências locais diretamente necessárias ao aceite, explicando a causa e a relação com o fluxo. Não pare só porque o arquivo não estava listado. Preserve contratos e mudanças existentes; evite módulos novos ou refatoração geral. Se precisar de migration, use mudança aditiva; não edite nem renomeie histórico possivelmente aplicado.

O que fazer:
Alinhe início, callback e armazenamento da sessão ao transporte definido no envio 5. Trate erros e redirects por allowlist. Valide a documentação instalada; se o contrato externo necessário não estiver disponível offline, registre a consulta oficial como gate.

Regras específicas:
State, verifier e redirect devem estar vinculados ao fluxo e ao usuário correto. Não criar conta, tenant ou aceites legais fictícios para contornar erro.

O que verificar:
Código ausente, inválido e reutilizado; verifier/state incorreto quando aplicável; redirect não permitido; login válido seguido de API autenticada; logout e expiração. Provedor externo deve ser substituído por contrato local explícito, sem atribuir a isso prova do provedor real.
Se alterar UI, inspecione desktop 1280x900 e mobile 375x812, incluindo foco, contraste, overflow e estados de erro, loading e vazio.

Só considere esta etapa pronta quando:
O fluxo local escolhido estabelece a sessão consumida pelas APIs e todos os negativos passam. Validação com provedor real permanece separada.

Não inclua nesta correção:
Não habilitar novos provedores nem acessar painel de autenticação remoto.

Risco e rollback:
Configuração de callback e cookies varia por ambiente. Rollback conserva falha explícita e não ignora verifier ou validação de redirect.

Decisões ou ações reservadas ao proprietário:
Configurar URLs de callback, consentimento e provedor em ambiente aprovado.
Pendências externas podem continuar registradas para depois, desde que não impeçam o aceite local. Não execute essas ações por conta própria.

Limites e ciclo de trabalho:
Trabalhe somente no projeto local. Leia AGENTS.md e a skill aplicável; inspecione git status e preserve alterações existentes. Não faça commit, deploy, instalação, chamada externa, pagamento, mensagem, reserva real ou webhook real. Não leia segredos; de .env.example, somente nomes. Preserve a plataforma ampla, tenant, RLS e estados simulados explícitos. Não crie agentes, tarefas ou automações.
Trabalhe em ciclos de observar a falha, confirmar causa, corrigir e verificar o comportamento. Continue na mesma tarefa enquanto houver progresso verificável, inclusive quando surgir outra causa local que impeça o mesmo aceite. Não encerre só porque um teste falhou ou uma segunda alteração é necessária. Após três ciclos consecutivos sem evidência nova nem avanço, entregue diagnóstico reutilizável e a menor decisão necessária; não repita a auditoria nem escale o modelo automaticamente. Rode os testes pertinentes e amplie a verificação quando houver motivo. Não remova asserções, oculte falhas ou use mocks para declarar integração real. Para Next/React, consulte a documentação instalada. Contrato de provedor sem fonte oficial disponível offline exige uma pendência explícita, não inferência.

Ao terminar, informe o comportamento que passou a funcionar, arquivos alterados, testes/resultados, nível de prova, risco residual e rollback seguro. Não reverta alterações preexistentes. Se o aceite estiver demonstrado, termine com PRONTO PARA O PRÓXIMO ENVIO. Isso não aprova go-live nem substitui a revisão prevista. Use PARE NESTE ENVIO somente para decisão do proprietário, ação externa/destrutiva não autorizada, infraestrutura essencial indisponível, conflito concreto com trabalho alheio ou três ciclos consecutivos sem progresso. Falha local corrigível exige continuar o trabalho, não devolver ao usuário a escolha de cada arquivo. Não avance sozinho para outro envio.
```

## Envio 7 — Proteger vínculos e credenciais de canais

**Modelo:** gpt-5.6-sol  
**Esforço:** high

Copie e envie:

```text
BASE DE TRABALHO: use exclusivamente <WORKSPACE_ROOT>, branch main, no modo local. Confira a raiz e a branch antes de operar. Não crie worktree, clone, branch ou stash; não troque de branch. Alterações sem commit já existentes devem ser preservadas e, sozinhas, não são bloqueio nem evidência de outras cópias. Se estiver em outra pasta, use a raiz indicada, sem copiar arquivos daquela pasta. Só pare por conflito concreto, edição simultânea no mesmo arquivo ou outro requisito obrigatório desta etapa.

AUTONOMIA PARA CONCLUIR:
O objetivo é entregar o comportamento desta etapa funcionando e verificado. Estão autorizadas correções locais reversíveis em configuração, preparação dos testes e código diretamente necessário ao aceite, mesmo fora da lista inicial de arquivos. Revalide a causa e preserve os limites de segurança; não enfraqueça controles para obter verde. Uma falha local ou dependência preexistente não é, sozinha, motivo para parar ou pedir um novo prompt. Restrições a refatorações/módulos não impedem a correção de uma dependência demonstrada. Limites externos, segredos, histórico de migrations, instalações e ações irreversíveis continuam valendo.

Conclua este resultado local: Impedir que campos editoriais do tenant determinem credenciais ou ativos de provedores sem autorização de servidor.

Projeto: <WORKSPACE_ROOT>
Antes de implementar, confira o resultado local necessário dos envios 5, 4. Não presuma conclusão apenas pelo texto do plano.

Ponto de partida a confirmar:
brand_identity e google_calendar_id podem ser alterados por caminhos do browser; brand_identity também pode conter IDs e tokens consumidos pelo Instagram. A combinação mistura conteúdo editorial e autoridade sobre ativos.

Inspecione:
- <WORKSPACE_ROOT>/src/lib/brand-identity-policy.ts
- <WORKSPACE_ROOT>/src/lib/client-safe-fields.ts
- <WORKSPACE_ROOT>/src/app/api/onboarding/complete/route.ts
- <WORKSPACE_ROOT>/src/app/dashboard/settings/page.tsx
- <WORKSPACE_ROOT>/src/app/api/webhooks/instagram/route.ts
- <WORKSPACE_ROOT>/src/lib/google-calendar.ts
- <WORKSPACE_ROOT>/supabase/migrations
Os arquivos listados são pontos de partida. Siga e corrija as dependências locais diretamente necessárias ao aceite, explicando a causa e a relação com o fluxo. Não pare só porque o arquivo não estava listado. Preserve contratos e mudanças existentes; evite módulos novos ou refatoração geral. Se precisar de migration, use mudança aditiva; não edite nem renomeie histórico possivelmente aplicado.

O que fazer:
Aplique allowlist editorial em todos os caminhos de escrita. Separe configuração sensível do contrato público e impeça atualização direta via grants/RLS. Valide vínculo e unicidade no servidor. Use contrato de armazenamento secreto aprovado; se não existir, proponha a fronteira mínima e deixe a conexão real bloqueada.

Regras específicas:
Somente vínculo unívoco validado resolve tenant do webhook. Nenhum segredo no SELECT público ou campo editável do browser. IDs enviados pelo usuário não comprovam posse do ativo.

O que verificar:
A tenta apontar para ativo de B; atualização direta via API do banco; tentativa de inserir token em brand_identity; leitura pública não retorna segredo; vínculo duplicado/ausente falha; associação legítima autorizada funciona em fixtures.
Se alterar UI, inspecione desktop 1280x900 e mobile 375x812, incluindo foco, contraste, overflow e estados de erro, loading e vazio.

Só considere esta etapa pronta quando:
Nenhuma escrita editorial altera autoridade do provedor; browser não acessa material secreto; vínculos inválidos falham sem tenant padrão.

Não inclua nesta correção:
Não implantar cofre, transferir ativos, rotacionar credenciais ou inventar novo módulo de integrações.

Risco e rollback:
Dados legados podem continuar sensíveis até migração operacional aprovada. Rollback não restaura exposição de tokens; mantenha a conexão desabilitada se necessário.

Decisões ou ações reservadas ao proprietário:
Escolher armazenamento secreto, responsáveis por conexão e prova de posse dos ativos; migrar ou rotacionar segredos reais.
Pendências externas podem continuar registradas para depois, desde que não impeçam o aceite local. Não execute essas ações por conta própria.

Limites e ciclo de trabalho:
Trabalhe somente no projeto local. Leia AGENTS.md e a skill aplicável; inspecione git status e preserve alterações existentes. Não faça commit, deploy, instalação, chamada externa, pagamento, mensagem, reserva real ou webhook real. Não leia segredos; de .env.example, somente nomes. Preserve a plataforma ampla, tenant, RLS e estados simulados explícitos. Não crie agentes, tarefas ou automações.
Trabalhe em ciclos de observar a falha, confirmar causa, corrigir e verificar o comportamento. Continue na mesma tarefa enquanto houver progresso verificável, inclusive quando surgir outra causa local que impeça o mesmo aceite. Não encerre só porque um teste falhou ou uma segunda alteração é necessária. Após três ciclos consecutivos sem evidência nova nem avanço, entregue diagnóstico reutilizável e a menor decisão necessária; não repita a auditoria nem escale o modelo automaticamente. Rode os testes pertinentes e amplie a verificação quando houver motivo. Não remova asserções, oculte falhas ou use mocks para declarar integração real. Para Next/React, consulte a documentação instalada. Contrato de provedor sem fonte oficial disponível offline exige uma pendência explícita, não inferência.

Ao terminar, informe o comportamento que passou a funcionar, arquivos alterados, testes/resultados, nível de prova, risco residual e rollback seguro. Não reverta alterações preexistentes. Se o aceite estiver demonstrado, termine com PRONTO PARA O PRÓXIMO ENVIO. Isso não aprova go-live nem substitui a revisão prevista. Use PARE NESTE ENVIO somente para decisão do proprietário, ação externa/destrutiva não autorizada, infraestrutura essencial indisponível, conflito concreto com trabalho alheio ou três ciclos consecutivos sem progresso. Falha local corrigível exige continuar o trabalho, não devolver ao usuário a escolha de cada arquivo. Não avance sozinho para outro envio.
```

## Envio 8 — Provisionar vínculo autorizado entre usuário e tenant

**Modelo:** gpt-5.6-terra  
**Esforço:** high

Copie e envie:

```text
BASE DE TRABALHO: use exclusivamente <WORKSPACE_ROOT>, branch main, no modo local. Confira a raiz e a branch antes de operar. Não crie worktree, clone, branch ou stash; não troque de branch. Alterações sem commit já existentes devem ser preservadas e, sozinhas, não são bloqueio nem evidência de outras cópias. Se estiver em outra pasta, use a raiz indicada, sem copiar arquivos daquela pasta. Só pare por conflito concreto, edição simultânea no mesmo arquivo ou outro requisito obrigatório desta etapa.

AUTONOMIA PARA CONCLUIR:
O objetivo é entregar o comportamento desta etapa funcionando e verificado. Estão autorizadas correções locais reversíveis em configuração, preparação dos testes e código diretamente necessário ao aceite, mesmo fora da lista inicial de arquivos. Revalide a causa e preserve os limites de segurança; não enfraqueça controles para obter verde. Uma falha local ou dependência preexistente não é, sozinha, motivo para parar ou pedir um novo prompt. Restrições a refatorações/módulos não impedem a correção de uma dependência demonstrada. Limites externos, segredos, histórico de migrations, instalações e ações irreversíveis continuam valendo.

Conclua este resultado local: Disponibilizar um caminho mínimo autorizado para vincular usuário e tenant no onboarding existente.

Projeto: <WORKSPACE_ROOT>
Antes de implementar, confira o resultado local necessário dos envios 5, 4, 7. Não presuma conclusão apenas pelo texto do plano.

Ponto de partida a confirmar:
O perfil inicial pode ter client_id nulo; onboarding exige tenant; a administração sinaliza CRUD bloqueado. O usuário legítimo pode ficar sem caminho para estabelecer o vínculo necessário.

Inspecione:
- <WORKSPACE_ROOT>/src/app/admin/page.tsx
- <WORKSPACE_ROOT>/src/app/api/onboarding/check/route.ts
- <WORKSPACE_ROOT>/src/app/api/onboarding/complete/route.ts
- <WORKSPACE_ROOT>/src/app/dashboard/layout.tsx
- <WORKSPACE_ROOT>/src/lib/security.ts
- <WORKSPACE_ROOT>/supabase/migrations/20260801_initial_schema_baseline.sql
- <WORKSPACE_ROOT>/tests/e2e/specs/onboarding.spec.ts
Os arquivos listados são pontos de partida. Siga e corrija as dependências locais diretamente necessárias ao aceite, explicando a causa e a relação com o fluxo. Não pare só porque o arquivo não estava listado. Preserve contratos e mudanças existentes; evite módulos novos ou refatoração geral. Se precisar de migration, use mudança aditiva; não edite nem renomeie histórico possivelmente aplicado.

O que fazer:
Confirme primeiro quem está autorizado a provisionar. Implemente operação de servidor mínima, atômica e idempotente para o contrato aprovado, reutilizando onboarding/admin existente. Retorne erros recuperáveis para perfil sem vínculo. Não invente política de convite ou concessão de papel.

Regras específicas:
Usuário comum não escolhe tenant arbitrário, não se promove e não transforma ausência de vínculo em tenant padrão.

O que verificar:
Usuário sem vínculo; provisionamento autorizado; anônimo e papel insuficiente; tentativa A/B; repetição concorrente; falha intermediária não deixa vínculo parcial nem role elevado.
Se alterar UI, inspecione desktop 1280x900 e mobile 375x812, incluindo foco, contraste, overflow e estados de erro, loading e vazio.

Só considere esta etapa pronta quando:
Usuário legítimo percorre o onboarding pelo fluxo aprovado e não existe caminho de autoelevação ou seleção livre de tenant.

Não inclua nesta correção:
Não criar sistema amplo de convites, organizações ou gestão de equipes.

Risco e rollback:
Política de provisionamento ainda pode depender do negócio. Se a ambiguidade exigir redesenhar autorização, escale antes de implementar. Rollback preserva restrição e informa indisponibilidade.

Decisões ou ações reservadas ao proprietário:
Definir quem cria tenants, quem concede acesso e como comprovar autorização inicial.
Pendências externas podem continuar registradas para depois, desde que não impeçam o aceite local. Não execute essas ações por conta própria.

Limites e ciclo de trabalho:
Trabalhe somente no projeto local. Leia AGENTS.md e a skill aplicável; inspecione git status e preserve alterações existentes. Não faça commit, deploy, instalação, chamada externa, pagamento, mensagem, reserva real ou webhook real. Não leia segredos; de .env.example, somente nomes. Preserve a plataforma ampla, tenant, RLS e estados simulados explícitos. Não crie agentes, tarefas ou automações.
Trabalhe em ciclos de observar a falha, confirmar causa, corrigir e verificar o comportamento. Continue na mesma tarefa enquanto houver progresso verificável, inclusive quando surgir outra causa local que impeça o mesmo aceite. Não encerre só porque um teste falhou ou uma segunda alteração é necessária. Após três ciclos consecutivos sem evidência nova nem avanço, entregue diagnóstico reutilizável e a menor decisão necessária; não repita a auditoria nem escale o modelo automaticamente. Rode os testes pertinentes e amplie a verificação quando houver motivo. Não remova asserções, oculte falhas ou use mocks para declarar integração real. Para Next/React, consulte a documentação instalada. Contrato de provedor sem fonte oficial disponível offline exige uma pendência explícita, não inferência.

Ao terminar, informe o comportamento que passou a funcionar, arquivos alterados, testes/resultados, nível de prova, risco residual e rollback seguro. Não reverta alterações preexistentes. Se o aceite estiver demonstrado, termine com PRONTO PARA O PRÓXIMO ENVIO. Isso não aprova go-live nem substitui a revisão prevista. Use PARE NESTE ENVIO somente para decisão do proprietário, ação externa/destrutiva não autorizada, infraestrutura essencial indisponível, conflito concreto com trabalho alheio ou três ciclos consecutivos sem progresso. Falha local corrigível exige continuar o trabalho, não devolver ao usuário a escolha de cada arquivo. Não avance sozinho para outro envio.
```

## Envio 9 — Restringir escrita em auditoria financeira

**Modelo:** gpt-5.6-terra  
**Esforço:** high

Copie e envie:

```text
BASE DE TRABALHO: use exclusivamente <WORKSPACE_ROOT>, branch main, no modo local. Confira a raiz e a branch antes de operar. Não crie worktree, clone, branch ou stash; não troque de branch. Alterações sem commit já existentes devem ser preservadas e, sozinhas, não são bloqueio nem evidência de outras cópias. Se estiver em outra pasta, use a raiz indicada, sem copiar arquivos daquela pasta. Só pare por conflito concreto, edição simultânea no mesmo arquivo ou outro requisito obrigatório desta etapa.

AUTONOMIA PARA CONCLUIR:
O objetivo é entregar o comportamento desta etapa funcionando e verificado. Estão autorizadas correções locais reversíveis em configuração, preparação dos testes e código diretamente necessário ao aceite, mesmo fora da lista inicial de arquivos. Revalide a causa e preserve os limites de segurança; não enfraqueça controles para obter verde. Uma falha local ou dependência preexistente não é, sozinha, motivo para parar ou pedir um novo prompt. Restrições a refatorações/módulos não impedem a correção de uma dependência demonstrada. Limites externos, segredos, histórico de migrations, instalações e ações irreversíveis continuam valendo.

Conclua este resultado local: Retirar do browser a capacidade de manipular registros financeiros usados como prova de pagamento ou recuperação.

Projeto: <WORKSPACE_ROOT>
Antes de implementar, confira o resultado local necessário dos envios 5, 4. Não presuma conclusão apenas pelo texto do plano.

Ponto de partida a confirmar:
A policy financeira permite FOR ALL ao tenant; o dunning consulta financial_audits para decidir recuperação. O risco efetivo exige verificar também grants, não apenas a policy.

Inspecione:
- <WORKSPACE_ROOT>/supabase/migrations/zzzz_20260820_remove_browser_admin_bypass.sql
- <WORKSPACE_ROOT>/supabase/migrations/zzzzz_20260820_browser_privilege_hardening.sql
- <WORKSPACE_ROOT>/src/lib/fiscal-subscription-agent.ts
- <WORKSPACE_ROOT>/src/app/api/financial/audits/route.ts
- <WORKSPACE_ROOT>/tests/database/disposable-postgres.mjs
- <WORKSPACE_ROOT>/tests/unit/data-security-remediation.test.ts
Os arquivos listados são pontos de partida. Siga e corrija as dependências locais diretamente necessárias ao aceite, explicando a causa e a relação com o fluxo. Não pare só porque o arquivo não estava listado. Preserve contratos e mudanças existentes; evite módulos novos ou refatoração geral. Se precisar de migration, use mudança aditiva; não edite nem renomeie histórico possivelmente aplicado.

O que fazer:
Crie migration aditiva restringindo grants e policies de escrita para identidades comuns. Preserve a leitura necessária. Audite consumidores e mantenha escrita administrativa limitada à operação de domínio autenticada e autorizada.

Regras específicas:
Tenant pode receber apenas leitura autorizada. Prova financeira nasce de operação confiável no servidor, nunca de payload do browser.

O que verificar:
Authenticated A não insere payment_success, não altera nem exclui auditoria própria; B não lê A; anônimo é negado; servidor autorizado grava com escopo correto; dunning não é recuperado por registro forjado.
Se alterar UI, inspecione desktop 1280x900 e mobile 375x812, incluindo foco, contraste, overflow e estados de erro, loading e vazio.

Só considere esta etapa pronta quando:
Privilégios efetivos e aplicação concordam sobre leitura/escrita. O negativo de adulteração financeira passa em banco local e depois no envio 32.

Não inclua nesta correção:
Não redesenhar ledger contábil nem alterar regras comerciais de cobrança.

Risco e rollback:
Job legado pode depender de grant excessivo. Rollback não devolve FOR ALL ao browser; corrija o consumidor servidor ou suspenda a operação.

Decisões ou ações reservadas ao proprietário:
Revisar acessos operacionais e aplicar a migration em ambiente externo somente após aprovação.
Pendências externas podem continuar registradas para depois, desde que não impeçam o aceite local. Não execute essas ações por conta própria.

Limites e ciclo de trabalho:
Trabalhe somente no projeto local. Leia AGENTS.md e a skill aplicável; inspecione git status e preserve alterações existentes. Não faça commit, deploy, instalação, chamada externa, pagamento, mensagem, reserva real ou webhook real. Não leia segredos; de .env.example, somente nomes. Preserve a plataforma ampla, tenant, RLS e estados simulados explícitos. Não crie agentes, tarefas ou automações.
Trabalhe em ciclos de observar a falha, confirmar causa, corrigir e verificar o comportamento. Continue na mesma tarefa enquanto houver progresso verificável, inclusive quando surgir outra causa local que impeça o mesmo aceite. Não encerre só porque um teste falhou ou uma segunda alteração é necessária. Após três ciclos consecutivos sem evidência nova nem avanço, entregue diagnóstico reutilizável e a menor decisão necessária; não repita a auditoria nem escale o modelo automaticamente. Rode os testes pertinentes e amplie a verificação quando houver motivo. Não remova asserções, oculte falhas ou use mocks para declarar integração real. Para Next/React, consulte a documentação instalada. Contrato de provedor sem fonte oficial disponível offline exige uma pendência explícita, não inferência.

Ao terminar, informe o comportamento que passou a funcionar, arquivos alterados, testes/resultados, nível de prova, risco residual e rollback seguro. Não reverta alterações preexistentes. Se o aceite estiver demonstrado, termine com PRONTO PARA O PRÓXIMO ENVIO. Isso não aprova go-live nem substitui a revisão prevista. Use PARE NESTE ENVIO somente para decisão do proprietário, ação externa/destrutiva não autorizada, infraestrutura essencial indisponível, conflito concreto com trabalho alheio ou três ciclos consecutivos sem progresso. Falha local corrigível exige continuar o trabalho, não devolver ao usuário a escolha de cada arquivo. Não avance sozinho para outro envio.
```

## Envio 10 — Revisar identidade tenant e privilégios

**Modelo:** gpt-6-astra  
**Esforço:** xhigh  
**Esta etapa é somente revisão.**

Copie e envie:

```text
BASE DE TRABALHO: use exclusivamente <WORKSPACE_ROOT>, branch main, no modo local. Confira a raiz e a branch antes de operar. Não crie worktree, clone, branch ou stash; não troque de branch. Alterações sem commit já existentes devem ser preservadas e, sozinhas, não são bloqueio nem evidência de outras cópias. Se estiver em outra pasta, use a raiz indicada, sem copiar arquivos daquela pasta. Só pare por conflito concreto, edição simultânea no mesmo arquivo ou outro requisito obrigatório desta etapa.

Revise somente estas correções no projeto <WORKSPACE_ROOT>:
- Envio 1: Isolar os testes de provedores reais.
- Envio 2: Impedir cache compartilhado de conteúdo privado.
- Envio 4: Reproduzir migrations pelo pipeline suportado.
- Envio 5: Estabelecer sessão por requisição nas APIs.
- Envio 6: Completar o contrato de OAuth e callback.
- Envio 7: Proteger vínculos e credenciais de canais.
- Envio 8: Provisionar vínculo autorizado entre usuário e tenant.
- Envio 9: Restringir escrita em auditoria financeira.

As especificações estão em <WORKSPACE_ROOT>/docs/handoffs/ZELO_EXECUTION_PLAN_PROMPTS.md. Consulte somente os envios listados se faltar contexto; não releia o documento inteiro.

Trabalhe em modo READ-ONLY. Não edite nem crie arquivos, execute suítes que escrevam, instale, acesse serviços externos ou leia segredos. Não crie agentes.

Objetivo desta revisão:
Sessão por requisição, RLS e grants efetivos, ausência de admin no browser, provisionamento, vínculos de ativos, cache privado e isolamento dos testes.

Leia AGENTS.md e a skill de revisão aplicável. Inspecione somente os contratos, o código afetado, os diffs atribuíveis a essas correções e suas evidências locais. Não repita a auditoria completa do projeto. Se os resultados das execuções não estiverem disponíveis, peça apenas o material que falta, sem inventá-lo.

Verifique principalmente:
Anônimo; A/B simultâneos; papel insuficiente; consulta via API/RLS; escrita financeira direta; alteração de ativo; segredo no contrato público; tentativa de saída de rede nos testes.

Confirme que a causa foi resolvida, que não há outro caminho contornando a proteção e que os testes verificam comportamento. Documento, nome de função e mock não comprovam integração real. Não solicite refatoração estética.

Se o escopo for grande demais para uma revisão confiável, delimite o trecho ainda não revisado e mantenha a etapa pendente. Não aprove o conjunto usando uma amostra insuficiente.

Responda com escopo revisado, achados por arquivo e linha, evidência e risco residual.
Libera dependências locais de identidade e privilégios após aceite. Lacuna de Auth/API real pode permanecer explicitamente pendente do envio 32; nenhum gate externo é liberado.

Se a revisão local for aceitável, termine com PRONTO PARA O PRÓXIMO ENVIO. Isso não aprova produção.
Se houver falha ou evidência obrigatória ausente, termine com PARE NESTE ENVIO. Inclua o teste que falta ou uma instrução de correção pronta para enviar ao executor responsável. Não implemente a correção.
Não aumentar esforço para max nem iniciar outra revisão automaticamente.
```

## Envio 11 — Unificar permissões por plano

**Modelo:** gpt-5.6-terra  
**Esforço:** high

Copie e envie:

```text
BASE DE TRABALHO: use exclusivamente <WORKSPACE_ROOT>, branch main, no modo local. Confira a raiz e a branch antes de operar. Não crie worktree, clone, branch ou stash; não troque de branch. Alterações sem commit já existentes devem ser preservadas e, sozinhas, não são bloqueio nem evidência de outras cópias. Se estiver em outra pasta, use a raiz indicada, sem copiar arquivos daquela pasta. Só pare por conflito concreto, edição simultânea no mesmo arquivo ou outro requisito obrigatório desta etapa.

AUTONOMIA PARA CONCLUIR:
O objetivo é entregar o comportamento desta etapa funcionando e verificado. Estão autorizadas correções locais reversíveis em configuração, preparação dos testes e código diretamente necessário ao aceite, mesmo fora da lista inicial de arquivos. Revalide a causa e preserve os limites de segurança; não enfraqueça controles para obter verde. Uma falha local ou dependência preexistente não é, sozinha, motivo para parar ou pedir um novo prompt. Restrições a refatorações/módulos não impedem a correção de uma dependência demonstrada. Limites externos, segredos, histórico de migrations, instalações e ações irreversíveis continuam valendo.

Conclua este resultado local: Aplicar a mesma matriz de planos e add-ons na UI e nos pontos de execução do backend.

Projeto: <WORKSPACE_ROOT>
Antes de implementar, confira o resultado local necessário dos envios 5, 9. Não presuma conclusão apenas pelo texto do plano.

Ponto de partida a confirmar:
plan-gates admite certas capacidades para intermediate que rotas negam; outras rotas executam sem consultar o plano. A matriz comercial precisa ser coerente e aprovada.

Inspecione:
- <WORKSPACE_ROOT>/src/lib/plan-gates.ts
- <WORKSPACE_ROOT>/src/lib/pricing-catalog.ts
- <WORKSPACE_ROOT>/src/app/api/ads/generate/route.ts
- <WORKSPACE_ROOT>/src/app/api/ads/funnel-analysis/route.ts
- <WORKSPACE_ROOT>/src/app/api/content/generate/route.ts
- <WORKSPACE_ROOT>/src/app/api/whatsapp/webhook/route.ts
- <WORKSPACE_ROOT>/tests/unit/plan-gates.test.ts
Os arquivos listados são pontos de partida. Siga e corrija as dependências locais diretamente necessárias ao aceite, explicando a causa e a relação com o fluxo. Não pare só porque o arquivo não estava listado. Preserve contratos e mudanças existentes; evite módulos novos ou refatoração geral. Se precisar de migration, use mudança aditiva; não edite nem renomeie histórico possivelmente aplicado.

O que fazer:
Explicite a matriz existente sem inventar benefícios. Faça as rotas consultarem a mesma policy junto ao efeito e alinhe a apresentação. Onde houver conflito comercial sem decisão, mantenha bloqueio explícito e registre o gate.

Regras específicas:
Plano desconhecido ou direito ausente falha fechado. Ocultar botão não substitui autorização na ação. Add-on não pode ser concedido por entrada do cliente.

O que verificar:
Matriz por plano, add-on, assinatura inativa e tier desconhecido; chamada direta à API; divergência UI/API; A/B; caminho permitido funciona sem ampliar direitos.
Se alterar UI, inspecione desktop 1280x900 e mobile 375x812, incluindo foco, contraste, overflow e estados de erro, loading e vazio.

Só considere esta etapa pronta quando:
Cada capacidade examinada tem uma decisão consistente e testada em UI e backend. Conflito comercial pendente não vira permissão automática.

Não inclua nesta correção:
Não alterar preços, criar planos, inventar quotas ou implementar cobrança recorrente.

Risco e rollback:
Clientes podem perder acesso que antes ocorria por falha de gate. Rollback não pode abrir a matriz; usar mensagem explícita e decisão comercial.

Decisões ou ações reservadas ao proprietário:
Aprovar matriz, add-ons e tratamento de clientes existentes.
Pendências externas podem continuar registradas para depois, desde que não impeçam o aceite local. Não execute essas ações por conta própria.

Limites e ciclo de trabalho:
Trabalhe somente no projeto local. Leia AGENTS.md e a skill aplicável; inspecione git status e preserve alterações existentes. Não faça commit, deploy, instalação, chamada externa, pagamento, mensagem, reserva real ou webhook real. Não leia segredos; de .env.example, somente nomes. Preserve a plataforma ampla, tenant, RLS e estados simulados explícitos. Não crie agentes, tarefas ou automações.
Trabalhe em ciclos de observar a falha, confirmar causa, corrigir e verificar o comportamento. Continue na mesma tarefa enquanto houver progresso verificável, inclusive quando surgir outra causa local que impeça o mesmo aceite. Não encerre só porque um teste falhou ou uma segunda alteração é necessária. Após três ciclos consecutivos sem evidência nova nem avanço, entregue diagnóstico reutilizável e a menor decisão necessária; não repita a auditoria nem escale o modelo automaticamente. Rode os testes pertinentes e amplie a verificação quando houver motivo. Não remova asserções, oculte falhas ou use mocks para declarar integração real. Para Next/React, consulte a documentação instalada. Contrato de provedor sem fonte oficial disponível offline exige uma pendência explícita, não inferência.

Ao terminar, informe o comportamento que passou a funcionar, arquivos alterados, testes/resultados, nível de prova, risco residual e rollback seguro. Não reverta alterações preexistentes. Se o aceite estiver demonstrado, termine com PRONTO PARA O PRÓXIMO ENVIO. Isso não aprova go-live nem substitui a revisão prevista. Use PARE NESTE ENVIO somente para decisão do proprietário, ação externa/destrutiva não autorizada, infraestrutura essencial indisponível, conflito concreto com trabalho alheio ou três ciclos consecutivos sem progresso. Falha local corrigível exige continuar o trabalho, não devolver ao usuário a escolha de cada arquivo. Não avance sozinho para outro envio.
```

## Envio 12 — Distinguir aceitação entrega e resultado incerto

**Modelo:** gpt-5.6-sol  
**Esforço:** high

Copie e envie:

```text
BASE DE TRABALHO: use exclusivamente <WORKSPACE_ROOT>, branch main, no modo local. Confira a raiz e a branch antes de operar. Não crie worktree, clone, branch ou stash; não troque de branch. Alterações sem commit já existentes devem ser preservadas e, sozinhas, não são bloqueio nem evidência de outras cópias. Se estiver em outra pasta, use a raiz indicada, sem copiar arquivos daquela pasta. Só pare por conflito concreto, edição simultânea no mesmo arquivo ou outro requisito obrigatório desta etapa.

AUTONOMIA PARA CONCLUIR:
O objetivo é entregar o comportamento desta etapa funcionando e verificado. Estão autorizadas correções locais reversíveis em configuração, preparação dos testes e código diretamente necessário ao aceite, mesmo fora da lista inicial de arquivos. Revalide a causa e preserve os limites de segurança; não enfraqueça controles para obter verde. Uma falha local ou dependência preexistente não é, sozinha, motivo para parar ou pedir um novo prompt. Restrições a refatorações/módulos não impedem a correção de uma dependência demonstrada. Limites externos, segredos, histórico de migrations, instalações e ações irreversíveis continuam valendo.

Conclua este resultado local: Evitar que resposta HTTP genérica ou timeout produza confirmação falsa ou envio duplicado.

Projeto: <WORKSPACE_ROOT>
Antes de implementar, confira o resultado local necessário dos envios 1, 7. Não presuma conclusão apenas pelo texto do plano.

Ponto de partida a confirmar:
O contrato de delivery é estreito; há sucesso por HTTP 2xx sem recibo semântico e fallback após erro que pode ocorrer depois da aceitação pelo provedor.

Inspecione:
- <WORKSPACE_ROOT>/src/lib/delivery-result.ts
- <WORKSPACE_ROOT>/src/lib/delivery-ledger.ts
- <WORKSPACE_ROOT>/src/lib/whatsapp-notifier.ts
- <WORKSPACE_ROOT>/src/lib/instagram-notifier.ts
- <WORKSPACE_ROOT>/src/lib/fiscal-notifier.ts
- <WORKSPACE_ROOT>/tests/unit/job-delivery-integrity.test.ts
- <WORKSPACE_ROOT>/tests/unit/webhooks-resilience.test.ts
Os arquivos listados são pontos de partida. Siga e corrija as dependências locais diretamente necessárias ao aceite, explicando a causa e a relação com o fluxo. Não pare só porque o arquivo não estava listado. Preserve contratos e mudanças existentes; evite módulos novos ou refatoração geral. Se precisar de migration, use mudança aditiva; não edite nem renomeie histórico possivelmente aplicado.

O que fazer:
Expanda o contrato tipado de resultado e transições persistidas conforme o protocolo comprovado. Valide recibo e ID onde disponíveis. Em timeout após possível aceitação, encaminhe para reconciliação ou revisão manual; não acione fallback que possa duplicar o efeito. Reutilize ledger existente.

Regras específicas:
Simulated não é entregue. Accepted não é confirmação final quando o protocolo só confirma aceitação. Resultado incerto não autoriza replay automático.

O que verificar:
2xx sem recibo; erro semântico no corpo; timeout após aceitação simulada; erro antes do envio; repetição concorrente; recibo legítimo; simulação não promove negócio. Conte as chamadas no fake de provedor.
Se alterar UI, inspecione desktop 1280x900 e mobile 375x812, incluindo foco, contraste, overflow e estados de erro, loading e vazio.

Só considere esta etapa pronta quando:
Estados refletem a prova recebida e cada cenário ambíguo evita novo envio cego. Contrato-fixture é rotulado como tal.

Não inclua nesta correção:
Não inventar recibos, criar integração nova, consultar provedores ou liberar replay de DLQ.

Risco e rollback:
Protocolos distintos possuem semânticas distintas; sem documentação oficial suficiente, mantenha o estado conservador e registre o contrato pendente. Rollback conserva o bloqueio de replay.

Decisões ou ações reservadas ao proprietário:
Acesso aprovado à documentação oficial quando necessário, ativos sandbox e política de reconciliação operacional.
Pendências externas podem continuar registradas para depois, desde que não impeçam o aceite local. Não execute essas ações por conta própria.

Limites e ciclo de trabalho:
Trabalhe somente no projeto local. Leia AGENTS.md e a skill aplicável; inspecione git status e preserve alterações existentes. Não faça commit, deploy, instalação, chamada externa, pagamento, mensagem, reserva real ou webhook real. Não leia segredos; de .env.example, somente nomes. Preserve a plataforma ampla, tenant, RLS e estados simulados explícitos. Não crie agentes, tarefas ou automações.
Trabalhe em ciclos de observar a falha, confirmar causa, corrigir e verificar o comportamento. Continue na mesma tarefa enquanto houver progresso verificável, inclusive quando surgir outra causa local que impeça o mesmo aceite. Não encerre só porque um teste falhou ou uma segunda alteração é necessária. Após três ciclos consecutivos sem evidência nova nem avanço, entregue diagnóstico reutilizável e a menor decisão necessária; não repita a auditoria nem escale o modelo automaticamente. Rode os testes pertinentes e amplie a verificação quando houver motivo. Não remova asserções, oculte falhas ou use mocks para declarar integração real. Para Next/React, consulte a documentação instalada. Contrato de provedor sem fonte oficial disponível offline exige uma pendência explícita, não inferência.

Ao terminar, informe o comportamento que passou a funcionar, arquivos alterados, testes/resultados, nível de prova, risco residual e rollback seguro. Não reverta alterações preexistentes. Se o aceite estiver demonstrado, termine com PRONTO PARA O PRÓXIMO ENVIO. Isso não aprova go-live nem substitui a revisão prevista. Use PARE NESTE ENVIO somente para decisão do proprietário, ação externa/destrutiva não autorizada, infraestrutura essencial indisponível, conflito concreto com trabalho alheio ou três ciclos consecutivos sem progresso. Falha local corrigível exige continuar o trabalho, não devolver ao usuário a escolha de cada arquivo. Não avance sozinho para outro envio.
```

## Envio 13 — Reservar horários com exclusão de sobreposição

**Modelo:** gpt-5.6-sol  
**Esforço:** high

Copie e envie:

```text
BASE DE TRABALHO: use exclusivamente <WORKSPACE_ROOT>, branch main, no modo local. Confira a raiz e a branch antes de operar. Não crie worktree, clone, branch ou stash; não troque de branch. Alterações sem commit já existentes devem ser preservadas e, sozinhas, não são bloqueio nem evidência de outras cópias. Se estiver em outra pasta, use a raiz indicada, sem copiar arquivos daquela pasta. Só pare por conflito concreto, edição simultânea no mesmo arquivo ou outro requisito obrigatório desta etapa.

AUTONOMIA PARA CONCLUIR:
O objetivo é entregar o comportamento desta etapa funcionando e verificado. Estão autorizadas correções locais reversíveis em configuração, preparação dos testes e código diretamente necessário ao aceite, mesmo fora da lista inicial de arquivos. Revalide a causa e preserve os limites de segurança; não enfraqueça controles para obter verde. Uma falha local ou dependência preexistente não é, sozinha, motivo para parar ou pedir um novo prompt. Restrições a refatorações/módulos não impedem a correção de uma dependência demonstrada. Limites externos, segredos, histórico de migrations, instalações e ações irreversíveis continuam valendo.

Conclua este resultado local: Impedir confirmação dupla de intervalos sobrepostos sob concorrência.

Projeto: <WORKSPACE_ROOT>
Antes de implementar, confira o resultado local necessário dos envios 4, 7, 12. Não presuma conclusão apenas pelo texto do plano.

Ponto de partida a confirmar:
A leitura local de disponibilidade precede a escrita; a chave de ação cobre intervalo exato, não sobreposição. Erros por calendário no freebusy podem ser tratados como lista vazia. Efeito no Google pode ocorrer antes da persistência local.

Inspecione:
- <WORKSPACE_ROOT>/src/app/api/calendar/book/route.ts
- <WORKSPACE_ROOT>/src/app/api/calendar/freebusy/route.ts
- <WORKSPACE_ROOT>/src/lib/google-calendar.ts
- <WORKSPACE_ROOT>/src/lib/agent-action-ledger.ts
- <WORKSPACE_ROOT>/src/app/api/webhooks/instagram/route.ts
- <WORKSPACE_ROOT>/supabase/migrations
- <WORKSPACE_ROOT>/tests/unit/google-calendar.test.ts
Os arquivos listados são pontos de partida. Siga e corrija as dependências locais diretamente necessárias ao aceite, explicando a causa e a relação com o fluxo. Não pare só porque o arquivo não estava listado. Preserve contratos e mudanças existentes; evite módulos novos ou refatoração geral. Se precisar de migration, use mudança aditiva; não edite nem renomeie histórico possivelmente aplicado.

O que fazer:
Estabeleça claim persistente de intervalo com exclusão de sobreposição e estados recuperáveis antes do efeito. Reutilize o mesmo contrato nas entradas existentes. Trate erro de calendário, ID de evento ausente e persistência após efeito como falha ou reconciliação explícita. Defina timezone e limites do intervalo.

Regras específicas:
Exclusão é por recurso e tenant autorizados. Falha de consulta não significa horário livre. Nenhuma simulação confirma reserva real.

O que verificar:
Duas requisições iguais e duas parcialmente sobrepostas; recursos/tenants distintos; adjacência de horários conforme contrato; erro de freebusy; sucesso externo com falha local; timeout e replay; resposta sem event ID.
Se alterar UI, inspecione desktop 1280x900 e mobile 375x812, incluindo foco, contraste, overflow e estados de erro, loading e vazio.

Só considere esta etapa pronta quando:
Concorrência não produz duas confirmações sobrepostas no recurso protegido e nenhuma falha é interpretada como disponibilidade.

Não inclua nesta correção:
Não redesenhar toda a agenda nem executar reservas reais.

Risco e rollback:
Alterações feitas diretamente no calendário externo exigem política de reconciliação; prova local não elimina essa corrida externa. Rollback não libera reservas sem proteção.

Decisões ou ações reservadas ao proprietário:
Definir recurso, timezone, tolerâncias, reconciliação e validar acesso ao calendário em sandbox autorizado.
Pendências externas podem continuar registradas para depois, desde que não impeçam o aceite local. Não execute essas ações por conta própria.

Limites e ciclo de trabalho:
Trabalhe somente no projeto local. Leia AGENTS.md e a skill aplicável; inspecione git status e preserve alterações existentes. Não faça commit, deploy, instalação, chamada externa, pagamento, mensagem, reserva real ou webhook real. Não leia segredos; de .env.example, somente nomes. Preserve a plataforma ampla, tenant, RLS e estados simulados explícitos. Não crie agentes, tarefas ou automações.
Trabalhe em ciclos de observar a falha, confirmar causa, corrigir e verificar o comportamento. Continue na mesma tarefa enquanto houver progresso verificável, inclusive quando surgir outra causa local que impeça o mesmo aceite. Não encerre só porque um teste falhou ou uma segunda alteração é necessária. Após três ciclos consecutivos sem evidência nova nem avanço, entregue diagnóstico reutilizável e a menor decisão necessária; não repita a auditoria nem escale o modelo automaticamente. Rode os testes pertinentes e amplie a verificação quando houver motivo. Não remova asserções, oculte falhas ou use mocks para declarar integração real. Para Next/React, consulte a documentação instalada. Contrato de provedor sem fonte oficial disponível offline exige uma pendência explícita, não inferência.

Ao terminar, informe o comportamento que passou a funcionar, arquivos alterados, testes/resultados, nível de prova, risco residual e rollback seguro. Não reverta alterações preexistentes. Se o aceite estiver demonstrado, termine com PRONTO PARA O PRÓXIMO ENVIO. Isso não aprova go-live nem substitui a revisão prevista. Use PARE NESTE ENVIO somente para decisão do proprietário, ação externa/destrutiva não autorizada, infraestrutura essencial indisponível, conflito concreto com trabalho alheio ou três ciclos consecutivos sem progresso. Falha local corrigível exige continuar o trabalho, não devolver ao usuário a escolha de cada arquivo. Não avance sozinho para outro envio.
```

## Envio 14 — Vincular confirmação da IA à proposta exata

**Modelo:** gpt-5.6-terra  
**Esforço:** high

Copie e envie:

```text
BASE DE TRABALHO: use exclusivamente <WORKSPACE_ROOT>, branch main, no modo local. Confira a raiz e a branch antes de operar. Não crie worktree, clone, branch ou stash; não troque de branch. Alterações sem commit já existentes devem ser preservadas e, sozinhas, não são bloqueio nem evidência de outras cópias. Se estiver em outra pasta, use a raiz indicada, sem copiar arquivos daquela pasta. Só pare por conflito concreto, edição simultânea no mesmo arquivo ou outro requisito obrigatório desta etapa.

AUTONOMIA PARA CONCLUIR:
O objetivo é entregar o comportamento desta etapa funcionando e verificado. Estão autorizadas correções locais reversíveis em configuração, preparação dos testes e código diretamente necessário ao aceite, mesmo fora da lista inicial de arquivos. Revalide a causa e preserve os limites de segurança; não enfraqueça controles para obter verde. Uma falha local ou dependência preexistente não é, sozinha, motivo para parar ou pedir um novo prompt. Restrições a refatorações/módulos não impedem a correção de uma dependência demonstrada. Limites externos, segredos, histórico de migrations, instalações e ações irreversíveis continuam valendo.

Conclua este resultado local: Exigir confirmação inequívoca da proposta correta antes de uma ação de reserva.

Projeto: <WORKSPACE_ROOT>
Antes de implementar, confira o resultado local necessário dos envios 13. Não presuma conclusão apenas pelo texto do plano.

Ponto de partida a confirmar:
A policy atual aceita regex ampla e até presença de e-mail como confirmação. Negação ou mensagem sem vínculo ao horário pode satisfazer esse critério.

Inspecione:
- <WORKSPACE_ROOT>/src/lib/agent-action-policy.ts
- <WORKSPACE_ROOT>/src/lib/agent-action-ledger.ts
- <WORKSPACE_ROOT>/src/lib/ai-agent.ts
- <WORKSPACE_ROOT>/src/app/api/webhooks/instagram/route.ts
- <WORKSPACE_ROOT>/tests/unit/agent-policy-memory.test.ts
Os arquivos listados são pontos de partida. Siga e corrija as dependências locais diretamente necessárias ao aceite, explicando a causa e a relação com o fluxo. Não pare só porque o arquivo não estava listado. Preserve contratos e mudanças existentes; evite módulos novos ou refatoração geral. Se precisar de migration, use mudança aditiva; não edite nem renomeie histórico possivelmente aplicado.

O que fazer:
Modele a proposta pendente e sua confirmação usando estado de servidor existente ou extensão mínima. Valide versão/ID, expiração, recurso e intervalo antes da ação. Resposta ambígua pede esclarecimento sem efeito. Preserve o bloqueio existente de ações financeiras não autorizadas.

Regras específicas:
Saída do modelo é dado não confiável. Confirmação deve vincular identidade, tenant, proposta, horário e validade; texto livre isolado não é autoridade.

O que verificar:
Não pode agendar; e-mail isolado; sim sem proposta; confirmação de proposta expirada/alterada/de outro tenant; repetição; confirmação válida e vinculada produz uma ação idempotente.
Se alterar UI, inspecione desktop 1280x900 e mobile 375x812, incluindo foco, contraste, overflow e estados de erro, loading e vazio.

Só considere esta etapa pronta quando:
Só a proposta corrente explicitamente confirmada atravessa a policy. Confirmações ambíguas e saídas adversariais do modelo não causam reserva.

Não inclua nesta correção:
Não mudar personalidade da IA, criar agente novo ou liberar PIX.

Risco e rollback:
Mudança de estado pode afetar conversas em andamento. Se o contrato de confirmação permanecer ambíguo, escale a decisão antes de codificar. Rollback mantém ação bloqueada.

Decisões ou ações reservadas ao proprietário:
Definir validade da proposta, canal de confirmação e tratamento de conversas legadas.
Pendências externas podem continuar registradas para depois, desde que não impeçam o aceite local. Não execute essas ações por conta própria.

Limites e ciclo de trabalho:
Trabalhe somente no projeto local. Leia AGENTS.md e a skill aplicável; inspecione git status e preserve alterações existentes. Não faça commit, deploy, instalação, chamada externa, pagamento, mensagem, reserva real ou webhook real. Não leia segredos; de .env.example, somente nomes. Preserve a plataforma ampla, tenant, RLS e estados simulados explícitos. Não crie agentes, tarefas ou automações.
Trabalhe em ciclos de observar a falha, confirmar causa, corrigir e verificar o comportamento. Continue na mesma tarefa enquanto houver progresso verificável, inclusive quando surgir outra causa local que impeça o mesmo aceite. Não encerre só porque um teste falhou ou uma segunda alteração é necessária. Após três ciclos consecutivos sem evidência nova nem avanço, entregue diagnóstico reutilizável e a menor decisão necessária; não repita a auditoria nem escale o modelo automaticamente. Rode os testes pertinentes e amplie a verificação quando houver motivo. Não remova asserções, oculte falhas ou use mocks para declarar integração real. Para Next/React, consulte a documentação instalada. Contrato de provedor sem fonte oficial disponível offline exige uma pendência explícita, não inferência.

Ao terminar, informe o comportamento que passou a funcionar, arquivos alterados, testes/resultados, nível de prova, risco residual e rollback seguro. Não reverta alterações preexistentes. Se o aceite estiver demonstrado, termine com PRONTO PARA O PRÓXIMO ENVIO. Isso não aprova go-live nem substitui a revisão prevista. Use PARE NESTE ENVIO somente para decisão do proprietário, ação externa/destrutiva não autorizada, infraestrutura essencial indisponível, conflito concreto com trabalho alheio ou três ciclos consecutivos sem progresso. Falha local corrigível exige continuar o trabalho, não devolver ao usuário a escolha de cada arquivo. Não avance sozinho para outro envio.
```

## Envio 15 — Deduplicar eventos do Instagram

**Modelo:** gpt-5.6-terra  
**Esforço:** high

Copie e envie:

```text
BASE DE TRABALHO: use exclusivamente <WORKSPACE_ROOT>, branch main, no modo local. Confira a raiz e a branch antes de operar. Não crie worktree, clone, branch ou stash; não troque de branch. Alterações sem commit já existentes devem ser preservadas e, sozinhas, não são bloqueio nem evidência de outras cópias. Se estiver em outra pasta, use a raiz indicada, sem copiar arquivos daquela pasta. Só pare por conflito concreto, edição simultânea no mesmo arquivo ou outro requisito obrigatório desta etapa.

AUTONOMIA PARA CONCLUIR:
O objetivo é entregar o comportamento desta etapa funcionando e verificado. Estão autorizadas correções locais reversíveis em configuração, preparação dos testes e código diretamente necessário ao aceite, mesmo fora da lista inicial de arquivos. Revalide a causa e preserve os limites de segurança; não enfraqueça controles para obter verde. Uma falha local ou dependência preexistente não é, sozinha, motivo para parar ou pedir um novo prompt. Restrições a refatorações/módulos não impedem a correção de uma dependência demonstrada. Limites externos, segredos, histórico de migrations, instalações e ações irreversíveis continuam valendo.

Conclua este resultado local: Garantir claim persistente por evento antes de IA, resposta e demais efeitos no Instagram.

Projeto: <WORKSPACE_ROOT>
Antes de implementar, confira o resultado local necessário dos envios 4, 7, 12. Não presuma conclusão apenas pelo texto do plano.

Ponto de partida a confirmar:
O handler do Instagram pode processar novamente a mesma mensagem; o ledger de ação de reserva não deduplica resposta ordinária nem histórico. O ledger de entrada existente atende Evolution.

Inspecione:
- <WORKSPACE_ROOT>/src/app/api/webhooks/instagram/route.ts
- <WORKSPACE_ROOT>/src/lib/webhook-event-ledger.ts
- <WORKSPACE_ROOT>/src/app/api/whatsapp/webhook/route.ts
- <WORKSPACE_ROOT>/supabase/migrations/20260820_zz_inbound_webhook_integrity.sql
- <WORKSPACE_ROOT>/tests/unit/webhooks-resilience.test.ts
- <WORKSPACE_ROOT>/tests/e2e/specs/instagram.spec.ts
Os arquivos listados são pontos de partida. Siga e corrija as dependências locais diretamente necessárias ao aceite, explicando a causa e a relação com o fluxo. Não pare só porque o arquivo não estava listado. Preserve contratos e mudanças existentes; evite módulos novos ou refatoração geral. Se precisar de migration, use mudança aditiva; não edite nem renomeie histórico possivelmente aplicado.

O que fazer:
Estenda o ledger existente para o evento Instagram e faça claim atômico antes de qualquer efeito. Defina resultado para evento duplicado, em processamento, falho e concluído. Não deduplique por telefone ou conteúdo sozinho.

Regras específicas:
Validar autenticidade e vínculo unívoco antes de claim. Identidade de evento inclui provedor e vínculo/tenant correto. Falha incerta não recebe replay cego.

O que verificar:
Mesmo mid sequencial e concorrente; IDs iguais em vínculos diferentes; evento inválido; falha antes/depois do efeito; reinício do worker. Contagem do fake comprova uma resposta para o mesmo evento autorizado.
Se alterar UI, inspecione desktop 1280x900 e mobile 375x812, incluindo foco, contraste, overflow e estados de erro, loading e vazio.

Só considere esta etapa pronta quando:
Duplicação de entrega do webhook não duplica processamento com efeito, e estados de falha ficam recuperáveis sem replay automático inseguro.

Não inclua nesta correção:
Não alterar parsing de lotes aqui, mudar protocolo de assinatura ou criar fila nova.

Risco e rollback:
Formato e estabilidade do ID precisam de contrato oficial. Se a extensão ultrapassar o contrato local do ledger, escale para Sol antes de ampliar o diff. Rollback mantém deduplicação ou suspende consumo.

Decisões ou ações reservadas ao proprietário:
Validar contrato do evento e realizar teste sandbox aprovado posteriormente.
Pendências externas podem continuar registradas para depois, desde que não impeçam o aceite local. Não execute essas ações por conta própria.

Limites e ciclo de trabalho:
Trabalhe somente no projeto local. Leia AGENTS.md e a skill aplicável; inspecione git status e preserve alterações existentes. Não faça commit, deploy, instalação, chamada externa, pagamento, mensagem, reserva real ou webhook real. Não leia segredos; de .env.example, somente nomes. Preserve a plataforma ampla, tenant, RLS e estados simulados explícitos. Não crie agentes, tarefas ou automações.
Trabalhe em ciclos de observar a falha, confirmar causa, corrigir e verificar o comportamento. Continue na mesma tarefa enquanto houver progresso verificável, inclusive quando surgir outra causa local que impeça o mesmo aceite. Não encerre só porque um teste falhou ou uma segunda alteração é necessária. Após três ciclos consecutivos sem evidência nova nem avanço, entregue diagnóstico reutilizável e a menor decisão necessária; não repita a auditoria nem escale o modelo automaticamente. Rode os testes pertinentes e amplie a verificação quando houver motivo. Não remova asserções, oculte falhas ou use mocks para declarar integração real. Para Next/React, consulte a documentação instalada. Contrato de provedor sem fonte oficial disponível offline exige uma pendência explícita, não inferência.

Ao terminar, informe o comportamento que passou a funcionar, arquivos alterados, testes/resultados, nível de prova, risco residual e rollback seguro. Não reverta alterações preexistentes. Se o aceite estiver demonstrado, termine com PRONTO PARA O PRÓXIMO ENVIO. Isso não aprova go-live nem substitui a revisão prevista. Use PARE NESTE ENVIO somente para decisão do proprietário, ação externa/destrutiva não autorizada, infraestrutura essencial indisponível, conflito concreto com trabalho alheio ou três ciclos consecutivos sem progresso. Falha local corrigível exige continuar o trabalho, não devolver ao usuário a escolha de cada arquivo. Não avance sozinho para outro envio.
```

## Envio 16 — Processar todos os eventos do envelope

**Modelo:** gpt-5.6-terra  
**Esforço:** medium

Copie e envie:

```text
BASE DE TRABALHO: use exclusivamente <WORKSPACE_ROOT>, branch main, no modo local. Confira a raiz e a branch antes de operar. Não crie worktree, clone, branch ou stash; não troque de branch. Alterações sem commit já existentes devem ser preservadas e, sozinhas, não são bloqueio nem evidência de outras cópias. Se estiver em outra pasta, use a raiz indicada, sem copiar arquivos daquela pasta. Só pare por conflito concreto, edição simultânea no mesmo arquivo ou outro requisito obrigatório desta etapa.

AUTONOMIA PARA CONCLUIR:
O objetivo é entregar o comportamento desta etapa funcionando e verificado. Estão autorizadas correções locais reversíveis em configuração, preparação dos testes e código diretamente necessário ao aceite, mesmo fora da lista inicial de arquivos. Revalide a causa e preserve os limites de segurança; não enfraqueça controles para obter verde. Uma falha local ou dependência preexistente não é, sozinha, motivo para parar ou pedir um novo prompt. Restrições a refatorações/módulos não impedem a correção de uma dependência demonstrada. Limites externos, segredos, histórico de migrations, instalações e ações irreversíveis continuam valendo.

Conclua este resultado local: Percorrer cada evento suportado dos envelopes Meta e Instagram sem descartar silenciosamente os posteriores ao primeiro.

Projeto: <WORKSPACE_ROOT>
Antes de implementar, confira o resultado local necessário dos envios 15. Não presuma conclusão apenas pelo texto do plano.

Ponto de partida a confirmar:
Handlers consultam entry[0] e messaging[0] ou changes[0]. Um envelope com vários elementos pode ter somente o primeiro tratado.

Inspecione:
- <WORKSPACE_ROOT>/src/app/api/webhooks/instagram/route.ts
- <WORKSPACE_ROOT>/src/app/api/webhooks/meta-lead-ads/route.ts
- <WORKSPACE_ROOT>/src/types/webhooks.ts
- <WORKSPACE_ROOT>/tests/unit/webhooks-resilience.test.ts
- <WORKSPACE_ROOT>/tests/e2e/specs/meta-lead-ads.spec.ts
Os arquivos listados são pontos de partida. Siga e corrija as dependências locais diretamente necessárias ao aceite, explicando a causa e a relação com o fluxo. Não pare só porque o arquivo não estava listado. Preserve contratos e mudanças existentes; evite módulos novos ou refatoração geral. Se precisar de migration, use mudança aditiva; não edite nem renomeie histórico possivelmente aplicado.

O que fazer:
Extraia iteração tipada por entradas e eventos com limites explícitos. Reutilize o processamento unitário protegido. Defina ACK e falha parcial conforme contrato já validado; não confirme o lote inteiro como processado se houve descarte silencioso.

Regras específicas:
Cada evento mantém autenticação, vínculo e idempotência próprios. Um elemento não fornece tenant ou autoridade aos demais.

O que verificar:
Zero, um e vários eventos; várias entries; elemento inválido entre válidos; duplicado misturado; tenants diferentes; erro individual sem repetir efeitos já concluídos. Confirme contagem e resultado por evento.
Se alterar UI, inspecione desktop 1280x900 e mobile 375x812, incluindo foco, contraste, overflow e estados de erro, loading e vazio.

Só considere esta etapa pronta quando:
Todos os elementos suportados são considerados uma vez por identidade e nenhum evento posterior desaparece silenciosamente.

Não inclua nesta correção:
Não adicionar novos tipos de evento nem paralelizar efeitos sem política comprovada.

Risco e rollback:
Semântica de ACK e retry pertence ao provedor. Se não estiver documentada offline, registre gate. Rollback não reintroduz descarte silencioso.

Decisões ou ações reservadas ao proprietário:
Validar contrato de envelope, limites e ACK no sandbox autorizado.
Pendências externas podem continuar registradas para depois, desde que não impeçam o aceite local. Não execute essas ações por conta própria.

Limites e ciclo de trabalho:
Trabalhe somente no projeto local. Leia AGENTS.md e a skill aplicável; inspecione git status e preserve alterações existentes. Não faça commit, deploy, instalação, chamada externa, pagamento, mensagem, reserva real ou webhook real. Não leia segredos; de .env.example, somente nomes. Preserve a plataforma ampla, tenant, RLS e estados simulados explícitos. Não crie agentes, tarefas ou automações.
Trabalhe em ciclos de observar a falha, confirmar causa, corrigir e verificar o comportamento. Continue na mesma tarefa enquanto houver progresso verificável, inclusive quando surgir outra causa local que impeça o mesmo aceite. Não encerre só porque um teste falhou ou uma segunda alteração é necessária. Após três ciclos consecutivos sem evidência nova nem avanço, entregue diagnóstico reutilizável e a menor decisão necessária; não repita a auditoria nem escale o modelo automaticamente. Rode os testes pertinentes e amplie a verificação quando houver motivo. Não remova asserções, oculte falhas ou use mocks para declarar integração real. Para Next/React, consulte a documentação instalada. Contrato de provedor sem fonte oficial disponível offline exige uma pendência explícita, não inferência.

Ao terminar, informe o comportamento que passou a funcionar, arquivos alterados, testes/resultados, nível de prova, risco residual e rollback seguro. Não reverta alterações preexistentes. Se o aceite estiver demonstrado, termine com PRONTO PARA O PRÓXIMO ENVIO. Isso não aprova go-live nem substitui a revisão prevista. Use PARE NESTE ENVIO somente para decisão do proprietário, ação externa/destrutiva não autorizada, infraestrutura essencial indisponível, conflito concreto com trabalho alheio ou três ciclos consecutivos sem progresso. Falha local corrigível exige continuar o trabalho, não devolver ao usuário a escolha de cada arquivo. Não avance sozinho para outro envio.
```

## Envio 17 — Aplicar supressão antes do envio de campanha

**Modelo:** gpt-5.6-terra  
**Esforço:** high

Copie e envie:

```text
BASE DE TRABALHO: use exclusivamente <WORKSPACE_ROOT>, branch main, no modo local. Confira a raiz e a branch antes de operar. Não crie worktree, clone, branch ou stash; não troque de branch. Alterações sem commit já existentes devem ser preservadas e, sozinhas, não são bloqueio nem evidência de outras cópias. Se estiver em outra pasta, use a raiz indicada, sem copiar arquivos daquela pasta. Só pare por conflito concreto, edição simultânea no mesmo arquivo ou outro requisito obrigatório desta etapa.

AUTONOMIA PARA CONCLUIR:
O objetivo é entregar o comportamento desta etapa funcionando e verificado. Estão autorizadas correções locais reversíveis em configuração, preparação dos testes e código diretamente necessário ao aceite, mesmo fora da lista inicial de arquivos. Revalide a causa e preserve os limites de segurança; não enfraqueça controles para obter verde. Uma falha local ou dependência preexistente não é, sozinha, motivo para parar ou pedir um novo prompt. Restrições a refatorações/módulos não impedem a correção de uma dependência demonstrada. Limites externos, segredos, histórico de migrations, instalações e ações irreversíveis continuam valendo.

Conclua este resultado local: Fazer opt-out impedir tentativas de envio promocional nos caminhos de campanha existentes.

Projeto: <WORKSPACE_ROOT>
Antes de implementar, confira o resultado local necessário dos envios 12. Não presuma conclusão apenas pelo texto do plano.

Ponto de partida a confirmar:
O broadcast não consulta supressão antes de enviar. Outros caminhos filtram opt-out, mas há espera e processamento entre filtro inicial e efeito.

Inspecione:
- <WORKSPACE_ROOT>/src/lib/broadcast.ts
- <WORKSPACE_ROOT>/src/app/api/broadcast/dispatch/route.ts
- <WORKSPACE_ROOT>/src/app/api/campaigns/winback/route.ts
- <WORKSPACE_ROOT>/src/app/api/cron/winback/route.ts
- <WORKSPACE_ROOT>/src/lib/whatsapp-notifier.ts
- <WORKSPACE_ROOT>/tests/unit/broadcast.test.ts
Os arquivos listados são pontos de partida. Siga e corrija as dependências locais diretamente necessárias ao aceite, explicando a causa e a relação com o fluxo. Não pare só porque o arquivo não estava listado. Preserve contratos e mudanças existentes; evite módulos novos ou refatoração geral. Se precisar de migration, use mudança aditiva; não edite nem renomeie histórico possivelmente aplicado.

O que fazer:
Defina uma fonte de supressão coerente e consulte-a imediatamente antes da tentativa de efeito, inclusive após espera. Reutilize a policy nos caminhos promocionais existentes e registre supressão sem marcar entregue. Não decida automaticamente a política de mensagens transacionais.

Regras específicas:
Importação de contato não comprova opt-in. Supressão é por tenant e identidade normalizada. Falha de consulta não libera envio.

O que verificar:
Opt-out prévio; opt-out durante espera; número normalizado; A/B; erro de leitura; contato elegível; replay. Fake do provedor comprova ausência de chamada nos cenários suprimidos.
Se alterar UI, inspecione desktop 1280x900 e mobile 375x812, incluindo foco, contraste, overflow e estados de erro, loading e vazio.

Só considere esta etapa pronta quando:
Caminhos promocionais cobertos recusam envio quando a supressão já está registrada antes da tentativa. Limites de corrida com efeito já aceito são declarados.

Não inclua nesta correção:
Não enviar mensagens, redefinir consentimento legal ou implementar novo CRM.

Risco e rollback:
Mensagem já aceita externamente pode não ser cancelável. Rollback conserva supressão ou suspende campanha.

Decisões ou ações reservadas ao proprietário:
Definir consentimento, opt-in, retenção de supressão e política distinta para comunicações transacionais.
Pendências externas podem continuar registradas para depois, desde que não impeçam o aceite local. Não execute essas ações por conta própria.

Limites e ciclo de trabalho:
Trabalhe somente no projeto local. Leia AGENTS.md e a skill aplicável; inspecione git status e preserve alterações existentes. Não faça commit, deploy, instalação, chamada externa, pagamento, mensagem, reserva real ou webhook real. Não leia segredos; de .env.example, somente nomes. Preserve a plataforma ampla, tenant, RLS e estados simulados explícitos. Não crie agentes, tarefas ou automações.
Trabalhe em ciclos de observar a falha, confirmar causa, corrigir e verificar o comportamento. Continue na mesma tarefa enquanto houver progresso verificável, inclusive quando surgir outra causa local que impeça o mesmo aceite. Não encerre só porque um teste falhou ou uma segunda alteração é necessária. Após três ciclos consecutivos sem evidência nova nem avanço, entregue diagnóstico reutilizável e a menor decisão necessária; não repita a auditoria nem escale o modelo automaticamente. Rode os testes pertinentes e amplie a verificação quando houver motivo. Não remova asserções, oculte falhas ou use mocks para declarar integração real. Para Next/React, consulte a documentação instalada. Contrato de provedor sem fonte oficial disponível offline exige uma pendência explícita, não inferência.

Ao terminar, informe o comportamento que passou a funcionar, arquivos alterados, testes/resultados, nível de prova, risco residual e rollback seguro. Não reverta alterações preexistentes. Se o aceite estiver demonstrado, termine com PRONTO PARA O PRÓXIMO ENVIO. Isso não aprova go-live nem substitui a revisão prevista. Use PARE NESTE ENVIO somente para decisão do proprietário, ação externa/destrutiva não autorizada, infraestrutura essencial indisponível, conflito concreto com trabalho alheio ou três ciclos consecutivos sem progresso. Falha local corrigível exige continuar o trabalho, não devolver ao usuário a escolha de cada arquivo. Não avance sozinho para outro envio.
```

## Envio 18 — Fazer o worker respeitar cancelamento

**Modelo:** gpt-5.6-terra  
**Esforço:** high

Copie e envie:

```text
BASE DE TRABALHO: use exclusivamente <WORKSPACE_ROOT>, branch main, no modo local. Confira a raiz e a branch antes de operar. Não crie worktree, clone, branch ou stash; não troque de branch. Alterações sem commit já existentes devem ser preservadas e, sozinhas, não são bloqueio nem evidência de outras cópias. Se estiver em outra pasta, use a raiz indicada, sem copiar arquivos daquela pasta. Só pare por conflito concreto, edição simultânea no mesmo arquivo ou outro requisito obrigatório desta etapa.

AUTONOMIA PARA CONCLUIR:
O objetivo é entregar o comportamento desta etapa funcionando e verificado. Estão autorizadas correções locais reversíveis em configuração, preparação dos testes e código diretamente necessário ao aceite, mesmo fora da lista inicial de arquivos. Revalide a causa e preserve os limites de segurança; não enfraqueça controles para obter verde. Uma falha local ou dependência preexistente não é, sozinha, motivo para parar ou pedir um novo prompt. Restrições a refatorações/módulos não impedem a correção de uma dependência demonstrada. Limites externos, segredos, histórico de migrations, instalações e ações irreversíveis continuam valendo.

Conclua este resultado local: Interromper novas tentativas de envio quando campanha for cancelada ou pausada conforme contrato.

Projeto: <WORKSPACE_ROOT>
Antes de implementar, confira o resultado local necessário dos envios 17. Não presuma conclusão apenas pelo texto do plano.

Ponto de partida a confirmar:
Há verificação inicial de estado, mas não rechecagem efetiva no loop; cancelamento usa estado que pode continuar elegível ao runner.

Inspecione:
- <WORKSPACE_ROOT>/src/lib/broadcast.ts
- <WORKSPACE_ROOT>/src/app/api/broadcast/dispatch/route.ts
- <WORKSPACE_ROOT>/src/app/dashboard/campaigns/page.tsx
- <WORKSPACE_ROOT>/tests/unit/broadcast.test.ts
- <WORKSPACE_ROOT>/tests/unit/job-delivery-integrity.test.ts
Os arquivos listados são pontos de partida. Siga e corrija as dependências locais diretamente necessárias ao aceite, explicando a causa e a relação com o fluxo. Não pare só porque o arquivo não estava listado. Preserve contratos e mudanças existentes; evite módulos novos ou refatoração geral. Se precisar de migration, use mudança aditiva; não edite nem renomeie histórico possivelmente aplicado.

O que fazer:
Formalize transições mínimas de campanha, valide-as no servidor e consulte estado persistido antes de cada tentativa. Faça cancelamento/resume condicionais para evitar corrida. Preserve integração com supressão e ledger.

Regras específicas:
Estado terminal não é retomado implicitamente. Cancelamento de novas tentativas não equivale a desfazer envio já aceito.

O que verificar:
Cancelar no meio do lote; pausar durante espera; worker concorrente; resume de estado terminal; cancelamento idempotente; falha de consulta; envio já aceito não é contado como cancelado.
Se alterar UI, inspecione desktop 1280x900 e mobile 375x812, incluindo foco, contraste, overflow e estados de erro, loading e vazio.

Só considere esta etapa pronta quando:
Após observação do estado de cancelamento, o worker não inicia novas tentativas e a UI representa corretamente o resultado parcial.

Não inclua nesta correção:
Não criar infraestrutura de fila ou reescrever toda a campanha.

Risco e rollback:
Runtime interrompido e efeitos já aceitos exigem reconciliação separada. Rollback mantém estado conservador e impede retomada cega.

Decisões ou ações reservadas ao proprietário:
Confirmar semântica de pausa, retomada e cancelamento visível ao cliente.
Pendências externas podem continuar registradas para depois, desde que não impeçam o aceite local. Não execute essas ações por conta própria.

Limites e ciclo de trabalho:
Trabalhe somente no projeto local. Leia AGENTS.md e a skill aplicável; inspecione git status e preserve alterações existentes. Não faça commit, deploy, instalação, chamada externa, pagamento, mensagem, reserva real ou webhook real. Não leia segredos; de .env.example, somente nomes. Preserve a plataforma ampla, tenant, RLS e estados simulados explícitos. Não crie agentes, tarefas ou automações.
Trabalhe em ciclos de observar a falha, confirmar causa, corrigir e verificar o comportamento. Continue na mesma tarefa enquanto houver progresso verificável, inclusive quando surgir outra causa local que impeça o mesmo aceite. Não encerre só porque um teste falhou ou uma segunda alteração é necessária. Após três ciclos consecutivos sem evidência nova nem avanço, entregue diagnóstico reutilizável e a menor decisão necessária; não repita a auditoria nem escale o modelo automaticamente. Rode os testes pertinentes e amplie a verificação quando houver motivo. Não remova asserções, oculte falhas ou use mocks para declarar integração real. Para Next/React, consulte a documentação instalada. Contrato de provedor sem fonte oficial disponível offline exige uma pendência explícita, não inferência.

Ao terminar, informe o comportamento que passou a funcionar, arquivos alterados, testes/resultados, nível de prova, risco residual e rollback seguro. Não reverta alterações preexistentes. Se o aceite estiver demonstrado, termine com PRONTO PARA O PRÓXIMO ENVIO. Isso não aprova go-live nem substitui a revisão prevista. Use PARE NESTE ENVIO somente para decisão do proprietário, ação externa/destrutiva não autorizada, infraestrutura essencial indisponível, conflito concreto com trabalho alheio ou três ciclos consecutivos sem progresso. Falha local corrigível exige continuar o trabalho, não devolver ao usuário a escolha de cada arquivo. Não avance sozinho para outro envio.
```

## Envio 19 — Tornar reminders recuperáveis após atraso

**Modelo:** gpt-5.6-terra  
**Esforço:** high

Copie e envie:

```text
BASE DE TRABALHO: use exclusivamente <WORKSPACE_ROOT>, branch main, no modo local. Confira a raiz e a branch antes de operar. Não crie worktree, clone, branch ou stash; não troque de branch. Alterações sem commit já existentes devem ser preservadas e, sozinhas, não são bloqueio nem evidência de outras cópias. Se estiver em outra pasta, use a raiz indicada, sem copiar arquivos daquela pasta. Só pare por conflito concreto, edição simultânea no mesmo arquivo ou outro requisito obrigatório desta etapa.

AUTONOMIA PARA CONCLUIR:
O objetivo é entregar o comportamento desta etapa funcionando e verificado. Estão autorizadas correções locais reversíveis em configuração, preparação dos testes e código diretamente necessário ao aceite, mesmo fora da lista inicial de arquivos. Revalide a causa e preserve os limites de segurança; não enfraqueça controles para obter verde. Uma falha local ou dependência preexistente não é, sozinha, motivo para parar ou pedir um novo prompt. Restrições a refatorações/módulos não impedem a correção de uma dependência demonstrada. Limites externos, segredos, histórico de migrations, instalações e ações irreversíveis continuam valendo.

Conclua este resultado local: Definir processamento idempotente de reminders atrasados e um contrato de agendamento que possa ser configurado pelo proprietário.

Projeto: <WORKSPACE_ROOT>
Antes de implementar, confira o resultado local necessário dos envios 13, 12, 17. Não presuma conclusão apenas pelo texto do plano.

Ponto de partida a confirmar:
Janelas estreitas podem perder lembretes quando o job atrasa; erros de consulta podem coexistir com retorno genérico de sucesso. A configuração de cron não cobre reminders. A rota já exporta GET e POST.

Inspecione:
- <WORKSPACE_ROOT>/src/app/api/cron/reminders/route.ts
- <WORKSPACE_ROOT>/src/lib/delivery-ledger.ts
- <WORKSPACE_ROOT>/vercel.json
- <WORKSPACE_ROOT>/src/app/api/cron/dunning-check/route.ts
- <WORKSPACE_ROOT>/src/app/api/cron/growth-ads-pacing/route.ts
- <WORKSPACE_ROOT>/tests/unit/job-delivery-integrity.test.ts
- <WORKSPACE_ROOT>/docs/governance/GO_LIVE_RUNBOOK.md
Os arquivos listados são pontos de partida. Siga e corrija as dependências locais diretamente necessárias ao aceite, explicando a causa e a relação com o fluxo. Não pare só porque o arquivo não estava listado. Preserve contratos e mudanças existentes; evite módulos novos ou refatoração geral. Se precisar de migration, use mudança aditiva; não edite nem renomeie histórico possivelmente aplicado.

O que fazer:
Use vencimento e estado de processamento recuperável, com limite de atraso aprovado, em vez de depender apenas de janela pontual. Explicite falhas parciais e reconciliação. Documente cadência requerida e jobs existentes sem ativar scheduler por edição de vercel.json.

Regras específicas:
Job global exige identidade de job. Claim persistente impede duplicação. Falha parcial não retorna sucesso completo. Opt-out transacional segue decisão aprovada.

O que verificar:
Execução no prazo, atrasada dentro e fora do limite, duplicada e concorrente; erro de banco; falha de provedor; timezone; agenda cancelada; autenticação do cron; repetição após sucesso não reenvia.
Se alterar UI, inspecione desktop 1280x900 e mobile 375x812, incluindo foco, contraste, overflow e estados de erro, loading e vazio.

Só considere esta etapa pronta quando:
Não há perda silenciosa nos cenários de atraso cobertos; resultado parcial é explícito; cadence requerida está documentada e desativada externamente até aprovação.

Não inclua nesta correção:
Não ativar cron, alterar plano de hosting, mudar jobs de growth ou dunning por conveniência.

Risco e rollback:
Recuperação fora do limite depende de política de negócio. Rollback suspende processamento se necessário e preserva ledger.

Decisões ou ações reservadas ao proprietário:
Aprovar cadência, infraestrutura, custo, tolerância de atraso, destinatários e tratamento transacional de opt-out.
Pendências externas podem continuar registradas para depois, desde que não impeçam o aceite local. Não execute essas ações por conta própria.

Limites e ciclo de trabalho:
Trabalhe somente no projeto local. Leia AGENTS.md e a skill aplicável; inspecione git status e preserve alterações existentes. Não faça commit, deploy, instalação, chamada externa, pagamento, mensagem, reserva real ou webhook real. Não leia segredos; de .env.example, somente nomes. Preserve a plataforma ampla, tenant, RLS e estados simulados explícitos. Não crie agentes, tarefas ou automações.
Trabalhe em ciclos de observar a falha, confirmar causa, corrigir e verificar o comportamento. Continue na mesma tarefa enquanto houver progresso verificável, inclusive quando surgir outra causa local que impeça o mesmo aceite. Não encerre só porque um teste falhou ou uma segunda alteração é necessária. Após três ciclos consecutivos sem evidência nova nem avanço, entregue diagnóstico reutilizável e a menor decisão necessária; não repita a auditoria nem escale o modelo automaticamente. Rode os testes pertinentes e amplie a verificação quando houver motivo. Não remova asserções, oculte falhas ou use mocks para declarar integração real. Para Next/React, consulte a documentação instalada. Contrato de provedor sem fonte oficial disponível offline exige uma pendência explícita, não inferência.

Ao terminar, informe o comportamento que passou a funcionar, arquivos alterados, testes/resultados, nível de prova, risco residual e rollback seguro. Não reverta alterações preexistentes. Se o aceite estiver demonstrado, termine com PRONTO PARA O PRÓXIMO ENVIO. Isso não aprova go-live nem substitui a revisão prevista. Use PARE NESTE ENVIO somente para decisão do proprietário, ação externa/destrutiva não autorizada, infraestrutura essencial indisponível, conflito concreto com trabalho alheio ou três ciclos consecutivos sem progresso. Falha local corrigível exige continuar o trabalho, não devolver ao usuário a escolha de cada arquivo. Não avance sozinho para outro envio.
```

## Envio 20 — Aplicar direitos dos add-ons pagos

**Modelo:** gpt-5.6-sol  
**Esforço:** high

Copie e envie:

```text
BASE DE TRABALHO: use exclusivamente <WORKSPACE_ROOT>, branch main, no modo local. Confira a raiz e a branch antes de operar. Não crie worktree, clone, branch ou stash; não troque de branch. Alterações sem commit já existentes devem ser preservadas e, sozinhas, não são bloqueio nem evidência de outras cópias. Se estiver em outra pasta, use a raiz indicada, sem copiar arquivos daquela pasta. Só pare por conflito concreto, edição simultânea no mesmo arquivo ou outro requisito obrigatório desta etapa.

AUTONOMIA PARA CONCLUIR:
O objetivo é entregar o comportamento desta etapa funcionando e verificado. Estão autorizadas correções locais reversíveis em configuração, preparação dos testes e código diretamente necessário ao aceite, mesmo fora da lista inicial de arquivos. Revalide a causa e preserve os limites de segurança; não enfraqueça controles para obter verde. Uma falha local ou dependência preexistente não é, sozinha, motivo para parar ou pedir um novo prompt. Restrições a refatorações/módulos não impedem a correção de uma dependência demonstrada. Limites externos, segredos, histórico de migrations, instalações e ações irreversíveis continuam valendo.

Conclua este resultado local: Aplicar exatamente os direitos de plano e add-ons de um checkout reconciliado, sem duplicação.

Projeto: <WORKSPACE_ROOT>
Antes de implementar, confira o resultado local necessário dos envios 9, 11, 12. Não presuma conclusão apenas pelo texto do plano.

Ponto de partida a confirmar:
O checkout persiste selected_addons, mas o caminho de aprovação aplica principalmente o tier. Cobrar um add-on sem conceder o direito correspondente viola o contrato comprado.

Inspecione:
- <WORKSPACE_ROOT>/src/app/api/checkout/mercadopago/route.ts
- <WORKSPACE_ROOT>/src/app/api/webhooks/mercadopago/route.ts
- <WORKSPACE_ROOT>/src/lib/fiscal-subscription-agent.ts
- <WORKSPACE_ROOT>/src/lib/pricing-catalog.ts
- <WORKSPACE_ROOT>/src/lib/plan-gates.ts
- <WORKSPACE_ROOT>/supabase/migrations/20260820_payment_integrity_and_global_rls.sql
- <WORKSPACE_ROOT>/tests/unit/mercadopago-webhook.test.ts
Os arquivos listados são pontos de partida. Siga e corrija as dependências locais diretamente necessárias ao aceite, explicando a causa e a relação com o fluxo. Não pare só porque o arquivo não estava listado. Preserve contratos e mudanças existentes; evite módulos novos ou refatoração geral. Se precisar de migration, use mudança aditiva; não edite nem renomeie histórico possivelmente aplicado.

O que fazer:
Carregue os add-ons confiáveis da intenção e aplique direitos de forma atômica/idempotente ou por estados recuperáveis claramente modelados. Verifique todos os resultados de persistência. Separe confirmação do pagamento de falha de notificação ou etapa fiscal.

Regras específicas:
Direitos derivam da intenção persistida e do pagamento reconciliado, não de metadata recebida. Assinatura, tolerância temporal, valor, moeda e idempotência existentes são preservados.

O que verificar:
Plano sem add-on; um e vários add-ons; duplicação concorrente; valor/moeda divergentes; metadata adulterada; falha na aplicação de direitos; retomada sem segunda concessão; acesso à capacidade após pagamento válido em fixture.
Se alterar UI, inspecione desktop 1280x900 e mobile 375x812, incluindo foco, contraste, overflow e estados de erro, loading e vazio.

Só considere esta etapa pronta quando:
Cada compra validada concede exatamente os direitos persistidos uma vez; inconsistência fica pendente de reconciliação e não é apresentada como sucesso completo.

Não inclua nesta correção:
Não implementar recorrência, novo gateway, refund ou cobrança real.

Risco e rollback:
Pagamento aprovado com atualização interna parcial exige reconciliação. Rollback preserva eventos e intenções; não apaga histórico nem revoga direitos sem decisão.

Decisões ou ações reservadas ao proprietário:
Aprovar catálogo, validade dos add-ons, direitos legados e política de reconciliação; sandbox financeiro em gate separado.
Pendências externas podem continuar registradas para depois, desde que não impeçam o aceite local. Não execute essas ações por conta própria.

Limites e ciclo de trabalho:
Trabalhe somente no projeto local. Leia AGENTS.md e a skill aplicável; inspecione git status e preserve alterações existentes. Não faça commit, deploy, instalação, chamada externa, pagamento, mensagem, reserva real ou webhook real. Não leia segredos; de .env.example, somente nomes. Preserve a plataforma ampla, tenant, RLS e estados simulados explícitos. Não crie agentes, tarefas ou automações.
Trabalhe em ciclos de observar a falha, confirmar causa, corrigir e verificar o comportamento. Continue na mesma tarefa enquanto houver progresso verificável, inclusive quando surgir outra causa local que impeça o mesmo aceite. Não encerre só porque um teste falhou ou uma segunda alteração é necessária. Após três ciclos consecutivos sem evidência nova nem avanço, entregue diagnóstico reutilizável e a menor decisão necessária; não repita a auditoria nem escale o modelo automaticamente. Rode os testes pertinentes e amplie a verificação quando houver motivo. Não remova asserções, oculte falhas ou use mocks para declarar integração real. Para Next/React, consulte a documentação instalada. Contrato de provedor sem fonte oficial disponível offline exige uma pendência explícita, não inferência.

Ao terminar, informe o comportamento que passou a funcionar, arquivos alterados, testes/resultados, nível de prova, risco residual e rollback seguro. Não reverta alterações preexistentes. Se o aceite estiver demonstrado, termine com PRONTO PARA O PRÓXIMO ENVIO. Isso não aprova go-live nem substitui a revisão prevista. Use PARE NESTE ENVIO somente para decisão do proprietário, ação externa/destrutiva não autorizada, infraestrutura essencial indisponível, conflito concreto com trabalho alheio ou três ciclos consecutivos sem progresso. Falha local corrigível exige continuar o trabalho, não devolver ao usuário a escolha de cada arquivo. Não avance sozinho para outro envio.
```

## Envio 21 — Manter estado fiscal pendente sem autorização

**Modelo:** gpt-5.6-terra  
**Esforço:** high

Copie e envie:

```text
BASE DE TRABALHO: use exclusivamente <WORKSPACE_ROOT>, branch main, no modo local. Confira a raiz e a branch antes de operar. Não crie worktree, clone, branch ou stash; não troque de branch. Alterações sem commit já existentes devem ser preservadas e, sozinhas, não são bloqueio nem evidência de outras cópias. Se estiver em outra pasta, use a raiz indicada, sem copiar arquivos daquela pasta. Só pare por conflito concreto, edição simultânea no mesmo arquivo ou outro requisito obrigatório desta etapa.

AUTONOMIA PARA CONCLUIR:
O objetivo é entregar o comportamento desta etapa funcionando e verificado. Estão autorizadas correções locais reversíveis em configuração, preparação dos testes e código diretamente necessário ao aceite, mesmo fora da lista inicial de arquivos. Revalide a causa e preserve os limites de segurança; não enfraqueça controles para obter verde. Uma falha local ou dependência preexistente não é, sozinha, motivo para parar ou pedir um novo prompt. Restrições a refatorações/módulos não impedem a correção de uma dependência demonstrada. Limites externos, segredos, histórico de migrations, instalações e ações irreversíveis continuam valendo.

Conclua este resultado local: Eliminar emissão, autorização e enquadramento fiscal inferidos ou fictícios.

Projeto: <WORKSPACE_ROOT>
Antes de implementar, confira o resultado local necessário dos envios 20, 12. Não presuma conclusão apenas pelo texto do plano.

Ponto de partida a confirmar:
O agente produz identificadores fiscais locais e infere exportação/isenção de moeda ou telefone. Notificador pode anunciar autorização com base apenas em identificador retornado.

Inspecione:
- <WORKSPACE_ROOT>/src/lib/fiscal-subscription-agent.ts
- <WORKSPACE_ROOT>/src/lib/fiscal-notifier.ts
- <WORKSPACE_ROOT>/tests/unit/fiscal-subscription.test.ts
- <WORKSPACE_ROOT>/tests/unit/admin-notifier.test.ts
Os arquivos listados são pontos de partida. Siga e corrija as dependências locais diretamente necessárias ao aceite, explicando a causa e a relação com o fluxo. Não pare só porque o arquivo não estava listado. Preserve contratos e mudanças existentes; evite módulos novos ou refatoração geral. Se precisar de migration, use mudança aditiva; não edite nem renomeie histórico possivelmente aplicado.

O que fazer:
Remova inferências de emissão/isenção sem contrato aprovado. Use estado pendente ou de revisão quando faltarem dados e prova. Distinga solicitação aceita de autorização fiscal comprovada. Atualize testes que atualmente cristalizam comportamento fictício.

Regras específicas:
Pagamento recebido não comprova documento fiscal autorizado. Telefone, moeda ou ID genérico não comprovam enquadramento tributário. Nunca inventar número de nota.

O que verificar:
Moeda estrangeira e telefone internacional não concedem isenção; ID genérico não autoriza nota; falha fiscal não vira autorização; pagamento mantém seu estado próprio; fixture de autorização só é aceita quando o contrato oficial está documentado.
Se alterar UI, inspecione desktop 1280x900 e mobile 375x812, incluindo foco, contraste, overflow e estados de erro, loading e vazio.

Só considere esta etapa pronta quando:
Nenhuma comunicação ou persistência afirma emissão/autorização/isenção sem evidência suficiente. Política não definida permanece pendente.

Não inclua nesta correção:
Não interpretar legislação por conta própria, implementar motor tributário ou emitir documento real.

Risco e rollback:
Operação fiscal permanece bloqueada até aprovação profissional e validação do provedor. Rollback não restaura números fictícios nem mensagens de autorização.

Decisões ou ações reservadas ao proprietário:
Contador/proprietário definem enquadramento, retenções, contrato fiscal e homologação; consultas e emissão externas exigem aprovação.
Pendências externas podem continuar registradas para depois, desde que não impeçam o aceite local. Não execute essas ações por conta própria.

Limites e ciclo de trabalho:
Trabalhe somente no projeto local. Leia AGENTS.md e a skill aplicável; inspecione git status e preserve alterações existentes. Não faça commit, deploy, instalação, chamada externa, pagamento, mensagem, reserva real ou webhook real. Não leia segredos; de .env.example, somente nomes. Preserve a plataforma ampla, tenant, RLS e estados simulados explícitos. Não crie agentes, tarefas ou automações.
Trabalhe em ciclos de observar a falha, confirmar causa, corrigir e verificar o comportamento. Continue na mesma tarefa enquanto houver progresso verificável, inclusive quando surgir outra causa local que impeça o mesmo aceite. Não encerre só porque um teste falhou ou uma segunda alteração é necessária. Após três ciclos consecutivos sem evidência nova nem avanço, entregue diagnóstico reutilizável e a menor decisão necessária; não repita a auditoria nem escale o modelo automaticamente. Rode os testes pertinentes e amplie a verificação quando houver motivo. Não remova asserções, oculte falhas ou use mocks para declarar integração real. Para Next/React, consulte a documentação instalada. Contrato de provedor sem fonte oficial disponível offline exige uma pendência explícita, não inferência.

Ao terminar, informe o comportamento que passou a funcionar, arquivos alterados, testes/resultados, nível de prova, risco residual e rollback seguro. Não reverta alterações preexistentes. Se o aceite estiver demonstrado, termine com PRONTO PARA O PRÓXIMO ENVIO. Isso não aprova go-live nem substitui a revisão prevista. Use PARE NESTE ENVIO somente para decisão do proprietário, ação externa/destrutiva não autorizada, infraestrutura essencial indisponível, conflito concreto com trabalho alheio ou três ciclos consecutivos sem progresso. Falha local corrigível exige continuar o trabalho, não devolver ao usuário a escolha de cada arquivo. Não avance sozinho para outro envio.
```

## Envio 22 — Revisar efeitos dinheiro e idempotência

**Modelo:** gpt-6-astra  
**Esforço:** xhigh  
**Esta etapa é somente revisão.**

Copie e envie:

```text
BASE DE TRABALHO: use exclusivamente <WORKSPACE_ROOT>, branch main, no modo local. Confira a raiz e a branch antes de operar. Não crie worktree, clone, branch ou stash; não troque de branch. Alterações sem commit já existentes devem ser preservadas e, sozinhas, não são bloqueio nem evidência de outras cópias. Se estiver em outra pasta, use a raiz indicada, sem copiar arquivos daquela pasta. Só pare por conflito concreto, edição simultânea no mesmo arquivo ou outro requisito obrigatório desta etapa.

Revise somente estas correções no projeto <WORKSPACE_ROOT>:
- Envio 11: Unificar permissões por plano.
- Envio 12: Distinguir aceitação entrega e resultado incerto.
- Envio 13: Reservar horários com exclusão de sobreposição.
- Envio 14: Vincular confirmação da IA à proposta exata.
- Envio 15: Deduplicar eventos do Instagram.
- Envio 16: Processar todos os eventos do envelope.
- Envio 17: Aplicar supressão antes do envio de campanha.
- Envio 18: Fazer o worker respeitar cancelamento.
- Envio 19: Tornar reminders recuperáveis após atraso.
- Envio 20: Aplicar direitos dos add-ons pagos.
- Envio 21: Manter estado fiscal pendente sem autorização.

As especificações estão em <WORKSPACE_ROOT>/docs/handoffs/ZELO_EXECUTION_PLAN_PROMPTS.md. Consulte somente os envios listados se faltar contexto; não releia o documento inteiro.

Trabalhe em modo READ-ONLY. Não edite nem crie arquivos, execute suítes que escrevam, instale, acesse serviços externos ou leia segredos. Não crie agentes.

Objetivo desta revisão:
Direitos comprados, validação de pagamento, confirmação de reserva, exclusão de horários, deduplicação de evento, ACK em lote, entrega incerta, supressão e cancelamento.

Leia AGENTS.md e a skill de revisão aplicável. Inspecione somente os contratos, o código afetado, os diffs atribuíveis a essas correções e suas evidências locais. Não repita a auditoria completa do projeto. Se os resultados das execuções não estiverem disponíveis, peça apenas o material que falta, sem inventá-lo.

Verifique principalmente:
Concorrência e replay; falha antes/depois do efeito; timeout após aceitação; metadata adulterada; recibo insuficiente; negação de reserva; opt-out e cancelamento durante espera; fiscal sem prova.

Confirme que a causa foi resolvida, que não há outro caminho contornando a proteção e que os testes verificam comportamento. Documento, nome de função e mock não comprovam integração real. Não solicite refatoração estética.

Se o escopo for grande demais para uma revisão confiável, delimite o trecho ainda não revisado e mantenha a etapa pendente. Não aprove o conjunto usando uma amostra insuficiente.

Responda com escopo revisado, achados por arquivo e linha, evidência e risco residual.
Libera integração local das alterações de efeitos. Contrato-fixture não libera pagamento, mensagem, reserva, emissão fiscal ou cron real.

Se a revisão local for aceitável, termine com PRONTO PARA O PRÓXIMO ENVIO. Isso não aprova produção.
Se houver falha ou evidência obrigatória ausente, termine com PARE NESTE ENVIO. Inclua o teste que falta ou uma instrução de correção pronta para enviar ao executor responsável. Não implemente a correção.
Não aumentar esforço para max nem iniciar outra revisão automaticamente.
```

## Envio 23 — Conter conteúdo não confiável no renderer

**Modelo:** gpt-5.6-terra  
**Esforço:** high

Copie e envie:

```text
BASE DE TRABALHO: use exclusivamente <WORKSPACE_ROOT>, branch main, no modo local. Confira a raiz e a branch antes de operar. Não crie worktree, clone, branch ou stash; não troque de branch. Alterações sem commit já existentes devem ser preservadas e, sozinhas, não são bloqueio nem evidência de outras cópias. Se estiver em outra pasta, use a raiz indicada, sem copiar arquivos daquela pasta. Só pare por conflito concreto, edição simultânea no mesmo arquivo ou outro requisito obrigatório desta etapa.

AUTONOMIA PARA CONCLUIR:
O objetivo é entregar o comportamento desta etapa funcionando e verificado. Estão autorizadas correções locais reversíveis em configuração, preparação dos testes e código diretamente necessário ao aceite, mesmo fora da lista inicial de arquivos. Revalide a causa e preserve os limites de segurança; não enfraqueça controles para obter verde. Uma falha local ou dependência preexistente não é, sozinha, motivo para parar ou pedir um novo prompt. Restrições a refatorações/módulos não impedem a correção de uma dependência demonstrada. Limites externos, segredos, histórico de migrations, instalações e ações irreversíveis continuam valendo.

Conclua este resultado local: Impedir execução e acesso de rede originados de campos de conteúdo ao renderizar imagens.

Projeto: <WORKSPACE_ROOT>
Antes de implementar, confira o resultado local necessário dos envios 3. Não presuma conclusão apenas pelo texto do plano.

Ponto de partida a confirmar:
O renderer interpola texto e cores em HTML/CSS, usa navegador com JavaScript e carrega fontes externas. Conteúdo fornecido por usuário ou IA não pode controlar execução ou rede.

Inspecione:
- <WORKSPACE_ROOT>/src/lib/renderer.ts
- <WORKSPACE_ROOT>/src/lib/client-renderer.ts
- <WORKSPACE_ROOT>/src/app/api/content/generate/route.ts
- <WORKSPACE_ROOT>/src/app/api/content/update/route.ts
- <WORKSPACE_ROOT>/tests/e2e/specs/content.spec.ts
Os arquivos listados são pontos de partida. Siga e corrija as dependências locais diretamente necessárias ao aceite, explicando a causa e a relação com o fluxo. Não pare só porque o arquivo não estava listado. Preserve contratos e mudanças existentes; evite módulos novos ou refatoração geral. Se precisar de migration, use mudança aditiva; não edite nem renomeie histórico possivelmente aplicado.

O que fazer:
Escape textos no contexto correto, valide cores e demais atributos por schema restrito, desative JavaScript quando desnecessário e bloqueie recursos de rede. Use assets/fontes locais disponíveis ou alternativa local declarada. Limite tamanho, tempo e quantidade. Se houver exigência real de rede, não crie exceção genérica; registre o contrato necessário.

Regras específicas:
Texto é dado, não HTML executável. CSS dinâmico segue allowlist. A renderização não acessa loopback, rede privada ou destinos externos controlados por conteúdo.

O que verificar:
Scripts, event handlers, tags, CSS url, iframe, URLs privadas, redirecionamentos e inputs extensos; verifique que nenhuma requisição sai do processo. Conteúdo válido ainda renderiza. Não realizar probes reais de SSRF.
Se alterar UI, inspecione desktop 1280x900 e mobile 375x812, incluindo foco, contraste, overflow e estados de erro, loading e vazio.

Só considere esta etapa pronta quando:
Entradas adversariais não executam nem geram saída de rede; imagem legítima mantém legibilidade; falhas permanecem tipadas conforme envio 3.

Não inclua nesta correção:
Não instalar navegador/fontes, redesenhar o conteúdo ou construir serviço remoto de renderização.

Risco e rollback:
Configuração de sandbox do navegador e isolamento do host exigem validação operacional. Rollback não reabre rede nem execução de conteúdo; mantenha renderer indisponível se necessário.

Decisões ou ações reservadas ao proprietário:
Aprovar infraestrutura de navegador e assets locais necessários. Qualquer abertura de rede exige decisão explícita.
Pendências externas podem continuar registradas para depois, desde que não impeçam o aceite local. Não execute essas ações por conta própria.

Limites e ciclo de trabalho:
Trabalhe somente no projeto local. Leia AGENTS.md e a skill aplicável; inspecione git status e preserve alterações existentes. Não faça commit, deploy, instalação, chamada externa, pagamento, mensagem, reserva real ou webhook real. Não leia segredos; de .env.example, somente nomes. Preserve a plataforma ampla, tenant, RLS e estados simulados explícitos. Não crie agentes, tarefas ou automações.
Trabalhe em ciclos de observar a falha, confirmar causa, corrigir e verificar o comportamento. Continue na mesma tarefa enquanto houver progresso verificável, inclusive quando surgir outra causa local que impeça o mesmo aceite. Não encerre só porque um teste falhou ou uma segunda alteração é necessária. Após três ciclos consecutivos sem evidência nova nem avanço, entregue diagnóstico reutilizável e a menor decisão necessária; não repita a auditoria nem escale o modelo automaticamente. Rode os testes pertinentes e amplie a verificação quando houver motivo. Não remova asserções, oculte falhas ou use mocks para declarar integração real. Para Next/React, consulte a documentação instalada. Contrato de provedor sem fonte oficial disponível offline exige uma pendência explícita, não inferência.

Ao terminar, informe o comportamento que passou a funcionar, arquivos alterados, testes/resultados, nível de prova, risco residual e rollback seguro. Não reverta alterações preexistentes. Se o aceite estiver demonstrado, termine com PRONTO PARA O PRÓXIMO ENVIO. Isso não aprova go-live nem substitui a revisão prevista. Use PARE NESTE ENVIO somente para decisão do proprietário, ação externa/destrutiva não autorizada, infraestrutura essencial indisponível, conflito concreto com trabalho alheio ou três ciclos consecutivos sem progresso. Falha local corrigível exige continuar o trabalho, não devolver ao usuário a escolha de cada arquivo. Não avance sozinho para outro envio.
```

## Envio 24 — Persistir mídia com contrato único

**Modelo:** gpt-5.6-terra  
**Esforço:** high

Copie e envie:

```text
BASE DE TRABALHO: use exclusivamente <WORKSPACE_ROOT>, branch main, no modo local. Confira a raiz e a branch antes de operar. Não crie worktree, clone, branch ou stash; não troque de branch. Alterações sem commit já existentes devem ser preservadas e, sozinhas, não são bloqueio nem evidência de outras cópias. Se estiver em outra pasta, use a raiz indicada, sem copiar arquivos daquela pasta. Só pare por conflito concreto, edição simultânea no mesmo arquivo ou outro requisito obrigatório desta etapa.

AUTONOMIA PARA CONCLUIR:
O objetivo é entregar o comportamento desta etapa funcionando e verificado. Estão autorizadas correções locais reversíveis em configuração, preparação dos testes e código diretamente necessário ao aceite, mesmo fora da lista inicial de arquivos. Revalide a causa e preserve os limites de segurança; não enfraqueça controles para obter verde. Uma falha local ou dependência preexistente não é, sozinha, motivo para parar ou pedir um novo prompt. Restrições a refatorações/módulos não impedem a correção de uma dependência demonstrada. Limites externos, segredos, histórico de migrations, instalações e ações irreversíveis continuam valendo.

Conclua este resultado local: Alinhar gravação e leitura de mídia, sem publicar URLs de upload que falhou nem decodificar URL como base64.

Projeto: <WORKSPACE_ROOT>
Antes de implementar, confira o resultado local necessário dos envios 23, 3, 2, 5. Não presuma conclusão apenas pelo texto do plano.

Ponto de partida a confirmar:
content/update pode obter URL pública depois de erro de upload; rendered_slides pode conter URL, enquanto content/render trata o valor como base64.

Inspecione:
- <WORKSPACE_ROOT>/src/app/api/content/update/route.ts
- <WORKSPACE_ROOT>/src/app/api/content/render/route.ts
- <WORKSPACE_ROOT>/src/app/api/content/generate/route.ts
- <WORKSPACE_ROOT>/src/lib/client-renderer.ts
- <WORKSPACE_ROOT>/src/app/dashboard/posts/page.tsx
- <WORKSPACE_ROOT>/supabase/migrations
- <WORKSPACE_ROOT>/tests/e2e/specs/content.spec.ts
Os arquivos listados são pontos de partida. Siga e corrija as dependências locais diretamente necessárias ao aceite, explicando a causa e a relação com o fluxo. Não pare só porque o arquivo não estava listado. Preserve contratos e mudanças existentes; evite módulos novos ou refatoração geral. Se precisar de migration, use mudança aditiva; não edite nem renomeie histórico possivelmente aplicado.

O que fazer:
Defina representação inequívoca para bytes e referências persistidas. Verifique erro antes de gerar/persistir URL; modele estado parcial. Valide MIME, tamanho e paths. Preserve conteúdo legado por leitura compatível delimitada, sem migração destrutiva. Documente buckets/policies necessários.

Regras específicas:
Objeto de mídia pertence ao tenant e ao post autorizado. Upload falho não gera sucesso. Tipo, tamanho e origem não são confiáveis por estarem no payload.

O que verificar:
Upload válido e falho; erro de persistência após upload; URL/base64 inválidos; MIME e tamanho; path de B; leitura legada; geração seguida de edição e renderização; recurso privado mantém cache do envio 2.
Se alterar UI, inspecione desktop 1280x900 e mobile 375x812, incluindo foco, contraste, overflow e estados de erro, loading e vazio.

Só considere esta etapa pronta quando:
Cada referência persistida corresponde a estado de armazenamento conhecido e leitura interpreta o tipo correto. Nenhum upload falho é apresentado como mídia publicada.

Não inclua nesta correção:
Não publicar conteúdo em canais, criar bucket remoto ou migrar blobs reais.

Risco e rollback:
Objetos órfãos e formatos legados podem exigir reconciliação. Rollback preserva referências e não apaga mídia; não restaurar sucesso após erro.

Decisões ou ações reservadas ao proprietário:
Aprovar visibilidade, retenção e policies do storage; executar configuração/migração externa separadamente.
Pendências externas podem continuar registradas para depois, desde que não impeçam o aceite local. Não execute essas ações por conta própria.

Limites e ciclo de trabalho:
Trabalhe somente no projeto local. Leia AGENTS.md e a skill aplicável; inspecione git status e preserve alterações existentes. Não faça commit, deploy, instalação, chamada externa, pagamento, mensagem, reserva real ou webhook real. Não leia segredos; de .env.example, somente nomes. Preserve a plataforma ampla, tenant, RLS e estados simulados explícitos. Não crie agentes, tarefas ou automações.
Trabalhe em ciclos de observar a falha, confirmar causa, corrigir e verificar o comportamento. Continue na mesma tarefa enquanto houver progresso verificável, inclusive quando surgir outra causa local que impeça o mesmo aceite. Não encerre só porque um teste falhou ou uma segunda alteração é necessária. Após três ciclos consecutivos sem evidência nova nem avanço, entregue diagnóstico reutilizável e a menor decisão necessária; não repita a auditoria nem escale o modelo automaticamente. Rode os testes pertinentes e amplie a verificação quando houver motivo. Não remova asserções, oculte falhas ou use mocks para declarar integração real. Para Next/React, consulte a documentação instalada. Contrato de provedor sem fonte oficial disponível offline exige uma pendência explícita, não inferência.

Ao terminar, informe o comportamento que passou a funcionar, arquivos alterados, testes/resultados, nível de prova, risco residual e rollback seguro. Não reverta alterações preexistentes. Se o aceite estiver demonstrado, termine com PRONTO PARA O PRÓXIMO ENVIO. Isso não aprova go-live nem substitui a revisão prevista. Use PARE NESTE ENVIO somente para decisão do proprietário, ação externa/destrutiva não autorizada, infraestrutura essencial indisponível, conflito concreto com trabalho alheio ou três ciclos consecutivos sem progresso. Falha local corrigível exige continuar o trabalho, não devolver ao usuário a escolha de cada arquivo. Não avance sozinho para outro envio.
```

## Envio 25 — Ativar memória e FAQ somente por revisão atômica

**Modelo:** gpt-5.6-sol  
**Esforço:** high

Copie e envie:

```text
BASE DE TRABALHO: use exclusivamente <WORKSPACE_ROOT>, branch main, no modo local. Confira a raiz e a branch antes de operar. Não crie worktree, clone, branch ou stash; não troque de branch. Alterações sem commit já existentes devem ser preservadas e, sozinhas, não são bloqueio nem evidência de outras cópias. Se estiver em outra pasta, use a raiz indicada, sem copiar arquivos daquela pasta. Só pare por conflito concreto, edição simultânea no mesmo arquivo ou outro requisito obrigatório desta etapa.

AUTONOMIA PARA CONCLUIR:
O objetivo é entregar o comportamento desta etapa funcionando e verificado. Estão autorizadas correções locais reversíveis em configuração, preparação dos testes e código diretamente necessário ao aceite, mesmo fora da lista inicial de arquivos. Revalide a causa e preserve os limites de segurança; não enfraqueça controles para obter verde. Uma falha local ou dependência preexistente não é, sozinha, motivo para parar ou pedir um novo prompt. Restrições a refatorações/módulos não impedem a correção de uma dependência demonstrada. Limites externos, segredos, histórico de migrations, instalações e ações irreversíveis continuam valendo.

Conclua este resultado local: Fechar escritas diretas em memória ativa e tornar aprovação, versão e rollback coerentes sob concorrência.

Projeto: <WORKSPACE_ROOT>
Antes de implementar, confira o resultado local necessário dos envios 5, 4, 7. Não presuma conclusão apenas pelo texto do plano.

Ponto de partida a confirmar:
A UI escreve diretamente em faq_base; campos de feedback podem ser alterados fora da fila. memory-review faz operações separadas e compensações que podem falhar ou sobrescrever versão posterior.

Inspecione:
- <WORKSPACE_ROOT>/src/app/dashboard/faq/page.tsx
- <WORKSPACE_ROOT>/src/app/api/memory/review/route.ts
- <WORKSPACE_ROOT>/src/lib/memory-review.ts
- <WORKSPACE_ROOT>/src/lib/memory-quarantine.ts
- <WORKSPACE_ROOT>/src/lib/brand-identity-policy.ts
- <WORKSPACE_ROOT>/supabase/migrations/20260820_agent_action_and_memory_quarantine.sql
- <WORKSPACE_ROOT>/tests/unit/agent-policy-memory.test.ts
Os arquivos listados são pontos de partida. Siga e corrija as dependências locais diretamente necessárias ao aceite, explicando a causa e a relação com o fluxo. Não pare só porque o arquivo não estava listado. Preserve contratos e mudanças existentes; evite módulos novos ou refatoração geral. Se precisar de migration, use mudança aditiva; não edite nem renomeie histórico possivelmente aplicado.

O que fazer:
Faça UI submeter candidatos, removendo caminhos diretos de ativação. Use operação transacional ou controle de versão condicional para ativar candidato e registrar sua decisão. Defina rollback por versão e conflito explícito. Ajuste grants/RLS de FAQ e campos sensíveis relacionados.

Regras específicas:
Conteúdo derivado entra em quarentena com proveniência e tenant. Revisão exige papel autorizado. Rollback de uma versão não apaga edição posterior.

O que verificar:
Escrita direta no banco recusada; candidato de B; papel insuficiente; duas aprovações concorrentes; falha intermediária; rollback após nova versão; candidato com PII/adversarial; rejeição não altera memória ativa.
Se alterar UI, inspecione desktop 1280x900 e mobile 375x812, incluindo foco, contraste, overflow e estados de erro, loading e vazio.

Só considere esta etapa pronta quando:
Toda mudança ativa tem revisão e proveniência autorizadas; falha/concorrência não deixam candidato e memória em estados contraditórios.

Não inclua nesta correção:
Não criar RAG novo, importar fontes externas ou alterar memória real.

Risco e rollback:
Política de quem revisa e tratamento de memória legada devem ser explícitos. Rollback não reabre escrita direta e respeita versão atual.

Decisões ou ações reservadas ao proprietário:
Definir revisores, política de PII, retenção de candidatos e destino da memória legada.
Pendências externas podem continuar registradas para depois, desde que não impeçam o aceite local. Não execute essas ações por conta própria.

Limites e ciclo de trabalho:
Trabalhe somente no projeto local. Leia AGENTS.md e a skill aplicável; inspecione git status e preserve alterações existentes. Não faça commit, deploy, instalação, chamada externa, pagamento, mensagem, reserva real ou webhook real. Não leia segredos; de .env.example, somente nomes. Preserve a plataforma ampla, tenant, RLS e estados simulados explícitos. Não crie agentes, tarefas ou automações.
Trabalhe em ciclos de observar a falha, confirmar causa, corrigir e verificar o comportamento. Continue na mesma tarefa enquanto houver progresso verificável, inclusive quando surgir outra causa local que impeça o mesmo aceite. Não encerre só porque um teste falhou ou uma segunda alteração é necessária. Após três ciclos consecutivos sem evidência nova nem avanço, entregue diagnóstico reutilizável e a menor decisão necessária; não repita a auditoria nem escale o modelo automaticamente. Rode os testes pertinentes e amplie a verificação quando houver motivo. Não remova asserções, oculte falhas ou use mocks para declarar integração real. Para Next/React, consulte a documentação instalada. Contrato de provedor sem fonte oficial disponível offline exige uma pendência explícita, não inferência.

Ao terminar, informe o comportamento que passou a funcionar, arquivos alterados, testes/resultados, nível de prova, risco residual e rollback seguro. Não reverta alterações preexistentes. Se o aceite estiver demonstrado, termine com PRONTO PARA O PRÓXIMO ENVIO. Isso não aprova go-live nem substitui a revisão prevista. Use PARE NESTE ENVIO somente para decisão do proprietário, ação externa/destrutiva não autorizada, infraestrutura essencial indisponível, conflito concreto com trabalho alheio ou três ciclos consecutivos sem progresso. Falha local corrigível exige continuar o trabalho, não devolver ao usuário a escolha de cada arquivo. Não avance sozinho para outro envio.
```

## Envio 26 — Retornar exclusão de conta parcial e recuperável

**Modelo:** gpt-5.6-terra  
**Esforço:** high

Copie e envie:

```text
BASE DE TRABALHO: use exclusivamente <WORKSPACE_ROOT>, branch main, no modo local. Confira a raiz e a branch antes de operar. Não crie worktree, clone, branch ou stash; não troque de branch. Alterações sem commit já existentes devem ser preservadas e, sozinhas, não são bloqueio nem evidência de outras cópias. Se estiver em outra pasta, use a raiz indicada, sem copiar arquivos daquela pasta. Só pare por conflito concreto, edição simultânea no mesmo arquivo ou outro requisito obrigatório desta etapa.

AUTONOMIA PARA CONCLUIR:
O objetivo é entregar o comportamento desta etapa funcionando e verificado. Estão autorizadas correções locais reversíveis em configuração, preparação dos testes e código diretamente necessário ao aceite, mesmo fora da lista inicial de arquivos. Revalide a causa e preserve os limites de segurança; não enfraqueça controles para obter verde. Uma falha local ou dependência preexistente não é, sozinha, motivo para parar ou pedir um novo prompt. Restrições a refatorações/módulos não impedem a correção de uma dependência demonstrada. Limites externos, segredos, histórico de migrations, instalações e ações irreversíveis continuam valendo.

Conclua este resultado local: Fazer exclusão refletir cada etapa realizada e permitir retomada segura após falha.

Projeto: <WORKSPACE_ROOT>
Antes de implementar, confira o resultado local necessário dos envios 5, 4. Não presuma conclusão apenas pelo texto do plano.

Ponto de partida a confirmar:
A rota registra erros de atualização de perfil e exclusão no Auth, mas pode retornar sucesso completo ao final.

Inspecione:
- <WORKSPACE_ROOT>/src/app/api/user/delete/route.ts
- <WORKSPACE_ROOT>/src/lib/security.ts
- <WORKSPACE_ROOT>/src/lib/supabase.ts
- <WORKSPACE_ROOT>/supabase/migrations/20260820_privacy_request_integrity.sql
- <WORKSPACE_ROOT>/tests/unit/data-security-remediation.test.ts
Os arquivos listados são pontos de partida. Siga e corrija as dependências locais diretamente necessárias ao aceite, explicando a causa e a relação com o fluxo. Não pare só porque o arquivo não estava listado. Preserve contratos e mudanças existentes; evite módulos novos ou refatoração geral. Se precisar de migration, use mudança aditiva; não edite nem renomeie histórico possivelmente aplicado.

O que fazer:
Registre intenção e etapas antes de alterar identidade. Verifique todos os retornos, modele resultados parciais e um caminho de retomada autorizado. Reutilize ledger existente se compatível. Se o contrato de recuperação após exclusão de Auth exigir arquitetura nova, escale para Sol antes de ampliar.

Regras específicas:
Pedido é da identidade autorizada; resultado parcial não é anunciado como exclusão total ou conformidade jurídica. Retomada não depende de uma sessão que já foi removida sem alternativa autorizada.

O que verificar:
Falha em cada etapa, sucesso completo, repetição, concorrência, sessão inválida, A/B e retomada após remoção da identidade; prova de ausência de resposta global de sucesso em falha parcial.
Se alterar UI, inspecione desktop 1280x900 e mobile 375x812, incluindo foco, contraste, overflow e estados de erro, loading e vazio.

Só considere esta etapa pronta quando:
Resultado descreve escopo e pendências reais, e a retomada não duplica operações nem abre acesso sem autorização.

Não inclua nesta correção:
Não apagar contas reais, definir retenção legal ou implementar anonimização de todos os leads nesta tarefa.

Risco e rollback:
Exclusão de identidade é potencialmente irreversível. Rollback de código não restaura dados; preservar evidências mínimas autorizadas e suspender novas exclusões em incidente.

Decisões ou ações reservadas ao proprietário:
Definir política de conta, retenção e recuperação operacional; aprovar qualquer exclusão real.
Pendências externas podem continuar registradas para depois, desde que não impeçam o aceite local. Não execute essas ações por conta própria.

Limites e ciclo de trabalho:
Trabalhe somente no projeto local. Leia AGENTS.md e a skill aplicável; inspecione git status e preserve alterações existentes. Não faça commit, deploy, instalação, chamada externa, pagamento, mensagem, reserva real ou webhook real. Não leia segredos; de .env.example, somente nomes. Preserve a plataforma ampla, tenant, RLS e estados simulados explícitos. Não crie agentes, tarefas ou automações.
Trabalhe em ciclos de observar a falha, confirmar causa, corrigir e verificar o comportamento. Continue na mesma tarefa enquanto houver progresso verificável, inclusive quando surgir outra causa local que impeça o mesmo aceite. Não encerre só porque um teste falhou ou uma segunda alteração é necessária. Após três ciclos consecutivos sem evidência nova nem avanço, entregue diagnóstico reutilizável e a menor decisão necessária; não repita a auditoria nem escale o modelo automaticamente. Rode os testes pertinentes e amplie a verificação quando houver motivo. Não remova asserções, oculte falhas ou use mocks para declarar integração real. Para Next/React, consulte a documentação instalada. Contrato de provedor sem fonte oficial disponível offline exige uma pendência explícita, não inferência.

Ao terminar, informe o comportamento que passou a funcionar, arquivos alterados, testes/resultados, nível de prova, risco residual e rollback seguro. Não reverta alterações preexistentes. Se o aceite estiver demonstrado, termine com PRONTO PARA O PRÓXIMO ENVIO. Isso não aprova go-live nem substitui a revisão prevista. Use PARE NESTE ENVIO somente para decisão do proprietário, ação externa/destrutiva não autorizada, infraestrutura essencial indisponível, conflito concreto com trabalho alheio ou três ciclos consecutivos sem progresso. Falha local corrigível exige continuar o trabalho, não devolver ao usuário a escolha de cada arquivo. Não avance sozinho para outro envio.
```

## Envio 27 — Completar o escopo de anonimização do lead

**Modelo:** gpt-5.6-sol  
**Esforço:** high

Copie e envie:

```text
BASE DE TRABALHO: use exclusivamente <WORKSPACE_ROOT>, branch main, no modo local. Confira a raiz e a branch antes de operar. Não crie worktree, clone, branch ou stash; não troque de branch. Alterações sem commit já existentes devem ser preservadas e, sozinhas, não são bloqueio nem evidência de outras cópias. Se estiver em outra pasta, use a raiz indicada, sem copiar arquivos daquela pasta. Só pare por conflito concreto, edição simultânea no mesmo arquivo ou outro requisito obrigatório desta etapa.

AUTONOMIA PARA CONCLUIR:
O objetivo é entregar o comportamento desta etapa funcionando e verificado. Estão autorizadas correções locais reversíveis em configuração, preparação dos testes e código diretamente necessário ao aceite, mesmo fora da lista inicial de arquivos. Revalide a causa e preserve os limites de segurança; não enfraqueça controles para obter verde. Uma falha local ou dependência preexistente não é, sozinha, motivo para parar ou pedir um novo prompt. Restrições a refatorações/módulos não impedem a correção de uma dependência demonstrada. Limites externos, segredos, histórico de migrations, instalações e ações irreversíveis continuam valendo.

Conclua este resultado local: Modelar anonimização por etapas e fontes conhecidas, sem marcar completa uma execução que deixou dados pendentes.

Projeto: <WORKSPACE_ROOT>
Antes de implementar, confira o resultado local necessário dos envios 4, 25, 26. Não presuma conclusão apenas pelo texto do plano.

Ponto de partida a confirmar:
A rota cobre sessões, alguns dados de agenda e DLQ; campanhas, memória, atribuição e dados externos podem permanecer. Chave concluída pode mascarar nova ocorrência dos mesmos dados.

Inspecione:
- <WORKSPACE_ROOT>/src/app/api/lead/anonymize/route.ts
- <WORKSPACE_ROOT>/src/lib/memory-quarantine.ts
- <WORKSPACE_ROOT>/src/lib/broadcast.ts
- <WORKSPACE_ROOT>/src/lib/google-calendar.ts
- <WORKSPACE_ROOT>/src/lib/dlq.ts
- <WORKSPACE_ROOT>/supabase/migrations/20260820_privacy_request_integrity.sql
- <WORKSPACE_ROOT>/tests/unit/data-security-remediation.test.ts
Os arquivos listados são pontos de partida. Siga e corrija as dependências locais diretamente necessárias ao aceite, explicando a causa e a relação com o fluxo. Não pare só porque o arquivo não estava listado. Preserve contratos e mudanças existentes; evite módulos novos ou refatoração geral. Se precisar de migration, use mudança aditiva; não edite nem renomeie histórico possivelmente aplicado.

O que fazer:
Inventarie fontes locais de identidade e defina matriz de remoção, transformação, retenção e pendência externa. Implemente etapas idempotentes com controle de concorrência e conclusão condicionada ao escopo. Diferencie replay do mesmo pedido de novo pedido após reentrada de dados.

Regras específicas:
Escopo por tenant e sujeito validado. Retenção é explícita; anonimização não equivale a apagar histórico financeiro obrigatório. Hash por si só não prova anonimato.

O que verificar:
PII sintética em sessões, agenda, campanhas, memória, atribuição e DLQ; telefone normalizado; A/B; falha por etapa; repetição; concorrência; nova entrada após pedido concluído; pendência externa impede declaração de escopo global completo.
Se alterar UI, inspecione desktop 1280x900 e mobile 375x812, incluindo foco, contraste, overflow e estados de erro, loading e vazio.

Só considere esta etapa pronta quando:
Todas as fontes abrangidas têm resultado verificável ou retenção justificada; falha e pendência ficam explícitas. Não afirmar conformidade LGPD apenas pelos testes.

Não inclua nesta correção:
Não acessar calendários reais, executar limpeza em produção ou decidir sozinho retenções jurídicas.

Risco e rollback:
Dados copiados para provedores externos exigem procedimentos próprios. Rollback não restaura dados anonimizados; preservar somente trilha mínima aprovada.

Decisões ou ações reservadas ao proprietário:
Aprovar matriz de retenção, escopo, prazos, base legal e operação externa de exclusão/anonimização.
Pendências externas podem continuar registradas para depois, desde que não impeçam o aceite local. Não execute essas ações por conta própria.

Limites e ciclo de trabalho:
Trabalhe somente no projeto local. Leia AGENTS.md e a skill aplicável; inspecione git status e preserve alterações existentes. Não faça commit, deploy, instalação, chamada externa, pagamento, mensagem, reserva real ou webhook real. Não leia segredos; de .env.example, somente nomes. Preserve a plataforma ampla, tenant, RLS e estados simulados explícitos. Não crie agentes, tarefas ou automações.
Trabalhe em ciclos de observar a falha, confirmar causa, corrigir e verificar o comportamento. Continue na mesma tarefa enquanto houver progresso verificável, inclusive quando surgir outra causa local que impeça o mesmo aceite. Não encerre só porque um teste falhou ou uma segunda alteração é necessária. Após três ciclos consecutivos sem evidência nova nem avanço, entregue diagnóstico reutilizável e a menor decisão necessária; não repita a auditoria nem escale o modelo automaticamente. Rode os testes pertinentes e amplie a verificação quando houver motivo. Não remova asserções, oculte falhas ou use mocks para declarar integração real. Para Next/React, consulte a documentação instalada. Contrato de provedor sem fonte oficial disponível offline exige uma pendência explícita, não inferência.

Ao terminar, informe o comportamento que passou a funcionar, arquivos alterados, testes/resultados, nível de prova, risco residual e rollback seguro. Não reverta alterações preexistentes. Se o aceite estiver demonstrado, termine com PRONTO PARA O PRÓXIMO ENVIO. Isso não aprova go-live nem substitui a revisão prevista. Use PARE NESTE ENVIO somente para decisão do proprietário, ação externa/destrutiva não autorizada, infraestrutura essencial indisponível, conflito concreto com trabalho alheio ou três ciclos consecutivos sem progresso. Falha local corrigível exige continuar o trabalho, não devolver ao usuário a escolha de cada arquivo. Não avance sozinho para outro envio.
```

## Envio 28 — Minimizar PII antes de logs e DLQ

**Modelo:** gpt-5.6-terra  
**Esforço:** high

Copie e envie:

```text
BASE DE TRABALHO: use exclusivamente <WORKSPACE_ROOT>, branch main, no modo local. Confira a raiz e a branch antes de operar. Não crie worktree, clone, branch ou stash; não troque de branch. Alterações sem commit já existentes devem ser preservadas e, sozinhas, não são bloqueio nem evidência de outras cópias. Se estiver em outra pasta, use a raiz indicada, sem copiar arquivos daquela pasta. Só pare por conflito concreto, edição simultânea no mesmo arquivo ou outro requisito obrigatório desta etapa.

AUTONOMIA PARA CONCLUIR:
O objetivo é entregar o comportamento desta etapa funcionando e verificado. Estão autorizadas correções locais reversíveis em configuração, preparação dos testes e código diretamente necessário ao aceite, mesmo fora da lista inicial de arquivos. Revalide a causa e preserve os limites de segurança; não enfraqueça controles para obter verde. Uma falha local ou dependência preexistente não é, sozinha, motivo para parar ou pedir um novo prompt. Restrições a refatorações/módulos não impedem a correção de uma dependência demonstrada. Limites externos, segredos, histórico de migrations, instalações e ações irreversíveis continuam valendo.

Conclua este resultado local: Aplicar redaction estruturada antes da persistência e emissão de logs sensíveis.

Projeto: <WORKSPACE_ROOT>
Antes de implementar, confira o resultado local necessário dos envios 27, 12. Não presuma conclusão apenas pelo texto do plano.

Ponto de partida a confirmar:
DLQ pode armazenar payload integral e adaptadores registram corpos de erro. Scrubber em observabilidade não cobre automaticamente gravação no banco e todos os logs.

Inspecione:
- <WORKSPACE_ROOT>/src/lib/dlq.ts
- <WORKSPACE_ROOT>/src/lib/instagram-notifier.ts
- <WORKSPACE_ROOT>/src/lib/whatsapp-notifier.ts
- <WORKSPACE_ROOT>/src/lib/fiscal-notifier.ts
- <WORKSPACE_ROOT>/src/app/api/checkout/mercadopago/route.ts
- <WORKSPACE_ROOT>/src/lib/security.ts
- <WORKSPACE_ROOT>/tests/unit/dlq-retry-cron.test.ts
Os arquivos listados são pontos de partida. Siga e corrija as dependências locais diretamente necessárias ao aceite, explicando a causa e a relação com o fluxo. Não pare só porque o arquivo não estava listado. Preserve contratos e mudanças existentes; evite módulos novos ou refatoração geral. Se precisar de migration, use mudança aditiva; não edite nem renomeie histórico possivelmente aplicado.

O que fazer:
Defina allowlist por tipo de evento e redaction de campos estruturados, incluindo erros de provedor e aninhamentos. Limite tamanho. Mantenha IDs de correlação e informação mínima para diagnóstico; não transforme logs em payload de replay de efeitos sensíveis.

Regras específicas:
Não ler logs reais ou segredos para desenvolver o scrubber. Minimização ocorre antes do sink. Preserve correlação operacional sem conteúdo pessoal desnecessário.

O que verificar:
Sentinelas sintéticas de token, telefone, e-mail, texto e objetos aninhados não chegam a console/sink/DB; campos permitidos permanecem; input grande e formato inesperado têm resultado seguro.
Se alterar UI, inspecione desktop 1280x900 e mobile 375x812, incluindo foco, contraste, overflow e estados de erro, loading e vazio.

Só considere esta etapa pronta quando:
Todos os sinks em escopo recebem somente estrutura minimizada e o diagnóstico ainda identifica operação e falha sem expor conteúdo sensível.

Não inclua nesta correção:
Não purgar logs históricos, acessar Sentry remoto nem instalar stack de observabilidade.

Risco e rollback:
Redaction pode retirar informação operacional; ampliar apenas por necessidade demonstrada. Rollback conserva minimização e nunca volta ao payload bruto.

Decisões ou ações reservadas ao proprietário:
Aprovar retenção, acessos e eventual limpeza histórica; dados reais ficam fora dos testes.
Pendências externas podem continuar registradas para depois, desde que não impeçam o aceite local. Não execute essas ações por conta própria.

Limites e ciclo de trabalho:
Trabalhe somente no projeto local. Leia AGENTS.md e a skill aplicável; inspecione git status e preserve alterações existentes. Não faça commit, deploy, instalação, chamada externa, pagamento, mensagem, reserva real ou webhook real. Não leia segredos; de .env.example, somente nomes. Preserve a plataforma ampla, tenant, RLS e estados simulados explícitos. Não crie agentes, tarefas ou automações.
Trabalhe em ciclos de observar a falha, confirmar causa, corrigir e verificar o comportamento. Continue na mesma tarefa enquanto houver progresso verificável, inclusive quando surgir outra causa local que impeça o mesmo aceite. Não encerre só porque um teste falhou ou uma segunda alteração é necessária. Após três ciclos consecutivos sem evidência nova nem avanço, entregue diagnóstico reutilizável e a menor decisão necessária; não repita a auditoria nem escale o modelo automaticamente. Rode os testes pertinentes e amplie a verificação quando houver motivo. Não remova asserções, oculte falhas ou use mocks para declarar integração real. Para Next/React, consulte a documentação instalada. Contrato de provedor sem fonte oficial disponível offline exige uma pendência explícita, não inferência.

Ao terminar, informe o comportamento que passou a funcionar, arquivos alterados, testes/resultados, nível de prova, risco residual e rollback seguro. Não reverta alterações preexistentes. Se o aceite estiver demonstrado, termine com PRONTO PARA O PRÓXIMO ENVIO. Isso não aprova go-live nem substitui a revisão prevista. Use PARE NESTE ENVIO somente para decisão do proprietário, ação externa/destrutiva não autorizada, infraestrutura essencial indisponível, conflito concreto com trabalho alheio ou três ciclos consecutivos sem progresso. Falha local corrigível exige continuar o trabalho, não devolver ao usuário a escolha de cada arquivo. Não avance sozinho para outro envio.
```

## Envio 29 — Impor orçamento de IA com reserva concorrente

**Modelo:** gpt-5.6-sol  
**Esforço:** high

Copie e envie:

```text
BASE DE TRABALHO: use exclusivamente <WORKSPACE_ROOT>, branch main, no modo local. Confira a raiz e a branch antes de operar. Não crie worktree, clone, branch ou stash; não troque de branch. Alterações sem commit já existentes devem ser preservadas e, sozinhas, não são bloqueio nem evidência de outras cópias. Se estiver em outra pasta, use a raiz indicada, sem copiar arquivos daquela pasta. Só pare por conflito concreto, edição simultânea no mesmo arquivo ou outro requisito obrigatório desta etapa.

AUTONOMIA PARA CONCLUIR:
O objetivo é entregar o comportamento desta etapa funcionando e verificado. Estão autorizadas correções locais reversíveis em configuração, preparação dos testes e código diretamente necessário ao aceite, mesmo fora da lista inicial de arquivos. Revalide a causa e preserve os limites de segurança; não enfraqueça controles para obter verde. Uma falha local ou dependência preexistente não é, sozinha, motivo para parar ou pedir um novo prompt. Restrições a refatorações/módulos não impedem a correção de uma dependência demonstrada. Limites externos, segredos, histórico de migrations, instalações e ações irreversíveis continuam valendo.

Conclua este resultado local: Transformar medição de consumo em limite efetivo por tenant, inclusive sob concorrência e falha.

Projeto: <WORKSPACE_ROOT>
Antes de implementar, confira o resultado local necessário dos envios 4, 11, 28. Não presuma conclusão apenas pelo texto do plano.

Ponto de partida a confirmar:
A consulta a ai_usage_logs não tem escrita/schema demonstrados na auditoria; erro ou ausência de dados pode liberar consumo. A lógica reduz o modelo, sem necessariamente impedir gasto. Há chamadas diretas que precisam ser inventariadas.

Inspecione:
- <WORKSPACE_ROOT>/src/lib/ai-agent.ts
- <WORKSPACE_ROOT>/src/app/api/copilot/chat/route.ts
- <WORKSPACE_ROOT>/src/app/api/campaigns/winback/route.ts
- <WORKSPACE_ROOT>/src/app/api/cron/winback/route.ts
- <WORKSPACE_ROOT>/src/lib/plan-gates.ts
- <WORKSPACE_ROOT>/supabase/migrations
- <WORKSPACE_ROOT>/tests/unit/ai-agent-eval.test.ts
Os arquivos listados são pontos de partida. Siga e corrija as dependências locais diretamente necessárias ao aceite, explicando a causa e a relação com o fluxo. Não pare só porque o arquivo não estava listado. Preserve contratos e mudanças existentes; evite módulos novos ou refatoração geral. Se precisar de migration, use mudança aditiva; não edite nem renomeie histórico possivelmente aplicado.

O que fazer:
Defina ledger de uso e reserva atômica antes da chamada, com limites aprovados, reconciliação de consumo e tratamento de resultado incerto. Aplique a policy em todos os pontos de IA existentes em escopo. Trocar para modelo menor não substitui bloqueio quando o orçamento acabou.

Regras específicas:
Limite pertence ao tenant autorizado. Falha de medição não libera gasto ilimitado. Valor estimado não é fatura nem preço real comprovado.

O que verificar:
Duas chamadas concorrentes no saldo final; erro de ledger; ausência de configuração; timeout do provedor; reconciliação idempotente; chamada direta que antes contornava policy; isolamento A/B; simulação não vira custo real.
Se alterar UI, inspecione desktop 1280x900 e mobile 375x812, incluindo foco, contraste, overflow e estados de erro, loading e vazio.

Só considere esta etapa pronta quando:
Nenhum caminho coberto inicia gasto sem autorização de orçamento e a soma de reservas respeita o limite aprovado. Estimativas e consumo informado permanecem distintos.

Não inclua nesta correção:
Não consultar preços online sem aprovação, comprar créditos, trocar provedores ou inventar limites comerciais.

Risco e rollback:
Custo final pode divergir da reserva; é necessário limite máximo de chamada e margem aprovada. Rollback suspende chamadas quando não puder garantir limite.

Decisões ou ações reservadas ao proprietário:
Aprovar orçamento por tenant, método de estimativa, preço contratual, margem, alertas e reconciliação.
Pendências externas podem continuar registradas para depois, desde que não impeçam o aceite local. Não execute essas ações por conta própria.

Limites e ciclo de trabalho:
Trabalhe somente no projeto local. Leia AGENTS.md e a skill aplicável; inspecione git status e preserve alterações existentes. Não faça commit, deploy, instalação, chamada externa, pagamento, mensagem, reserva real ou webhook real. Não leia segredos; de .env.example, somente nomes. Preserve a plataforma ampla, tenant, RLS e estados simulados explícitos. Não crie agentes, tarefas ou automações.
Trabalhe em ciclos de observar a falha, confirmar causa, corrigir e verificar o comportamento. Continue na mesma tarefa enquanto houver progresso verificável, inclusive quando surgir outra causa local que impeça o mesmo aceite. Não encerre só porque um teste falhou ou uma segunda alteração é necessária. Após três ciclos consecutivos sem evidência nova nem avanço, entregue diagnóstico reutilizável e a menor decisão necessária; não repita a auditoria nem escale o modelo automaticamente. Rode os testes pertinentes e amplie a verificação quando houver motivo. Não remova asserções, oculte falhas ou use mocks para declarar integração real. Para Next/React, consulte a documentação instalada. Contrato de provedor sem fonte oficial disponível offline exige uma pendência explícita, não inferência.

Ao terminar, informe o comportamento que passou a funcionar, arquivos alterados, testes/resultados, nível de prova, risco residual e rollback seguro. Não reverta alterações preexistentes. Se o aceite estiver demonstrado, termine com PRONTO PARA O PRÓXIMO ENVIO. Isso não aprova go-live nem substitui a revisão prevista. Use PARE NESTE ENVIO somente para decisão do proprietário, ação externa/destrutiva não autorizada, infraestrutura essencial indisponível, conflito concreto com trabalho alheio ou três ciclos consecutivos sem progresso. Falha local corrigível exige continuar o trabalho, não devolver ao usuário a escolha de cada arquivo. Não avance sozinho para outro envio.
```

## Envio 30 — Revisar privacidade memória e orçamento de IA

**Modelo:** gpt-6-astra  
**Esforço:** xhigh  
**Esta etapa é somente revisão.**

Copie e envie:

```text
BASE DE TRABALHO: use exclusivamente <WORKSPACE_ROOT>, branch main, no modo local. Confira a raiz e a branch antes de operar. Não crie worktree, clone, branch ou stash; não troque de branch. Alterações sem commit já existentes devem ser preservadas e, sozinhas, não são bloqueio nem evidência de outras cópias. Se estiver em outra pasta, use a raiz indicada, sem copiar arquivos daquela pasta. Só pare por conflito concreto, edição simultânea no mesmo arquivo ou outro requisito obrigatório desta etapa.

Revise somente estas correções no projeto <WORKSPACE_ROOT>:
- Envio 23: Conter conteúdo não confiável no renderer.
- Envio 3: Eliminar sucesso fictício na renderização.
- Envio 24: Persistir mídia com contrato único.
- Envio 25: Ativar memória e FAQ somente por revisão atômica.
- Envio 26: Retornar exclusão de conta parcial e recuperável.
- Envio 27: Completar o escopo de anonimização do lead.
- Envio 28: Minimizar PII antes de logs e DLQ.
- Envio 29: Impor orçamento de IA com reserva concorrente.

As especificações estão em <WORKSPACE_ROOT>/docs/handoffs/ZELO_EXECUTION_PLAN_PROMPTS.md. Consulte somente os envios listados se faltar contexto; não releia o documento inteiro.

Trabalhe em modo READ-ONLY. Não edite nem crie arquivos, execute suítes que escrevam, instale, acesse serviços externos ou leia segredos. Não crie agentes.

Objetivo desta revisão:
Entrada não confiável no renderer, armazenamento de mídia, revisão e versão de memória, exclusão parcial, escopo de anonimização, minimização de PII e limites concorrentes de IA.

Leia AGENTS.md e a skill de revisão aplicável. Inspecione somente os contratos, o código afetado, os diffs atribuíveis a essas correções e suas evidências locais. Não repita a auditoria completa do projeto. Se os resultados das execuções não estiverem disponíveis, peça apenas o material que falta, sem inventá-lo.

Verifique principalmente:
Conteúdo adversarial; saída de rede; candidato A/B; aprovação e rollback concorrentes; falha por etapa de exclusão; reentrada de dados; sentinelas de PII nos sinks; reserva de orçamento concorrente.

Confirme que a causa foi resolvida, que não há outro caminho contornando a proteção e que os testes verificam comportamento. Documento, nome de função e mock não comprovam integração real. Não solicite refatoração estética.

Se o escopo for grande demais para uma revisão confiável, delimite o trecho ainda não revisado e mantenha a etapa pendente. Não aprove o conjunto usando uma amostra insuficiente.

Responda com escopo revisado, achados por arquivo e linha, evidência e risco residual.
Libera a verificação integrada envio 32 quando requisitos locais forem demonstrados. Pendências jurídicas, dados externos e custos reais continuam com o proprietário.

Se a revisão local for aceitável, termine com PRONTO PARA O PRÓXIMO ENVIO. Isso não aprova produção.
Se houver falha ou evidência obrigatória ausente, termine com PARE NESTE ENVIO. Inclua o teste que falta ou uma instrução de correção pronta para enviar ao executor responsável. Não implemente a correção.
Não aumentar esforço para max nem iniciar outra revisão automaticamente.
```

## Envio 31 — Derivar analytics de agendamentos comprovados

**Modelo:** gpt-5.6-terra  
**Esforço:** medium

Copie e envie:

```text
BASE DE TRABALHO: use exclusivamente <WORKSPACE_ROOT>, branch main, no modo local. Confira a raiz e a branch antes de operar. Não crie worktree, clone, branch ou stash; não troque de branch. Alterações sem commit já existentes devem ser preservadas e, sozinhas, não são bloqueio nem evidência de outras cópias. Se estiver em outra pasta, use a raiz indicada, sem copiar arquivos daquela pasta. Só pare por conflito concreto, edição simultânea no mesmo arquivo ou outro requisito obrigatório desta etapa.

AUTONOMIA PARA CONCLUIR:
O objetivo é entregar o comportamento desta etapa funcionando e verificado. Estão autorizadas correções locais reversíveis em configuração, preparação dos testes e código diretamente necessário ao aceite, mesmo fora da lista inicial de arquivos. Revalide a causa e preserve os limites de segurança; não enfraqueça controles para obter verde. Uma falha local ou dependência preexistente não é, sozinha, motivo para parar ou pedir um novo prompt. Restrições a refatorações/módulos não impedem a correção de uma dependência demonstrada. Limites externos, segredos, histórico de migrations, instalações e ações irreversíveis continuam valendo.

Conclua este resultado local: Fazer o indicador de agendamentos usar fonte, período e estado coerentes com o domínio.

Projeto: <WORKSPACE_ROOT>
Antes de implementar, confira o resultado local necessário dos envios 13. Não presuma conclusão apenas pelo texto do plano.

Ponto de partida a confirmar:
A tela deriva contagem de estado da conversa e pode ignorar calendar_events. Concluir conversa não comprova reserva.

Inspecione:
- <WORKSPACE_ROOT>/src/app/dashboard/analytics/page.tsx
- <WORKSPACE_ROOT>/src/app/api/dashboard/stats/route.ts
- <WORKSPACE_ROOT>/src/lib/google-calendar.ts
- <WORKSPACE_ROOT>/tests/e2e/analytics-evidence.spec.ts
Os arquivos listados são pontos de partida. Siga e corrija as dependências locais diretamente necessárias ao aceite, explicando a causa e a relação com o fluxo. Não pare só porque o arquivo não estava listado. Preserve contratos e mudanças existentes; evite módulos novos ou refatoração geral. Se precisar de migration, use mudança aditiva; não edite nem renomeie histórico possivelmente aplicado.

O que fazer:
Defina métrica com fonte de eventos e estados válidos após envio 13, incluindo cancelamento e simulação. Alinhe consulta, rótulo e estados vazios/indisponíveis. Preserve escopo amplo de analytics sem inventar novos indicadores.

Regras específicas:
Não fabricar conversão, ROI ou SLA. Valor ausente não é zero comprovado. Tenant e período são explícitos.

O que verificar:
Conversa concluída sem evento; evento confirmado sem conversa concluída; cancelamento; simulação; período; A/B; fonte indisponível; UI desktop e mobile.
Se alterar UI, inspecione desktop 1280x900 e mobile 375x812, incluindo foco, contraste, overflow e estados de erro, loading e vazio.

Só considere esta etapa pronta quando:
Contagem corresponde aos eventos elegíveis e apresenta fonte/período/limitação; nenhuma conversa isolada vira reserva.

Não inclua nesta correção:
Não adicionar atribuição de receita, benchmarks ou nova ferramenta de analytics.

Risco e rollback:
Dados legados podem não permitir reconstrução confiável. Rollback conserva rótulo honesto e indisponibilidade quando faltar fonte.

Decisões ou ações reservadas ao proprietário:
Confirmar definição comercial do indicador e tratamento do histórico.
Pendências externas podem continuar registradas para depois, desde que não impeçam o aceite local. Não execute essas ações por conta própria.

Limites e ciclo de trabalho:
Trabalhe somente no projeto local. Leia AGENTS.md e a skill aplicável; inspecione git status e preserve alterações existentes. Não faça commit, deploy, instalação, chamada externa, pagamento, mensagem, reserva real ou webhook real. Não leia segredos; de .env.example, somente nomes. Preserve a plataforma ampla, tenant, RLS e estados simulados explícitos. Não crie agentes, tarefas ou automações.
Trabalhe em ciclos de observar a falha, confirmar causa, corrigir e verificar o comportamento. Continue na mesma tarefa enquanto houver progresso verificável, inclusive quando surgir outra causa local que impeça o mesmo aceite. Não encerre só porque um teste falhou ou uma segunda alteração é necessária. Após três ciclos consecutivos sem evidência nova nem avanço, entregue diagnóstico reutilizável e a menor decisão necessária; não repita a auditoria nem escale o modelo automaticamente. Rode os testes pertinentes e amplie a verificação quando houver motivo. Não remova asserções, oculte falhas ou use mocks para declarar integração real. Para Next/React, consulte a documentação instalada. Contrato de provedor sem fonte oficial disponível offline exige uma pendência explícita, não inferência.

Ao terminar, informe o comportamento que passou a funcionar, arquivos alterados, testes/resultados, nível de prova, risco residual e rollback seguro. Não reverta alterações preexistentes. Se o aceite estiver demonstrado, termine com PRONTO PARA O PRÓXIMO ENVIO. Isso não aprova go-live nem substitui a revisão prevista. Use PARE NESTE ENVIO somente para decisão do proprietário, ação externa/destrutiva não autorizada, infraestrutura essencial indisponível, conflito concreto com trabalho alheio ou três ciclos consecutivos sem progresso. Falha local corrigível exige continuar o trabalho, não devolver ao usuário a escolha de cada arquivo. Não avance sozinho para outro envio.
```

## Envio 32 — Verificar fluxos com Auth e banco locais sem mock

**Modelo:** gpt-5.6-terra  
**Esforço:** high

Copie e envie:

```text
BASE DE TRABALHO: use exclusivamente <WORKSPACE_ROOT>, branch main, no modo local. Confira a raiz e a branch antes de operar. Não crie worktree, clone, branch ou stash; não troque de branch. Alterações sem commit já existentes devem ser preservadas e, sozinhas, não são bloqueio nem evidência de outras cópias. Se estiver em outra pasta, use a raiz indicada, sem copiar arquivos daquela pasta. Só pare por conflito concreto, edição simultânea no mesmo arquivo ou outro requisito obrigatório desta etapa.

AUTONOMIA PARA CONCLUIR:
O objetivo é entregar o comportamento desta etapa funcionando e verificado. Estão autorizadas correções locais reversíveis em configuração, preparação dos testes e código diretamente necessário ao aceite, mesmo fora da lista inicial de arquivos. Revalide a causa e preserve os limites de segurança; não enfraqueça controles para obter verde. Uma falha local ou dependência preexistente não é, sozinha, motivo para parar ou pedir um novo prompt. Restrições a refatorações/módulos não impedem a correção de uma dependência demonstrada. Limites externos, segredos, histórico de migrations, instalações e ações irreversíveis continuam valendo.

Conclua este resultado local: Demonstrar fluxos representativos usando autenticação e API de banco reais locais, mantendo provedores substituídos por fixtures isoladas.

Projeto: <WORKSPACE_ROOT>
Antes de implementar, confira o resultado local necessário dos envios 10, 22, 30, 31. Não presuma conclusão apenas pelo texto do plano.

Ponto de partida a confirmar:
O E2E existente injeta identidade de teste e usa mock; o banco descartável simula papéis/Auth. Esses sinais não demonstram o transporte real de sessão nem RLS via API. runtime-mode também precisa distinguir localhost explícito de configuração real inválida.

Inspecione:
- <WORKSPACE_ROOT>/playwright.config.ts
- <WORKSPACE_ROOT>/src/lib/runtime-mode.ts
- <WORKSPACE_ROOT>/src/lib/security.ts
- <WORKSPACE_ROOT>/tests/database/disposable-postgres.mjs
- <WORKSPACE_ROOT>/tests/e2e/specs/remediation-auth.spec.ts
- <WORKSPACE_ROOT>/tests/e2e/specs/remediation-payment.spec.ts
- <WORKSPACE_ROOT>/tests/e2e/specs/content.spec.ts
- <WORKSPACE_ROOT>/tests/e2e/analytics-evidence.spec.ts
Os arquivos listados são pontos de partida. Siga e corrija as dependências locais diretamente necessárias ao aceite, explicando a causa e a relação com o fluxo. Não pare só porque o arquivo não estava listado. Preserve contratos e mudanças existentes; evite módulos novos ou refatoração geral. Se precisar de migration, use mudança aditiva; não edite nem renomeie histórico possivelmente aplicado.

O que fazer:
Use infraestrutura local já disponível e isolada. Separe projeto/perfil E2E sem x-zelo-test-user-id e sem zelo_mock_session, com identidades A/B reais locais. Cubra auth, privilégios, onboarding, conteúdo, agenda, planos e falhas relevantes. Mudança necessária em runtime-mode deve ser estreita, explícita e testada contra seleção indevida em produção.

Regras específicas:
Supabase local real não é mock nem Supabase remoto. Não enfraquecer validação de produção para permitir localhost. Provedores externos permanecem sem rede e com efeitos simulados identificados.

O que verificar:
Pendência herdada do Envio 3A: o Turbopack falhou ao compilar /page e src/app/globals.css porque o guard bloqueou seu IPC TCP em porta efêmera (53955 na execução observada, não fixa). Trocar a sonda por /api/healthz ou aprovar quatro testes de API não corrige essa falha. Antes do aceite visual, execute navegação real por uma página que compile CSS sob o isolamento vigente. Se o IPC continuar impedindo essa navegação, esta etapa permanece bloqueada; relate a causa e uma proposta específica de reparo, sem liberar localhost inteiro, desativar o guard ou declarar sucesso pela API. Qualquer validação visual exigida em envio anterior também deve respeitar essa pendência.
Retome obrigatoriamente a pendência do envio 2: com Auth e API locais sem mock, A acessa a imagem privada e depois B e anônimo tentam a mesma URL. Verifique autorização, corpo, cabeçalhos e comportamento após o primeiro acesso pela pilha HTTP local. Isso não substitui validação do cache efetivo do hosting em ambiente aprovado. Falta ou falha dessa prova bloqueia o aceite deste envio 32, ainda que os testes com fixtures do envio 2 tenham passado.
Login/sessão/logout; A/B/anônimo/papel insuficiente via API e RLS; fluxo de conteúdo; reserva concorrente em provider fixture; checkout e rights em fixture; privacidade parcial; UI 1280x900 e 375x812 com foco, contraste, overflow e estados de erro/loading/vazio. Registre pass/fail/skipped/flaky/retries.
Se alterar UI, inspecione desktop 1280x900 e mobile 375x812, incluindo foco, contraste, overflow e estados de erro, loading e vazio.

Só considere esta etapa pronta quando:
Prova E2E-local identifica exatamente o que é Auth/API local real e o que é fixture. Qualquer fluxo obrigatório sem infraestrutura permanece não verificado; não promover readiness automaticamente.

Não inclua nesta correção:
Não instalar Docker/CLI, baixar imagens, acessar Supabase remoto, usar contas reais ou executar sandbox externo.

Risco e rollback:
Infraestrutura pode faltar e APIs de provedor continuam sem prova externa. Rollback conserva suites anteriores e separação de perfis; não esconder falhas com mock.

Decisões ou ações reservadas ao proprietário:
Aprovar disponibilidade/instalação de infraestrutura local ausente; gates de sandbox, staging e produção permanecem externos.
Pendências externas podem continuar registradas para depois, desde que não impeçam o aceite local. Não execute essas ações por conta própria.

Limites e ciclo de trabalho:
Trabalhe somente no projeto local. Leia AGENTS.md e a skill aplicável; inspecione git status e preserve alterações existentes. Não faça commit, deploy, instalação, chamada externa, pagamento, mensagem, reserva real ou webhook real. Não leia segredos; de .env.example, somente nomes. Preserve a plataforma ampla, tenant, RLS e estados simulados explícitos. Não crie agentes, tarefas ou automações.
Trabalhe em ciclos de observar a falha, confirmar causa, corrigir e verificar o comportamento. Continue na mesma tarefa enquanto houver progresso verificável, inclusive quando surgir outra causa local que impeça o mesmo aceite. Não encerre só porque um teste falhou ou uma segunda alteração é necessária. Após três ciclos consecutivos sem evidência nova nem avanço, entregue diagnóstico reutilizável e a menor decisão necessária; não repita a auditoria nem escale o modelo automaticamente. Rode os testes pertinentes e amplie a verificação quando houver motivo. Não remova asserções, oculte falhas ou use mocks para declarar integração real. Para Next/React, consulte a documentação instalada. Contrato de provedor sem fonte oficial disponível offline exige uma pendência explícita, não inferência.

Ao terminar, informe o comportamento que passou a funcionar, arquivos alterados, testes/resultados, nível de prova, risco residual e rollback seguro. Não reverta alterações preexistentes. Se o aceite estiver demonstrado, termine com PRONTO PARA O PRÓXIMO ENVIO. Isso não aprova go-live nem substitui a revisão prevista. Use PARE NESTE ENVIO somente para decisão do proprietário, ação externa/destrutiva não autorizada, infraestrutura essencial indisponível, conflito concreto com trabalho alheio ou três ciclos consecutivos sem progresso. Falha local corrigível exige continuar o trabalho, não devolver ao usuário a escolha de cada arquivo. Não avance sozinho para outro envio.
```

## Envio 33 — Consolidar evidências e próximos gates

**Modelo:** gpt-5.6-luna  
**Esforço:** low

Copie e envie:

```text
BASE DE TRABALHO: use exclusivamente <WORKSPACE_ROOT>, branch main, no modo local. Confira a raiz e a branch antes de operar. Não crie worktree, clone, branch ou stash; não troque de branch. Alterações sem commit já existentes devem ser preservadas e, sozinhas, não são bloqueio nem evidência de outras cópias. Se estiver em outra pasta, use a raiz indicada, sem copiar arquivos daquela pasta. Só pare por conflito concreto, edição simultânea no mesmo arquivo ou outro requisito obrigatório desta etapa.

Esta etapa consolida evidências e documentação; não implementa módulos nem corrige produto. Falhas encontradas devem gerar uma tarefa precisa com o nível de prova, sem fabricar readiness.

Conclua este resultado local: Produzir status e handoff vinculados ao conteúdo efetivamente verificado e às pendências reais.

Projeto: <WORKSPACE_ROOT>
Antes de implementar, confira o resultado local necessário dos envios 32. Não presuma conclusão apenas pelo texto do plano.

Ponto de partida a confirmar:
Relatórios históricos não identificam todo o conteúdo do checkout alterado. Nomes de variáveis usados no código podem faltar no inventário de .env.example. Documentação não é prova automática.

Inspecione:
- <WORKSPACE_ROOT>/PROJECT_STATUS.md
- <WORKSPACE_ROOT>/docs/handoffs/ZELO_REMEDIATION_HANDOFF.md
- <WORKSPACE_ROOT>/docs/governance/GO_LIVE_USER_CHECKLIST.md
- <WORKSPACE_ROOT>/docs/governance/GO_LIVE_RUNBOOK.md
- <WORKSPACE_ROOT>/docs/governance/STAGING_GATE_CHECKLIST.md
- <WORKSPACE_ROOT>/artifacts/harness/runs
- <WORKSPACE_ROOT>/package.json
- <WORKSPACE_ROOT>/.env.example
Os arquivos listados são pontos de partida. Siga e corrija as dependências locais diretamente necessárias ao aceite, explicando a causa e a relação com o fluxo. Não pare só porque o arquivo não estava listado. Preserve contratos e mudanças existentes; evite módulos novos ou refatoração geral. Se precisar de migration, use mudança aditiva; não edite nem renomeie histórico possivelmente aplicado.

O que fazer:
Consolide apenas resultados entregues e artefatos locais pertinentes. Relacione revisão Git e manifesto do conteúdo verificado sem ler segredos; marque ausência de fingerprint. Separe concluído, verificado com fixture, revisão pendente e gate do proprietário. Inventarie nomes ausentes de configuração em documentação, sem inserir valores ou habilitar flags.

Regras específicas:
Não editar código, migrations, configuração ou AGENTS.md nesta tarefa. Nunca promover prova local a staging/produção. Em .env.example examinar somente nomes de variáveis.

O que verificar:
Checagem documental de links e correspondência tarefa/aceite/evidência; todas as 30 tarefas têm estado; revisões pendentes não desaparecem; contagens incluem fail/skipped/flaky/retries quando disponíveis; comandos citados existem em package.json. Não reexecutar suítes por rotina.
Se alterar UI, inspecione desktop 1280x900 e mobile 375x812, incluindo foco, contraste, overflow e estados de erro, loading e vazio.

Só considere esta etapa pronta quando:
O leitor identifica versão/conteúdo verificado, nível de prova, limitações e ação seguinte sem reler histórico inteiro. Se envio 32 estiver bloqueada, publicar fechamento parcial rotulado, sem conclusão de go-live.

Não inclua nesta correção:
Não reauditar projeto, repetir todos os testes, inventar evidência, configurar ambiente ou mudar marketing.

Risco e rollback:
Relatório pode ficar desatualizado após novos diffs. Rollback restaura apenas a edição documental da tarefa, preservando evidências históricas.

Decisões ou ações reservadas ao proprietário:
Assinar decisões de readiness, catálogo, operação, privacidade e autorizar cada gate externo separadamente.
Pendências externas podem continuar registradas para depois, desde que não impeçam o aceite local. Não execute essas ações por conta própria.

Limites e ciclo de trabalho:
Trabalhe somente no projeto local. Leia AGENTS.md e a skill aplicável; inspecione git status e preserve alterações existentes. Não faça commit, deploy, instalação, chamada externa, pagamento, mensagem, reserva real ou webhook real. Não leia segredos; de .env.example, somente nomes. Preserve a plataforma ampla, tenant, RLS e estados simulados explícitos. Não crie agentes, tarefas ou automações.
Trabalhe em ciclos de observar a falha, confirmar causa, corrigir e verificar o comportamento. Continue na mesma tarefa enquanto houver progresso verificável, inclusive quando surgir outra causa local que impeça o mesmo aceite. Não encerre só porque um teste falhou ou uma segunda alteração é necessária. Após três ciclos consecutivos sem evidência nova nem avanço, entregue diagnóstico reutilizável e a menor decisão necessária; não repita a auditoria nem escale o modelo automaticamente. Rode os testes pertinentes e amplie a verificação quando houver motivo. Não remova asserções, oculte falhas ou use mocks para declarar integração real. Para Next/React, consulte a documentação instalada. Contrato de provedor sem fonte oficial disponível offline exige uma pendência explícita, não inferência.

Ao terminar, informe o comportamento que passou a funcionar, arquivos alterados, testes/resultados, nível de prova, risco residual e rollback seguro. Não reverta alterações preexistentes. Se o aceite estiver demonstrado, termine com PRONTO PARA O PRÓXIMO ENVIO. Isso não aprova go-live nem substitui a revisão prevista. Use PARE NESTE ENVIO somente para decisão do proprietário, ação externa/destrutiva não autorizada, infraestrutura essencial indisponível, conflito concreto com trabalho alheio ou três ciclos consecutivos sem progresso. Falha local corrigível exige continuar o trabalho, não devolver ao usuário a escolha de cada arquivo. Não avance sozinho para outro envio.
```

**Ao terminar o Envio 33:** o documento de status deve mostrar o que foi comprovado localmente e o que ainda depende de você. Nenhuma etapa desta sequência autoriza produção automaticamente.
