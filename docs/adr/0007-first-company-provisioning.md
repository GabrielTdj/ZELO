# ADR 0007 — Primeira empresa e aceite transacional

Data: 2026-09-15. Estado: implementado localmente; não aplicado remotamente.

## Contexto

O administrador sem `client_id` encontrava um ciclo entre o estado vazio e o onboarding. O CRUD de browser estava bloqueado por razões válidas: não deve criar tenants, conceder planos ou publicar conteúdo com privilégios amplos. Cadastro de conta, vínculo com empresa, contratação e ativação de canais são operações distintas.

## Decisão

- `POST /api/admin/companies` aceita somente nome, slug, UUID de idempotência e aceite explícito das versões atuais dos documentos. Rejeita campos extras, tenant/usuário/papel definidos pelo chamador, JSON inválido e corpo acima de 4096 bytes.
- Autenticação usa o Bearer existente. A chamada RPC reutiliza esse Bearer, sem service role. A capability tipada de RPC compartilha a mesma fábrica de cliente imutável; não mascara o contrato incompleto de tabelas legadas com `any`, `never` ou relacionamentos inventados.
- `provision_first_company` deriva ator de `auth.uid()`, tranca seu perfil e verifica novamente papel administrativo. Só cria empresa para o próprio perfil sem vínculo; não é CRUD cross-tenant, sistema de convites nem autoelevação de usuário comum.
- Empresa, perfil e recibo de aceite/idempotência são gravados na mesma transação. Replay idêntico devolve a mesma empresa. Payload diferente, segundo vínculo e colisões retornam conflito sem revelar dono de slug/UUID. O bloqueio do perfil serializa chaves iguais e diferentes.
- Nova empresa tem tier `pending`, sem plano pago, bot, addons, relatório automático, credencial ou parâmetros financeiros fabricados. O gate de planos nega todos os recursos pagos nesse estado. O onboarding salva configuração; não declara treinamento/ativação de IA ou entrega.
- Recibo registra ator, empresa, versões, pedido e horário do banco. Não coleta IP ou inventa consentimento anterior. Somente o próprio ator lê via RLS; navegador não escreve/edita/apaga. A exclusão de Auth/empresa elimina o recibo por FK, evitando retenção pessoal indefinida por acidente. A adequação jurídica dessa retenção não foi validada.
- As versões `terms-2026-07-26-v1` e `privacy-2026-07-26-v1` correspondem aos documentos atualmente exibidos. Alterá-los exige versionamento explícito e migration aditiva; não editar recibos antigos.

## Segurança e alternativas

Inserções separadas com service role deixariam vínculos/aceites parciais e exigiriam compensação. INSERT direto do browser ampliaria privilégios. O RPC `SECURITY DEFINER` concentra a exceção transacional com `search_path = ''`, referências qualificadas e EXECUTE somente para `authenticated`; revalida todas as pré-condições mesmo quando chamado diretamente por PostgREST. Isso segue o contrato oficial de [funções Supabase](https://supabase.com/docs/guides/database/functions).

## Evidência e limites

PostgreSQL descartável verificou anonimato, perfil ausente, papel comum, service role, A/B, recibo imutável, rollback após INSERT, replays, chaves concorrentes e ausência de efeitos. O catálogo de replay e `schema.sql` coincidem, incluindo definição/ACL do novo RPC. SDK/HTTP usam fixtures; browser usa mock explicitamente rotulado `simulated`. Nada disso prova PostgREST/OAuth real, produção ou contratação.

Detalhes de comandos, falhas e resultados: `docs/activity_logs/2026-09-15-first-company.md`.

## Rollback e revisão

Enquanto local: reverter apenas este incremento por diff revisável, preservando mudanças anteriores. Após eventual aplicação aprovada, desabilitar a entrada/API e revogar EXECUTE por migration aditiva se necessário; não apagar empresas/recibos para fazer rollback. Não aplicar a nova migration, baseline ou repair no projeto remoto enquanto o histórico permanecer desconhecido.

Rever antes de qualquer aplicação externa e ao implementar convites/self-service, alteração dos termos, contratação ou política jurídica de retenção. Reset de senha, exclusão de conta com falha parcial e catálogo de tipos completo continuam trabalhos separados.
