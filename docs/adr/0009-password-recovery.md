# ADR 0009 — recuperação de senha isolada da sessão do painel

Data: 2026-09-16. Estado: implementação local; Auth/e-mail gerenciados e publicação não validados.

## Contrato

- `/auth/forgot-password` solicita recuperação por e-mail; `/auth/reset-password` recebe exclusivamente um `code` PKCE. O redirect é fixo na origem atual somente quando ela é loopback local ou a origem HTTPS exata de `NEXT_PUBLIC_APP_URL`, sem `next`, usuário ou tenant selecionáveis. Query/hash são removidos do endereço antes da troca assíncrona; metadata Auth usa `no-referrer` e `noindex`.
- A confirmação da solicitação não revela existência de conta nem afirma entrega. Rate limit e indisponibilidade são explícitos, sem retry automático. Nenhuma conta, perfil ou empresa é provisionada.
- O HTML inicial mantém campo e submit desabilitados até hidratação, com estado de preparação e orientação sem JavaScript. Isso evita submissão nativa/recarregamento antes de React controlar os eventos. Teste com chunks JavaScript suspensos verifica o bloqueio e a liberação sem espera arbitrária.
- Cliente Supabase separado do painel, chave de storage específica, PKCE, detecção automática de URL e refresh automático desativados. Somente o verifier persiste no browser; tokens de acesso/refresh ficam na memória do cliente da recuperação. O link deve ser aberto no mesmo navegador/dispositivo; outro pedido pode invalidar o anterior. Recarregar a tela após consumir o código exige novo link.
- A troca usa a API pública `exchangeCodeForSession`. O evento público `PASSWORD_RECOVERY` precisa corresponder exatamente ao bearer e ator retornados pela troca; `SIGNED_IN` ou `INITIAL_SESSION` não autorizam esta tela. O evento não é autorização de servidor: a credencial PKCE é verificada por `getUser` e novamente antes de `updateUser`. A identidade do resultado também deve coincidir.
- Senha de 12 a 128 caracteres, confirmação igual e eventuais requisitos adicionais do Auth. O limite superior acompanha o `maxLength` HTML em unidades UTF-16; mínimo conta pontos Unicode. Rejeição explícita por senha fraca/igual permite correção. Concorrência no mesmo fluxo não duplica o efeito.
- Uma única atualização por capability: erro de transporte/retorno divergente fica `indeterminate`, consome a capability e não é repetido automaticamente. Sessão inválida impede novo envio. Sucesso confirmado e falha de encerramento são informados separadamente. `signOut` tem escopo local do cliente de recuperação; a sessão normal do painel não é substituída nem apagada por esse cliente.
- A fixture existe somente em modo de teste explícito, para a conta sintética `admin@zelo.ai`, sem e-mail real. Armazena digest da senha sintética para provar no E2E rejeição da antiga/aceitação da nova; não é algoritmo de armazenamento de senhas do produto. A senha real é gerida pelo Supabase Auth, nunca pelo banco de mocks.

## Alternativas e riscos

Rejeitado reutilizar o singleton do painel: um link de outra conta poderia trocar silenciosamente sua sessão. Rejeitado usar `redirectType` privado sem contrato público, inferir sucesso pela navegação ou afirmar que solicitação significa entrega.

Refresh global, revogação de sessões de outros dispositivos, política de senha, SMTP, expiração real e redirects dependem do Auth gerenciado e precisam de validação sandbox. O logout local da recuperação não promete invalidar todos os JWTs ativos. Erro após atualização pode significar que a senha mudou: a UI orienta novo login/novo pedido, sem retry cego. Não há recuperação administrativa nem bypass de identidade.

## Fontes e verificação

- Supabase oficial consultado em 16/09/2026: [resetPasswordForEmail](https://supabase.com/docs/reference/javascript/auth-resetpasswordforemail), [onAuthStateChange](https://supabase.com/docs/reference/javascript/auth-onauthstatechange).
- SDK instalado `@supabase/auth-js/src/GoTrueClient.ts`: PKCE, evento de recuperação e payload de `updateUser` (campos de challenge nulos quando não se altera e-mail). Fixture de transporte exercita o SDK real, sem rede externa.
- Next 16.3.1: documentação instalada de `page` e metadata. Testes de política, contrato SDK e navegador têm resultados no activity log deste incremento; sua mera existência não comprova aprovação.
- [React `useSyncExternalStore`](https://react.dev/reference/react/useSyncExternalStore), consultado em 16/09/2026: snapshot de servidor e hidratação preservados antes do snapshot interativo; API também presente no React 19.2.4 instalado.

## Revisão e rollback

Revisar antes de publicação e após validar conta/e-mail exclusivamente sandbox, allowlist exata de redirect, expiração/replay e sessão multiaba real. Sem migration ou configuração remota nesta decisão. Rollback pelo diff deste incremento, preservando trabalho anterior; em incidente, desabilitar recuperação e informar indisponibilidade, sem substituir por sessão ou sucesso fictícios.
