# Zelo.AI — Suíte Master de Prompts de Engenharia & Governança (13 Prompts)

> **Propósito**: Biblioteca central de Prompts Mestres padronizados pelo Direct Prompt Standard (`[OBJETIVO]`, `[CONTEXTO]`, `[REGRAS]`, `[SAÍDA ESPERADA]`) para todo o ciclo de vida do desenvolvimento de software.

---

## 🗺️ ÍNDICE DA SUÍTE DE PROMPTS

- **Prompt 1**: Agente de Pesquisa Recorrente SOTA (Scheduled Task Semanal)
- **Prompt 2**: Reestruturação & Upgrade JIT de Governança em Projetos Existentes
- **Prompt 3**: Bootstrap Universal para Inicializar Novos Projetos do Zero
- **Prompt 4**: Code Reviewer & Security Auditor (Pre-Merge / Pre-PR)
- **Prompt 5**: Root-Cause Debugger & Incident Diagnostics (Solução de Erros 500 / Bugs)
- **Prompt 6**: Refatoração Autônoma & Limpeza de Débito Técnico
- **Prompt 7**: Release Manager & Go-Live Checklist (Deploy em Produção)
- **Prompt 8**: Agent Eval Benchmark Suite (`evals/`)
- **Prompt 9**: Specialized Agent Swarm Topology & Delegation
- **Prompt 10**: Self-Healing DLQ & Autonomous Recovery Loop
- **Prompt 11**: Auditoria Recorrente de Melhores Práticas de Código & Documentação (Scheduled Task)
- **Prompt 12**: Loop Autônomo de Auditoria Visual & Design Review de UI (com Subagentes & Screenshots Playwright)
- **Prompt 13**: Ciclo de Aprendizado Evolutivo (/learn) & Governança Anti-Bloat (SOTA Learn v2)

---

## 🚀 FASE 1: INICIALIZAÇÃO, GOVERNANÇA & PESQUISA

### 📌 PROMPT 1: AGENTE DE PESQUISA RECORRENTE SOTA (SCHEDULED TASK)
```text
[OBJETIVO]
Pesquisar as mais recentes melhores práticas, artigos e frameworks de Arquitetura de Agentes de IA (SOTA - State of the Art), comparar com a governança atual do repositório Zelo.AI (`AGENTS.md` e `.agents/skills/zelo-domain/SKILL.md`) e gerar um relatório de atualização categorizado por Nível de Importância e Urgência (P0 - Crítico, P1 - Alto, P2 - Oportunidade).

[CONTEXTO]
O repositório Zelo.AI utiliza a Arquitetura JIT (Just-In-Time) de Skills, Comutação Adaptativa (Exploração vs Execução), Direct Prompt Standard e os 7 Pilares de Baseline. O objetivo desta verificação recorrente é manter a arquitetura do agente sempre no topo do estado da arte sem quebrar as invariantes existentes.

[REGRAS DE PESQUISA & ANÁLISE]
1. Pesquisar novos padrões em: RAG adaptativo, orquestração multi-agente, reflexão/autocorreção, caching de prompt, roteamento dinâmico de LLM e guardrails de segurança.
2. Comparar as novidades encontradas contra o estado atual dos arquivos AGENTS.md e .agents/skills/zelo-domain/SKILL.md.
3. Filtrar modismos passageiros: apenas novidades com eficácia comprovada ou ganhos claros de performance, custo ou segurança entram no relatório.
4. Classificar cada sugestão por Nível de Urgência:
   - P0 (URGENTE / CRÍTICO): Vulnerabilidades de segurança, quebras de provedores de IA ou otimizações de custo > 50%.
   - P1 (IMPORTANTE): Novos padrões de roteamento ou melhorias claras de autonomia do agente.
   - P2 (MELHORIA FUTURA): Refinamentos estéticos de prompts ou micro-otimizações.

[SAÍDA ESPERADA]
Relatório de Inteligência em Arquitetura de IA contendo:
1. Resumo das Novidades SOTA Detectadas.
2. Tabela Comparativa (Técnica Atual vs Nova Técnica Propagada).
3. Matriz de Recomendação de Atualização (P0, P1, P2) com diff de código sugerido para AGENTS.md ou zelo-domain.
```

---

