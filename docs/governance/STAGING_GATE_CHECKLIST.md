# Checklist de gate externo — execução local parcial autorizada

> Preparado em 2026-08-20 e atualizado em 2026-09-08 após a auditoria do pipeline de migrations. Continua sem autorizar staging, deploy, produção, SQL remoto, mensagens, pagamentos ou mudanças em contas de provedores.

## Aprovações prévias

- [x] banco local descartável aprovado e executado sem dados de produção;
- [ ] orçamento, plano Vercel e scheduler aprovados;
- [x] replay legado dos SQL aprovado e executado somente no banco local descartável;
- [ ] cadeia com versões únicas e ledger Supabase aprovada pelo proprietário após reconciliar histórico e backup;
- [ ] contas sandbox e credenciais de menor privilégio aprovadas;
- [ ] vault/control plane servidor aprovado para credenciais e administração de tenants; nenhum segredo volta ao browser;
- [ ] catálogo comercial, claims, política de retenção e revisão jurídica aprovados;
- [ ] rollback, responsável e janela de teste definidos.

## Banco e isolamento

- [x] aplicar 15 SQL legados, por ordem lexical, em banco vazio descartável;
- [ ] aplicar a cadeia aprovada em Supabase local vazio e reexecutar sem DDL duplicado pelo ledger;
- [x] provar lock/concorrência e constraints reais nos ledgers de pagamento e ações do agente;
- [x] executar matriz anônimo, A→A, A→B, objeto inexistente, browser-admin restrito e `service_role` em PostgreSQL nativo;
- [x] provar RLS de linhas globais e tabelas novas no PostgreSQL descartável;
- [ ] provar LGPD idempotente, falha parcial e retry.

## Provedores sandbox

- [x] gate local fail-closed: `.env.sandbox.local` separado, provider explícito, atestação, GET-only, host allowlisted, sem redirect e resposta redigida;
- [x] negativos locais para processo de produção, chave/host/identidade divergentes, placeholder, redirect, schema inválido e provider sem sandbox;
- [ ] Mercado Pago: assinatura, timestamp, lookup, valor/moeda, replay e reconciliação;
- [ ] Meta/Instagram: assinatura, identidade de página única, slug divergente e redelivery;
- [ ] Google Lead Forms: chave por tenant e deduplicação por `lead_id`;
- [ ] Evolution/WhatsApp: segredo exclusivo por instância, envelope `instance` igual ao tenant configurado, ID obrigatório, redelivery/concorrência e estado de entrega;
- [ ] Google Calendar: disponibilidade, conflito, confirmação, duplicação e rollback;
- [ ] IA: contrato de modelo aprovado, schema, limites, PII e falhas de provedor.

## Scheduler e operação

- [ ] confirmar plano e limites do Vercel Cron;
- [ ] confirmar que a agenda usa HTTP `GET` compatível com cada handler;
- [ ] validar cadência, timezone, atraso, concorrência e backoff;
- [ ] manter DLQ de alto risco sem replay automático;
- [ ] validar alertas redigidos e runbook manual.

## Evidência e saída

- [x] registrar comandos, falhas intermediárias, resultados e nível `integração-local`/`segurança-local`/`contrato-fixture`;
- [ ] não promover simulação a entregue/pago/reservado;
- [x] executar smoke visual em 1280×900 e 375×812 localmente (`E2E-local`); staging permanece pendente;
- [x] bloquear execução sandbox em processo marcado como produção e manter deploy/produção fora do harness;
- [ ] bloquear go-live se houver P0/P1 crítico, migration não reproduzível ou rollback não testado;
- [ ] solicitar aprovação separada antes de deploy ou qualquer acesso a produção.
