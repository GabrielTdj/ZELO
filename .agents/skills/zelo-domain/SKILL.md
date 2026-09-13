---
name: zelo-domain
description: Use when changing or deciding Zelo.AI product semantics, tenant-scoped data, entitlements, billing, channels, jobs, AI memory, LGPD lifecycle, schema, or evidence/status. Not for generic framework work with no Zelo domain decision.
---

# Zelo.AI — domínio e contratos

## Papel da skill

Use esta skill para descobrir e preservar contratos de domínio. Não replique aqui listas de colunas, preços, payloads ou provedores que podem divergir: confirme-os nas fontes atuais antes de decidir ou editar.

Quando a mudança tocar controles sensíveis, use também `security-sanitization`; para prova em navegador/API local, `e2e-testing-harness`; para revisão independente, `code-review-harness`.

## Fontes de verdade

1. Pedido atual, limites e autorização do usuário.
2. Contrato executável: código, schema/migrations, testes e comportamento observado.
3. ADR vigente para decisões e `PROJECT_STATUS.md` para estado e nível de prova.
4. Documentação instalada do framework e documentação oficial atual do provedor.

Se essas fontes divergirem, exponha a divergência; não escolha silenciosamente. Use o rótulo granular emitido pelo teste/harness e só atualize a escala de maturidade do status por decisão manual apoiada em evidência.

## Contratos centrais

### Tenant e identidade

- A identidade autenticada se vincula a tenant e papel pelo contrato vigente; consulte schema e código antes de usar nomes de tabela, coluna ou enum.
- Recursos pertencentes a cliente devem carregar `client_id`; o servidor deriva o tenant da identidade ou de slug público único.
- `clientId`, slug, telefone, canal, instância e metadata recebidos são dados não confiáveis.
- Cliente administrativo Supabase só executa após autorização da aplicação; secret/service role ignora RLS.

### Planos e pricing

- Use o catálogo e o módulo de gates vigentes como fonte server-side; não replique plano, preço ou add-on em rotas e componentes.
- Valor, moeda, país, desconto, margem e disponibilidade de plano são decisões comerciais versionadas, não constantes da skill.
- Provedor e scheduler são escolhas revisáveis conforme ADR; configuração local não autoriza contratação ou ativação.

### Pagamentos

- Checkout autenticado deriva tenant do usuário; planos/add-ons vêm de catálogo server-side.
- Webhook segue o contrato oficial atual de autenticidade, timestamp/replay e idempotência.
- Antes de promover assinatura, reconcilie o pagamento com o provedor e valide status, valor, moeda, payer e metadata esperados.
- Chave de evento/idempotência persistente deve tornar replay sem efeito adicional.
- `external_reference` não é fonte de verdade de tenant, telefone ou tier.

### Canais, calendário e efeitos

- A engine pode ser compartilhada, mas credenciais, instância, sessão, calendário e dados permanecem por tenant.
- Mensagem, reserva, cobrança, entrega e convite são efeitos externos: exigem autorização, idempotência, resultado tipado e teste sem rede real.
- Jobs usam timezone do cliente e toleram atraso, concorrência e repetição.
- Cadência, hosting e SLO são decisões operacionais; leia o status/ADR em vez de inferir que estão ativos.

### IA e memória

- Inputs de lead, operador, web e modelo são não confiáveis; schema de output não prova verdade nem autorização.
- Resultado do modelo não executa pagamento, mensagem, reserva ou alteração de acesso sem policy determinística.
- Q&A, regras de tom e qualquer aprendizado entram em quarentena por tenant, com origem, versão, PII/adversarial scan, revisão e rollback.
- Memória ativa não é alterada automaticamente por resposta humana ou de modelo.

### LGPD

- Opt-out de comunicação é tratado antes de geração ou envio; cancelamento/reagendamento não implica opt-out.
- Anonimização e exclusão são idempotentes, seguem inventário/retensão e retornam etapas concluídas e falhas.
- Não declare conformidade jurídica apenas porque uma rota existe. Política de retenção e base legal exigem decisão humana/profissional.

## Banco e migrations

- Reconcilie `schema.sql`, `supabase/migrations/`, tipos e ledger antes de assumir a fonte canônica.
- Não edite migration possivelmente aplicada. Crie migration aditiva e reversível, sem executar remotamente.
- RLS deve negar owner comum em linhas globais; `client_id IS NULL` não equivale a admin.
- Teste com dois tenants e papéis reais em banco local isolado quando disponível. Mock de query builder não prova RLS.

## Workflow de mudança

1. Ler status, ADR e fontes executáveis diretamente relacionadas ao contrato.
2. Registrar fato, inferência, lacuna e nível de prova atual.
3. Consultar documentação atual quando a decisão depender de versão ou provedor.
4. Definir autorização, tenant, idempotência, falhas e rollback antes do happy path.
5. Implementar a menor mudança coerente.
6. Rodar testes e negativos proporcionais ao risco.
7. Atualizar status e activity log somente com o nível alcançado.
8. Parar antes de staging, produção ou efeito externo.

## Atualização de estado e claims

- Não copie snapshot de data, contagem de testes ou veredito para a skill; atualize `PROJECT_STATUS.md`.
- Diferencie produto concebido, comportamento local, mock/fixture, integração, staging e produção conforme a escala vigente.
- Mantenha `LOCAL-NO-GO`, estágio comercial e lacunas enquanto seus gates não tiverem evidência e autorização.
- Claims de custo, performance, conformidade, receita, ranking ou PMF exigem fonte, período, amostra e método.