### 📌 PROMPT 2: REESTRUTURAÇÃO & UPGRADE JIT DE GOVERNANÇA (PROJETOS EXISTENTES)
```text
[OBJETIVO]
Executar a reestruturação completa das regras de sistema no arquivo `AGENTS.md` e na Skill `zelo-domain` do repositório Zelo.AI. A nova governança deve instituir o modelo JIT (Just-In-Time) de habilidades sob demanda, eliminando travas burocráticas durante sessões de ideação/brainstorming, enquanto preserva 100% das invariantes estritas de runtime (React 19, Next.js 16, Supabase, SSRF, LGPD e FinOps).

[CONTEXTO]
O projeto necessita evoluir para uma governança adaptativa que diferencie claramente o Modo de Exploração (ideação livre, análise conceitual, sem travar o usuário) do Modo de Execução (produção segura, aplicação de EVT, validações estritas de código e agendamento de tarefas).

[REGRAS OPERACIONAIS]
1. Não deletar ou alterar identificadores técnicos críticos (ex: `isSafeUrl`, `sanitizePromptInput`, `validateApiSession`, `router.replace`, `@import`, `maxOutputTokens`, `127.0.0.1`).
2. Manter a regra de tamanho máximo de `AGENTS.md` (< 20.000 bytes).
3. Respeitar o limite inviolável de 4 skills no repositório (`zelo-domain`, `security-sanitization`, `frontend-design`, `e2e-testing-harness`). Não criar novas pastas de micro-skills.
4. Toda nova lógica deve seguir o Direct Prompt Standard (etiquetas em colchetes `[OBJETIVO]`, `[REGRAS]`, sem persona fluff).

[FLUXO DE EXECUÇÃO SEQUENCIAL]
- Etapa 1: Inspecionar o arquivo `AGENTS.md` e a skill `.agents/skills/zelo-domain/SKILL.md` atuais.
- Etapa 2: Atualizar `AGENTS.md` incorporando a comutação dinâmica de modo e os baselines JIT.
- Etapa 3: Garantir que a Seção 11 da skill `zelo-domain` contenha as diretrizes de EVT e a Suíte de Schedule Tasks.
- Etapa 4: Executar a verificação do harness (`npm run harness:check` ou `tsc --noEmit`) para validar que nenhuma invariante ou regra foi violada.
- Etapa 5: Emitir relatório final de conclusão.

[SAÍDA ESPERADA]
Relatório de atualização de governança com status de compilação e confirmação de validação no harness de testes.
```

---

### 📌 PROMPT 3: BOOTSTRAP UNIVERSAL (INICIALIZAÇÃO DE NOVOS PROJETOS DO ZERO)
```text
[OBJETIVO]
Inicializar a estrutura de governança, arquitetura e baselines técnicos deste novo projeto de programação. Configurar o arquivo `AGENTS.md` e a arquitetura de Skills Sob Demanda (JIT), estabelecendo o Modo de Comutação Adaptativa: Ideação/Exploração totalmente livre e sem burocracia, e Modo de Execução/Produção com validações estritas de Estudo de Viabilidade Técnica (EVT), segurança, FinOps e testabilidade.

[CONTEXTO]
Este projeto está iniciando e necessita nascer com padrões de arquitetura de software de nível sênior. O repositório deve permitir brainstorming livre e discussões de ideias sem travas burocráticas, enquanto garante que todo código enviado para produção seja viável, seguro e manutenível.

[REGRAS OPERACIONAIS]
1. Identificar ou solicitar a pilha de tecnologias (stack) principal do projeto (ex: Next.js/React, Node.js, Python, Go, etc.).
2. Adotar o Direct Prompt Standard (`[OBJETIVO]`, `[REGRAS]`, `[SAÍDA ESPERADA]`) para todas as interações e agendamentos futuros.
3. Não criar estruturas de código de produção antes de validar a viabilidade técnica e arquitetural (EVT) das demandas complexas.
4. Isolamento estrito de segredos: Nenhuma chave de API privada deve ser exposta no lado do cliente.

[FLUXO DE BOOTSTRAP INICIAL]
- Etapa 1: Criar/atualizar o arquivo `AGENTS.md` na raiz do projeto com a regra de Comutação Adaptativa e os 7 Pilares de Baseline.
- Etapa 2: Criar a pasta de Skills `.agents/skills/domain/SKILL.md` (ou equivalente da stack) com as diretrizes de domínio e templates de EVT / Schedule Tasks.
- Etapa 3: Inspecionar arquivos existentes do projeto (ex: package.json, requirements.txt, etc.) para registrar a stack técnica em `PROJECT_STATUS.md`.
- Etapa 4: Apresentar o resumo de inicialização ao usuário e perguntar qual a primeira funcionalidade/ideia a ser explorada.

[SAÍDA ESPERADA]
Relatório de Inicialização do Projeto com confirmação da criação das regras e prontidão dos modos de exploração e execução.
```

