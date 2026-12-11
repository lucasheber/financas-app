# Memória & Regras do Projeto — Finanças App

Este arquivo mantém o contexto permanente, preferências do usuário e regras arquiteturais do **Finanças App** para futuras sessões.

---

## 1. Visão & Preferências do Usuário
- **Plataforma**: Web-first / Mobile-first (PWA instalável no iPhone) e preparado para app nativo **iOS via Capacitor** (`capacitor.config.json`).
- **Persistência**: **Local-first** no navegador/WebView via **Dexie.js (IndexedDB)** + Export/Restore JSON versionado (validado com Zod). Zero backend obrigatório.
- **Visual & Tema**: **Paleta de cores vivas** (Esmeralda/Teal para Saldo, Coral/Rosa forte para Dívidas, Violeta/Índigo elétrico para Metas/Navegação, Âmbar para Despesas Mensais) com alternância **Claro / Escuro / Sistema** (`src/lib/theme.tsx`).
- **Tela Inicial ("Bater o Olho")**:
  - Comparativo imediato **Saldo Atual × Dívidas Atuais ("Tudo que Devo")** + saldo líquido (`Saldo − Dívidas`).
  - **Saldo Atual** soma apenas as contas/caixinhas marcadas com `showInDashboard = true` em `/configuracoes`.
  - **Dívidas Atuais** soma faturas/parcelas de cartão + empréstimos/financiamentos, **NUNCA** incluindo despesas fixas/recorrentes (`isRecurring = true` / `RecurringExpense`).
  - **Despesas Mensais** exibe o mês atual separando Fixas/Recorrentes vs. Variáveis/Parcelas.
- **Caixinhas & Metas**:
  - Suporte a múltiplas **Caixinhas (`PiggyBank`)** vinculadas a uma mesma conta (ex: várias caixinhas no Nubank).
  - Cards de Metas com ícone, cor, barra de progresso, badge `Conta • Caixinha`, cálculo exato em meses (*ex: Pedaleira R$ 2.000, atual R$ 500, R$ 150/mês → 10 meses*), simulador com slider e aporte sincronizado com a Caixinha.
- **Git & Fluxo Dev (Issue → Branch → PR → CI/CD)**:
  - Sempre usar **Conventional Commits** (`feat`, `fix`, `docs`, `refactor`, `test`, `chore`, `ci`) e manter `README.md` e `specs/` atualizados.
  - Fluxo padrão por tarefa: criar/selecionar Issue no GitHub (`gh issue list` / `gh issue create`) → criar branch vinculada (`gh issue develop <N> --checkout --name feat/<N>-slug` ou `fix/<N>-slug`) → abrir PR com `Closes #<N>` (`gh pr create`) → aguardar CI verde → merge na `main` (dispara CD automático na Cloudflare).

---

## 2. Regras Inegociáveis (Spec-Driven Development)
- **Specs são a fonte da verdade**: atualizar [`specs/`](./specs/README.md) antes de alterar regras de negócio ou contratos de dados.
- **Dinheiro sempre em centavos inteiros** (`amountCents: number`, zero float) e taxas em basis points (`bps`).
- **Domínio puro**: `src/domain/` não pode importar React, DOM ou Dexie.
- **Camadas**:
  - `src/domain/`: regras puras, parsers, validadores e testes Vitest.
  - `src/services/`: operações atômicas no Dexie (`financeService`, `ofxImportService`, `debtService`, `goalService`, `invoiceHelper`).
  - `src/hooks/`: hooks reativos de leitura (`useFinanceOverview` em `src/hooks/useFinanceData.ts`).
  - `src/features/`: telas e componentes enxutos com `React.lazy` nas rotas secundárias.
- **Qualidade**: rodar `npm run typecheck && npm run test:run && npm run build` antes de finalizar qualquer entrega.

---

## 3. Estado Atual do Projeto
- **Concluídos**: M0 (Fundação SDD & UI), M1 (Contas, Caixinhas, Cartões, Lançamentos, Fixas e Backup JSON), M2 (Motor OFX 1.x/2.x + Deduplicação + Preview + Desfazer), M3 (Tela Inicial + Dívidas), M4 (Metas & Caixinhas + Simulador), M5 (Planos: Avalanche × Bola de Neve, Fluxo de Caixa 3/6/12m e Plano de Metas), M6 (Auditoria Profunda — ver `specs/07-code-audit-report.md`), M7 (Configuração Capacitor iOS pronta para Xcode), M8 (Cloud Web + API REST separada em `api/` com Hono/Drizzle/Neon Postgres + Auth Google OAuth 2.0 com Allowlist estrita de Gmails + Proxy Cloudflare Pages `functions/api/[[path]].ts`).
- **Testes**: 9 suítes / 32 testes unitários, smoke e segurança da API passando em Vitest.
