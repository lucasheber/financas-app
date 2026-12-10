# 01 — Modelo de Domínio e Contratos de Dados

Este documento define as entidades, relacionamentos, invariantes e contratos TypeScript/Zod do **Finanças App**.

---

## Diagrama Entidade-Relacionamento (ER)

```mermaid
erDiagram
    ACCOUNT ||--o{ PIGGY_BANK : "possui caixinhas"
    ACCOUNT ||--o{ TRANSACTION : "registra"
    ACCOUNT ||--o{ CREDIT_CARD : "paga fatura"
    CREDIT_CARD ||--o{ INVOICE : "gera faturas"
    INVOICE ||--o{ TRANSACTION : "agrupa compras"
    CATEGORY ||--o{ TRANSACTION : "classifica"
    CATEGORY ||--o{ RECURRING_EXPENSE : "classifica"
    CATEGORY ||--o{ CATEGORIZATION_RULE : "define alvo"
    IMPORT_BATCH ||--o{ TRANSACTION : "importa"
    PIGGY_BANK ||--o{ GOAL : "guarda saldo de"
    ACCOUNT ||--o{ GOAL : "vinculada a"
    FINANCIAL_PLAN ||--o{ GOAL : "agrupa opcionalmente"
```

---

## Entidades Principais

### 1. `Account` (Conta Bancária / Carteira / Corretora)
Representa contas reais do usuário (ex: Nubank, Itaú, Inter, Carteira, Corretora XP).

```ts
export type AccountType = 'checking' | 'savings' | 'cash' | 'investment';

export interface Account {
  id: string;
  name: string;                  // Ex: "Nubank", "Itaú Conta Corrente"
  institution: string;           // Ex: "Nu Pagamentos S.A."
  type: AccountType;
  initialBalanceCents: number;   // Saldo inicial em centavos
  showInDashboard: boolean;      // Configurável: entra no "Saldo Atual" da Tela Inicial?
  currency: 'BRL';
  bankCode?: string;             // Código COMPE/ISPB (para auto-match no OFX)
  accountNumber?: string;        // Número da conta (para auto-match no OFX)
  color: string;
  isArchived: boolean;
  createdAt: string;             // ISO 8601
  updatedAt: string;
}
```

**Invariantes:**
- O saldo atual da conta é calculado como: `initialBalanceCents + soma(transações cleared da conta)`.
- Por padrão, `showInDashboard` é `true` para `checking` e `cash`, e `false` para `investment` (sempre editável pelo usuário em Configurações).

---

### 2. `PiggyBank` (Caixinha / Cofrinho / Reserva)
Permite ter múltiplas caixinhas dentro da mesma conta (ex: **Nubank → Caixinha Pedaleira**, **Nubank → Reserva de Emergência**, **Nubank → Viagem**).

```ts
export interface PiggyBank {
  id: string;
  accountId: string;             // Conta pai (ex: Nubank)
  name: string;                  // Ex: "Caixinha Pedaleira"
  balanceCents: number;          // Saldo atual guardado na caixinha
  yieldLabel?: string;           // Ex: "100% CDI", "RDB Resgate Imediato"
  expectedAnnualReturnBps?: number; // Ex: 1050 (10,50% a.a.)
  showInDashboard: boolean;      // Padrão: false (não mistura dinheiro carimbado com saldo livre)
  icon: string;
  color: string;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}
```

---

### 3. `CreditCard` (Cartão de Crédito) & `Invoice` (Fatura)

```ts
export interface CreditCard {
  id: string;
  name: string;                  // Ex: "Nubank Ultravioleta"
  institution: string;
  limitCents: number;
  closingDay: number;            // 1..31
  dueDay: number;                // 1..31
  paymentAccountId?: string;     // Conta padrão que paga esta fatura
  lastFourDigits?: string;
  color: string;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export type InvoiceStatus = 'open' | 'closed' | 'paid' | 'partial';

export interface Invoice {
  id: string;
  creditCardId: string;
  referenceMonth: string;        // "YYYY-MM" (mês de vencimento)
  closingDate: string;           // "YYYY-MM-DD"
  dueDate: string;               // "YYYY-MM-DD"
  status: InvoiceStatus;
  totalCents: number;            // Soma das transações da fatura
  paidCents: number;             // Valor já pago desta fatura
}
```

