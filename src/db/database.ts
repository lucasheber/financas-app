import Dexie, { type Table } from 'dexie';
import type {
  Account,
  CategorizationRule,
  Category,
  CreditCard,
  Debt,
  FinancialPlan,
  Goal,
  ImportBatch,
  Invoice,
  PiggyBank,
  RecurringExpense,
  Transaction,
} from '@/domain/types';

export class FinancasDB extends Dexie {
  accounts!: Table<Account, string>;
  piggyBanks!: Table<PiggyBank, string>;
  creditCards!: Table<CreditCard, string>;
  invoices!: Table<Invoice, string>;
  transactions!: Table<Transaction, string>;
  recurringExpenses!: Table<RecurringExpense, string>;
  debts!: Table<Debt, string>;
  goals!: Table<Goal, string>;
  financialPlans!: Table<FinancialPlan, string>;
  categories!: Table<Category, string>;
  categorizationRules!: Table<CategorizationRule, string>;
  importBatches!: Table<ImportBatch, string>;

  constructor() {
    super('financas_local_db');

    this.version(1).stores({
      accounts: 'id, type, showInDashboard, isArchived',
      piggyBanks: 'id, accountId, showInDashboard, isArchived',
      creditCards: 'id, paymentAccountId, isArchived',
      invoices: 'id, [creditCardId+referenceMonth], creditCardId, status, dueDate',
      transactions:
        'id, accountId, creditCardId, invoiceId, date, type, categoryId, isRecurring, [accountId+fitId], [creditCardId+fitId], importHash, importBatchId, installmentGroupId',
      recurringExpenses: 'id, isActive, dueDay, categoryId',
      debts: 'id, status, dueDay',
      goals: 'id, status, accountId, piggyBankId, category',
      financialPlans: 'id, type, status',
      categories: 'id, kind, parentId',
      categorizationRules: 'id, priority, isActive',
      importBatches: 'id, targetId, importedAt',
    });
  }
}

export const db = new FinancasDB();
