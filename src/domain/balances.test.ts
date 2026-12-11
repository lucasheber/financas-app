import { describe, expect, it } from 'vitest';
import {
  addMonthsToIsoDate,
  calculateAccountBalanceCents,
  calculateDashboardSummary,
  computeAdjustedInitialBalanceCents,
  resolveInvoicePeriod,
} from './balances';
import type { Account, Debt, Invoice, PiggyBank, RecurringExpense, Transaction } from './types';

const now = '2026-12-09T12:00:00.000Z';

describe('balances & invoice cycle domain logic', () => {
  it('calculates account balance using initial balance + cleared transactions only', () => {
    const account: Account = {
      id: 'acc-1',
      name: 'Nubank',
      institution: 'Nu',
      type: 'checking',
      initialBalanceCents: 100000, // R$ 1.000
      showInDashboard: true,
      currency: 'BRL',
      color: '#8b5cf6',
      isArchived: false,
      createdAt: now,
      updatedAt: now,
    };

    const txs: Transaction[] = [
      {
        id: 't1',
        accountId: 'acc-1',
        type: 'income',
        amountCents: 250000,
        date: '2026-12-05',
        description: 'Salário',
        status: 'cleared',
        isRecurring: false,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 't2',
        accountId: 'acc-1',
        type: 'expense',
        amountCents: 45000,
        date: '2026-12-06',
        description: 'Mercado',
        status: 'cleared',
        isRecurring: false,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 't3',
        accountId: 'acc-1',
        type: 'expense',
        amountCents: 99900,
        date: '2026-12-20',
        description: 'Pendente futuro',
        status: 'pending',
        isRecurring: false,
        createdAt: now,
        updatedAt: now,
      },
    ];

    expect(calculateAccountBalanceCents(account, txs)).toBe(305000);
  });

  it('resolves credit card invoice period before and after closing day', () => {
    // Fecha dia 10, vence dia 17
    const beforeClosing = resolveInvoicePeriod('2026-12-05', 10, 17);
    expect(beforeClosing.referenceMonth).toBe('2026-12');
    expect(beforeClosing.dueDate).toBe('2026-12-17');

    const onClosing = resolveInvoicePeriod('2026-12-10', 10, 17);
    expect(onClosing.referenceMonth).toBe('2027-01');
    expect(onClosing.dueDate).toBe('2027-01-17');

    // Fecha dia 28, vence dia 5 (mês seguinte)
    const crossMonth = resolveInvoicePeriod('2026-12-15', 28, 5);
    expect(crossMonth.referenceMonth).toBe('2027-01');
    expect(crossMonth.dueDate).toBe('2027-01-05');
  });

  it('adds months preserving end-of-month clamping', () => {
    expect(addMonthsToIsoDate('2026-01-31', 1)).toBe('2026-02-28');
    expect(addMonthsToIsoDate('2026-12-15', 2)).toBe('2027-02-15');
  });

  it('dashboard respects showInDashboard and excludes recurring expenses from Total Debts', () => {
    const accounts: Account[] = [
      {
        id: 'acc-nu',
        name: 'Nubank',
        institution: 'Nu',
        type: 'checking',
        initialBalanceCents: 300000, // R$ 3.000
        showInDashboard: true,
        currency: 'BRL',
        color: '#8b5cf6',
        isArchived: false,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'acc-xp',
        name: 'Corretora XP',
        institution: 'XP',
        type: 'investment',
        initialBalanceCents: 1000000, // R$ 10.000 (desabilitada)
        showInDashboard: false,
        currency: 'BRL',
        color: '#0f172a',
        isArchived: false,
        createdAt: now,
        updatedAt: now,
      },
    ];

    const piggyBanks: PiggyBank[] = [
      {
        id: 'pb-1',
        accountId: 'acc-nu',
        name: 'Caixinha Pedaleira',
        balanceCents: 50000,
        showInDashboard: false, // dinheiro carimbado não entra no saldo livre
        icon: 'music',
        color: '#8b5cf6',
        isArchived: false,
        createdAt: now,
        updatedAt: now,
      },
    ];

    const invoices: Invoice[] = [
      {
        id: 'inv-1',
        creditCardId: 'cc-1',
        referenceMonth: '2026-12',
        closingDate: '2026-12-10',
        dueDate: '2026-12-17',
        status: 'open',
        totalCents: 100000,
        paidCents: 0,
      },
    ];

    const transactions: Transaction[] = [
      {
        id: 'tx-card-normal',
        creditCardId: 'cc-1',
        invoiceId: 'inv-1',
        type: 'expense',
        amountCents: 80000, // R$ 800 compra comum -> ENTRA em Dívidas Atuais
        date: '2026-12-03',
        description: 'Tênis',
        status: 'cleared',
        isRecurring: false,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'tx-card-recurring',
        creditCardId: 'cc-1',
        invoiceId: 'inv-1',
        type: 'expense',
        amountCents: 20000, // R$ 200 assinatura recorrente -> NÃO entra em Dívidas Atuais
        date: '2026-12-04',
        description: 'Internet + Streaming',
        status: 'cleared',
        isRecurring: true,
        createdAt: now,
        updatedAt: now,
      },
    ];

    const recurringExpenses: RecurringExpense[] = [
      {
        id: 'rec-aluguel',
        name: 'Aluguel',
        expectedAmountCents: 200000, // R$ 2.000 -> entra em Despesas Mensais, NÃO em Dívidas
        dueDay: 10,
        isActive: true,
        createdAt: now,
        updatedAt: now,
      },
    ];

    const debts: Debt[] = [
      {
        id: 'debt-1',
        name: 'Empréstimo',
        creditor: 'Banco',
        type: 'loan',
        originalAmountCents: 100000,
        remainingBalanceCents: 60000, // R$ 600
        interestRateMonthlyBps: 200,
        monthlyInstallmentCents: 20000,
        totalInstallments: 5,
        paidInstallments: 2,
        dueDay: 15,
        status: 'active',
        createdAt: now,
        updatedAt: now,
      },
    ];

    const summary = calculateDashboardSummary({
      accounts,
      piggyBanks,
      transactions,
      invoices,
      debts,
      recurringExpenses,
      referenceMonth: '2026-12',
    });

    // Saldo Atual = R$ 3.000 (somente Nubank)
    expect(summary.currentBalanceCents).toBe(300000);
    // Dívidas Atuais = R$ 800 (fatura sem recorrente) + R$ 600 (empréstimo) = R$ 1.400
    expect(summary.totalDebtsCents).toBe(140000);
    // Saldo líquido imediato = 3000 - 1400 = R$ 1.600
    expect(summary.netImmediateCents).toBe(160000);
    // Despesas Mensais = R$ 800 variável + R$ 200 recorrente + R$ 2.000 Aluguel = R$ 3.000
    expect(summary.monthlyExpensesCents).toBe(300000);
    expect(summary.monthlyRecurringCents).toBe(220000);
    expect(summary.monthlyVariableCents).toBe(80000);
  });

  it('computes adjusted initialBalanceCents to reach exact target balance preserving transactions', () => {
    const account: Account = {
      id: 'acc-1',
      name: 'Nubank',
      institution: 'Nu',
      type: 'checking',
      initialBalanceCents: 100000, // R$ 1.000,00
      showInDashboard: true,
      currency: 'BRL',
      color: '#8b5cf6',
      isArchived: false,
      createdAt: now,
      updatedAt: now,
    };

    // Sem transações: novo initialBalanceCents = exatamente o saldo desejado
    expect(computeAdjustedInitialBalanceCents(account, [], 250000)).toBe(250000);

    // Com transações (+R$ 500,00): saldo atual é R$ 1.500,00; desejado R$ 2.000,00 -> initialBalanceCents = R$ 1.500,00
    const txs: Transaction[] = [
      {
        id: 't1',
        accountId: 'acc-1',
        type: 'income',
        amountCents: 50000,
        date: '2026-12-05',
        description: 'Freela',
        status: 'cleared',
        isRecurring: false,
        createdAt: now,
        updatedAt: now,
      },
    ];
    const nextInitial = computeAdjustedInitialBalanceCents(account, txs, 200000);
    expect(nextInitial).toBe(150000);
    expect(calculateAccountBalanceCents({ ...account, initialBalanceCents: nextInitial }, txs)).toBe(
      200000
    );
  });
});
