# 2026-09-16 — exclusão verificável da própria conta

## Mudança e fronteira

Removido falso sucesso e UPDATE antecipado de perfil em `/api/user/delete`. Ator vem exclusivamente de sessão/perfil verificados; papéis user/admin podem excluir somente a si. Query, payload e confirmação ausente são bloqueados antes de obter capability administrativa. Stream DELETE vazio do Next é aceito, bytes ocultos sob Content-Length zero são rejeitados.

Preflight consulta perfil/recibo antes do efeito. Adapter tipado usa SDK instalado, DELETE hard (`should_soft_delete:false`), GET com `user_not_found`/404 exato e HEADs com filtro de ator. Sem retry de efeito. Transporte real tem deadline de 15s. Simulação guarda resultado `simulated`, nunca sucesso real. Perfil não é alterado se Auth falhar. Nenhum segredo, ambiente real, conta real ou banco remoto foi lido/modificado.

UI `/account`, links na navegação/estado sem empresa, confirmação checkbox+EXCLUIR, estados busy/failed/indeterminate/partial/deleted/simulated, foco no resultado, limpeza local da sessão após ausência Auth e aviso separado de falha nessa limpeza. Não promete apagar a empresa, cancelar serviços ou conformidade jurídica.

## Execuções e resultados

1. Focal inicial: `node scripts/run-isolated-tests.cjs tests/unit/account-deletion.test.ts tests/unit/request-session.test.ts --zelo-no-web-server --retries=0 --reporter=list`: 22/22 passaram. TypeScript encontrou diferença entre RequestInit DOM e Next (signal nullable); teste passou a derivar o tipo do construtor real, sem cast/suppressão.
2. Runner `node scripts/run-account-evidence.mjs`, primeira rodada `1789537735891-35436-9dab0c3f`: unidades passaram; **6 E2E falharam**, cinco por locator `Senha` diferente do label real `Senha de Acesso`, um porque a validação confundia stream vazio do Next com payload. Corrigidos locator semântico e consumo limitado a detectar primeiro byte real; negativo de Content-Length enganoso acrescentado. Artefatos preservados.
3. Segunda rodada `1789538059050-43232-804f49a6`: unidades passaram; **1 E2E falhou e 5 não rodaram** após limite de falha. Alerta de resultado e anunciador de rotas Next eram ambos `role=alert`; adicionado nome acessível ao resultado e locator com esse nome, mantendo asserção de foco. Não houve retry nem relaxamento de acesso.
4. **Final `1789538155183-33116-a47217c8`**, 05:55:55–05:57:58 UTC: **24 unidades/contrato/sessão, 6 E2E, TypeScript e lint focal aprovados**. Nenhum failed/skipped/flaky/retry. Logs completos redigidos e hashes em `artifacts/harness-commands/1789538155183-33116-a47217c8/summary.json`. Browser log SHA-256 `1178d54bb2ebc1aa205ad8904fadcc1b8314e01b7060f11eee765a1a16da6649`. Lint não inclui arquivos de teste ignorados pelo projeto.
5. `node scripts/run-isolated-node.cjs tests/database/disposable-postgres.mjs`: primeiro negativo adicional tentou SELECT * em clients e recebeu 42501, pois colunas privadas já são proibidas. Teste corrigido para exigir esse 42501 **e** ausência via SELECT id. Reexecução **exit 0**, PostgreSQL 18.4 local, 16 SQL, RLS A/B, contenção e 10 superfícies de catálogo iguais. Novos negativos provaram perfil/recibo removidos por FK, empresa/outro perfil preservados, segundo DELETE sem linhas e antigo auth.uid sem acesso nem provisioning. Isso não executa serviço Auth gerenciado.
6. `git diff --check` nos arquivos rastreados afetados: exit 0; somente avisos LF/CRLF, sem descarte de alterações preexistentes.

## Cobertura e níveis

Unidade/contrato-fixture: anônimo, perfil ausente/divergente, papel não permitido, alvo de outro tenant/usuário, inexistente, configuração/schema/consulta falhos, Auth rejeitando ou retornando sucesso inconsistente, confirmação ausente, estado Auth incerto, perfil/recibo residual, simulação, concorrência/repetição e validação de retorno no browser. SDK real com fetch substituído comprova formatos/métodos/filtros, não integrações.

E2E-local: login e entrada por navegação de conta sem empresa, desktop/mobile, clique/teclado reais, confirmação em duas etapas, exclusão de fixture preservando demais atores/empresa, sessão rejeitada após exclusão, loading e falhas com resposta explicitamente interceptada, nenhuma repetição automática. Rede externa bloqueada e aplicação copiada sem `.env*`.

Integração-local/segurança-local: PostgreSQL descartável e SQL, sem migrations ledger/Supabase completo. As execuções não comprovam staging, produção ou operação de provedores.

## Revisão visual

Skill Impeccable usada somente para extensão Operate no visual existente, não redesign: coluna simples, hierarquia e tema da página administrativa, escopo antes da ação, texto de estado sem falso sucesso, vermelhos reservados à ação destrutiva. Não foi criado novo mundo visual, comp ou regra global em DESIGN.md.

Screenshots em `browser-artifacts/` do artefato final: `account-1280.png`, `account-375.png`, `account-result-1280.png`, `account-result-375.png`, `account-failed-375.png`, `account-indeterminate-375.png`, `account-partial-375.png`. Inspeção pelo executor e revisão independente do agente `account_finish_review`, resultado literal **disposition: ship**, nenhum material fix. Detector da página executado uma vez: `[]`. Foco/overflow/loading têm asserções E2E; contraste automatizado completo, cross-browser e navegação completa de acessibilidade não foram comprovados. Badge Next dev-only se sobrepõe parcialmente ao rodapé mobile; não é elemento do produto publicado. PRODUCT.md/DESIGN.md ausentes são lacuna anterior, não alterada por esta extensão.

## Pendências, risco e rollback

Recuperação de senha continua ausente; regressão global/build/CI deve ocorrer depois dos incrementos locais. Migrations remotas não reconciliadas, Auth deletion exclusivamente sandbox ainda não exercitado, provedores/OAuth/scheduler/redelivery/fluxo publicado pendentes. Empresas, assinaturas e auditoria são retidos; eliminação ampla exige escopo e retenção próprios. Resposta perdida/limpeza parcial exige revisão, sem receipt persistente de exclusão nem endpoint anônimo de consulta. Esses limites constam do ADR 0008 e da UI, não são sucesso presumido.

Nenhuma migration nova, commit, push, deploy ou ação externa. Rollback localizado por diff, sem reintroduzir falso sucesso; em incidente desabilitar ação, não executar nova exclusão nem descartar o restante do worktree.
