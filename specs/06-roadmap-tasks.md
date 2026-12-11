# 06 — Roadmap e Backlog Executável (SDD)

Cada marco (Milestone) abaixo deve ser desenvolvido seguindo a ordem de dependências, sempre com testes unitários passando (`npm run test:run`) e build verde (`npm run build`).

---

## M0 — Fundação SDD & Scaffold (Concluído)
- [x] Criar documentação completa em `specs/` (`00` a `06`).
- [x] Inicializar projeto Vite + React 19 + TypeScript (strict) + Tailwind CSS v4 + shadcn/ui config.
- [x] Configurar Dexie.js (`FinancasDB`), utilitários monetários em centavos (`money.ts`) e motor de projeção de metas (`goals.ts`) com testes unitários em Vitest.
- [x] Implementar `AppShell` mobile-first (Bottom Tab Bar com safe-areas iOS + Sidebar desktop), manifesto PWA e rotas dos 7 módulos.
- [x] Inicializar Git com Conventional Commits e `README.md`.

---

## M1 — Contas, Caixinhas, Cartões, Lançamentos e Configurações (Concluído)
**Specs de referência:** `01-domain-model.md`, `03-features-dashboard-debts.md`
- [x] CRUD de Contas (`Account`) com flag `showInDashboard`.
- [x] CRUD de Caixinhas (`PiggyBank`) vinculadas a uma conta (ex: Nubank → múltiplas caixinhas).
- [x] CRUD de Cartões de Crédito (`CreditCard`) com cálculo automático de faturas (`Invoice`) por dia de fechamento/vencimento.
- [x] Lançamento manual de transações (`income`, `expense`, `transfer`, `invoice_payment`) com suporte a parcelamento (`splitInstallmentsCents`) e flag `isRecurring`.
- [x] CRUD de Despesas Fixas/Recorrentes (`RecurringExpense`).
- [x] Tela `/configuracoes` com toggles de `showInDashboard` por conta/caixinha + Export/Import de Backup JSON validado por Zod.
- [x] **DoD**: Testes unitários para cálculo de saldo de conta, ciclo de fatura e backup/restore JSON.

---

## M2 — Motor de Importação OFX & Conciliação (Concluído)
**Specs de referência:** `02-ofx-import-spec.md`
- [x] Parser OFX puro em `src/domain/ofx/` suportando OFX 1.x (SGML) e 2.x (XML) + detecção automática `UTF-8` / `Windows-1252`.
- [x] Deduplicação em 2 camadas (`FITID` + fingerprint determinístico com `occurrenceIndexInDay`).
- [x] Auto-categorização via `CategorizationRule` (incluindo `markAsRecurring`), detecção de parcelas `XX/YY` e sugestão de transferências/pagamento de fatura.
- [x] Fluxo UI de 4 etapas em `/importar-ofx` compatível com iOS Arquivos/iCloud.
- [x] Histórico de `ImportBatch` com opção de desfazer importação.
- [x] **DoD**: Suíte de testes cobrindo os cenários Gherkin da spec `02`.

---

## M3 — Tela Inicial ("Bater o Olho") & Módulo de Dívidas (Concluído)
**Specs de referência:** `03-features-dashboard-debts.md`
- [x] Motor agregador puro (`src/domain/balances.ts`) calculando:
  - Saldo Atual (apenas `showInDashboard === true`)
  - Dívidas Atuais / Tudo que Devo (faturas + parcelas futuras + `Debt`, **excluindo** `isRecurring`)
  - Saldo Líquido Imediato (`Saldo Atual − Dívidas Atuais`)
  - Despesas Mensais (Fixas/Recorrentes vs. Variáveis/Parcelas)
- [x] Construir Tela Inicial (`/`) com Hero comparativo + detalhamento clicável de dívidas + card de Despesas Mensais.
- [x] CRUD completo de Dívidas (`/dividas`) com amortização/pagamento de parcela e quitação de faturas.
- [x] **DoD**: Testes unitários garantindo que despesas recorrentes nunca somam nas Dívidas Atuais e que contas desabilitadas nunca somam no Saldo Atual.

