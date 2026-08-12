# Log de Atividade — Redesenho de UX da Tela Sem Empresa & Eliminação de Jargões

- **Data:** 2026-08-08
- **Tags:** #ux #redesign #onboarding #terminology #multi-tenant
- **Backlinks:** [[PROJECT_STATUS.md]], [[AGENTS.md]]

---

## 🎯 Resumo da Ação
Reformulada a experiência visual da tela de contas sem empresa cadastrada/vinculada no Zelo.AI.

### Alterações Realizadas:
1. **Redesenho da Tela Vazia (`src/app/dashboard/layout.tsx`)**:
   - Adicionado cabeçalho fixo com logo Zelo.AI e botão rápido de **Sair**.
   - Criado um Hub de Boas-Vindas com destaque visual executivo (em vez de ícone de aviso/erro `AlertTriangle`).
   - Adicionada lista dos 3 pilares de valor do Zelo.AI (Qualificação 24/7, Agendamento e Dashboard).
   - Adicionados botões de ação dinâmica por papel: `Iniciar Configuração da Empresa` (`/dashboard/onboarding`) para usuários finais e `Ir para o Portal Admin` (`/admin`) para administradores.
   - Adicionado atalho de segurança para deslogar ou alternar de conta.
2. **Substituição da Terminologia ("Inquilino" ➡️ "Empresa / Cliente")**:
   - Atualizados componentes e páginas: `dashboard-nav.tsx`, `dashboard/page.tsx`, `settings/page.tsx` e `admin/page.tsx`.
