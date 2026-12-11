import { and, eq } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';
import { generateId } from '../auth/crypto';
import { debts } from '../db/schema';
import type { AppBindings } from '../types';

export const debtsRoutes = new Hono<AppBindings>();

const createDebtSchema = z.object({
  name: z.string().min(1).max(120),
  creditor: z.string().max(120).optional().default('Credor'),
  type: z.enum(['loan', 'financing', 'credit_card_revolving', 'personal', 'other']),
  originalAmountCents: z.number().int().min(0),
  remainingBalanceCents: z.number().int().min(0),
  interestRateMonthlyBps: z.number().int().min(0).max(100000),
  monthlyInstallmentCents: z.number().int().min(0),
  totalInstallments: z.number().int().min(1).max(600),
  paidInstallments: z.number().int().min(0).optional(),
  dueDay: z.number().int().min(1).max(31),
  notes: z.string().max(500).optional(),
});

const debtPaymentSchema = z.object({
  paymentCents: z.number().int().positive(),
  countAsInstallment: z.boolean().optional().default(true),
});

debtsRoutes.post('/', async (c) => {
  const parsed = createDebtSchema.safeParse(await c.req.json());
  if (!parsed.success) return c.json({ error: parsed.error.flatten() }, 400);

  const db = c.get('db');
  const userId = c.get('user').id;
  const input = parsed.data;
  const now = new Date().toISOString();

  const row = {
    id: generateId(),
    userId,
    name: input.name.trim(),
    creditor: input.creditor.trim() || 'Credor',
    type: input.type,
    originalAmountCents: input.originalAmountCents,
    remainingBalanceCents: input.remainingBalanceCents,
    interestRateMonthlyBps: input.interestRateMonthlyBps,
    monthlyInstallmentCents: input.monthlyInstallmentCents,
    totalInstallments: Math.max(1, input.totalInstallments),
    paidInstallments: Math.max(0, input.paidInstallments ?? 0),
    dueDay: Math.min(31, Math.max(1, input.dueDay)),
    status: input.remainingBalanceCents <= 0 ? 'paid_off' : 'active',
    notes: input.notes?.trim() || null,
    createdAt: now,
    updatedAt: now,
  };

  await db.insert(debts).values(row);
  return c.json(row, 201);
});

debtsRoutes.post('/:id/payments', async (c) => {
  const parsed = debtPaymentSchema.safeParse(await c.req.json());
  if (!parsed.success) return c.json({ error: parsed.error.flatten() }, 400);

  const db = c.get('db');
  const userId = c.get('user').id;
  const id = c.req.param('id');

  const existing = await db
    .select()
    .from(debts)
    .where(and(eq(debts.id, id), eq(debts.userId, userId)))
    .limit(1);

  if (existing.length === 0) return c.json({ error: 'Dívida não encontrada' }, 404);

  const debt = existing[0];
  const nextBalance = Math.max(0, debt.remainingBalanceCents - parsed.data.paymentCents);
  const nextPaid = parsed.data.countAsInstallment
    ? Math.min(debt.totalInstallments, debt.paidInstallments + 1)
    : debt.paidInstallments;

  await db
    .update(debts)
    .set({
      remainingBalanceCents: nextBalance,
      paidInstallments: nextPaid,
      status: nextBalance === 0 ? 'paid_off' : 'active',
      updatedAt: new Date().toISOString(),
    })
    .where(and(eq(debts.id, id), eq(debts.userId, userId)));

  return c.json({ ok: true });
});

debtsRoutes.delete('/:id', async (c) => {
  const db = c.get('db');
  const userId = c.get('user').id;
  const id = c.req.param('id');

  await db.delete(debts).where(and(eq(debts.id, id), eq(debts.userId, userId)));
  return c.json({ ok: true });
});
