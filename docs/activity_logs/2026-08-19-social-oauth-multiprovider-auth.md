# Registro de Atividade: Autenticação Social Multi-Provedor (OAuth) com Google, Microsoft e Apple

**Data:** 2026-08-19  
**Responsável:** Antigravity AI  
**Tags:** #auth #oauth #google #microsoft #apple #supabase #security #i18n #lgpd

---

## 🎯 Contexto e Objetivo

Implementação de autenticação social multi-provedor (OAuth) na página de Login e Cadastro do Zelo.AI (`src/app/login/page.tsx`), reduzindo a fricção no onboarding de clínicas e empresas com suporte aos provedores:
- **Google OAuth** (botão principal em destaque no topo)
- **Microsoft Office 365 / Azure** (opção secundária em dropdown expansível)
- **Apple ID** (opção secundária em dropdown expansível)

Integrado com a rota de troca de tokens do Supabase (`src/app/auth/callback/route.ts`), sincronização automática de perfis em `user_profiles` com auditoria LGPD e internacionalização completa nos 6 idiomas suportados (`pt-BR`, `en-US`, `es-ES`, `es-MX`, `es-CO`, `es-AR`).

---

## 🛠️ Modificações Realizadas

1. **Rota de Callback Supabase (`src/app/auth/callback/route.ts`)**:
   - Criação do route handler GET para troca do `code` de autorização pela sessão do Supabase via `supabase.auth.exchangeCodeForSession()`.
   - Consulta e auto-provisionamento do usuário na tabela `user_profiles` com `role: 'user'`, registro de data/versão de termos (`accepted_terms_at`, `accepted_terms_version: 'v1.0'`) e IP de conexão (`accepted_ip`).
   - Redirecionamento seguro para `/dashboard` (ou `/dashboard?clientId=...`), com proteção contra *open redirect* e tratamento de erros sem interrupção de serviço.

2. **Interface de Login & Cadastro (`src/app/login/page.tsx`)**:
   - Destaque ao botão "Continuar com o Google" no topo do formulário.
   - Componente dropdown/accordion "Outras opções de acesso ▾" com "Continuar com a Microsoft" e "Continuar com a Apple".
   - Ícones vetoriais inline oficiais (Google 4 cores, Microsoft 4 quadrados e silhueta Apple), em conformidade com as diretrizes de design system.
   - Aviso legal de conformidade e links diretos para os [Termos de Uso](/termos) e [Política de Privacidade](/privacidade) (LGPD).
   - Divisor sutil "ou continue com e-mail", preservando o formulário tradicional de login e cadastro.

3. **Internacionalização (i18n) (`src/lib/i18n.ts`)**:
   - Adição da seção `auth` na interface `TranslationDictionary`.
   - Paridade rigorosa de 100% das chaves nos 6 idiomas (`pt-BR`, `en-US`, `es-ES`, `es-MX`, `es-CO`, `es-AR`).

4. **Simulação e Mocks para Testes (`src/lib/supabase.ts`)**:
   - Implementação de `signInWithOAuth`, `exchangeCodeForSession` e `getUser` no `mockSupabase.auth`.
   - Persistência e criação automática de perfis em mock storage para execuções locais e testes automatizados.

5. **Suíte de Testes E2E (`tests/e2e/specs/auth.spec.ts`)**:
   - Adição dos testes `Test 1.9` (renderização e expansão do menu social) e `Test 1.10` (fluxo de autenticação OAuth e criação de sessão).
   - Execução de 10/10 testes Playwright aprovados com sucesso.

---

## 🧪 Validações & Qualidade

- `npm run harness:quick` (Segurança, Tipos TypeScript `tsc --noEmit`, ESLint, Paridade i18n 6 Locales) — **100% Aprovado**.
- `npx playwright test tests/e2e/specs/auth.spec.ts` (10/10 testes E2E) — **100% Aprovado**.

---

## 🔗 Links Relacionados
- [[PROJECT_STATUS]]
- `src/app/login/page.tsx`
- `src/app/auth/callback/route.ts`
- `src/lib/supabase.ts`
- `src/lib/i18n.ts`
- `tests/e2e/specs/auth.spec.ts`