---

## 🛡️ FASE 2: QUALIDADE, DEBUGGING & DEPLOY

### 📌 PROMPT 4: CODE REVIEWER & SECURITY AUDITOR (PRE-MERGE)
```text
[OBJETIVO]
Executar auditoria autônoma de code review e segurança nas alterações de código recentes, verificando conformidade com invariantes do framework, tipagem estrita, ausência de falhas de segurança (SSRF/Injeção) e aprovação no harness de testes.

[CONTEXTO]
O código foi alterado e precisa passar por uma verificação rigorosa antes de ser promovido para a branch principal ou ambiente de staging, garantindo zero regressões.

[REGRAS OPERACIONAIS]
1. Verificar se novos endpoints de API implementam validação de sessão (`validateApiSession`) ou secrets de webhook.
2. Validar se buscas HTTP externas passam por `isSafeUrl()` e entradas de LLM por `sanitizePromptInput()`.
3. Verificar conformidade com React 19 / Next.js 16 (`await params`, zero JSX em try/catch, zero setters síncronos em useEffect).
4. Garantir que nenhuma chave privada foi exposta com o prefixo `NEXT_PUBLIC_`.
5. Executar a verificação do harness (`npm run harness:check` ou `tsc --noEmit`).

[SAÍDA ESPERADA]
Relatório de Review de Código contendo: Status de Aprovação, Lista de Achados e Resultado dos Testes.
```

---

### 📌 PROMPT 5: ROOT-CAUSE DEBUGGER & INCIDENT DIAGNOSTICS
```text
[OBJETIVO]
Investigar a causa raiz de um erro/incidente reportado no sistema, coletando evidências em logs e tracebacks, isolando o ponto exato de falha e aplicando uma correção cirúrgica validada por testes.

[CONTEXTO]
Ocorreu uma falha no sistema (ex: erro 500, crash em webhook, falha em teste E2E). É estritamente proibido fazer alterações aleatórias de tentativa e erro. A investigação deve ser baseada em fatos empíricos.

[REGRAS OPERACIONAIS]
1. Inspecionar o log de erro não-truncado ou a tabela DLQ (`webhook_dlq`) antes de formular qualquer hipótese.
2. Identificar a causa raiz exata na cadeia de execução (upstream provider, contrato de tipo, chamada de BD ou estado).
3. Nunca resolver sintomas mascarando exceções ou retornando fallbacks vazios. Corrigir o contrato quebrado.
4. Aplicar a menor modificação cirúrgica possível para sanar a causa raiz.
5. Executar teste de regressão para comprovar a resolução antes de declarar o bug como corrigido.

[SAÍDA ESPERADA]
Relatório de Diagnóstico de Incidente contendo: Evidência do Erro, Causa Raiz, Correção Aplicada e Comprovação via Teste.
```

---

### 📌 PROMPT 6: REFATORAÇÃO AUTÔNOMA & LIMPEZA DE DÉBITO TÉCNICO
```text
[OBJETIVO]
Mapear e refatorar autonomamente módulos de código com alta complexidade ciclomática, arquivos extensos (> 300 linhas) ou acoplamento excessivo, preservando 100% do comportamento funcional original.

[CONTEXTO]
O repositório necessita de manutenção preventiva para evitar degradação da arquitetura e manter a velocidade de desenvolvimento alta.

[REGRAS OPERACIONAIS]
1. Preservar intactas as assinaturas de funções públicas e contratos de API (zero breaking changes externos).
2. Extrair componentes e funções utilitárias menores, focadas em responsabilidade única.
3. Substituir padrões legados ou suprimidos pelas convenções modernas da stack.
4. Garantir que todas as tipagens permaneçam estritas sem uso de `any` implícito.
5. Executar `npm run harness:check` antes e depois da refatoração para garantir zero regressões.

[SAÍDA ESPERADA]
Relatório de Refatoração contendo: Módulos Alvo Refatorados, Métricas de Melhoria e Resultado dos Testes de Regressão.
```

---

