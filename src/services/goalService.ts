import type { Goal, GoalCategory } from '@/domain/types';
import { apiFetch } from '@/lib/apiClient';
import { invalidateFinanceData } from '@/lib/queryClient';

export async function createGoal(input: {
  name: string;
  icon: string;
  color: string;
  category: GoalCategory;
  targetAmountCents: number;
  currentAmountCents: number;
  monthlyContributionCents: number;
  expectedAnnualReturnBps?: number;
  accountId?: string;
  piggyBankId?: string;
}): Promise<Goal> {
  const created = await apiFetch<Goal>('/api/goals', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  await invalidateFinanceData();
  return created;
}

/**
 * Registra um aporte na meta e sincroniza automaticamente a Caixinha vinculada (se houver).
 */
export async function contributeToGoal(goalId: string, amountCents: number): Promise<void> {
  if (amountCents <= 0) return;

  await apiFetch(`/api/goals/${encodeURIComponent(goalId)}/contribute`, {
    method: 'POST',
    body: JSON.stringify({ amountCents }),
  });
  await invalidateFinanceData();
}

export async function deleteGoal(goalId: string): Promise<void> {
  await apiFetch(`/api/goals/${encodeURIComponent(goalId)}`, {
    method: 'DELETE',
  });
  await invalidateFinanceData();
}
