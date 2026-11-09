# Remediação local baseada em evidência — 2026-08-19

> Status: remediação local concluída em 2026-08-20; gate externo bloqueado
> Backlinks: [[AGENTS]] · [[PROJECT_STATUS]] · [[ZELO_REMEDIATION_HANDOFF]] · [[CONTROL_TRACEABILITY]]
> Tags: #remediation #security #governance #evidence

## Limites

Somente mudanças e testes locais. Nenhum deploy, produção, SQL remoto, conta de provedor, mensagem, cobrança ou webhook real.

## Baseline

- branch `main`, HEAD `01c80fb`;
- dois documentos novos preexistentes foram preservados;
- seis processos Node estavam ativos; nenhum foi encerrado;
- rollback por patch inverso, sem reset destrutivo.

## Fase 0 — mudanças

- núcleo transversal reescrito em `AGENTS.md`;
- skills de domínio, segurança, E2E e review reescritas por risco;
- prompts transformados em templates não executáveis;
- status reclassificado por nível de prova e claim register;
- learning audit tornou-se read-only com fixtures negativas;
- harness deixou de declarar readiness e passou a falhar em política ausente;
- ADRs e matriz de rastreabilidade criados.

## Evidência

- `npm.cmd run test:governance-negative`: exit 0; fixtures inseguras e segura se comportaram como esperado.
- `npm.cmd run harness:governance`: exit 0; sete arquivos, `AGENTS.md` com 9.117 bytes.
- Nível máximo: estático + fixtures negativas do auditor. Runtime e integrações ainda não foram testados.

## Fase 1 — runtime, identidade e tenant

- Criada separação explícita entre runtime `test`, `real` e `misconfigured`; produção não aceita flag mock.
- Removidos perfis/tenants inventados, fallback de cliente administrativo e busca do primeiro tenant.
- Aplicada autorização por objeto nos fluxos autenticados prioritários e identidade pública unívoca nos webhooks/calendar.
- Runner Playwright isolado em porta 3015, sem carregamento de `.env.local` e com credenciais externas esvaziadas.
- Webhook Evolution agora autentica segredo exclusivo da instância declarada, exige igualdade exata com o slug/tenant da URL e registra o ID do evento antes de qualquer efeito; o segredo global legado foi removido do runtime, README e preflight.

## Evidência da Fase 1

- `npx.cmd tsc --noEmit`: exit 0.
- Teste focal inicial: 8 passaram e 1 negativo falhou porque o contexto Playwright herdava o header padrão; o teste foi corrigido para remover explicitamente o header, sem afrouxar o runtime.
- Reexecução focal: 9/9 passaram.
- Suíte ampliada de segurança/runtime/calendar/tenant: 27/27 passaram.
- Nível máximo: unidade + integração-local negativa. Sem Postgres real, RLS, staging ou produção.

## Fase 2 — pagamento e RLS

- Implementados HMAC oficial, janela anti-replay, reconciliação autenticada e referência opaca de checkout.
- Criado ledger de idempotência com constraint única e política de revisão em falha/parcial.
- Removido replay financeiro da DLQ e todos os fallbacks de tenant do processador de assinatura.
- Criada migration aditiva local para intents, eventos e RLS de linhas globais; não aplicada.

## Evidência da Fase 2

- Mercado Pago/webhooks focal: 19/19 passou.
- Contrato/checkout negativo: 9/9 passou.
- Fiscal/providers/DLQ: 18/18 passou.
- `npx.cmd tsc --noEmit`: exit 0.
- Ferramentas de banco local verificadas: `supabase`, `docker` e `psql` indisponíveis. RLS/constraint permanecem evidência SQL estática, não runtime.
- Nível máximo: contrato-fixture + integração-local negativa.

## Fases 3–4 — efeitos, IA, memória e LGPD

- Entrega e jobs receberam estados tipados e ledgers; retry de alto risco exige revisão manual.
- SSRF passou a validar DNS/IP/porta/redirect/timeout/tamanho.
- O modelo apenas propõe ações; policy determinística nega PIX e limita booking por tenant, confirmação, tempo, conflito e idempotência.
- FAQ, tom e identidade derivados entram em quarentena com revisão/rollback.
- LGPD passou a ser idempotente e reportar conclusão parcial explicitamente.
- Nenhum provider real, mensagem, pagamento, Calendar ou banco externo foi acionado.

## Fases 5–6 — schema, harness, segredo browser e produto

- Nove migrations aditivas foram preparadas e não aplicadas, incluindo ledger inbound Evolution e um passe final que neutraliza policies administrativas legadas após replay por ordem lexical.
- Segredo de gateway saiu do contrato browser; integrações e admin permanecem bloqueados até existir control plane servidor.
- Dashboard e páginas filhas usam o tenant exato do perfil; fallback pelo primeiro cliente foi removido.
- Home, SEO, LP, checkout e dashboard não publicam claims, preço, receita, conexão ou métricas sem fonte/aprovação.
- O visual passou a usar servidor próprio em porta livre, falhar por erro de rota/overflow e não encerrar processo alheio.

## Consolidação de evidência — 2026-08-20

- `npx tsc --noEmit`: exit 0.
- `npm run lint`: exit 0; 115 warnings não bloqueantes, 0 errors.
- `npm run test:unit`: 190/190 passaram.
- `npm run test:e2e`: 116/116 passaram na execução final, sem retry/flaky/skipped.
- teste focal dashboard+i18n `--repeat-each=3`: 36/36 passaram.
- `npm run audit:visual`: passou; desktop 1280×900 e mobile 375×812 inspecionados.
- `npm run build`: passou.
- `npm run harness:check`: passou e declarou apenas evidência local.
- `git diff --check`: exit 0; apenas avisos de normalização LF/CRLF.

Execução intermediária: o primeiro E2E teve 1 falha porque um teste ainda exigia “receita recuperada” sem fonte e 1 flake por clique antes da hidratação. O contrato foi corrigido para exigir ausência de claim financeira e a interação passou a aguardar hidratação; a execução final ficou limpa.

Revisão adversarial final: foi encontrada vinculação insuficiente entre o `slug` da URL e o campo `instance` do envelope Evolution, além de ausência de ledger inbound. A primeira fixture E2E do novo negativo retornou 401 porque usava o nome de header errado; a asserção 404 não foi afrouxada, a fixture foi corrigida e o conjunto WhatsApp passou 19/19. Um servidor Next local deixado por essa execução foi identificado pela árvore de processos/porta 3015 e somente os PIDs pertencentes ao teste foram encerrados. A bateria completa posterior passou com os números acima.

## Riscos residuais e gate

- SQL/RLS/constraints não foram executados; privilégios do banco real são desconhecidos.
- Providers, concorrência, scheduler/plano, staging e produção não foram verificados.
- O ledger Evolution e o mapa de segredo por instância têm apenas evidência mock/SQL estática; contrato, redelivery e concorrência ainda exigem sandbox e Postgres isolado.
- Reminders aceita `GET`, mas não foi incluído em `vercel.json`; Hobby não suporta a cadência T-24h/T-2h pretendida.
- Catálogo, claims, consentimentos, retenção/base legal e validação comercial C2/C3 dependem de decisão humana.
- Rollback local: patch inverso dos arquivos afetados; migrations continuam não aplicadas.