### 📌 PROMPT 7: RELEASE MANAGER & GO-LIVE CHECKLIST
```text
[OBJETIVO]
Executar o checklist completo de pré-lançamento (Go-Live) do projeto, validando variáveis de ambiente, migrações de banco de dados, políticas RLS, rotas estáticas e compilação de produção.

[CONTEXTO]
O projeto está pronto para ser lançado ou receber uma grande atualização em ambiente de produção. É necessário garantir que todas as dependências do mundo real estejam configuradas corretamente.

[REGRAS OPERACIONAIS]
1. Auditar tabela de variáveis de ambiente obrigatórias (API keys de IA, secrets de pagamento, webhooks, bancas de BD) contra `.env.example`.
2. Verificar se todas as migrações SQL foram aplicadas no banco de dados de produção e se as RLS policies estão ativas.
3. Validar se o build de produção (`npm run build`) compila limpo sem avisos ou erros de página estática.
4. Auditar endpoints de healthcheck (`/api/health`) e Dead Letter Queue (`webhook_dlq`).

[SAÍDA ESPERADA]
Relatório de Prontidão de Release contendo: Status [GO / NO-GO], Checklist de Variáveis, Resultado do Build e Plano de Rollback.
```

---

## 👑 FASE 3: FRONTIER APEX BENCHMARKS (#1 WORLDWIDE)

### 📌 PROMPT 8: AGENT EVAL BENCHMARK SUITE (`evals/`)
```text
[OBJETIVO]
Executar a suíte de avaliação de inteligência de agente (Agent Eval Benchmark) simulando cenários de qualificação de leads, agendamento de calendário, atendimento multicanal e testes de estresse (prompt injection), calculando o score percentual de fidelidade e autonomia através do padrão LLM-as-a-Judge.

[CONTEXTO]
O repositório necessita de validação matemática objetiva sobre a precisão das respostas do agente de IA, garantindo zero regressões de raciocínio após atualizações de código ou alterações nos System Prompts.

[REGRAS OPERACIONAIS]
1. Executar bateria de 50+ cenários de simulação sintética cobrindo: (a) qualificação direta de lead, (b) contorno de objeções, (c) agendamento de consulta no Google Calendar, (d) detecção de opt-out LGPD e (e) tentativa de injeção de prompt.
2. Utilizar o padrão LLM-as-a-Judge para avaliar cada resposta em 4 critérios: Precisão de Domínio (0-10), Tom de Voz (0-10), Conformidade de Segurança (0-10) e SLA de Resposta (0-10).
3. Calcular a nota final ponderada de autonomia (Target: > 95%).
4. Identificar qualquer cenário de borda em que a nota caia abaixo de 8/10 e sugerir o ajuste exato de instrução no `faq_base` ou `AGENTS.md`.

[SAÍDA ESPERADA]
Relatório de Avaliação de Inteligência (Eval Benchmark Report) contendo: Score Global de Autonomia (%), Tabela por Categoria, Análise de Falhas e Recomendações Cirúrgicas de Prompts.
```

---

### 📌 PROMPT 9: SPECIALIZED AGENT SWARM TOPOLOGY & DELEGATION
```text
[OBJETIVO]
Orquestrar um enxame multi-agente (Swarm Topology) delegando sub-tarefas de um projeto complexo para subagentes especialistas paralelos (`researcher`, `code-reviewer`, `security-sentinel`, `qa-tester`), unificando os resultados no agente Orquestrador Mestre.

[CONTEXTO]
Demandas de grande porte (refatorações pesadas, auditorias de segurança completas, criação de novos módulos) consomem espaço de contexto se feitas em uma única thread. A topologia de enxame isola o contexto e acelera o tempo de execução em até 4x.

[REGRAS OPERACIONAIS]
1. O Agente Mestre atua estritamente na orquestração e consolidação do plano final.
2. Invocar subagentes especializados (`invoke_subagent`) atribuindo papéis claros:
   - Subagente Pesquisador (`researcher`): Leitura de schemas, docs e pesquisa de dependências.
   - Subagente Coder (`code-reviewer`): Edição de código e aplicação de refatorações.
   - Subagente Security Sentinel: Varredura de rotas contra SSRF, injeção de prompt e RLS.
   - Subagente QA Tester: Execução do harness de testes (`npm run harness:check`).
3. Manter a janela do chat principal limpa, recebendo apenas os relatórios sintetizados de cada subagente.

[SAÍDA ESPERADA]
Relatório de Orquestração do Enxame contendo: Mapa de Tarefas Delegadas, Síntese por Especialista e Confirmação do Teste Integrado Final.
```

