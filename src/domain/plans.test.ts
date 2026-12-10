import { describe, expect, it } from 'vitest';
import { comparePayoffStrategies, projectCashflow } from './plans';
import type { Debt } from './types';

const now = '2026-12-09T00:00:00Z';

describe('Financial Plans domain (Avalanche vs Snowball & Cashflow)', () => {
  it('Avalanche saves interest compared to Snowball when highest-rate debt has larger balance', () => {
    const debts: Debt[] = [
      {
        id: 'd-small-low',
        name: 'Empréstimo Familiar',
        creditor: 'Amigo',
        type: 'personal',
        originalAmountCents: 100000,
        remainingBalanceCents: 100000, // R$ 1.000
        interestRateMonthlyBps: 50, // 0,5% a.m.
        monthlyInstallmentCents: 20000,
        totalInstallments: 5,
        paidInstallments: 0,
        dueDay: 10,
        status: 'active',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'd-big-high',
        name: 'Cartão Rotativo',
        creditor: 'Banco X',
        type: 'credit_card_revolving',
        originalAmountCents: 300000,
        remainingBalanceCents: 300000, // R$ 3.000
        interestRateMonthlyBps: 800, // 8% a.m.
        monthlyInstallmentCents: 40000,
        totalInstallments: 10,
        paidInstallments: 0,
        dueDay: 15,
        status: 'active',
        createdAt: now,
        updatedAt: now,
      },
    ];

    const comparison = comparePayoffStrategies(debts, 30000); // +R$ 300/mês extra
    expect(comparison.avalanche.totalInterestCents).toBeLessThan(
      comparison.snowball.totalInterestCents
    );
    expect(comparison.interestSavedByAvalancheCents).toBeGreaterThan(0);
    expect(comparison.snowball.payoffOrder[0].debtId).toBe('d-small-low');
    expect(comparison.snowball.payoffOrder[0].paidOffAtMonth).toBeLessThan(
      comparison.avalanche.payoffOrder.find((p) => p.debtId === 'd-small-low')!.paidOffAtMonth
    );
  });

  it('projects cashflow across 3 months combining income, recurring expenses, and goal contributions', () => {
    const points = projectCashflow({
      startingBalanceCents: 100000, // R$ 1.000
      monthlyIncomeCents: 500000, // R$ 5.000
      recurringExpenses: [
        {
          id: 'r1',
          name: 'Aluguel',
          expectedAmountCents: 200000,
          dueDay: 5,
          isActive: true,
          createdAt: now,
          updatedAt: now,
        },
      ],
      debts: [],
      goals: [
        {
          id: 'g1',
          name: 'Pedaleira',
          icon: 'music',
          color: '#8b5cf6',
          category: 'purchase',
          targetAmountCents: 200000,
          currentAmountCents: 50000,
          monthlyContributionCents: 15000,
          status: 'active',
          createdAt: now,
          updatedAt: now,
        },
      ],
      invoices: [],
      months: 3,
      startDate: new Date(2026, 11, 1), // 2026-12
    });

    expect(points).toHaveLength(3);
    // Net/month = 5000 - 2000 - 150 = +2850 (285000 cents)
    expect(points[0].netCents).toBe(285000);
    expect(points[0].projectedBalanceCents).toBe(385000);
    expect(points[2].projectedBalanceCents).toBe(955000);
  });
});
