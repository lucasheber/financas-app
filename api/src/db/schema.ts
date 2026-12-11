import {
  bigint,
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

// ==================== AUTH & SECURITY ====================

export const users = pgTable('users', {
  id: text('id').primaryKey(),
  googleSub: text('google_sub').notNull().unique(),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  avatarUrl: text('avatar_url'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const sessions = pgTable(
  'sessions',
  {
    id: text('id').primaryKey(),
    tokenHash: text('token_hash').notNull().unique(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    expiresAt: text('expires_at').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (table) => [index('sessions_user_id_idx').on(table.userId)]
);

export const allowedEmails = pgTable('allowed_emails', {
  email: text('email').primaryKey(),
  isActive: boolean('is_active').notNull().default(true),
  notes: text('notes'),
  createdAt: text('created_at').notNull(),
});

// ==================== FINANCIAL DOMAIN ====================

export const accounts = pgTable(
  'accounts',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    institution: text('institution').notNull(),
    type: text('type').notNull(), // 'checking' | 'savings' | 'cash' | 'investment'
    initialBalanceCents: bigint('initial_balance_cents', { mode: 'number' }).notNull().default(0),
    showInDashboard: boolean('show_in_dashboard').notNull().default(true),
    currency: text('currency').notNull().default('BRL'),
    bankCode: text('bank_code'),
    accountNumber: text('account_number'),
    color: text('color').notNull(),
    isArchived: boolean('is_archived').notNull().default(false),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [index('accounts_user_id_idx').on(table.userId)]
);

export const piggyBanks = pgTable(
  'piggy_banks',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    accountId: text('account_id').notNull(),
    name: text('name').notNull(),
    balanceCents: bigint('balance_cents', { mode: 'number' }).notNull().default(0),
    yieldLabel: text('yield_label'),
    expectedAnnualReturnBps: integer('expected_annual_return_bps'),
    showInDashboard: boolean('show_in_dashboard').notNull().default(true),
    icon: text('icon').notNull(),
    color: text('color').notNull(),
    isArchived: boolean('is_archived').notNull().default(false),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    index('piggy_banks_user_id_idx').on(table.userId),
    index('piggy_banks_account_id_idx').on(table.userId, table.accountId),
  ]
);

export const creditCards = pgTable(
  'credit_cards',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    institution: text('institution').notNull(),
    limitCents: bigint('limit_cents', { mode: 'number' }).notNull().default(0),
    closingDay: integer('closing_day').notNull(),
    dueDay: integer('due_day').notNull(),
    paymentAccountId: text('payment_account_id'),
    lastFourDigits: text('last_four_digits'),
    color: text('color').notNull(),
    isArchived: boolean('is_archived').notNull().default(false),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [index('credit_cards_user_id_idx').on(table.userId)]
);

export const invoices = pgTable(
  'invoices',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    creditCardId: text('credit_card_id').notNull(),
    referenceMonth: text('reference_month').notNull(), // YYYY-MM
    closingDate: text('closing_date').notNull(), // YYYY-MM-DD
    dueDate: text('due_date').notNull(), // YYYY-MM-DD
    status: text('status').notNull(), // 'open' | 'closed' | 'paid' | 'partial'
    totalCents: bigint('total_cents', { mode: 'number' }).notNull().default(0),
    paidCents: bigint('paid_cents', { mode: 'number' }).notNull().default(0),
  },
  (table) => [
    index('invoices_user_id_idx').on(table.userId),
    uniqueIndex('invoices_user_card_month_uidx').on(
      table.userId,
      table.creditCardId,
      table.referenceMonth
    ),
  ]
);

export const transactions = pgTable(
  'transactions',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    accountId: text('account_id'),
    creditCardId: text('credit_card_id'),
    invoiceId: text('invoice_id'),
    piggyBankId: text('piggy_bank_id'),
    type: text('type').notNull(),
    amountCents: bigint('amount_cents', { mode: 'number' }).notNull(),
    date: text('date').notNull(), // YYYY-MM-DD
    description: text('description').notNull(),
    categoryId: text('category_id'),
    status: text('status').notNull().default('cleared'),
    isRecurring: boolean('is_recurring').notNull().default(false),
    recurringExpenseId: text('recurring_expense_id'),
    installmentGroupId: text('installment_group_id'),
    installmentNumber: integer('installment_number'),
    totalInstallments: integer('total_installments'),
    transferPeerId: text('transfer_peer_id'),
    fitId: text('fit_id'),
    importHash: text('import_hash'),
    importBatchId: text('import_batch_id'),
    notes: text('notes'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    index('transactions_user_id_idx').on(table.userId),
    index('transactions_user_date_idx').on(table.userId, table.date),
    index('transactions_user_invoice_idx').on(table.userId, table.invoiceId),
    index('transactions_user_batch_idx').on(table.userId, table.importBatchId),
  ]
);

export const recurringExpenses = pgTable(
  'recurring_expenses',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    categoryId: text('category_id'),
    expectedAmountCents: bigint('expected_amount_cents', { mode: 'number' }).notNull(),
    dueDay: integer('due_day').notNull(),
    accountId: text('account_id'),
    creditCardId: text('credit_card_id'),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [index('recurring_expenses_user_id_idx').on(table.userId)]
);

export const debts = pgTable(
  'debts',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    creditor: text('creditor').notNull(),
    type: text('type').notNull(),
    originalAmountCents: bigint('original_amount_cents', { mode: 'number' }).notNull(),
    remainingBalanceCents: bigint('remaining_balance_cents', { mode: 'number' }).notNull(),
    interestRateMonthlyBps: integer('interest_rate_monthly_bps').notNull().default(0),
    monthlyInstallmentCents: bigint('monthly_installment_cents', { mode: 'number' }).notNull(),
    totalInstallments: integer('total_installments').notNull(),
    paidInstallments: integer('paid_installments').notNull().default(0),
    dueDay: integer('due_day').notNull(),
    status: text('status').notNull().default('active'),
    notes: text('notes'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [index('debts_user_id_idx').on(table.userId)]
);

export const goals = pgTable(
  'goals',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    icon: text('icon').notNull(),
    color: text('color').notNull(),
    category: text('category').notNull(),
    targetAmountCents: bigint('target_amount_cents', { mode: 'number' }).notNull(),
    currentAmountCents: bigint('current_amount_cents', { mode: 'number' }).notNull().default(0),
    monthlyContributionCents: bigint('monthly_contribution_cents', { mode: 'number' })
      .notNull()
      .default(0),
    expectedAnnualReturnBps: integer('expected_annual_return_bps'),
    targetDate: text('target_date'),
    accountId: text('account_id'),
    piggyBankId: text('piggy_bank_id'),
    status: text('status').notNull().default('active'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [index('goals_user_id_idx').on(table.userId)]
);

export const financialPlans = pgTable(
  'financial_plans',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    type: text('type').notNull(),
    strategy: text('strategy'),
    monthlyBudgetLimitCents: bigint('monthly_budget_limit_cents', { mode: 'number' }),
    categoryBudgets: jsonb('category_budgets').$type<
      Array<{ categoryId: string; limitCents: number }>
    >(),
    linkedGoalIds: jsonb('linked_goal_ids').$type<string[]>(),
    extraMonthlyPaymentCents: bigint('extra_monthly_payment_cents', { mode: 'number' }),
    status: text('status').notNull().default('active'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [index('financial_plans_user_id_idx').on(table.userId)]
);

export const categories = pgTable(
  'categories',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    kind: text('kind').notNull(),
    icon: text('icon').notNull(),
    color: text('color').notNull(),
    parentId: text('parent_id'),
  },
  (table) => [index('categories_user_id_idx').on(table.userId)]
);

export const categorizationRules = pgTable(
  'categorization_rules',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    pattern: text('pattern').notNull(),
    matchType: text('match_type').notNull(),
    categoryId: text('category_id').notNull(),
    markAsRecurring: boolean('mark_as_recurring'),
    priority: integer('priority').notNull().default(0),
    isActive: boolean('is_active').notNull().default(true),
  },
  (table) => [index('categorization_rules_user_id_idx').on(table.userId)]
);

export const importBatches = pgTable(
  'import_batches',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    fileName: text('file_name').notNull(),
    targetType: text('target_type').notNull(),
    targetId: text('target_id').notNull(),
    importedAt: text('imported_at').notNull(),
    totalParsed: integer('total_parsed').notNull(),
    importedCount: integer('imported_count').notNull(),
    duplicateCount: integer('duplicate_count').notNull(),
    errorCount: integer('error_count').notNull(),
  },
  (table) => [index('import_batches_user_id_idx').on(table.userId)]
);