---

### 📌 PROMPT 10: SELF-HEALING DLQ & AUTONOMOUS RECOVERY LOOP
```text
[OBJETIVO]
Analisar os registros com falha retidos na Dead Letter Queue (`public.webhook_dlq`), diagnosticar as causas raízes de falha transitória (timeout de provedor, formato de payload, indisponibilidade temporária de API) e re-executar autonomamente a recuperação das transações afetadas.

[CONTEXTO]
Em um SaaS de produção, webhooks de WhatsApp, Instagram, Meta Ads e pagamentos (Mercado Pago) podem falhar por instabilidade temporária de rede. O loop de auto-cura reprocessa essas falhas de forma 100% autônoma, garantindo zero perda de leads ou pagamentos.

[REGRAS OPERACIONAIS]
1. Consultar a tabela `public.webhook_dlq` filtrando registros com status `failed` e contagem de tentativas < 5.
2. Inspecionar o JSON do payload e o log de exceção armazenado.
3. Se a falha for transitória (timeout, rate-limit), re-disparar o webhook interno sanitizando os parâmetros de entrada.
4. Se o payload contiver dados corrompidos permanentemente, atualizar o status para `failed_permanent` e emitir alerta via `src/lib/admin-notifier.ts`.
5. Atualizar o status do registro para `recovered_auto` após o reprocessamento bem-sucedido.

[SAÍDA ESPERADA]
Relatório de Autorreparação de Sistema contendo: Total Inspecionado, Total Autorreparado (`recovered_auto`), Total Invalidadas Permanentemente e Diagnóstico de Causa Raiz.
```

---

### 📌 PROMPT 11: AUDITORIA RECORRENTE DE MELHORES PRÁTICAS DE CÓDIGO & DOCUMENTAÇÃO
```text
[OBJETIVO]
Auditar, refatorar e alinhar o código fonte e a documentação do repositório aos mais elevados padrões de engenharia de software (Clean Code, React 19 / Next.js 16, TypeScript estrito, Segurança SSRF/LGPD, Testabilidade E2E e Documentação JIT sincronizada).

[CONTEXTO]
O repositório exige alta manutenibilidade, segurança estrita e clareza arquitetural. Código legível e documentação viva sincronizada reduzem o tempo de onboarding, eliminam vulnerabilidades, previnem regressões e aceleram a eficiência operacional de desenvolvedores e agentes autônomos de IA no projeto.

[REGRAS DE CÓDIGO E DOCUMENTAÇÃO]
1. DOCUMENTAÇÃO TÉCNICA VIVA & JIT:
   - Atualizar a documentação (README.md, AGENTS.md, guias na pasta docs/ e comentários de código) para refletir 100% o estado real e atual do projeto.
   - Comentários de código devem focar na RAZÃO (decisão de design/regra de negócio) e jamais em descrever o óbvio.
   - Respeitar a separação em três fontes de verdade: (1) AGENTS.md para invariantes; (2) .agents/skills/ para procedimentos e esquemas; (3) PROJECT_STATUS.md para decisões de negócio.

2. QUALIDADE DE CÓDIGO & FRAMEWORK (REACT 19 / NEXT.JS 16):
   - Next.js 16 App Router: sempre dar `await` em `params` e `searchParams` antes de acessar propriedades.
   - React 19: nunca instanciar JSX dentro de blocos `try/catch`; executar chamadas assíncronas no try/catch e renderizar fora.
   - Impedir chamadas síncronas de setters de estado diretamente no corpo do `useEffect` durante a montagem.
   - Forçar tipagem estrita no TypeScript: eliminar uso implícito ou explícito de `any` em callbacks e tratamentos de dados.
   - Encodar aspas duplas literais em JSX como `&quot;`.
   - Garantir que declarações `@import` em CSS fiquem no topo absoluto do arquivo, antes de `:root` ou seletores.

3. SEGURANÇA & PRIVACIDADE:
   - Validar sessões de usuário (`validateApiSession`) ou segredos em todas as rotas mutativas (POST/PUT/DELETE em `/api/`).
   - Isolar segredos privados (chaves de API, service role keys) garantindo que NUNCA usem o prefixo `NEXT_PUBLIC_`.
   - Sanitizar entradas externas de LLM via `sanitizePromptInput()` e requisições HTTP externas via `isSafeUrl()`.
   - Tratar opt-out de privacidade (LGPD/GDPR) de forma síncrona sem consumir tokens desnecessários.

4. TESTABILIDADE & HARNESS:
   - Garantir que elementos interativos de UI possuam atributos `id` ou `data-testid` determinísticos.
   - Proibido o uso de `sleep` ou timeouts estáticos em testes; utilizar `waitForSelector` ou asserções reativas.

[FLUXO DE EXECUÇÃO SEQUENCIAL]
- Etapa 1: Mapear os arquivos de código e documentação alvo da auditoria ou alteração.
- Etapa 2: Analisar a conformidade técnica do código contra as regras de tipagem, segurança e framework.
- Etapa 3: Verificar a clareza e sincronia da documentação com as implementações recentes.
- Etapa 4: Executar a verificação do harness (`npm run harness:check` ou `tsc --noEmit`) para comprovar ausência de erros de compilação ou regressões.
- Etapa 5: Emitir relatório de revisão com o diagnóstico e ajustes aplicados.

[SAÍDA ESPERADA]
Relatório de Auditoria de Melhores Práticas contendo:
1. Resumo do Diagnóstico de Código e Documentação.
2. Tabela de Inconformidades (Item, Gravidade, Arquivo Afetado e Impacto).
3. Ações de Correção / Refatoração Cirúrgica Aplicadas.
4. Resultado da Validação no Harness de Testes (`npm run harness:check`).
```

