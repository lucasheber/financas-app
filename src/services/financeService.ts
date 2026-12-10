import { db } from '@/db/database';
import { addMonthsToIsoDate, resolveInvoicePeriod } from '@/domain/balances';
import { parseBackupJson, type BackupPayload } from '@/domain/backup';
import { splitInstallmentsCents } from '@/domain/money';
import type {
  Account,
  AccountType,
  Category,
  CreditCard,
  Invoice,
  PiggyBank,
  RecurringExpense,
  Transaction,
  TransactionType,
} from '@/domain/types';

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function nowIso(): string {
  return new Date().toISOString();
}

const DEFAULT_CATEGORIES: Category[] = [
  { id: 'cat-food', name: 'Alimentação', kind: 'expense', icon: 'utensils', color: '#f97316' },
  { id: 'cat-housing', name: 'Moradia', kind: 'expense', icon: 'home', color: '#6366f1' },
  { id: 'cat-transport', name: 'Transporte', kind: 'expense', icon: 'car', color: '#0ea5e9' },
  { id: 'cat-health', name: 'Saúde', kind: 'expense', icon: 'heart', color: '#ec4899' },
  { id: 'cat-leisure', name: 'Lazer', kind: 'expense', icon: 'gamepad-2', color: '#8b5cf6' },
  { id: 'cat-subscriptions', name: 'Assinaturas', kind: 'expense', icon: 'repeat', color: '#f59e0b' },
  { id: 'cat-shopping', name: 'Compras', kind: 'expense', icon: 'shopping-bag', color: '#f43f5e' },
  { id: 'cat-salary', name: 'Salário', kind: 'income', icon: 'briefcase', color: '#10b981' },
  { id: 'cat-extra', name: 'Renda Extra', kind: 'income', icon: 'sparkles', color: '#14b8a6' },
];

export async function ensureDefaultCategories(): Promise<void> {
  const count = await db.categories.count();
  if (count === 0) {
    await db.categories.bulkPut(DEFAULT_CATEGORIES);
  }
}

/* ===========================
 * CONTAS (ACCOUNTS)
 * =========================== */
export async function createAccount(input: {
  name: string;
  institution: string;
  type: AccountType;
  initialBalanceCents: number;
  showInDashboard?: boolean;
  color?: string;
}): Promise<Account> {
  const now = nowIso();
  const account: Account = {
    id: createId(),
    name: input.name.trim(),
    institution: input.institution.trim() || input.name.trim(),
    type: input.type,
    initialBalanceCents: input.initialBalanceCents,
    showInDashboard: input.showInDashboard ?? (input.type === 'checking' || input.type === 'cash'),
    currency: 'BRL',
    color: input.color ?? '#8b5cf6',
    isArchived: false,
    createdAt: now,
    updatedAt: now,
  };
  await db.accounts.add(account);
  return account;
}

export async function toggleAccountDashboard(id: string, showInDashboard: boolean): Promise<void> {
  await db.accounts.update(id, { showInDashboard, updatedAt: nowIso() });
}

export async function deleteAccount(id: string): Promise<void> {
  await db.transaction('rw', [db.accounts, db.piggyBanks], async () => {
    await db.piggyBanks.where('accountId').equals(id).delete();
    await db.accounts.delete(id);
  });
}

/* ===========================
 * CAIXINHAS (PIGGY BANKS)
 * =========================== */
export async function createPiggyBank(input: {
  accountId: string;
  name: string;
  balanceCents: number;
  yieldLabel?: string;
  expectedAnnualReturnBps?: number;
  showInDashboard?: boolean;
  icon?: string;
  color?: string;
}): Promise<PiggyBank> {
  const now = nowIso();
  const piggyBank: PiggyBank = {
    id: createId(),
    accountId: input.accountId,
    name: input.name.trim(),
    balanceCents: input.balanceCents,
    yieldLabel: input.yieldLabel?.trim() || undefined,
    expectedAnnualReturnBps: input.expectedAnnualReturnBps,
    showInDashboard: input.showInDashboard ?? false,
    icon: input.icon ?? 'piggy-bank',
    color: input.color ?? '#8b5cf6',
    isArchived: false,
    createdAt: now,
    updatedAt: now,
  };
  await db.piggyBanks.add(piggyBank);
  return piggyBank;
}

