# Zelo.AI — regras transversais do repositório

Este arquivo contém apenas invariantes que valem para qualquer mudança no projeto. Detalhes de domínio, provedores, schema, UI e testes ficam nas skills e ADRs aplicáveis. Estado e decisões ficam em `PROJECT_STATUS.md`. Nenhum desses artefatos substitui comportamento observado e testes representativos.

## 1. Autoridade, escopo e preservação

- Respeite o pedido atual do usuário e os limites declarados. Trabalho local seguro não autoriza deploy, acesso a produção, SQL remoto, compras, mensagens, webhooks reais ou qualquer outro efeito externo.
- Antes de editar, inspecione `git status`, preserve mudanças existentes e identifique os arquivos em escopo. Nunca use `git reset --hard`, descarte alterações do usuário ou apague dados sem autorização explícita.
- Para ações destrutivas, externas, financeiras, irreversíveis ou com expansão material de escopo, pare e solicite aprovação.
- Use a menor capability necessária. Delegação e paralelismo são proporcionais ao risco e à independência do trabalho, nunca um requisito de contagem ou de nome de agente.

## 2. Documentação versionada e contratos reais

- Este projeto usa React 19 e Next.js 16. Antes de código dependente de versão, leia a seção relevante em `node_modules/next/dist/docs/` e siga avisos de depreciação.
- Valide APIs de provedores em documentação oficial atual antes de implementar assinatura, autenticação, retry, idempotência, limites ou formato de payload.
- Trate comentários, prompts, skills, activity logs, harness e `PROJECT_STATUS.md` como artefatos auditáveis. Em conflito, prevalecem: pedido atual e limites de segurança; contrato real do produto; documentação oficial versionada; comportamento executável; ADR vigente; regra local; alegação histórica.
- Não contradiga silenciosamente uma decisão válida. Registre contexto, alternativas, consequência e data de revisão em ADR. Uma alegação sem fonte ou teste não é decisão comprovada.

## 3. Fail-closed e separação de ambientes

- Runtime real sem configuração obrigatória deve falhar de forma explícita. Nunca invente usuário, perfil, tenant, segredo, resposta de provedor ou sucesso para manter a aplicação funcionando.
- Mocks, fixtures e clientes simulados só podem existir em processos de teste ou desenvolvimento explicitamente marcados. Build, preview e produção não podem selecionar mock pela ausência de flag.
- Resultados simulados devem carregar estado tipado (`simulated`, `accepted`, `delivered`, `failed` ou equivalente). Simulação nunca promove estado de negócio para enviado, pago, reservado ou concluído.
- Não leia, imprima, copie ou registre segredos. Chaves privadas nunca usam `NEXT_PUBLIC_` e nunca entram em bundles do navegador.

## 4. Autenticação, autorização e isolamento multi-tenant

- Autentique e autorize toda operação sensível, independentemente do método HTTP. Valide a ação e cada objeto acessado, não apenas a rota.
- Derive `client_id` da identidade autenticada ou de vínculo público unívoco validado. IDs, slugs, telefones, instâncias e tenants recebidos do cliente são entradas não confiáveis.
- Um ID/slug inválido deve retornar 403/404 sem revelar existência e nunca cair no primeiro cliente, tenant padrão ou instância global.
- Clientes Supabase de browser, sessão de servidor e administração devem ser separados. Secret/service role ignora RLS; use-o somente no backend, após autorização explícita da aplicação e com escopo mínimo.
- Toda mudança em acesso deve ter negativos para anônimo, tenant A tentando objeto do tenant B, papel insuficiente, objeto inexistente e caminho administrativo.

## 5. Efeitos externos, webhooks e jobs

- Antes de qualquer efeito externo, estabeleça autenticidade, autorização, tenant, idempotência, limites e política de retry. Payload válido não autoriza automaticamente a ação.
- Webhooks financeiros exigem protocolo oficial de assinatura, tolerância temporal, comparação constante, reconciliação com o provedor e chave persistente de idempotência. Metadata não confiável nunca define tenant ou telefone sozinha.
- Jobs e DLQ devem ser seguros contra duplicação, atraso, concorrência e falha parcial. Pagamento, mensagem, reserva e exclusão não podem ser reexecutados automaticamente sem policy específica e idempotência demonstrada.
- Testes usam fixtures/sandbox local e bloqueiam rede real. Se um teste puder causar efeito externo, não o execute sem aprovação.

## 6. Entradas externas, SSRF, IA e memória

