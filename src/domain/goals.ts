import { assertCents } from './money';

export interface GoalProjectionInput {
  targetAmountCents: number;
  currentAmountCents: number;
  monthlyContributionCents: number;
  expectedAnnualReturnBps?: number;
  startDate?: Date;
}

export interface GoalProjectionResult {
  progressPercent: number;
  remainingCents: number;
  monthsToGoal: number | null;
  estimatedCompletionDate: Date | null;
}

const MAX_SIMULATION_MONTHS = 600; // 50 years safety cap

/**
 * Calcula progresso e previsão em meses para conquistar uma meta/objetivo.
 * Suporta projeção linear (sem rendimento) ou com juros compostos mensais (ex: Caixinha CDI).
 */
export function projectGoal(input: GoalProjectionInput): GoalProjectionResult {
  const {
    targetAmountCents,
    currentAmountCents,
    monthlyContributionCents,
    expectedAnnualReturnBps = 0,
    startDate = new Date(),
  } = input;

  assertCents(targetAmountCents, 'targetAmountCents');
  assertCents(currentAmountCents, 'currentAmountCents');
  assertCents(monthlyContributionCents, 'monthlyContributionCents');

  const remainingCents = Math.max(0, targetAmountCents - currentAmountCents);
  const progressPercent =
    targetAmountCents <= 0
      ? 100
      : Math.min(100, Math.round((currentAmountCents / targetAmountCents) * 100));

  if (remainingCents === 0) {
    return {
      progressPercent,
      remainingCents: 0,
      monthsToGoal: 0,
      estimatedCompletionDate: new Date(startDate.getTime()),
    };
  }

  if (monthlyContributionCents <= 0 && expectedAnnualReturnBps <= 0) {
    return {
      progressPercent,
      remainingCents,
      monthsToGoal: null,
      estimatedCompletionDate: null,
    };
  }

  let monthsToGoal: number | null = null;

  if (expectedAnnualReturnBps <= 0) {
    monthsToGoal = Math.ceil(remainingCents / monthlyContributionCents);
  } else {
    const annualRate = expectedAnnualReturnBps / 10000;
    const monthlyRate = Math.pow(1 + annualRate, 1 / 12) - 1;
    let balance = currentAmountCents;

    for (let month = 1; month <= MAX_SIMULATION_MONTHS; month++) {
      balance = Math.round(balance * (1 + monthlyRate)) + monthlyContributionCents;
      if (balance >= targetAmountCents) {
        monthsToGoal = month;
        break;
      }
    }
  }

  const estimatedCompletionDate =
    monthsToGoal === null
      ? null
      : new Date(startDate.getFullYear(), startDate.getMonth() + monthsToGoal, 1);

  return {
    progressPercent,
    remainingCents,
    monthsToGoal,
    estimatedCompletionDate,
  };
}
