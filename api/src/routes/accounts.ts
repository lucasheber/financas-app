import { and, eq } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';
import { generateId } from '../auth/crypto';
import { accounts, piggyBanks } from '../db/schema';
import type { AppBindings } from '../types';

export const accountsRoutes = new Hono<AppBindings>();

const createAccountSchema = z.object({
  name: z.string().min(1).max(120),
  institution: z.string().max(120).optional().default(''),
  type: z.enum(['checking', 'savings', 'cash', 'investment']),
  initialBalanceCents: z.number().int(),
  showInDashboard: z.boolean().optional(),
  color: z.string().min(4).max(32).optional(),
});

const toggleDashboardSchema = z.object({
  showInDashboard: z.boolean(),
});

const updateAccountSchema = z.object({
  initialBalanceCents: z.number().int(),
  name: z.string().min(1).max(120).optional(),
  institution: z.string().max(120).optional(),
});

const createPiggyBankSchema = z.object({
  accountId: z.string().min(1),
  name: z.string().min(1).max(120),
  balanceCents: z.number().int().min(0),
  yieldLabel: z.string().max(80).optional(),
  expectedAnnualReturnBps: z.number().int().min(0).max(100000).optional(),
  showInDashboard: z.boolean().optional(),
  icon: z.string().max(40).optional(),
  color: z.string().min(4).max(32).optional(),
});

accountsRoutes.post('/accounts', async (c) => {
  const parsed = createAccountSchema.safeParse(await c.req.json());
  if (!parsed.success) return c.json({ error: parsed.error.flatten() }, 400);

  const db = c.get('db');
  const userId = c.get('user').id;
  const input = parsed.data;
  const now = new Date().toISOString();

  const row = {
    id: generateId(),
    userId,
    name: input.name.trim(),
    institution: input.institution.trim() || input.name.trim(),
    type: input.type,
    initialBalanceCents: input.initialBalanceCents,
    showInDashboard: input.showInDashboard ?? (input.type === 'checking' || input.type === 'cash'),
    currency: 'BRL' as const,
    bankCode: null,
    accountNumber: null,
    color: input.color ?? '#8b5cf6',
    isArchived: false,
    createdAt: now,
    updatedAt: now,
  };

  await db.insert(accounts).values(row);
  return c.json(row, 201);
});

accountsRoutes.patch('/accounts/:id', async (c) => {
  const parsed = updateAccountSchema.safeParse(await c.req.json());
  if (!parsed.success) return c.json({ error: parsed.error.flatten() }, 400);

  const db = c.get('db');
  const userId = c.get('user').id;
  const id = c.req.param('id');

  const existing = await db
    .select({ id: accounts.id })
    .from(accounts)
    .where(and(eq(accounts.id, id), eq(accounts.userId, userId)))
    .limit(1);

  if (existing.length === 0) {
    return c.json({ error: 'Conta não encontrada' }, 404);
  }

  const updates: Partial<typeof accounts.$inferInsert> = {
    initialBalanceCents: parsed.data.initialBalanceCents,
    updatedAt: new Date().toISOString(),
  };
  if (parsed.data.name !== undefined) {
    updates.name = parsed.data.name.trim();
  }
  if (parsed.data.institution !== undefined) {
    updates.institution = parsed.data.institution.trim();
  }

  await db
    .update(accounts)
    .set(updates)
    .where(and(eq(accounts.id, id), eq(accounts.userId, userId)));

  return c.json({ ok: true });
});

accountsRoutes.patch('/accounts/:id/dashboard', async (c) => {
  const parsed = toggleDashboardSchema.safeParse(await c.req.json());
  if (!parsed.success) return c.json({ error: parsed.error.flatten() }, 400);

  const db = c.get('db');
  const userId = c.get('user').id;
  const id = c.req.param('id');

  await db
    .update(accounts)
    .set({ showInDashboard: parsed.data.showInDashboard, updatedAt: new Date().toISOString() })
    .where(and(eq(accounts.id, id), eq(accounts.userId, userId)));

  return c.json({ ok: true });
});

accountsRoutes.delete('/accounts/:id', async (c) => {
  const db = c.get('db');
  const userId = c.get('user').id;
  const id = c.req.param('id');

  await db
    .delete(piggyBanks)
    .where(and(eq(piggyBanks.accountId, id), eq(piggyBanks.userId, userId)));
  await db.delete(accounts).where(and(eq(accounts.id, id), eq(accounts.userId, userId)));

  return c.json({ ok: true });
});

accountsRoutes.post('/piggy-banks', async (c) => {
  const parsed = createPiggyBankSchema.safeParse(await c.req.json());
  if (!parsed.success) return c.json({ error: parsed.error.flatten() }, 400);

  const db = c.get('db');
  const userId = c.get('user').id;
  const input = parsed.data;
  const now = new Date().toISOString();

  const ownerAccount = await db
    .select({ id: accounts.id })
    .from(accounts)
    .where(and(eq(accounts.id, input.accountId), eq(accounts.userId, userId)))
    .limit(1);

  if (ownerAccount.length === 0) {
    return c.json({ error: 'Conta vinculada não encontrada' }, 404);
  }

  const row = {
    id: generateId(),
    userId,
    accountId: input.accountId,
    name: input.name.trim(),
    balanceCents: input.balanceCents,
    yieldLabel: input.yieldLabel?.trim() || null,
    expectedAnnualReturnBps: input.expectedAnnualReturnBps ?? null,
    showInDashboard: input.showInDashboard ?? false,
    icon: input.icon ?? 'piggy-bank',
    color: input.color ?? '#8b5cf6',
    isArchived: false,
    createdAt: now,
    updatedAt: now,
  };

  await db.insert(piggyBanks).values(row);
  return c.json(row, 201);
});

accountsRoutes.patch('/piggy-banks/:id/dashboard', async (c) => {
  const parsed = toggleDashboardSchema.safeParse(await c.req.json());
  if (!parsed.success) return c.json({ error: parsed.error.flatten() }, 400);

  const db = c.get('db');
  const userId = c.get('user').id;
  const id = c.req.param('id');

  await db
    .update(piggyBanks)
    .set({ showInDashboard: parsed.data.showInDashboard, updatedAt: new Date().toISOString() })
    .where(and(eq(piggyBanks.id, id), eq(piggyBanks.userId, userId)));

  return c.json({ ok: true });
});

accountsRoutes.delete('/piggy-banks/:id', async (c) => {
  const db = c.get('db');
  const userId = c.get('user').id;
  const id = c.req.param('id');

  await db.delete(piggyBanks).where(and(eq(piggyBanks.id, id), eq(piggyBanks.userId, userId)));
  return c.json({ ok: true });
});
