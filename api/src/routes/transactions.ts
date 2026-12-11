import { and, eq } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';
import { generateId } from '../auth/crypto';
import { creditCards, invoices, recurringExpenses, transactions } from '../db/schema';
import type { AppBindings } from '../types';
import { getOrCreateInvoiceForDate } from '../utils/invoice';
import { addMonthsToIsoDate, splitInstallmentsCents } from '../utils/money';

export const transactionsRoutes = new Hono<AppBindings>();

const createTransactionSchema = z.object({
  type: z.enum([
    'income',
    'expense',
    'transfer',
    'invoice_payment',
    'investment_contribution',
    'investment_redemption',
  ]),
  amountCents: z.number().int().positive(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  description: z.string().min(1).max(200),
  accountId: z.string().optional(),
  creditCardId: z.string().optional(),
  categoryId: z.string().optional(),
  isRecurring: z.boolean().optional(),
  installments: z.number().int().min(1).max(60).optional(),
});

const createRecurringSchema = z.object({
  name: z.string().min(1).max(120),
  expectedAmountCents: z.number().int().positive(),
  dueDay: z.number().int().min(1).max(31),
  categoryId: z.string().optional(),
});

const toggleRecurringSchema = z.object({
  isActive: z.boolean(),
});

transactionsRoutes.post('/transactions', async (c) => {
  const parsed = createTransactionSchema.safeParse(await c.req.json());
  if (!parsed.success) return c.json({ error: parsed.error.flatten() }, 400);

  const db = c.get('db');
  const userId = c.get('user').id;
  const input = parsed.data;
  const now = new Date().toISOString();
  const installments = Math.max(1, input.installments ?? 1);

  if (input.creditCardId && input.type === 'expense') {
    const cards = await db
      .select()
      .from(creditCards)
      .where(and(eq(creditCards.id, input.creditCardId), eq(creditCards.userId, userId)))
      .limit(1);

    if (cards.length === 0) {
      return c.json({ error: 'Cartão de crédito não encontrado' }, 404);
    }

    const card = cards[0];
    const parts = splitInstallmentsCents(input.amountCents, installments);
    const groupId = installments > 1 ? generateId() : null;

    for (let idx = 0; idx < parts.length; idx += 1) {
      const installmentDate = addMonthsToIsoDate(input.date, idx);
      const invoice = await getOrCreateInvoiceForDate(db, userId, card, installmentDate);
      const partAmount = parts[idx];

      await db.insert(transactions).values({
        id: generateId(),
        userId,
        accountId: null,
        creditCardId: card.id,
        invoiceId: invoice.id,
        piggyBankId: null,
        type: 'expense',
        amountCents: partAmount,
        date: installmentDate,
        description:
          installments > 1
            ? `${input.description.trim()} (${idx + 1}/${installments})`
            : input.description.trim(),
        categoryId: input.categoryId || null,
        status: 'cleared',
        isRecurring: Boolean(input.isRecurring),
        recurringExpenseId: null,
        installmentGroupId: groupId,
        installmentNumber: installments > 1 ? idx + 1 : null,
        totalInstallments: installments > 1 ? installments : null,
        transferPeerId: null,
        fitId: null,
        importHash: null,
        importBatchId: null,
        notes: null,
        createdAt: now,
        updatedAt: now,
      });

      await db
        .update(invoices)
        .set({ totalCents: invoice.totalCents + partAmount })
        .where(and(eq(invoices.id, invoice.id), eq(invoices.userId, userId)));
    }

    return c.json({ ok: true }, 201);
  }

  await db.insert(transactions).values({
    id: generateId(),
    userId,
    accountId: input.accountId || null,
    creditCardId: null,
    invoiceId: null,
    piggyBankId: null,
    type: input.type,
    amountCents: input.amountCents,
    date: input.date,
    description: input.description.trim(),
    categoryId: input.categoryId || null,
    status: 'cleared',
    isRecurring: Boolean(input.isRecurring),
    recurringExpenseId: null,
    installmentGroupId: null,
    installmentNumber: null,
    totalInstallments: null,
    transferPeerId: null,
    fitId: null,
    importHash: null,
    importBatchId: null,
    notes: null,
    createdAt: now,
    updatedAt: now,
  });

  return c.json({ ok: true }, 201);
});

transactionsRoutes.delete('/transactions/:id', async (c) => {
  const db = c.get('db');
  const userId = c.get('user').id;
  const id = c.req.param('id');

  const existing = await db
    .select()
    .from(transactions)
    .where(and(eq(transactions.id, id), eq(transactions.userId, userId)))
    .limit(1);

  if (existing.length === 0) return c.json({ ok: true });

  const tx = existing[0];
  if (tx.invoiceId) {
    const invs = await db
      .select()
      .from(invoices)
      .where(and(eq(invoices.id, tx.invoiceId), eq(invoices.userId, userId)))
      .limit(1);

    if (invs.length > 0) {
      await db
        .update(invoices)
        .set({ totalCents: Math.max(0, invs[0].totalCents - tx.amountCents) })
        .where(and(eq(invoices.id, invs[0].id), eq(invoices.userId, userId)));
    }
  }

  await db.delete(transactions).where(and(eq(transactions.id, id), eq(transactions.userId, userId)));
  return c.json({ ok: true });
});

transactionsRoutes.post('/recurring-expenses', async (c) => {
  const parsed = createRecurringSchema.safeParse(await c.req.json());
  if (!parsed.success) return c.json({ error: parsed.error.flatten() }, 400);

  const db = c.get('db');
  const userId = c.get('user').id;
  const input = parsed.data;
  const now = new Date().toISOString();

  const row = {
    id: generateId(),
    userId,
    name: input.name.trim(),
    categoryId: input.categoryId || null,
    expectedAmountCents: input.expectedAmountCents,
    dueDay: input.dueDay,
    accountId: null,
    creditCardId: null,
    isActive: true,
    createdAt: now,
    updatedAt: now,
  };

  await db.insert(recurringExpenses).values(row);
  return c.json(row, 201);
});

transactionsRoutes.patch('/recurring-expenses/:id/toggle', async (c) => {
  const parsed = toggleRecurringSchema.safeParse(await c.req.json());
  if (!parsed.success) return c.json({ error: parsed.error.flatten() }, 400);

  const db = c.get('db');
  const userId = c.get('user').id;
  const id = c.req.param('id');

  await db
    .update(recurringExpenses)
    .set({ isActive: parsed.data.isActive, updatedAt: new Date().toISOString() })
    .where(and(eq(recurringExpenses.id, id), eq(recurringExpenses.userId, userId)));

  return c.json({ ok: true });
});

transactionsRoutes.delete('/recurring-expenses/:id', async (c) => {
  const db = c.get('db');
  const userId = c.get('user').id;
  const id = c.req.param('id');

  await db
    .delete(recurringExpenses)
    .where(and(eq(recurringExpenses.id, id), eq(recurringExpenses.userId, userId)));

  return c.json({ ok: true });
});
