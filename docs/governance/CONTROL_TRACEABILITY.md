# Matriz regra → controle → evidência

> Atualizada em 2026-08-20. “Estático” e mocks não provam banco, provedor, staging ou produção.

| Invariante | Controle/teste | Evidência atual | Lacuna |
|---|---|---|---|
| Preservar mudanças/limites | baseline Git + revisão de diff | estático: baseline registrado | Sem proteção automatizada contra comando destrutivo. |
| Runtime fail-closed | `runtime-boundary` e falha sem env | unidade + integração-local | Sem execução de preview/staging real. |
| Mock somente opt-in de teste | negativos de produção/placeholders e servidor Playwright isolado | unidade + integração-local | Bundle de staging não executado. |
| Sessão e autorização por objeto | anônimo, papel, A→B, inexistente e admin em rotas críticas | segurança-local | RLS Postgres A/B não executada. |
| Secret/service role após gate | DAL/rotas negam antes do admin; policies SQL aditivas | segurança-local + SQL estático | Banco isolado indisponível. |
| Webhook autêntico/idempotente | Mercado Pago HMAC/lookup; Meta HMAC/page; Google key por tenant; Evolution secret/instance/event ID por tenant; ledgers | contrato-fixture + integração-local negativa | Provider sandbox e concorrência Postgres pendentes. |
| Resultado simulado não é entrega | resultado tipado e estado só avança em `delivered` | unidade + integração-local | Confirmação de provedor real não executada. |
| Retry/DLQ sem duplicação | ledgers persistentes; alto risco `manual_review`; SRE read-only | unidade + integração-local | Scheduler/concorrência real pendentes. |
| SSRF completo | DNS/IP/porta/redirect por salto/timeout/tamanho e pinning | unidade de segurança local | Proxy/DNS de staging não validado. |
| Output de IA não autoriza efeito | schema e policy determinística de PIX/booking | unidade adversarial + integração-local | Provedor/LLM sandbox pendente. |
| Memória em quarentena | PII/adversarial, revisão, ativação e rollback por tenant | unidade + integração-local | Base legal/retenção e RLS real pendentes. |
| LGPD idempotente/parcial | ledger e resposta 207 para falha parcial | unidade + integração-local | Migration/RLS e revisão jurídica pendentes. |
| Schema reproduzível | migrations aditivas e `schema.sql` corrigido | SQL estático | Banco vazio não pôde ser criado. |
| Harness por comportamento | fixtures negativas, testes unitários/E2E e nível declarado | estático + unidade + E2E-local | Alguns checks agregadores continuam estáticos por natureza. |
| UI representativa | home, checkout, pacing e analytics desktop/mobile | E2E-local + inspeção visual local | Navegadores/dispositivos e staging não cobertos. |
| Claims auditáveis | registro dedicado, home/login/SEO/LP bloqueados por evidência | estático + E2E-local | Dicionário legado retido como rascunho; revisão editorial ampla pendente. |
