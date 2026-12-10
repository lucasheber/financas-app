import { db } from '@/db/database';
import type { Debt, DebtType } from '@/domain/types';

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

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
  const now = new Date().toISOString();
  const debt: Debt = {
    id: createId(),
    name: input.name.trim(),
    creditor: input.creditor.trim() || 'Credor',
    type: input.type,
    originalAmountCents: input.originalAmountCents,
    remainingBalanceCents: input.remainingBalanceCents,
    interestRateMonthlyBps: input.interestRateMonthlyBps,
    monthlyInstallmentCents: input.monthlyInstallmentCents,
    totalInstallments: Math.max(1, input.totalInstallments),
    paidInstallments: Math.max(0, input.paidInstallments ?? 0),
    dueDay: Math.min(31, Math.max(1, input.dueDay)),
    status: input.remainingBalanceCents <= 0 ? 'paid_off' : 'active',
    notes: input.notes?.trim() || undefined,
    createdAt: now,
    updatedAt: now,
  };
  await db.debts.add(debt);
  return debt;
}

export async function registerDebtPayment(
  id: string,
  paymentCents: number,
  countAsInstallment = true
): Promise<void> {
  const debt = await db.debts.get(id);
  if (!debt) return;

  const nextBalance = Math.max(0, debt.remainingBalanceCents - Math.max(0, paymentCents));
  const nextPaid = countAsInstallment
    ? Math.min(debt.totalInstallments, debt.paidInstallments + 1)
    : debt.paidInstallments;

  await db.debts.update(id, {
    remainingBalanceCents: nextBalance,
    paidInstallments: nextPaid,
    status: nextBalance === 0 ? 'paid_off' : 'active',
    updatedAt: new Date().toISOString(),
  });
}

export async function markInvoicePaid(invoiceId: string): Promise<void> {
  const inv = await db.invoices.get(invoiceId);
  if (!inv) return;
  await db.invoices.update(invoiceId, {
    paidCents: inv.totalCents,
    status: 'paid',
  });
}

export async function deleteDebt(id: string): Promise<void> {
  await db.debts.delete(id);
}