---

### 4. `Transaction` (Lançamento Financeiro)

```ts
export type TransactionType =
  | 'income'
  | 'expense'
  | 'transfer'
  | 'invoice_payment'
  | 'investment_contribution'
  | 'investment_redemption';

export type TransactionStatus = 'cleared' | 'pending';

export interface Transaction {
  id: string;
  accountId?: string;            // Preenchido para movimentações em conta
  creditCardId?: string;         // Preenchido para compras no cartão
  invoiceId?: string;            // Fatura vinculada (quando cartão)
  piggyBankId?: string;          // Opcional: aporte/resgate de caixinha
  type: TransactionType;
  amountCents: number;           // Sempre inteiro positivo; sinal semântico dado por `type`
  date: string;                  // "YYYY-MM-DD"
  description: string;
  categoryId?: string;
  status: TransactionStatus;
  isRecurring: boolean;          // TRUE = despesa fixa/recorrente (NÃO entra em Dívidas Atuais)
  recurringExpenseId?: string;   // Vínculo opcional com RecurringExpense
  // Parcelamento
  installmentGroupId?: string;
  installmentNumber?: number;    // Ex: 2
  totalInstallments?: number;    // Ex: 12
  // Transferência sem dupla contagem
  transferPeerId?: string;
  // Rastreabilidade e Idempotência OFX
  fitId?: string;
  importHash?: string;
  importBatchId?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}
```

---

### 5. `RecurringExpense` (Despesa Fixa / Recorrente)
Usada para contas recorrentes mensais (aluguel, internet, energia, streaming, academia).

```ts
export interface RecurringExpense {
  id: string;
  name: string;                  // Ex: "Aluguel", "Internet Fibra", "Spotify"
  categoryId?: string;
  expectedAmountCents: number;
  dueDay: number;                // 1..31
  accountId?: string;
  creditCardId?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}
```

> **Invariante Crítica:** Itens de `RecurringExpense` e transações marcadas com `isRecurring: true` **entram** em *Despesas Mensais* e na *Projeção de Fluxo de Caixa*, mas **NUNCA** entram no cálculo de *Dívidas Atuais / Despesas Gerais (Tudo que Devo)*.

---

### 6. `Debt` (Dívida / Empréstimo / Financiamento)
Representa obrigações de dívida fora da fatura rotineira do cartão (ou negociações/parcelamentos de fatura).

```ts
export type DebtType =
  | 'loan'
  | 'financing'
  | 'credit_card_revolving'
  | 'personal'
  | 'other';

export type DebtStatus = 'active' | 'paid_off' | 'renegotiated';

export interface Debt {
  id: string;
  name: string;                  // Ex: "Financiamento Moto", "Empréstimo Pessoal"
  creditor: string;              // Ex: "Banco Inter"
  type: DebtType;
  originalAmountCents: number;
  remainingBalanceCents: number; // Valor que entra diretamente no "Total de Dívidas"
  interestRateMonthlyBps: number;// Ex: 199 = 1,99% ao mês
  monthlyInstallmentCents: number;
  totalInstallments: number;
  paidInstallments: number;
  dueDay: number;
  status: DebtStatus;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}
```

---

### 7. `Goal` (Meta / Objetivo / Meta de Investimento)
Unifica objetivos de compra (ex: *Pedaleira R$ 2.000*) e metas de investimento (ex: *Reserva de Emergência*, *Aposentadoria*), vinculando-se diretamente a uma **Conta** e/ou **Caixinha**.

