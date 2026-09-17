# ADR 0008 — exclusão verificável da própria conta

Data: 2026-09-16. Estado: implementação local; validação Auth gerenciado/publicação pendentes.

## Contexto

`DELETE /api/user/delete` alterava o perfil (incluindo IP fictício e remoção do vínculo) antes da resposta do Auth e devolvia sucesso mesmo após erro. Também afirmava conformidade LGPD e eliminação de dados que não verificava. Não havia interface consumidora.

## Decisão

- A ação é exclusivamente da própria identidade autenticada: `validateApiSession`, perfil com mesmo ID e papel `user` ou `admin`. Administrador não recebe permissão de excluir terceiros. Query e qualquer byte de body são rejeitados. O stream vazio que o Next pode fornecer não é considerado payload.
- Contrato explícito `own_account_v1`, confirmado por `x-zelo-account-deletion-confirmation: DELETE_OWN_ACCOUNT_V1`. A UI exige ciência do escopo e digitação de `EXCLUIR`. Nenhum caller de produção desta rota foi encontrado no código; consumidores futuros precisam observar este contrato.
- Capability administrativa tipada somente no servidor, adquirida após autorização; nunca o proxy legado `any`. Transporte com deadline de 15 segundos por requisição e sem fallback para mock.
- Preflight verifica a possibilidade de consultar perfil e recibo antes de remover o login. Schema/privilege/configuração ausentes impedem a tentativa, inclusive quando a migration da primeira empresa não estiver aplicada.
- Uma chamada `auth.admin.deleteUser(actorId, false)`, sem UPDATE antecipado, seguida de `getUserById` e contagens específicas por ator. Somente `user_not_found`/404 confirma ausência no Auth; timeout, erro genérico, retorno nulo ou ID divergente não confirmam exclusão.
- `deleted` exige Auth, perfil e recibo ausentes. `failed`, `indeterminate` e `partial` têm `success:false` e HTTP 503 (ou 400/401/403/409 para rejeições prévias). A simulação explicitamente isolada tem `status:simulated`, `success:false`; nunca significa exclusão real.
- A repetição concorrente pode reconciliar a ausência confirmada. Não há retry automático da exclusão. Uma chamada posterior sem perfil/sessão é 401, não sucesso fabricado nem consulta pública de existência.
- Empresas, dados operacionais, provedores/assinaturas e histórico de auditoria ficam fora da ação. FKs locais removem perfil/recibo e desvinculam referências de auditoria configuradas como SET NULL; não prometemos eliminar PII eventualmente contida em payloads de negócio/auditoria.
- A tela `/account` funciona sem tenant, tem acesso pela navegação e pelo estado sem empresa, preserva o visual atual e distingue todos os resultados. Após Auth ausente ou simulação, tenta encerrar somente a sessão local; falha ao limpar sessão é mostrada separadamente.

## Alternativas e consequências

Rejeitada a alteração antecipada do perfil: ela poderia deixar uma conta válida sem acesso após falha do Auth. Rejeitados DELETE direto de dados empresariais, cascata de cancelamentos em provedores e promessa de eliminação global: são escopos diferentes com retenção, efeitos e autorização próprios. Rejeitado tratar HTTP 200, mocks ou erro 404 genérico como prova.

A conta pode perder acesso antes de uma falha de verificação: o estado fica parcial/incerto e exige revisão pelo canal de privacidade, não novo efeito automático. Não há endpoint público de acompanhamento nem recibo persistente de exclusão nesta entrega; resposta perdida e revisão posterior continuam riscos operacionais explícitos. Não há restauração automática de exclusão confirmada. Organizar continuidade administrativa e desligar serviços da empresa são ações separadas, informadas antes da confirmação.

## Fontes e prova

- Supabase oficial, consultado em 16/09/2026: [deleteUser](https://supabase.com/docs/reference/javascript/auth-admin-deleteuser), [getUserById](https://supabase.com/docs/reference/javascript/auth-admin-getuserbyid).
- Contrato SDK instalado: `@supabase/auth-js/src/GoTrueAdminApi.ts`, DELETE com `should_soft_delete:false`, GET por UUID; fixtures executam o SDK real com transporte substituído, sem rede externa.
- Next 16.3.1 instalado: `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route.md`.
- Evidência e negativos: `tests/unit/account-deletion.test.ts`, `tests/e2e/specs/account-deletion.spec.ts`, bloco final de `tests/database/company-provisioning.mjs`; resultados datados no activity log, não inferidos da existência dos arquivos.

## Revisão e rollback

Revisar antes de implantação, após reconciliar migrations/retenção e validar exclusão de uma identidade exclusivamente sandbox no Auth gerenciado. Nenhuma conta real foi usada para teste. Não houve migration nova nesta decisão. Rollback por diff deste incremento, preservando alterações anteriores; não restaurar o falso sucesso antigo. Em incidente, desabilitar a ação, sem executar exclusões adicionais ou reverter dados automaticamente.