- Trate entrada de usuário, webhook, web e modelo como dados não confiáveis. Escape de delimitador e JSON estruturado ajudam no parsing, mas não são fronteiras de autorização ou verdade.
- Requisições externas controláveis por entrada devem aplicar política SSRF completa: esquema/host/porta permitidos, resolução de IP, bloqueio de redes privadas/loopback/link-local, redirecionamento validado a cada salto, timeout e limite de resposta. `isSafeUrl()` sozinho só é suficiente se implementar e testar essas propriedades.
- Separe instruções estáticas de dados transitórios, use schema para saídas e valide semanticamente antes de chamar ferramentas ou persistir resultado. Ações de IA são limitadas por allowlist, tenant, valor, tempo e confirmação necessária.
- Conteúdo derivado de lead, operador, web ou modelo entra em quarentena com proveniência, tenant, detecção de PII/adversarial, versão, revisão e rollback. Nunca altere `faq_base`, regras de tom ou memória ativa automaticamente.

## 7. Dados, schema e LGPD

- RLS e autorização da aplicação são camadas complementares. Tabelas expostas usam least privilege; linhas globais não ficam acessíveis a owners comuns por condição `client_id IS NULL`.
- Migrations são aditivas, ordenadas e reproduzíveis. Não edite histórico possivelmente aplicado nem execute SQL remoto sem aprovação. Teste banco vazio local quando houver infraestrutura isolada disponível.
- Exclusão e anonimização devem ser idempotentes, registrar escopo/retensão e retornar resultado parcial explícito. Falha intermediária não pode ser reportada como sucesso completo.
- Minimize PII em logs e evidências; aplique redaction estruturada.

## 8. Implementação e diagnóstico

- Leia logs completos antes de formular hipótese sobre falha. Corrija a causa-raiz; não engula exceções, não devolva dummy fallback e não remova asserções para obter verde.
- Preserve contratos públicos salvo mudança explicitamente aprovada. Use tipos derivados do contrato real; `any`, suppressions e casts não substituem modelagem.
- Em Next.js App Router, trate `params` e `searchParams` conforme a documentação instalada. Autenticação deve ocorrer perto da fonte de dados/ação, não apenas na UI ou layout.
- JSX, estado React, CSS e outras regras de framework devem seguir a documentação/lint da versão instalada; não globalize workarounds de um componente como invariante.

## 9. Verificação e nível de evidência

- Escolha validação pelo risco e superfície alterada. Segurança e multi-tenant exigem testes negativos; UI exige inspeção visual representativa; integrações exigem contrato/fixture; runtime exige comportamento, não substring.
- Registre sempre o nível alcançado: `estático`, `unidade`, `integração-local`, `segurança-local`, `contrato-fixture`, `E2E-local`, `staging` ou `produção`. Mocks provam apenas lógica local.
- O harness agrega sinais e deve falhar quando um controle crítico falha. Ele não pode declarar o projeto pronto, ocultar skipped/flaky ou aceitar exceção apenas por nome de arquivo/rota.
- `MVP_EXECUTION_STATE.md` e `npm.cmd run mvp:readiness` separam `ACTION_DONE`, `LOCAL_PASS`, `WAITING_EXTERNAL`, `MVP_GO` e `PRODUCTION_NOT_AUTHORIZED`; prova local nunca deve ser apresentada como GO do MVP ou produção.
- Para UI alterada, capture e inspecione desktop 1280×900 e mobile 375×812, aguardando fontes/hidratação e verificando foco, contraste, overflow, estados de erro/loading/vazio e obstrução.
- Não declare corrigido sem executar os testes relevantes e registrar o resultado completo. Se uma suíte não puder rodar, informe a lacuna e o risco residual.

## 10. Documentação honesta e aprendizagem

- `PROJECT_STATUS.md` resume estado e decisão com data e nível de prova. Código presente não equivale a integração, produção, receita, conformidade legal ou validação comercial.
- Activity logs registram mudança, comandos, resultados e limitações; não são fonte canônica do estado atual e não devem duplicar blocos inteiros de outros arquivos.
- Claims como “100%”, “zero”, “#1”, “10x”, margem, custo, SLA, PMF ou resolutividade só podem aparecer como alegação delimitada com fonte, período, amostra, método e autorização de uso.
- Aprendizado de governança gera proposta/diff revisável. Conversa, incidente isolado, DLQ ou output de modelo nunca edita `AGENTS.md`, skills, memória ativa ou estado canônico automaticamente.
- Ao concluir entrega material, atualize somente os registros afetados, com evidência real, pendências, riscos residuais e rollback. Pare antes de qualquer gate externo e peça aprovação.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
