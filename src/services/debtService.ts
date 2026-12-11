import type { Debt, DebtType } from '@/domain/types';
import { apiFetch } from '@/lib/apiClient';
import { invalidateFinanceData } from '@/lib/queryClient';

export async function createDebt(input: {
  name: string;
  creditor: string;
  type: DebtType;
  originalAmountCents: number;
  remainingBalanceCents: number;
  interestRateMonthlyBps: number;
  monthlyInstallmentCents: number;
  totalInstallments: number;
  paidInstallments?: number;
  dueDay: number;
  notes?: string;
}): Promise<Debt> {
  const created = await apiFetch<Debt>('/api/debts', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  await invalidateFinanceData();
  return created;
}

export async function registerDebtPayment(
  id: string,
  paymentCents: number,
  countAsInstallment = true
): Promise<void> {
  await apiFetch(`/api/debts/${encodeURIComponent(id)}/payments`, {
    method: 'POST',
    body: JSON.stringify({ paymentCents, countAsInstallment }),
  });
  await invalidateFinanceData();
}

export async function markInvoicePaid(invoiceId: string): Promise<void> {
  await apiFetch(`/api/invoices/${encodeURIComponent(invoiceId)}/pay`, {
    method: 'POST',
  });
  await invalidateFinanceData();
}

export async function deleteDebt(id: string): Promise<void> {
  await apiFetch(`/api/debts/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  await invalidateFinanceData();
}
