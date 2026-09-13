---
name: security-sanitization
description: Use when implementing, reviewing, or testing Zelo.AI security boundaries involving authentication, object authorization, tenant isolation, SSRF, webhooks, secrets, AI actions or memory, and LGPD-sensitive data. Not for generic code changes with no security boundary.
---

# Segurança — workflow de implementação e revisão

`AGENTS.md` contém as invariantes transversais. Esta skill define o método e a evidência esperada para uma mudança sensível; ela não substitui o contrato atual do código, schema ou provedor.

## Ordem de análise

1. Identifique ator, credencial, tenant, recurso, ação e fonte de cada identificador.
2. Classifique entradas e efeitos: local, leitura, persistência, externo, financeiro ou destrutivo.
3. Modele negação, configuração ausente, idempotência, concorrência e falha parcial antes do happy path.
4. Implemente o controle perto da fonte de dados ou do efeito.
5. Teste negativos e confirme também a ausência do efeito proibido.

## Sessão e objeto

- Verifique no código o helper de sessão vigente. Se usar `validateApiSession`, confirme que ele valida a sessão no servidor e resolve o vínculo atual de perfil; ausência ou erro nunca cria identidade mock.
- Autenticação não substitui autorização. Para cada ID/slug/body, compare o recurso ao `client_id` derivado da sessão.
- Aplique o mesmo rigor a GET, route handlers, server actions, jobs e endpoints administrativos.
- Use cliente Supabase de sessão para operações do usuário. Use admin/secret somente em módulo server-only e depois do gate de aplicação.

Negativos mínimos: sem sessão; tenant cruzado; papel insuficiente; objeto inexistente; configuração ausente. Use 401/403/404 conforme o contrato da rota sem revelar existência entre tenants.

## SSRF

Uma checagem literal de URL não basta. Para URL controlável por entrada:

- permita somente esquemas, hosts e portas necessários;
- normalize hostname e bloqueie credenciais embutidas;
- resolva DNS e rejeite loopback, private, link-local, multicast e endereços reservados em IPv4/IPv6;
- desative redirect automático ou valide novamente cada salto;
- fixe timeout, tamanho máximo e tipo de resposta;
- evite enviar segredos para host não permitido;
- teste IP literal, hostname local, IPv6, redirect para rede privada e resposta excessiva.

## Webhooks e segredo

- Use o protocolo oficial atual do provedor; um header arbitrário não substitui HMAC ou reconciliação exigidos pelo contrato.
- Faça comparação constante e aplique janela temporal/replay quando suportado.
- Valide tenant e autorização da ação depois da autenticidade.
- Persista idempotência antes do efeito ou use transação/constraint que torne duplicação inócua.

## IA, prompt e memória

- Delimitação e `sanitizePromptInput()` protegem formato, não autoridade.
- Mantenha instruções estáticas separadas de dados não confiáveis; use schema e validação semântica do output.
- Ferramentas têm allowlist, limites e confirmação. Output do modelo nunca é credencial nem aprovação.
- Persistência derivada passa por candidato/quarentena, provenance, tenant, PII/adversarial scan, revisão e rollback.

## Segredos e logs

- Nunca acesse ou imprima `.env.local` durante auditoria. Verifique apenas nomes esperados por `.env.example`/preflight.
- Secrets não usam `NEXT_PUBLIC_`; módulos com secret são server-only.
- Redija authorization headers, tokens, cookies, telefones, e-mails e payloads antes de logar.

## LGPD e ciclo de dados

- Minimize PII coletada, persistida, retornada e registrada; associe acesso ao tenant e finalidade.
- Anonimização, exclusão e opt-out são idempotentes e seguem inventário e retenção aprovados.
- Uma etapa que falhou permanece identificável; não reporte sucesso total nem repita efeitos já concluídos.
- Existência de rota ou teste local não prova base legal, política de retenção ou conformidade jurídica.

## Evidência

- Use o rótulo granular realmente emitido pelo check: `estático`, `unidade`, `integração-local`, `segurança-local`, `contrato-fixture`, `E2E-local`, `staging` ou `produção`.
- RLS exige banco isolado com papéis e tenants representativos; mock de query builder não prova policy.
- Contrato de provedor exige documentação atual e fixture oficial ou sandbox; fixture não prova entrega.
- Registre negativos executados, mocks, rede bloqueada, skipped/flaky e lacunas. Produção exige autorização separada.

## Saída esperada

Registre fronteira analisada, controle implementado ou revisado, negativos executados, nível de evidência e risco residual. Nunca exponha segredo ou PII na evidência.
