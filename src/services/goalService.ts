import { db } from '@/db/database';
import type { Goal, GoalCategory } from '@/domain/types';

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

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
  const now = new Date().toISOString();
  const goal: Goal = {
    id: createId(),
    name: input.name.trim(),
    icon: input.icon || 'target',
    color: input.color || '#8b5cf6',
    category: input.category,
    targetAmountCents: input.targetAmountCents,
    currentAmountCents: input.currentAmountCents,
    monthlyContributionCents: input.monthlyContributionCents,
    expectedAnnualReturnBps: input.expectedAnnualReturnBps,
    accountId: input.accountId || undefined,
    piggyBankId: input.piggyBankId || undefined,
    status: input.currentAmountCents >= input.targetAmountCents ? 'completed' : 'active',
    createdAt: now,
    updatedAt: now,
  };

  await db.goals.add(goal);
  return goal;
}

/**
 * Registra um aporte na meta e sincroniza automaticamente a Caixinha vinculada (se houver).
 */
export async function contributeToGoal(goalId: string, amountCents: number): Promise<void> {
  if (amountCents <= 0) return;

  await db.transaction('rw', [db.goals, db.piggyBanks], async () => {
    const goal = await db.goals.get(goalId);
    if (!goal) return;

    const now = new Date().toISOString();
    const nextCurrent = goal.currentAmountCents + amountCents;
    await db.goals.update(goalId, {
      currentAmountCents: nextCurrent,
      status: nextCurrent >= goal.targetAmountCents ? 'completed' : 'active',
      updatedAt: now,
    });

    if (goal.piggyBankId) {
      const pb = await db.piggyBanks.get(goal.piggyBankId);
      if (pb) {
        await db.piggyBanks.update(pb.id, {
          balanceCents: pb.balanceCents + amountCents,
          updatedAt: now,
        });
      }
    }
  });
}

export async function deleteGoal(goalId: string): Promise<void> {
  await db.goals.delete(goalId);
}
