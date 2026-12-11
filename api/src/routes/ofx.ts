import { and, eq } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';
import { generateId } from '../auth/crypto';
import { creditCards, importBatches, invoices, transactions } from '../db/schema';
import type { AppBindings } from '../types';
import { getOrCreateInvoiceForDate } from '../utils/invoice';

export const ofxRoutes = new Hono<AppBindings>();

const ofxItemSchema = z.object({
  selected: z.boolean(),
  isDuplicate: z.boolean(),
  suggestedType: z.enum([
    'income',
    'expense',
    'transfer',
    'invoice_payment',
    'investment_contribution',
    'investment_redemption',
  ]),
  amountCents: z.number().int().positive(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  description: z.string().min(1).max(300),
  categoryId: z.string().optional(),
  isRecurring: z.boolean(),
  installmentNumber: z.number().int().optional(),
  totalInstallments: z.number().int().optional(),
  fitId: z.string().optional(),
  importHash: z.string().min(1),
});

const commitOfxSchema = z.object({
  fileName: z.string().min(1).max(200),
  targetType: z.enum(['account', 'credit_card']),
  targetId: z.string().min(1),
  items: z.array(ofxItemSchema),
});

ofxRoutes.post('/import', async (c) => {
  const parsed = commitOfxSchema.safeParse(await c.req.json());
  if (!parsed.success) return c.json({ error: parsed.error.flatten() }, 400);

  const db = c.get('db');
  const userId = c.get('user').id;
  const { fileName, targetType, targetId, items } = parsed.data;
  const now = new Date().toISOString();
  const batchId = generateId();

  const selectedItems = items.filter((i) => i.selected);
  const duplicateCount = items.filter((i) => i.isDuplicate).length;

  let card: typeof creditCards.$inferSelect | undefined;
  if (targetType === 'credit_card') {
    const found = await db
      .select()
      .from(creditCards)
      .where(and(eq(creditCards.id, targetId), eq(creditCards.userId, userId)))
      .limit(1);
    if (found.length === 0) {
      return c.json({ error: 'Cartão de crédito destino não encontrado' }, 404);
    }
    card = found[0];
  }

  const batch = {
    id: batchId,
    userId,
    fileName,
    targetType,
    targetId,
    importedAt: now,
    totalParsed: items.length,
    importedCount: selectedItems.length,
    duplicateCount,
    errorCount: 0,
  };

  await db.insert(importBatches).values(batch);

  for (const item of selectedItems) {
    let invoiceId: string | null = null;

    if (card && item.suggestedType === 'expense') {
      const inv = await getOrCreateInvoiceForDate(db, userId, card, item.date);
      invoiceId = inv.id;
      await db
        .update(invoices)
        .set({ totalCents: inv.totalCents + item.amountCents })
        .where(and(eq(invoices.id, inv.id), eq(invoices.userId, userId)));
    }

    await db.insert(transactions).values({
      id: generateId(),
      userId,
      accountId: targetType === 'account' ? targetId : null,
      creditCardId: targetType === 'credit_card' ? targetId : null,
      invoiceId,
      piggyBankId: null,
      type: item.suggestedType,
      amountCents: item.amountCents,
      date: item.date,
      description: item.description,
      categoryId: item.categoryId ?? null,
      status: 'cleared',
      isRecurring: item.isRecurring,
      recurringExpenseId: null,
      installmentGroupId: null,
      installmentNumber: item.installmentNumber ?? null,
      totalInstallments: item.totalInstallments ?? null,
      transferPeerId: null,
      fitId: item.fitId || null,
      importHash: item.importHash,
      importBatchId: batchId,
      notes: null,
      createdAt: now,
      updatedAt: now,
    });
  }

  return c.json(batch, 201);
});

ofxRoutes.delete('/batches/:id', async (c) => {
  const db = c.get('db');
  const userId = c.get('user').id;
  const batchId = c.req.param('id');

  const txs = await db
    .select()
    .from(transactions)
    .where(and(eq(transactions.importBatchId, batchId), eq(transactions.userId, userId)));

  for (const tx of txs) {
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
  }

  await db
    .delete(transactions)
    .where(and(eq(transactions.importBatchId, batchId), eq(transactions.userId, userId)));
  await db
    .delete(importBatches)
    .where(and(eq(importBatches.id, batchId), eq(importBatches.userId, userId)));

  return c.json({ ok: true });
});