export async function togglePiggyBankDashboard(
  id: string,
  showInDashboard: boolean
): Promise<void> {
  await db.piggyBanks.update(id, { showInDashboard, updatedAt: nowIso() });
}

export async function deletePiggyBank(id: string): Promise<void> {
  await db.piggyBanks.delete(id);
}

/* ===========================
 * CARTÕES & FATURAS
 * =========================== */
export async function createCreditCard(input: {
  name: string;
  institution: string;
  limitCents: number;
  closingDay: number;
  dueDay: number;
  paymentAccountId?: string;
  lastFourDigits?: string;
  color?: string;
}): Promise<CreditCard> {
  const now = nowIso();
  const card: CreditCard = {
    id: createId(),
    name: input.name.trim(),
    institution: input.institution.trim() || input.name.trim(),
    limitCents: input.limitCents,
    closingDay: input.closingDay,
    dueDay: input.dueDay,
    paymentAccountId: input.paymentAccountId || undefined,
    lastFourDigits: input.lastFourDigits?.trim() || undefined,
    color: input.color ?? '#ec4899',
    isArchived: false,
    createdAt: now,
    updatedAt: now,
  };
  await db.creditCards.add(card);
  return card;
}

export async function deleteCreditCard(id: string): Promise<void> {
  await db.transaction('rw', [db.creditCards, db.invoices, db.transactions], async () => {
    await db.transactions.where('creditCardId').equals(id).delete();
    await db.invoices.where('creditCardId').equals(id).delete();
    await db.creditCards.delete(id);
  });
}

async function getOrCreateInvoice(
  card: CreditCard,
  purchaseDate: string
): Promise<Invoice> {
  const period = resolveInvoicePeriod(purchaseDate, card.closingDay, card.dueDay);
  const existing = await db.invoices
    .where('[creditCardId+referenceMonth]')
    .equals([card.id, period.referenceMonth])
    .first();

  if (existing) {
    return existing;
  }

  const invoice: Invoice = {
    id: createId(),
    creditCardId: card.id,
    referenceMonth: period.referenceMonth,
    closingDate: period.closingDate,
    dueDate: period.dueDate,
    status: 'open',
    totalCents: 0,
    paidCents: 0,
  };
  await db.invoices.add(invoice);
  return invoice;
}

/* ===========================
 * TRANSAÇÕES MANUAIS & PARCELAS
 * =========================== */
export async function createManualTransaction(input: {
  type: TransactionType;
  amountCents: number;
  date: string; // YYYY-MM-DD
  description: string;
  accountId?: string;
  creditCardId?: string;
  categoryId?: string;
  isRecurring?: boolean;
  installments?: number;
}): Promise<void> {
  const now = nowIso();
  const installments = Math.max(1, input.installments ?? 1);

  await db.transaction('rw', [db.transactions, db.invoices, db.creditCards], async () => {
    // Compra no cartão de crédito (à vista ou parcelada)
    if (input.creditCardId && input.type === 'expense') {
      const card = await db.creditCards.get(input.creditCardId);
      if (!card) throw new Error('Cartão de crédito não encontrado.');

      const parts = splitInstallmentsCents(input.amountCents, installments);
      const groupId = installments > 1 ? createId() : undefined;

      for (let idx = 0; idx < parts.length; idx++) {
        const installmentDate = addMonthsToIsoDate(input.date, idx);
        const invoice = await getOrCreateInvoice(card, installmentDate);
        const partAmount = parts[idx];

        const tx: Transaction = {
          id: createId(),
          creditCardId: card.id,
          invoiceId: invoice.id,
          type: 'expense',
          amountCents: partAmount,
          date: installmentDate,
          description:
            installments > 1
              ? `${input.description.trim()} (${idx + 1}/${installments})`
              : input.description.trim(),
          categoryId: input.categoryId || undefined,
          status: 'cleared',
          isRecurring: Boolean(input.isRecurring),
          installmentGroupId: groupId,
          installmentNumber: installments > 1 ? idx + 1 : undefined,
          totalInstallments: installments > 1 ? installments : undefined,
          createdAt: now,
          updatedAt: now,
        };

        await db.transactions.add(tx);
        await db.invoices.update(invoice.id, {
          totalCents: invoice.totalCents + partAmount,
        });
      }
      return;
    }

    // Lançamento em conta bancária / carteira
    const tx: Transaction = {
      id: createId(),
      accountId: input.accountId || undefined,
      type: input.type,
      amountCents: input.amountCents,
      date: input.date,
      description: input.description.trim(),
      categoryId: input.categoryId || undefined,
      status: 'cleared',
      isRecurring: Boolean(input.isRecurring),
      createdAt: now,
      updatedAt: now,
    };
    await db.transactions.add(tx);
  });
}

