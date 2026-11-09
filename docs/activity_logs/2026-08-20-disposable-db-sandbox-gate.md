# Gate de banco descartável e contratos sandbox — 2026-08-20

## Autorização e limite

Usuário aprovou banco descartável e sandboxes, sem produção. Não houve deploy, SQL remoto, leitura de arquivo de segredo, pagamento, mensagem, reserva, webhook real ou alteração de conta externa.

## Causas-raiz encontradas e correções

1. Replay vazio falhou em `20260807_growth_engine_schema.sql` por ausência de `clients`: adicionada baseline inicial aditiva.
2. Papel de navegador conservava `INSERT` em `clients.gateway_api_key`: adicionada migration final de privilégios por allowlist.
3. `schema.sql` omitia três tabelas financeiras presentes nas migrations: snapshot reconciliado e reexecutado separadamente.
4. O harness não distinguia contrato-fixture de sandbox nem provava banco: adicionadas etapas explícitas `--database` e `--providers`.
5. Auditoria npm apontou advisories corrigíveis na árvore do Next: Next/eslint-config-next 16.3.1 e transitivas seguras aplicadas; auditoria final zerada.

## Evidência executada

- `npm run harness:database`: passou; 15 migrations, RLS A/B/global, grants, constraints, lock e concorrência em PostgreSQL 18.4 local/loopback.
- `npm run harness:providers`: passou; 48 contratos-fixture com credenciais externas forçadamente desabilitadas.
- `npm run harness:check`: a primeira execução bloqueou duas claims documentais absolutas; após qualificação, a reexecução passou 14/14 etapas.
- `npm run build`: passou no Next 16.3.1 e gerou 62 páginas no build local. O Next reconheceu `.env.local`, mas o arquivo não foi aberto/impresso e nenhum efeito externo foi observado.
- `npm audit --json`: 0 vulnerabilidades conhecidas no snapshot após atualização.

Falhas negativas intermediárias foram preservadas no handoff. Não houve skipped/flaky nas seleções finais.

## Pendências e risco residual

- Supabase Auth/API não foi executado; os papéis PostgreSQL simulam a camada de banco, não tokens/claims reais.
- Sandbox real não foi chamado porque nenhuma credencial/ativo explicitamente sandbox foi disponibilizado no processo.
- Fluxo LGPD completo de falha parcial/retry, todos os ledgers sob concorrência, scheduler, staging, produção e efeitos externos continuam não comprovados.
- Próximo passo: receber credenciais e IDs de ativos sandbox por mecanismo seguro, sem colá-los no chat; validar um provedor por vez e manter produção bloqueada.
