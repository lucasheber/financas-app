import { addCents, assertCents } from './money';
import type { Debt, DebtPayoffStrategy, Goal, Invoice, RecurringExpense } from './types';

export interface DebtPayoffResult {
  strategy: DebtPayoffStrategy;
  monthsToDebtFree: number;
  totalInterestCents: number;
  totalPaidCents: number;
  payoffOrder: Array<{ debtId: string; name: string; paidOffAtMonth: number }>;
}

const MAX_MONTHS = 360;

/**
 * Simulador de quitação de dívidas aplicando o padrão Strategy ('avalanche' vs 'snowball').
 * - Avalanche: prioriza maior taxa de juros (menor juros total pago).
 * - Bola de Neve: prioriza menor saldo devedor (vitórias rápidas).
 */
export function simulateDebtPayoff(
  debts: Debt[],
  extraMonthlyPaymentCents: number,
  strategy: DebtPayoffStrategy
): DebtPayoffResult {
  assertCents(extraMonthlyPaymentCents, 'extraMonthlyPaymentCents');

  const active = debts
    .filter((d) => d.status === 'active' && d.remainingBalanceCents > 0)
    .map((d) => ({
      id: d.id,
      name: d.name,
      balance: d.remainingBalanceCents,
      monthlyRate: d.interestRateMonthlyBps / 10000,
      minPayment: Math.max(100, d.monthlyInstallmentCents),
      interestRateBps: d.interestRateMonthlyBps,
    }));

  if (active.length === 0) {
    return {
      strategy,
      monthsToDebtFree: 0,
      totalInterestCents: 0,
      totalPaidCents: 0,
      payoffOrder: [],
    };
  }

  // Orçamento total mensal fixo dedicado às dívidas (mínimos + aporte extra)
  const totalMonthlyBudget =
    active.reduce((sum, d) => addCents(sum, d.minPayment), 0) + Math.max(0, extraMonthlyPaymentCents);

  let month = 0;
  let totalInterestCents = 0;
  let totalPaidCents = 0;
  const payoffOrder: Array<{ debtId: string; name: string; paidOffAtMonth: number }> = [];

  while (active.some((d) => d.balance > 0) && month < MAX_MONTHS) {
    month += 1;

    // 1. Aplica juros do mês
    for (const d of active) {
      if (d.balance <= 0) continue;
      const interest = Math.round(d.balance * d.monthlyRate);
      d.balance += interest;
      totalInterestCents += interest;
    }

    // 2. Paga mínimos de todas as dívidas ativas
    let remainingBudget = totalMonthlyBudget;
    for (const d of active) {
      if (d.balance <= 0) continue;
      const payment = Math.min(d.balance, d.minPayment, remainingBudget);
      d.balance -= payment;
      remainingBudget -= payment;
      totalPaidCents += payment;

      if (d.balance === 0) {
        payoffOrder.push({ debtId: d.id, name: d.name, paidOffAtMonth: month });
      }
    }

    // 3. Direciona o excedente (bola de neve + extra) conforme a estratégia escolhida
    if (remainingBudget > 0) {
      const candidates = active
        .filter((d) => d.balance > 0)
        .sort((a, b) =>
          strategy === 'avalanche'
            ? b.interestRateBps - a.interestRateBps || a.balance - b.balance
            : a.balance - b.balance || b.interestRateBps - a.interestRateBps
        );

      for (const target of candidates) {
        if (remainingBudget <= 0) break;
        const extra = Math.min(target.balance, remainingBudget);
        target.balance -= extra;
        remainingBudget -= extra;
        totalPaidCents += extra;

        if (target.balance === 0) {
          payoffOrder.push({ debtId: target.id, name: target.name, paidOffAtMonth: month });
        }
      }
    }
  }

  return {
    strategy,
    monthsToDebtFree: month,
    totalInterestCents,
    totalPaidCents,
    payoffOrder,
  };
}

export function comparePayoffStrategies(debts: Debt[], extraMonthlyPaymentCents: number) {
  const avalanche = simulateDebtPayoff(debts, extraMonthlyPaymentCents, 'avalanche');
  const snowball = simulateDebtPayoff(debts, extraMonthlyPaymentCents, 'snowball');
  const interestSavedByAvalancheCents = Math.max(
    0,
    snowball.totalInterestCents - avalanche.totalInterestCents
  );

  return { avalanche, snowball, interestSavedByAvalancheCents };
}

export interface CashflowMonthPoint {
  monthLabel: string; // YYYY-MM
  incomeCents: number;
  recurringCents: number;
  debtPaymentsCents: number;
  cardInvoicesCents: number;
  goalContributionsCents: number;
  netCents: number;
  projectedBalanceCents: number;
}

export function projectCashflow(params: {
  startingBalanceCents: number;
  monthlyIncomeCents: number;
  recurringExpenses: RecurringExpense[];
  debts: Debt[];
  goals: Goal[];
  invoices: Invoice[];
  months: number;
  startDate?: Date;
}): CashflowMonthPoint[] {
  const {
    startingBalanceCents,
    monthlyIncomeCents,
    recurringExpenses,
    debts,
    goals,
    invoices,
    months,
    startDate = new Date(),
  } = params;

  const recurringTotal = recurringExpenses
    .filter((r) => r.isActive)
    .reduce((sum, r) => addCents(sum, r.expectedAmountCents), 0);

  const debtMonthlyTotal = debts
    .filter((d) => d.status === 'active' && d.remainingBalanceCents > 0)
    .reduce((sum, d) => addCents(sum, d.monthlyInstallmentCents), 0);

  const goalMonthlyTotal = goals
    .filter((g) => g.status === 'active')
    .reduce((sum, g) => addCents(sum, g.monthlyContributionCents), 0);

  let runningBalance = startingBalanceCents;
  const points: CashflowMonthPoint[] = [];

  for (let i = 0; i < months; i++) {
    const dt = new Date(startDate.getFullYear(), startDate.getMonth() + i, 1);
    const monthLabel = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;

    const cardInvoicesCents = invoices
      .filter((inv) => inv.status !== 'paid' && inv.referenceMonth === monthLabel)
      .reduce((sum, inv) => addCents(sum, Math.max(0, inv.totalCents - inv.paidCents)), 0);

    const totalOut = addCents(
      recurringTotal,
      debtMonthlyTotal,
      cardInvoicesCents,
      goalMonthlyTotal
    );
    const netCents = monthlyIncomeCents - totalOut;
    runningBalance += netCents;

    points.push({
      monthLabel,
      incomeCents: monthlyIncomeCents,
      recurringCents: recurringTotal,
      debtPaymentsCents: debtMonthlyTotal,
      cardInvoicesCents,
      goalContributionsCents: goalMonthlyTotal,
      netCents,
      projectedBalanceCents: runningBalance,
    });
  }

  return points;
}
