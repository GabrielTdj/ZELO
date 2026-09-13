# Checklist do usuário — próximo passo para go-live

Use esta página e avance somente quando o checkpoint anterior estiver concluído. Não envie segredos por chat.

## 1. Acesse as contas

- Código: https://github.com/GabrielTdj/ZELO
- Vercel: https://vercel.com/dashboard
- Supabase: https://supabase.com/dashboard
- Mercado Pago Developers: https://www.mercadopago.com.br/developers/panel
- Meta Developers: https://developers.facebook.com/apps/
- Google Cloud: https://console.cloud.google.com/

Você precisa de acesso administrativo ao Vercel e ao Supabase. Para cada provider, use conta/ativo de teste dedicado.

## 2. Faça estas três decisões

Anote, sem segredo:

1. domínio de staging e domínio de produção;
2. providers que realmente entram no primeiro lançamento;
3. preço/catálogo, responsável por rollback e janela de teste.

Se preço, provider, domínio ou rollback ainda não estiverem decididos, pare aqui.

## 3. Configure o Supabase de staging

No https://supabase.com/dashboard:

1. Crie um projeto separado para staging, sem dados reais.
2. Em Project Settings → API, copie somente para o gerenciador de segredos:
   - Project URL;
   - anon/public key;
   - service_role key, somente para o backend.
3. Em Authentication → URL Configuration:
   - Site URL: https://SEU-STAGING;
   - Redirect URL: https://SEU-STAGING/auth/callback.
4. Confirme backup/recuperação antes de qualquer migration remota.
5. Em Database → Migrations, anote somente os identificadores/nomes aplicados (não copie senha, URL de conexão ou chave) e compare com `supabase/migration-history-manifest.json`.

Decisão de 2026-09-08: o único projeto visível, `Zelo`, tem ledger de migrations vazio, 13 tabelas em `public`, 10 usuários estimados no Auth e um perfil administrativo. As tabelas operacionais amostradas estão vazias e Storage não possui bucket, mas o plano Free não oferece backup agendado. Preserve esse projeto e não o use como staging descartável; crie um projeto separado, vazio e dedicado para staging somente após aprovar a criação do recurso.

Referências: https://supabase.com/docs/guides/auth/redirect-urls e https://supabase.com/docs/guides/deployment/database-migrations.

## 4. Configure o Vercel

No https://vercel.com/dashboard:

1. Abra o projeto zelo.
2. Em Settings → Environment Variables, crie variáveis separadas para Preview/Staging e Production.
3. Comece pelas variáveis centrais:
   - NEXT_PUBLIC_SUPABASE_URL;
   - NEXT_PUBLIC_SUPABASE_ANON_KEY;
   - SUPABASE_SERVICE_ROLE_KEY;
   - NEXT_PUBLIC_APP_URL;
   - CRON_SECRET.
4. Use os nomes adicionais de .env.example somente para os providers escolhidos.
5. Nunca coloque service role, tokens, chaves privadas ou CRON_SECRET em NEXT_PUBLIC_*.
6. Em Settings → Domains, adicione o domínio quando estiver definido.
7. Não ative pagamentos reais, mensagens reais ou crons ainda.

Referência: https://vercel.com/docs/environment-variables.

## 5. Prepare um único provider sandbox

Na pasta local do projeto, abra o PowerShell:

~~~powershell
Set-Location 'C:\Users\bielm\OneDrive\Desktop\Zelo'
if (-not (Test-Path '.env.sandbox.local')) {
  Copy-Item '.env.sandbox.example' '.env.sandbox.local'
}
~~~

Preencha .env.sandbox.local apenas com credencial/ativo de teste do provider escolhido:

| Provider | Ativo de teste necessário |
|---|---|
| Mercado Pago | token do painel de credenciais de teste + ID numérico do seller de teste |
| Meta | WABA, telefone e token de desenvolvedor |
| Evolution | instância isolada, sem conversas reais |
| Google Calendar | calendário vazio + token read-only |
| Asaas | conta sandbox + chave com prefixo $aact_hmlg_ |
| Gemini | não executar; não há sandbox isolado neste projeto |

Depois rode primeiro:

~~~powershell
npm run preflight:sandbox -- --provider=NOME
~~~

Somente se aparecer configuração aceita, rode:

~~~powershell
npm run preflight:sandbox -- --provider=NOME --execute-readonly
~~~

O resultado esperado é PASS. Esse probe é somente leitura: não envia, cobra, reserva, registra telefone nem chama modelo.

## 6. Pare e me informe apenas o status

Responda neste formato, sem colar valores:

~~~text
Vercel: acessado / não
Supabase staging: criado / não
Histórico de migrations anotado: sim / não
Backup/recuperação confirmado: sim / não
Domínio staging: definido / não
Provider escolhido: nome
Dry-run sandbox: passou / falhou
Probe read-only: passou / falhou
~~~

Com PASS, eu consigo revisar a evidência, executar os checks locais correspondentes e preparar o próximo gate. Não execute supabase db push, deploy de produção ou qualquer teste de escrita antes dessa revisão.

## 7. O que fica para depois

Somente após staging e aprovação separada:

- aplicar migrations em staging;
- validar Auth, RLS e tenant A/B;
- testar webhook, pagamento, mensagem e reserva com ativos de teste;
- definir cron, timezone UTC, SLO e alertas;
- promover o SHA testado para produção;
- ativar crons e efeitos externos por último.

O checklist técnico completo está em docs/governance/GO_LIVE_RUNBOOK.md.
