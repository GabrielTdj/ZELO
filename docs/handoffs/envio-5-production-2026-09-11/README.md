# Envio 5 — validação real de Auth/API

**Envio 5 concluído: 34/34 verificações aprovadas em produção, com limpeza completa.** Finalizado em 12/09/2026 às 06:50:48 de Brasília (09:50:48 UTC).

Resultado final em [validation-result.json](validation-result.json), run 579c6a0f-010a-41b7-8bb0-b577e854af3a. O manifesto preserva a identificação dos registros temporários já removidos. Não é necessário repetir a validação.

## Resultado observado

- Destino: https://zeloai.vercel.app, deployment <VERCEL_DEPLOYMENT_ID>, projeto Vercel zelo.ia, confirmado Ready por CLI em 12/09.
- Supabase real: <SUPABASE_PROD_PROJECT_REF>, SDK oficial, Auth e PostgREST reais. Nenhum mock de Auth, API ou RLS.
- Três usuários e duas empresas temporários, identificados exclusivamente em fixture-manifest.json. Usuário real do proprietário preservado.
- A/B: identidade e perfil corretos; API retorna respectivamente 1 e 2 FAQs sintéticas; tenant cruzado e inexistente retornam 404 sem diferença reveladora.
- Usuários comuns recebem 403 na API administrativa. Sem Bearer, token inválido, Bearer malformado, cabeçalho de teste e cookie isolado recebem 401.
- RLS real restringe tenants/perfis; coluna de segredo de provedor negada com 42501; escrita cruzada e autoelevação de papel não produziram o efeito proibido.
- Doze chamadas concorrentes A/B mantiveram identidade e contagens independentes.
- Auth válido sem tenant recebe 404; sem perfil recebe 401. Papel administrativo temporário não ultrapassou tenant na API ou RLS e foi restaurado.
- Cinco arquivos centrais do checkout correspondem por SHA256 ao manifesto da versão publicada: supabase-request, security, auth, supabase-admin e dashboard/stats.

## Expiração, recuperação e limpeza concluídas

O token original assinado pelo Supabase expirou em **2026-09-12 09:49:08 UTC / 06:49:08 Brasília**. A checagem aguardou até **09:50:38 UTC / 06:50:38 Brasília**, incluindo margem de relógio. Não foram alterados o TTL do projeto, o relógio do sistema, as claims ou a assinatura.

Resultados finais:

1. Supabase Auth rejeitou o mesmo token naturalmente expirado: HTTP 403.
2. A API publicada rejeitou esse token: HTTP 401.
3. Novo login real recuperou acesso ao tenant correto.
4. Os três usuários e as duas empresas temporárias foram removidos, com propriedade e ausência posterior verificadas pelo runner. Nenhum erro de limpeza.

Aceite verificado: phase=passed, 34 checks aprovados e cleanup.complete=true. Finalizado às 09:50:48.155 UTC. Conferência posterior não encontrou listeners nas portas locais 51136/61109; o helper encerrou.

Próximo envio técnico: **Envio 6 — Completar o contrato de OAuth e callback**, no [roteiro](../ZELO_EXECUTION_PLAN_PROMPTS.md). O aceite do Envio 5 cobre a fronteira Auth/API/RLS exercitada; não encerra a validação de todos os módulos da plataforma.

## Acesso, limites e recuperação

A chave administrativa existente foi transferida do painel autenticado para um campo local protegido, sem exibição no chat e sem persistência em arquivo. O helper usa bind 127.0.0.1, rota aleatória, validação Host/Origin, CSP com nonce, POST no mesmo origin e allowlist de destinos/métodos. O envio nativo do formulário não iniciou o POST neste navegador; o handler explícito confirmou o POST e iniciou a execução. Nada foi alterado no formulário de produção.

A consulta inicial via Vercel CLI no diretório do projeto carregou automaticamente .env.local; seus valores não foram exibidos nem usados para esta execução real. O teste posterior fora desse diretório confirmou que os 12 valores Secret da Vercel não eram exportáveis. O run documentado usa a chave obtida do painel Supabase e a chave pública confirmada nesse painel.

Empresas de teste têm WhatsApp, relatórios semanais e add-ons desligados, e payment_gateway=none. Não foram criados leads, conversas, pagamentos ou reservas nem enviados emails, mensagens ou webhooks. Nenhum SQL de schema, deploy, instalação, commit, branch ou worktree nesta validação.

O cleanup concluído usou exclusivamente IDs do manifesto, metadata.validation_run e slug próprios. O manifesto foi preservado como evidência, sem credenciais. A recusa de uma segunda execução com fixtures pendentes foi testada antes da conclusão: bloqueio esperado, JSON anterior preservado. Não há registros temporários pendentes deste run nem mudança de produto a reverter.

Nível observado: **produção para os contratos de Auth/API/RLS acima, com registros sintéticos controlados**. OAuth/callback, browser E2E completo, provedores e operação comercial permanecem fora deste aceite. O dashboard do proprietário foi observado como administrador sem tenant e não foi modificado.

Arquivos: validate-live.mjs (runner preparado em 11/09 e executado em 12/09), validation-result.json (resultado corrente), fixture-manifest.json (escopo exato da limpeza).
