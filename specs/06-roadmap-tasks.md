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

## M2 — Motor de Importação OFX & Conciliação
**Specs de referência:** `02-ofx-import-spec.md`
- [ ] Parser OFX puro em `src/domain/ofx/` suportando OFX 1.x (SGML) e 2.x (XML) + detecção automática `UTF-8` / `Windows-1252`.
- [ ] Deduplicação em 2 camadas (`FITID` + SHA-256 fingerprint com `occurrenceIndexInDay`).
- [ ] Auto-categorização via `CategorizationRule` (incluindo `markAsRecurring`), detecção de parcelas `XX/YY` e sugestão de transferências/pagamento de fatura.
- [ ] Fluxo UI de 4 etapas em `/importar-ofx` compatível com iOS Arquivos/iCloud.
- [ ] Histórico de `ImportBatch` com opção de desfazer importação.
- [ ] **DoD**: Suíte de testes com fixtures reais anonimizadas de bancos BR (Nubank, Itaú, Inter, BB) cobrindo todos os cenários Gherkin da spec `02`.

---

## M3 — Tela Inicial ("Bater o Olho") & Módulo de Dívidas
**Specs de referência:** `03-features-dashboard-debts.md`
- [ ] Motor agregador puro (`src/domain/dashboard.ts`) calculando:
  - Saldo Atual (apenas `showInDashboard === true`)
  - Dívidas Atuais / Tudo que Devo (faturas + parcelas futuras + `Debt`, **excluindo** `isRecurring`)
  - Saldo Líquido Imediato (`Saldo Atual − Dívidas Atuais`)
  - Despesas Mensais (Fixas/Recorrentes vs. Variáveis/Parcelas)
- [ ] Construir Tela Inicial (`/`) com Hero comparativo + drawer de detalhamento de dívidas + card de Despesas Mensais.
- [ ] CRUD completo de Dívidas (`/dividas`) com amortização extra e recálculo automático.
- [ ] **DoD**: Testes unitários garantindo que despesas recorrentes nunca somam nas Dívidas Atuais e que contas desabilitadas nunca somam no Saldo Atual.

---

## M4 — Metas/Objetivos com Caixinhas & Investimentos
**Specs de referência:** `04-features-investments-plans.md`
- [ ] CRUD de Metas/Objetivos (`/investimentos`) com seletor de ícone, cor, valor alvo, aporte mensal e vínculo com Conta/Caixinha.
- [ ] Card visual com barra de progresso, badge `Conta • Caixinha` e previsão *"Em X meses (Mês/Ano) você conquista"*.
- [ ] Simulador interativo com slider de aporte mensal e toggle de rendimento estimado (juros compostos).
- [ ] Ação rápida `+ Aportar` atualizando saldo da Caixinha e da Meta de forma sincronizada.
- [ ] **DoD**: Testes unitários de projeção com e sem rendimento (incluindo o caso canônico da Pedaleira: R$ 2.000 alvo, R$ 500 atual, R$ 150/mês = 10 meses).

---

## M5 — Planos Financeiros
**Specs de referência:** `04-features-investments-plans.md`
- [ ] Simulador de Quitação de Dívidas: **Avalanche vs. Bola de Neve** com economia de juros e cronograma.
- [ ] Orçamento Mensal por categoria (planejado vs. realizado com alertas 80% / 100%).
- [ ] Projeção de Fluxo de Caixa para 3, 6 e 12 meses.
- [ ] Planos de Objetivos agrupados com verificação de capacidade mensal de aporte.
- [ ] **DoD**: Testes unitários do simulador Avalanche/Bola de Neve e da projeção de fluxo de caixa.

---

## M6 — Auditoria Profunda de Código, Arquitetura & Performance
**Specs de referência:** `00-constitution.md`, `05-architecture-and-ui.md`
- [ ] Auditar aderência aos princípios da Constituição SDD e SOLID (identificar acoplamentos, god components e vazamento de regra de negócio na UI).
- [ ] Mapear e eliminar códigos duplicados (extração de hooks, services, repositories e componentes reutilizáveis).
- [ ] Revisar distribuição de camadas (`domain/`, `repositories/`, `services/`, `features/`) e aplicar Design Patterns onde agregam clareza (ex: Strategy no parser OFX e simuladores de dívida, Repository sobre Dexie para facilitar futura troca por SQLite no iOS).
- [ ] Otimizar performance (lazy loading / code-splitting de rotas e Recharts, queries indexadas no Dexie, prevenção de re-renders desnecessários e fluidez 60fps no iOS/PWA).
- [ ] **DoD**: Relatório de auditoria + refatorações com 100% dos testes passando e bundle otimizado.

---

## M7 — Empacotamento Nativo iOS (Capacitor)
**Specs de referência:** `05-architecture-and-ui.md`
- [ ] Adicionar `@capacitor/core`, `@capacitor/cli` e `@capacitor/ios` ao repositório.
- [ ] Configurar ícones, splash screen e projeto Xcode (`ios/`).
- [ ] Integrar proteção opcional por Biometria / Face ID.
- [ ] Implementar recebimento de arquivos `.ofx` via Share Sheet / Document Picker do iOS.
