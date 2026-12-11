import { parseBackupJson, type BackupPayload } from '@/domain/backup';
import type {
  Account,
  AccountType,
  CreditCard,
  PiggyBank,
  RecurringExpense,
  TransactionType,
} from '@/domain/types';
import { apiFetch } from '@/lib/apiClient';
import { invalidateFinanceData } from '@/lib/queryClient';

/**
 * As categorias padrão agora são criadas automaticamente na API no primeiro login do usuário.
 */
export async function ensureDefaultCategories(): Promise<void> {
  return Promise.resolve();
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
  const created = await apiFetch<Account>('/api/accounts', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  await invalidateFinanceData();
  return created;
}

export async function updateAccountBalance(
  id: string,
  initialBalanceCents: number
): Promise<void> {
  await apiFetch(`/api/accounts/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify({ initialBalanceCents }),
  });
  await invalidateFinanceData();
}

export async function toggleAccountDashboard(id: string, showInDashboard: boolean): Promise<void> {
  await apiFetch(`/api/accounts/${encodeURIComponent(id)}/dashboard`, {
    method: 'PATCH',
    body: JSON.stringify({ showInDashboard }),
  });
  await invalidateFinanceData();
}

export async function deleteAccount(id: string): Promise<void> {
  await apiFetch(`/api/accounts/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  await invalidateFinanceData();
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
  const created = await apiFetch<PiggyBank>('/api/piggy-banks', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  await invalidateFinanceData();
  return created;
}

export async function togglePiggyBankDashboard(
  id: string,
  showInDashboard: boolean
): Promise<void> {
  await apiFetch(`/api/piggy-banks/${encodeURIComponent(id)}/dashboard`, {
    method: 'PATCH',
    body: JSON.stringify({ showInDashboard }),
  });
  await invalidateFinanceData();
}

export async function deletePiggyBank(id: string): Promise<void> {
  await apiFetch(`/api/piggy-banks/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  await invalidateFinanceData();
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
  const created = await apiFetch<CreditCard>('/api/credit-cards', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  await invalidateFinanceData();
  return created;
}

export async function deleteCreditCard(id: string): Promise<void> {
  await apiFetch(`/api/credit-cards/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  await invalidateFinanceData();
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
  await apiFetch('/api/transactions', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  await invalidateFinanceData();
}

export async function deleteTransaction(id: string): Promise<void> {
  await apiFetch(`/api/transactions/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  await invalidateFinanceData();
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
  const created = await apiFetch<RecurringExpense>('/api/recurring-expenses', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  await invalidateFinanceData();
  return created;
}

export async function toggleRecurringExpense(id: string, isActive: boolean): Promise<void> {
  await apiFetch(`/api/recurring-expenses/${encodeURIComponent(id)}/toggle`, {
    method: 'PATCH',
    body: JSON.stringify({ isActive }),
  });
  await invalidateFinanceData();
}

export async function deleteRecurringExpense(id: string): Promise<void> {
  await apiFetch(`/api/recurring-expenses/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  await invalidateFinanceData();
}

/* ===========================
 * BACKUP & RESTORE JSON
 * =========================== */
export async function exportBackupJson(): Promise<string> {
  const payload = await apiFetch<BackupPayload>('/api/backup/export');
  return JSON.stringify(payload, null, 2);
}

export async function importBackupJson(rawJson: string): Promise<void> {
  const payload = parseBackupJson(rawJson);
  await apiFetch('/api/backup/import', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  await invalidateFinanceData();
}
