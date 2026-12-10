export type AccountType = 'checking' | 'savings' | 'cash' | 'investment';

export interface Account {
  id: string;
  name: string;
  institution: string;
  type: AccountType;
  initialBalanceCents: number;
  showInDashboard: boolean;
  currency: 'BRL';
  bankCode?: string;
  accountNumber?: string;
  color: string;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PiggyBank {
  id: string;
  accountId: string;
  name: string;
  balanceCents: number;
  yieldLabel?: string;
  expectedAnnualReturnBps?: number;
  showInDashboard: boolean;
  icon: string;
  color: string;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreditCard {
  id: string;
  name: string;
  institution: string;
  limitCents: number;
  closingDay: number;
  dueDay: number;
  paymentAccountId?: string;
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
  referenceMonth: string; // YYYY-MM
  closingDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  status: InvoiceStatus;
  totalCents: number;
  paidCents: number;
}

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
  accountId?: string;
  creditCardId?: string;
  invoiceId?: string;
  piggyBankId?: string;
  type: TransactionType;
  amountCents: number;
  date: string; // YYYY-MM-DD
  description: string;
  categoryId?: string;
  status: TransactionStatus;
  isRecurring: boolean;
  recurringExpenseId?: string;
  installmentGroupId?: string;
  installmentNumber?: number;
  totalInstallments?: number;
  transferPeerId?: string;
  fitId?: string;
  importHash?: string;
  importBatchId?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface RecurringExpense {
  id: string;
  name: string;
  categoryId?: string;
  expectedAmountCents: number;
  dueDay: number;
  accountId?: string;
  creditCardId?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type DebtType =
  | 'loan'
  | 'financing'
  | 'credit_card_revolving'
  | 'personal'
  | 'other';

export type DebtStatus = 'active' | 'paid_off' | 'renegotiated';

export interface Debt {
  id: string;
  name: string;
  creditor: string;
  type: DebtType;
  originalAmountCents: number;
  remainingBalanceCents: number;
  interestRateMonthlyBps: number;
  monthlyInstallmentCents: number;
  totalInstallments: number;
  paidInstallments: number;
  dueDay: number;
  status: DebtStatus;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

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
  name: string;
  icon: string;
  color: string;
  category: GoalCategory;
  targetAmountCents: number;
  currentAmountCents: number;
  monthlyContributionCents: number;
  expectedAnnualReturnBps?: number;
  targetDate?: string;
  accountId?: string;
  piggyBankId?: string;
  status: 'active' | 'completed' | 'paused';
  createdAt: string;
  updatedAt: string;
}

export type FinancialPlanType = 'project_goal' | 'debt_payoff' | 'monthly_budget';
export type DebtPayoffStrategy = 'avalanche' | 'snowball';

export interface FinancialPlan {
  id: string;
  name: string;
  type: FinancialPlanType;
  strategy?: DebtPayoffStrategy;
  monthlyBudgetLimitCents?: number;
  categoryBudgets?: Array<{
    categoryId: string;
    limitCents: number;
  }>;
  linkedGoalIds?: string[];
  extraMonthlyPaymentCents?: number;
  status: 'active' | 'completed' | 'archived';
  createdAt: string;
  updatedAt: string;
}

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
  pattern: string;
  matchType: 'contains' | 'regex';
  categoryId: string;
  markAsRecurring?: boolean;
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