```ts
export type GoalCategory =
  | 'purchase'
  | 'emergency_fund'
  | 'travel'
  | 'investment'
  | 'retirement'
  | 'passive_income'
  | 'custom';

export interface Goal {
  id: string;
  name: string;                  // Ex: "Pedaleira Guitarra"
  icon: string;                  // Nome do ícone Lucide (ex: "music", "shield", "plane")
  color: string;                 // Token/hex da cor do card
  category: GoalCategory;
  targetAmountCents: number;     // Ex: 200000 (R$ 2.000,00)
  currentAmountCents: number;    // Ex: 50000 (R$ 500,00) — ou sincronizado da PiggyBank vinculada
  monthlyContributionCents: number; // Ex: 15000 (R$ 150,00/mês)
  expectedAnnualReturnBps?: number; // Opcional (ex: 1000 = 10% a.a. para simulação com juros)
  targetDate?: string;           // Opcional: "YYYY-MM-DD"
  accountId?: string;            // Ex: conta Nubank
  piggyBankId?: string;          // Ex: "Caixinha Pedaleira"
  status: 'active' | 'completed' | 'paused';
  createdAt: string;
  updatedAt: string;
}
```

---

### 8. `FinancialPlan` (Planos Financeiros)

```ts
export type FinancialPlanType = 'project_goal' | 'debt_payoff' | 'monthly_budget';
export type DebtPayoffStrategy = 'avalanche' | 'snowball';

export interface FinancialPlan {
  id: string;
  name: string;
  type: FinancialPlanType;
  strategy?: DebtPayoffStrategy; // Para planos de quitação de dívidas
  monthlyBudgetLimitCents?: number;
  categoryBudgets?: Array<{
    categoryId: string;
    limitCents: number;
  }>;
  linkedGoalIds?: string[];
  extraMonthlyPaymentCents?: number; // Aporte extra mensal para acelerar quitação
  status: 'active' | 'completed' | 'archived';
  createdAt: string;
  updatedAt: string;
}
```

---

### 9. `Category`, `CategorizationRule` & `ImportBatch`

```ts
export interface Category {
  id: string;
  name: string;
  kind: 'income' | 'expense';
  icon: string;
  color: string;
  parentId?: string;
}

export interface CategorizationRule {
  id: string;
  pattern: string;               // Substring ou regex case-insensitive
  matchType: 'contains' | 'regex';
  categoryId: string;
  markAsRecurring?: boolean;     // Auto-marca despesas fixas conhecidas (ex: "NETFLIX", "VIVO FIBRA")
  priority: number;
  isActive: boolean;
}

export interface ImportBatch {
  id: string;
  fileName: string;
  targetType: 'account' | 'credit_card';
  targetId: string;
  importedAt: string;
  totalParsed: number;
  importedCount: number;
  duplicateCount: number;
  errorCount: number;
}
```

---

## Fórmulas Canônicas de Agregação

| Métrica | Fórmula Exata |
| --- | --- |
| **Saldo Atual (Dashboard)** | `∑ Account.balanceCents (onde showInDashboard === true && !isArchived) + ∑ PiggyBank.balanceCents (onde showInDashboard === true && !isArchived)` |
| **Dívidas Atuais ("Tudo que Devo")** | `∑ (Invoice.totalCents - Invoice.paidCents) [faturas não pagas, excluindo transações isRecurring] + ∑ Parcelas futuras de cartão [excluindo isRecurring] + ∑ Debt.remainingBalanceCents [status === 'active']` |
| **Saldo Líquido Imediato** | `Saldo Atual (Dashboard) - Dívidas Atuais` |
| **Despesas Mensais (Mês Atual)** | `∑ Transaction.amountCents [type === 'expense', mês atual] + ∑ RecurringExpense pendentes no mês` |
| **Meses para Conquistar Meta (sem rendimento)** | `remaining <= 0 ? 0 : Math.ceil((targetAmountCents - currentAmountCents) / monthlyContributionCents)` |
