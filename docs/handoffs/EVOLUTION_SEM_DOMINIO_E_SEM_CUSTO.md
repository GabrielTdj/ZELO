# Evolution sem domínio e sem gasto inicial

Atualizado em 22/09/2026.

## Resposta direta

Você não precisa comprar um domínio para fazer uma validação técnica do Evolution. O Cloudflare Quick Tunnel pode publicar temporariamente um serviço local em um endereço HTTPS aleatório `trycloudflare.com`. Isso pode atender ao requisito de host HTTPS para uma prova curta, sem configurar DNS ou contratar domínio.

O túnel não cria nem substitui o sandbox Evolution dedicado, a instância, a chave ou a atestação exigidos pelo preflight. O registro atual continua bloqueado por falta desse ativo dedicado; nenhum túnel, chave, instância ou conta foi criado nesta etapa.

## Caminho sem compra para a prova

1. Usar somente uma instância Evolution de sandbox já existente e dedicada, executada em uma máquina controlada — nunca produção ou credencial compartilhada.
2. Se essa instância já estiver disponível localmente, abrir um Quick Tunnel apontando para a porta local da Evolution. O endereço HTTPS gerado é temporário e pode mudar.
3. Inserir URL e host esperados diretamente em `.env.sandbox.local`; não enviar valores secretos pelo chat nem registrá-los em evidências.
4. Executar `npm.cmd run preflight:sandbox -- --provider=evolution`.
5. Somente se o dry-run passar, executar a probe read-only já autorizada: consulta do estado de conexão da instância. Sem envio de mensagem, QR, contato ou efeito de negócio.

Se não houver uma instância dedicada já existente, o Quick Tunnel por si só não destrava o gate. O bloqueio continua sendo o ativo Evolution dedicado/atestado, com host HTTPS, instância e chave dedicados.

## Limite para atender clientes

Quick Tunnel é documentado para teste e desenvolvimento, sem SLA de disponibilidade. Serve para validação e demonstração; não é uma promessa honesta de operação contínua para clientes pagantes. Assim, não comprar domínio agora é razoável, mas “zero gasto e disponibilidade garantida para os dois primeiros clientes” não pode ser assegurado por essa solução.

## Evidência e rollback

- Evidência registrada anteriormente em `MVP_EXECUTION_STATE.md`: dry-run bloqueado antes da rede; nenhuma probe realizada.
- Nenhuma alteração de credencial, provedor, conta, instância ou infraestrutura foi feita por este guia.
- Para desfazer um Quick Tunnel de teste, encerrar o processo do túnel e remover do arquivo privado local somente os valores temporários inseridos. Não há DNS comprado para reverter.

Fonte oficial: [Cloudflare Quick Tunnels](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/do-more-with-tunnels/trycloudflare/) — uso de teste/desenvolvimento, hostname temporário `trycloudflare.com` e ausência de SLA.