---

### 📌 PROMPT 12: LOOP AUTÔNOMO DE AUDITORIA VISUAL & DESIGN REVIEW DE UI (COM SUBAGENTES & SCREENSHOTS PLAYWRIGHT)
```text
[OBJETIVO]
Executar um loop autônomo de revisão e refinamento visual de interface (UI/UX, espaçamento, tipografia, responsividade e alinhamento vertical) utilizando subagentes especializados (`ui-visual-auditor` e `ui-implementer`), renderizando a interface em navegador real via Playwright (Desktop 1280x900 e Mobile 375x812), inspecionando os prints com `view_file`, corrigindo defeitos visuais iterativamente até alcançar 0 defeitos de layout e validando 100% no `harness:quick`.

[CONTEXTO]
O Zelo.AI adota o padrão Executive Luxury Minimalist (Linear.app / Stripe / Apple / Raycast). Erros de layout como texto colado ("ComoFunciona"), botões vazando de bordas curvas de docks/pills, alturas desiguais no eixo Y, falta de margem de respiro e sobreposição de badges comprometem a credibilidade do produto. Este loop automatiza o ciclo completo: Implementar → Fotografar no Playwright → Auditar Visualmente com Subagente → Auto-Corrigir → Validar no Harness.

[ESTRUTURA DE SUBAGENTES & TOPOLOGIA]
1. `ui-implementer` (Executor de UI): Modifica componentes React/Tailwind respeitando HSL tokens e responsividade.
2. `ui-visual-auditor` (Revisor Visual): Subagente dedicado que inspeciona as imagens geradas via `view_file` e audita contra as 6 Dimensões Visuais.

[REGRAS OPERACIONAIS DO LOOP DE UI]
1. FASE 1 - ANÁLISE & IMPLEMENTAÇÃO:
   - Identificar os componentes de UI a serem inspecionados ou aprimorados.
   - Aplicar melhorias no código garantindo classes Tailwind sem valores arbitrários inválidos e respeitando tokens HSL.

2. FASE 2 - CAPTURA DE SCREENSHOTS REAIS VIA PLAYWRIGHT:
   - Executar `node scripts/take-screenshot.js` para renderizar a página em ambiente real.
   - Gerar capturas obrigatórias:
     * Desktop: `tests/screenshots/desktop-navbar-audit.png` (1280x900)
     * Mobile: `tests/screenshots/mobile-navbar-audit.png` (375x812)

3. FASE 3 - AUDITORIA VISUAL PELO SUBAGENTE `ui-visual-auditor`:
   - O subagente DEVE carregar os arquivos de imagem capturados utilizando `view_file`.
   - Auditar as 6 Dimensões Visuais Essenciais:
     * 📏 Espaçamento & Breathing Room (margens internas $\ge 24px$ em bordas curvas, sem corte de botões).
     * 🔤 Tipografia & Letter-Tracking (eliminar `tracking-tight` em fontes grossas que unam palavras).
     * 📱 Densidade & Breakpoints (links primários em `lg`, secundários em `xl`/`2xl`, gaveta mobile intuitiva).
     * 🎨 Hierarquia & Paleta (apenas 1 CTA de destaque por área; contraste acessível).
     * 🚩 Bandeiras & Ícones (100% SVGs vetoriais customizados; zero emojis nativos de bandeiras do Windows).
     * 📐 Alinhamento Vertical Y (unificação de alturas com sistema `h-9` de 36px).

4. FASE 4 - AUTO-CORREÇÃO & ITERAÇÃO (SELF-HEALING LOOP):
   - Se o revisor visual encontrar qualquer imperfeição (ex: botão raspando na borda, texto espremido, sobreposição):
     1. Aplicar a correção cirúrgica no componente.
     2. Re-executar a captura de screenshots (`node scripts/take-screenshot.js`).
     3. Re-inspecionar a imagem gerada com `view_file`.
     4. Repetir até que o scorecard atinja nota $\ge 9.5/10$ em todas as dimensões.

5. FASE 5 - PRE-FLIGHT AUDIT & HARNESS:
   - Executar `npm run harness:quick` para garantir que TypeScript (`tsc --noEmit`), ESLint, contratos de banco e segurança estejam 100% aprovados.

[SAÍDA ESPERADA]
Relatório de Auditoria Visual & Design Review contendo:
1. Scorecard Visual das 6 Dimensões (Nota 1-10 por critério).
2. Diagnóstico das Imagens Desktop (1280x900) e Mobile (375x812).
3. Tabela de Melhorias de Layout e Classes Tailwind Aplicadas.
4. Confirmação de Aprovação no Master Engineering Harness (`npm run harness:quick`).
```