export async function deleteTransaction(id: string): Promise<void> {
  await db.transaction('rw', [db.transactions, db.invoices], async () => {
    const tx = await db.transactions.get(id);
    if (!tx) return;
    if (tx.invoiceId) {
      const inv = await db.invoices.get(tx.invoiceId);
      if (inv) {
        await db.invoices.update(inv.id, {
          totalCents: Math.max(0, inv.totalCents - tx.amountCents),
        });
      }
    }
    await db.transactions.delete(id);
  });
}

/* ===========================
 * DESPESAS FIXAS / RECORRENTES
 * =========================== */
export async function createRecurringExpense(input: {
  name: string;
  expectedAmountCents: number;
  dueDay: number;
  categoryId?: string;
}): Promise<RecurringExpense> {
  const now = nowIso();
  const item: RecurringExpense = {
    id: createId(),
    name: input.name.trim(),
    expectedAmountCents: input.expectedAmountCents,
    dueDay: input.dueDay,
    categoryId: input.categoryId || undefined,
    isActive: true,
    createdAt: now,
    updatedAt: now,
  };
  await db.recurringExpenses.add(item);
  return item;
}

export async function toggleRecurringExpense(id: string, isActive: boolean): Promise<void> {
  await db.recurringExpenses.update(id, { isActive, updatedAt: nowIso() });
}

export async function deleteRecurringExpense(id: string): Promise<void> {
  await db.recurringExpenses.delete(id);
}

/* ===========================
 * BACKUP & RESTORE JSON
 * =========================== */
export async function exportBackupJson(): Promise<string> {
  const payload: BackupPayload = {
    schemaVersion: 1,
    exportedAt: nowIso(),
    data: {
      accounts: await db.accounts.toArray(),
      piggyBanks: await db.piggyBanks.toArray(),
      creditCards: await db.creditCards.toArray(),
      invoices: await db.invoices.toArray(),
      transactions: await db.transactions.toArray(),
      recurringExpenses: await db.recurringExpenses.toArray(),
      debts: await db.debts.toArray(),
      goals: await db.goals.toArray(),
      financialPlans: await db.financialPlans.toArray(),
      categories: await db.categories.toArray(),
      categorizationRules: await db.categorizationRules.toArray(),
      importBatches: await db.importBatches.toArray(),
    },
  };
  return JSON.stringify(payload, null, 2);
}

export async function importBackupJson(rawJson: string): Promise<void> {
  const payload = parseBackupJson(rawJson);

  await db.transaction(
    'rw',
    [
      db.accounts,
      db.piggyBanks,
      db.creditCards,
      db.invoices,
      db.transactions,
      db.recurringExpenses,
      db.debts,
      db.goals,
      db.financialPlans,
      db.categories,
      db.categorizationRules,
      db.importBatches,
    ],
    async () => {
      await Promise.all([
        db.accounts.clear(),
        db.piggyBanks.clear(),
        db.creditCards.clear(),
        db.invoices.clear(),
        db.transactions.clear(),
        db.recurringExpenses.clear(),
        db.debts.clear(),
        db.goals.clear(),
        db.financialPlans.clear(),
        db.categories.clear(),
        db.categorizationRules.clear(),
        db.importBatches.clear(),
      ]);

      await Promise.all([
        db.accounts.bulkAdd(payload.data.accounts),
        db.piggyBanks.bulkAdd(payload.data.piggyBanks),
        db.creditCards.bulkAdd(payload.data.creditCards),
        db.invoices.bulkAdd(payload.data.invoices),
        db.transactions.bulkAdd(payload.data.transactions),
        db.recurringExpenses.bulkAdd(payload.data.recurringExpenses),
        db.debts.bulkAdd(payload.data.debts),
        db.goals.bulkAdd(payload.data.goals),
        db.financialPlans.bulkAdd(payload.data.financialPlans),
        db.categories.bulkAdd(payload.data.categories),
        db.categorizationRules.bulkAdd(payload.data.categorizationRules),
        db.importBatches.bulkAdd(payload.data.importBatches),
      ]);
    }
  );
}
