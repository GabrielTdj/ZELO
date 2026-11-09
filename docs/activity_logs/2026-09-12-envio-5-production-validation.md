# Envio 5 — Auth/API em produção

Autorização: proprietário pediu fechar a validação real e autorizou o uso das credenciais existentes. Continuação no checkout canônico, sem nova worktree.

Resultado final: 34/34 checks passaram em produção. O token naturalmente expirado foi rejeitado pelo Auth (403) e API (401), novo login recuperou acesso, e cleanup verificou a remoção dos três usuários e duas empresas temporários sem erros. Finalização: 2026-09-12 09:50:48.155 UTC. Evidência e sequência exata em ../handoffs/envio-5-production-2026-09-11/README.md e JSON dessa pasta.

Mudanças nesta execução: runner/entrada local e seus relatórios; PROJECT_STATUS.md e roteiro atualizados com o aceite final. Sem alterações no código de produto, schema, deployment ou conta real do proprietário.

Validações do helper: --self-test passou com 4 destinos/métodos fora de escopo bloqueados. POST local confirmou Origin e Content-Type esperados. Vercel inspect confirmou o mesmo deployment Ready; hashes de cinco arquivos centrais correspondem ao release.

Correções do helper: envio explícito do formulário no mesmo origin, rastreio de ownership antes do INSERT do cliente, rótulo sanitizado da asserção em falhas e recusa de nova execução com fixtures pendentes. Não foi enfraquecido Auth/RLS ou alterado o prazo do token.

Recuperação: preservar fixture-manifest.json; limpar somente IDs e marcadores do run. Não há mudança de produto para reverter. cleanup.complete=true; nenhuma limpeza pendente deste run. Conferência posterior encontrou zero listeners nas portas 51136/61109.

Verificação final dos registros: mesmo runId no resultado e manifesto, 34 checks todos aprovados, três checks finais presentes, término posterior ao prazo real do token e cleanup completo. A tentativa de iniciar uma segunda execução durante a espera foi bloqueada com PREVIOUS_RUN_PENDING, preservando o JSON. O próximo passo indicado é o Envio 6; ele não foi implementado nesta entrega.