---

## M4 — Metas/Objetivos com Caixinhas & Investimentos (Concluído)
**Specs de referência:** `04-features-investments-plans.md`
- [x] CRUD de Metas/Objetivos (`/investimentos`) com seletor de ícone, cor, valor alvo, aporte mensal e vínculo com Conta/Caixinha.
- [x] Card visual com barra de progresso, badge `Conta • Caixinha` e previsão *"Em X meses (Mês/Ano) você conquista"*.
- [x] Simulador interativo com slider de aporte mensal e suporte a rendimento estimado (juros compostos).
- [x] Ação rápida `+ Aportar` atualizando saldo da Caixinha e da Meta de forma sincronizada.
- [x] **DoD**: Testes unitários de projeção com e sem rendimento (incluindo o caso canônico da Pedaleira: R$ 2.000 alvo, R$ 500 atual, R$ 150/mês = 10 meses).

---

## M5 — Planos Financeiros (Concluído)
**Specs de referência:** `04-features-investments-plans.md`
- [x] Simulador de Quitação de Dívidas: **Avalanche vs. Bola de Neve** com economia de juros e ordem de quitação.
- [x] Projeção de Fluxo de Caixa para 3, 6 e 12 meses.
- [x] Planos de Objetivos agrupados com verificação de esforço mensal de aporte.
- [x] **DoD**: Testes unitários do simulador Avalanche/Bola de Neve e da projeção de fluxo de caixa.

---

## M6 — Auditoria Profunda de Código, Arquitetura & Performance (Concluído)
**Specs de referência:** `00-constitution.md`, `05-architecture-and-ui.md`, `07-code-audit-report.md`
- [x] Auditar aderência aos princípios da Constituição SDD e SOLID (identificar acoplamentos e vazamento de regra de negócio na UI).
- [x] Mapear e eliminar códigos duplicados (`id.ts`, `invoiceHelper.ts`, `useFinanceData.ts`, remoção de `ModulePlaceholder.tsx`).
- [x] Revisar distribuição de camadas (`domain/`, `services/`, `hooks/`, `features/`) e aplicar Design Patterns (Strategy, Service Facade).
- [x] Otimizar performance (`React.lazy` + `Suspense` nas rotas secundárias + `manualChunks`, reduzindo chunk principal em 48,8%).
- [x] **DoD**: Relatório de auditoria (`specs/07-code-audit-report.md`) + refatorações com 100% dos testes passando e bundle otimizado sem warnings.

---

## M7 — Empacotamento Nativo iOS (Capacitor) (Pronto para Xcode)
**Specs de referência:** `05-architecture-and-ui.md`
- [x] Criar `capacitor.config.json` apontando para `dist/` com configurações iOS mobile-first e documentar build Xcode no `README.md`.
- [ ] (No Mac com Xcode) Executar `npm i @capacitor/core @capacitor/cli @capacitor/ios && npx cap add ios && npx cap open ios`.
- [ ] (Opcional pós-build nativo) Integrar Biometria / Face ID e Share Sheet iOS para `.ofx`.

---

## M8 — Cloud Web, API Separada, PostgreSQL e Auth Google Allowlist (Concluído)
**Specs de referência:** `08-cloud-api-auth.md`
- [x] Criar API REST separada em `api/` (Hono + Drizzle ORM + Neon PostgreSQL + Zod) pronta para Cloudflare Workers.
- [x] Implementar autenticação Google OAuth 2.0 + PKCE + Allowlist estrita de Gmails + sessões com hash SHA-256 em cookie `HttpOnly`.
- [x] Isolar 100% dos dados financeiros por `user_id` e cobrir todos os serviços financeiros + importação OFX + backup/restore JSON.
- [x] Migrar frontend (`src/`) de Dexie direto para `apiClient` + `@tanstack/react-query` + tela de Login Google e proxy same-origin `functions/api/[[path]].ts` para Cloudflare Pages.
- [x] **DoD**: Testes unitários de segurança (allowlist, sessão, isolamento) e build/typecheck verdes no frontend e na API.
