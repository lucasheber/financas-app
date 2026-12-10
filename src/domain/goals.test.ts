import { describe, expect, it } from 'vitest';
import { projectGoal } from './goals';

describe('projectGoal', () => {
  it('calculates exact months for canonical example (Pedaleira R$ 2.000, atual R$ 500, aporte R$ 150/mês)', () => {
    const result = projectGoal({
      targetAmountCents: 200000,
      currentAmountCents: 50000,
      monthlyContributionCents: 15000,
      startDate: new Date(2026, 11, 1), // Dez 2026
    });

    expect(result.progressPercent).toBe(25);
    expect(result.remainingCents).toBe(150000);
    expect(result.monthsToGoal).toBe(10);
    expect(result.estimatedCompletionDate?.getFullYear()).toBe(2027);
    expect(result.estimatedCompletionDate?.getMonth()).toBe(9); // Out 2027
  });

  it('reaches goal faster when compound yield is configured (ex: Caixinha 100% CDI)', () => {
    const withoutYield = projectGoal({
      targetAmountCents: 1000000, // R$ 10.000
      currentAmountCents: 200000, // R$ 2.000
      monthlyContributionCents: 20000, // R$ 200/mês
    });

    const withYield = projectGoal({
      targetAmountCents: 1000000,
      currentAmountCents: 200000,
      monthlyContributionCents: 20000,
      expectedAnnualReturnBps: 1050, // 10,50% a.a.
    });

    expect(withoutYield.monthsToGoal).toBe(40);
    expect(withYield.monthsToGoal).not.toBeNull();
    expect(withYield.monthsToGoal!).toBeLessThan(withoutYield.monthsToGoal!);
  });

  it('returns null months when monthly contribution and yield are zero', () => {
    const result = projectGoal({
      targetAmountCents: 200000,
      currentAmountCents: 50000,
      monthlyContributionCents: 0,
    });

    expect(result.monthsToGoal).toBeNull();
    expect(result.estimatedCompletionDate).toBeNull();
  });
});
