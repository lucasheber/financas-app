import { and, eq } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';
import { generateId } from '../auth/crypto';
import { goals, piggyBanks } from '../db/schema';
import type { AppBindings } from '../types';

export const goalsRoutes = new Hono<AppBindings>();

const createGoalSchema = z.object({
  name: z.string().min(1).max(120),
  icon: z.string().max(40).optional(),
  color: z.string().min(4).max(32).optional(),
  category: z.enum([
    'purchase',
    'emergency_fund',
    'travel',
    'investment',
    'retirement',
    'passive_income',
    'custom',
  ]),
  targetAmountCents: z.number().int().positive(),
  currentAmountCents: z.number().int().min(0),
  monthlyContributionCents: z.number().int().min(0),
  expectedAnnualReturnBps: z.number().int().min(0).max(100000).optional(),
  accountId: z.string().optional(),
  piggyBankId: z.string().optional(),
});

const contributeSchema = z.object({
  amountCents: z.number().int().positive(),
});

goalsRoutes.post('/', async (c) => {
  const parsed = createGoalSchema.safeParse(await c.req.json());
  if (!parsed.success) return c.json({ error: parsed.error.flatten() }, 400);

  const db = c.get('db');
  const userId = c.get('user').id;
  const input = parsed.data;
  const now = new Date().toISOString();

  const row = {
    id: generateId(),
    userId,
    name: input.name.trim(),
    icon: input.icon || 'target',
    color: input.color || '#8b5cf6',
    category: input.category,
    targetAmountCents: input.targetAmountCents,
    currentAmountCents: input.currentAmountCents,
    monthlyContributionCents: input.monthlyContributionCents,
    expectedAnnualReturnBps: input.expectedAnnualReturnBps ?? null,
    targetDate: null,
    accountId: input.accountId || null,
    piggyBankId: input.piggyBankId || null,
    status: input.currentAmountCents >= input.targetAmountCents ? 'completed' : 'active',
    createdAt: now,
    updatedAt: now,
  };

  await db.insert(goals).values(row);
  return c.json(row, 201);
});

goalsRoutes.post('/:id/contribute', async (c) => {
  const parsed = contributeSchema.safeParse(await c.req.json());
  if (!parsed.success) return c.json({ error: parsed.error.flatten() }, 400);

  const db = c.get('db');
  const userId = c.get('user').id;
  const id = c.req.param('id');

  const existing = await db
    .select()
    .from(goals)
    .where(and(eq(goals.id, id), eq(goals.userId, userId)))
    .limit(1);

  if (existing.length === 0) return c.json({ error: 'Meta não encontrada' }, 404);

  const goal = existing[0];
  const now = new Date().toISOString();
  const nextCurrent = goal.currentAmountCents + parsed.data.amountCents;

  await db
    .update(goals)
    .set({
      currentAmountCents: nextCurrent,
      status: nextCurrent >= goal.targetAmountCents ? 'completed' : 'active',
      updatedAt: now,
    })
    .where(and(eq(goals.id, id), eq(goals.userId, userId)));

  if (goal.piggyBankId) {
    const pbs = await db
      .select()
      .from(piggyBanks)
      .where(and(eq(piggyBanks.id, goal.piggyBankId), eq(piggyBanks.userId, userId)))
      .limit(1);

    if (pbs.length > 0) {
      await db
        .update(piggyBanks)
        .set({
          balanceCents: pbs[0].balanceCents + parsed.data.amountCents,
          updatedAt: now,
        })
        .where(and(eq(piggyBanks.id, pbs[0].id), eq(piggyBanks.userId, userId)));
    }
  }

  return c.json({ ok: true });
});

goalsRoutes.delete('/:id', async (c) => {
  const db = c.get('db');
  const userId = c.get('user').id;
  const id = c.req.param('id');

  await db.delete(goals).where(and(eq(goals.id, id), eq(goals.userId, userId)));
  return c.json({ ok: true });
});
