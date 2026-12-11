# Especificações — Spec-Driven Development (SDD)

Este diretório é a **fonte da verdade** do projeto **Finanças App**.

## Regra de Ouro do SDD

> **Nenhuma feature, alteração de regra de negócio ou mudança de contrato de dados deve ser implementada sem antes atualizar a especificação correspondente neste diretório.**

### Fluxo de Trabalho
1. **Especificar**: ler e, se necessário, evoluir a spec relevante em `specs/`.
2. **Validar Contratos**: atualizar tipos/schemas em `src/domain/` espelhando `01-domain-model.md`.
3. **Testar**: escrever testes unitários (Vitest) cobrindo os critérios de aceitação da spec.
4. **Implementar**: codificar a UI e persistência respeitando `00-constitution.md` e `05-architecture-and-ui.md`.
5. **Commitar**: seguir [Conventional Commits](https://www.conventionalcommits.org/) referenciando o escopo (ex: `feat(ofx): parse SGML 1.x credit card statements`).

---

## Índice de Especificações

| Documento | Escopo |
| --- | --- |
| [00-constitution.md](./00-constitution.md) | Princípios inegociáveis, precisão monetária, privacidade local-first, iOS/Capacitor e regras de qualidade |
| [01-domain-model.md](./01-domain-model.md) | Diagrama ER, entidades (`Account`, `PiggyBank`, `CreditCard`, `Invoice`, `Transaction`, `RecurringExpense`, `Debt`, `Goal`, `FinancialPlan`), invariantes e contratos TypeScript/Zod |
| [02-ofx-import-spec.md](./02-ofx-import-spec.md) | Parser OFX 1.x (SGML) e 2.x (XML), encoding BR, deduplicação em 2 camadas, conciliação e critérios Gherkin |
| [03-features-dashboard-debts.md](./03-features-dashboard-debts.md) | Tela Inicial (*Saldo Atual × Dívidas Atuais* + *Despesas Mensais*), Configurações de contas no dashboard, Contas/Caixinhas, Cartões e Dívidas |
| [04-features-investments-plans.md](./04-features-investments-plans.md) | Metas/Objetivos com Caixinhas e previsão em meses, Metas de Investimento e Planos Financeiros (Objetivos, Quitação Avalanche/Bola de Neve, Orçamento e Fluxo de Caixa) |
| [05-architecture-and-ui.md](./05-architecture-and-ui.md) | Arquitetura frontend local-first (Dexie.js), backup JSON, Design System mobile-first e trilha Web/PWA → iOS (Capacitor) |
| [06-roadmap-tasks.md](./06-roadmap-tasks.md) | Backlog executável por marcos (M0 a M8) com Definition of Done (DoD) |
| [07-code-audit-report.md](./07-code-audit-report.md) | Relatório de auditoria profunda de arquitetura, SOLID e performance |
| [08-cloud-api-auth.md](./08-cloud-api-auth.md) | Arquitetura Cloud Web, API REST separada (Hono/Workers), PostgreSQL (Neon) e Auth Google OAuth 2.0 + Allowlist |
