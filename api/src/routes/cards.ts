import { and, eq } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';
import { generateId } from '../auth/crypto';
import { creditCards, invoices, transactions } from '../db/schema';
import type { AppBindings } from '../types';

export const cardsRoutes = new Hono<AppBindings>();

const createCardSchema = z.object({
  name: z.string().min(1).max(120),
  institution: z.string().max(120).optional().default(''),
  limitCents: z.number().int().min(0),
  closingDay: z.number().int().min(1).max(31),
  dueDay: z.number().int().min(1).max(31),
  paymentAccountId: z.string().optional(),
  lastFourDigits: z.string().max(4).optional(),
  color: z.string().min(4).max(32).optional(),
});

cardsRoutes.post('/credit-cards', async (c) => {
  const parsed = createCardSchema.safeParse(await c.req.json());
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
    limitCents: input.limitCents,
    closingDay: input.closingDay,
    dueDay: input.dueDay,
    paymentAccountId: input.paymentAccountId || null,
    lastFourDigits: input.lastFourDigits?.trim() || null,
    color: input.color ?? '#ec4899',
    isArchived: false,
    createdAt: now,
    updatedAt: now,
  };

  await db.insert(creditCards).values(row);
  return c.json(row, 201);
});

cardsRoutes.delete('/credit-cards/:id', async (c) => {
  const db = c.get('db');
  const userId = c.get('user').id;
  const id = c.req.param('id');

  await db
    .delete(transactions)
    .where(and(eq(transactions.creditCardId, id), eq(transactions.userId, userId)));
  await db
    .delete(invoices)
    .where(and(eq(invoices.creditCardId, id), eq(invoices.userId, userId)));
  await db
    .delete(creditCards)
    .where(and(eq(creditCards.id, id), eq(creditCards.userId, userId)));

  return c.json({ ok: true });
});

cardsRoutes.post('/invoices/:id/pay', async (c) => {
  const db = c.get('db');
  const userId = c.get('user').id;
  const id = c.req.param('id');

  const existing = await db
    .select()
    .from(invoices)
    .where(and(eq(invoices.id, id), eq(invoices.userId, userId)))
    .limit(1);

  if (existing.length === 0) {
    return c.json({ error: 'Fatura não encontrada' }, 404);
  }

  await db
    .update(invoices)
    .set({ paidCents: existing[0].totalCents, status: 'paid' })
    .where(and(eq(invoices.id, id), eq(invoices.userId, userId)));

  return c.json({ ok: true });
});
