---
name: e2e-testing-harness
description: Use when creating, running, diagnosing, or reviewing local Playwright tests for Zelo.AI, including browser/API flows, visual checks, negative security cases, mock boundaries, and evidence reporting. Not proof of provider, staging, or production behavior.
---

# Testes E2E e evidência local

## Fontes de execução

Antes de executar, leia os scripts atuais em `package.json` e a configuração em `playwright.config.ts`; não memorize porta, servidor ou timeout na skill. Use os runners isolados do projeto para evitar colisões de `distDir`, `tsconfig` e artefatos no Windows/OneDrive.

Confirme ownership de processo e porta antes de encerrar qualquer servidor. Testes locais de remediação permanecem sem rede externa; rotas mockadas e fixtures não são integração de provedor.

## Preparação e isolamento

- Prefira o servidor dedicado definido pela configuração atual e bind em loopback.
- Use `ZELO_PLAYWRIGHT_NO_WEB_SERVER=1` apenas via runner atual, quando a suíte não precisa de servidor ou controla um separadamente.
- Dê `distDir` e diretório de screenshots únicos a execuções concorrentes.
- Resete estado compartilhado, relógio, storage e mocks por teste; não dependa da ordem da suíte.
- Aguarde hidratação e `document.fonts.ready` antes de interação visual.
- Registre versão, comando, quantidade passed/failed/flaky/skipped e limitações.

## Padrões

- Registre listeners de `dialog` antes da ação.
- Use locators semânticos ou `data-testid` estável; não use classe Tailwind como contrato.
- Espere estado observável (`toBeVisible`, response, selector); não use timeout estático.
- Intercepte `mailto:`, `tel:`, WhatsApp e qualquer navegação externa.
- Mocks devem ser explícitos por teste e falhar se a rota real for chamada.
- Um teste negativo deve observar o bloqueio e a ausência do efeito, não apenas o status HTTP.

## Matriz crítica

- Auth/tenant: anônimo, credencial inválida, A→A, A→B, papel insuficiente e objeto inexistente sem vazamento.
- Checkout/webhook: assinatura ausente/alterada/antiga, replay e divergência de valor, plano ou tenant.
- Jobs/efeitos: concorrência, repetição, falha parcial e confirmação de que nenhuma entrega indevida ocorreu.
- Memória/LGPD: input adversarial ou PII não ativa memória; falha parcial é visível e retry é seguro.
- UI: 1280×900 e 375×812, teclado, foco, loading, erro, vazio, overflow e CTA não obscurecido.

## Comandos e classificação

- `npm run test:unit`: unidade local, mesmo quando o runner é Playwright.
- `npm run test:e2e`: E2E local completo conforme a configuração atual; informe mocks e rotas interceptadas.
- `npm run harness:check`: perfil local agregado; leia o relatório imutável e suas limitações.
- `npm run harness:e2e`: perfil E2E local completo; não substitui sandbox ou staging.

Reporte o nível emitido pelo harness sem promovê-lo. Teste skipped ou flaky permanece risco. Não remova asserção, aumente timeout arbitrariamente nem introduza fallback de produto para estabilizar teste.