---

### 📌 PROMPT 13: CICLO DE APRENDIZADO EVOLUTIVO (/LEARN) & GOVERNANÇA ANTI-BLOAT (SOTA LEARN V2)
```text
OBJETIVO:
Executar o ciclo autônomo de Aprendizado Evolutivo (/learn) minerando o histórico recente de conversas e correções, aplicando o Filtro de Relevância Perpétua e roteando os aprendizados para a camada correta (L1: AGENTS.md, L2: zelo-domain, L3: PROJECT_STATUS.md), sem inchar o prompt raiz com features concluídas.

CONTEXTO:
O ecossistema opera sob arquitetura de memória em camadas:
- L1 (AGENTS.md): Apenas invariantes perpétuos de runtime, segurança e comportamento do agente.
- L2 (.agents/skills/zelo-domain/): Detalhes de APIs (Evolution, Meta, Mercado Pago), schemas e regras de negócio específicas.
- L3 (PROJECT_STATUS.md): Features entregues, decisões de produto e estado do backlog.
- L4 (docs/activity_logs/): Histórico de execução e auditoria com Obsidian backlinks [[...]].

REGRAS DE FILTRAGEM (SOTA ANTI-BLOAT):
1. Teste de Relevância Perpétua:
   - Apenas candidatar ao AGENTS.md regras que previnam erros em QUALQUER arquivo futuro (ex: falhas de build React 19/Next 16, segurança SSRF/Prompt Injection, formatação de prompts para a UI).
   - Features pontuais e ajustes de componentes específicos (ex: botões, cards, textos) NUNCA entram no AGENTS.md; registre-as no PROJECT_STATUS.md.
2. Generalização Axiomática:
   - Se um erro em um componente revela um princípio universal, registre O PRINCÍPIO abstrato (IF <Condição> THEN <Ação>), nunca o nome do componente específico.
3. Roteamento Estrito:
   - Invariante Global -> Fundir no AGENTS.md (mantendo tamanho estritamente < 20.000 bytes).
   - Regra de Módulo/API -> Fundir em .agents/skills/zelo-domain/SKILL.md.
   - Status/Feature pronta -> Atualizar em PROJECT_STATUS.md.
4. Auto-Poda (Prune):
   - Identificar e podar do AGENTS.md regras que descrevam componentes ou fluxos isolados já estabilizados no código.

SAÍDA ESPERADA:
1. Matriz de Filtragem e Roteamento (Candidato, Camada de Destino L1/L2/L3, Racional).
2. Diffs aplicados no AGENTS.md (com tamanho final em bytes).
3. Atualizações sincronizadas em PROJECT_STATUS.md e docs/activity_logs/.
4. Validação com 'node scripts/harness-check.js --quick'.
```
