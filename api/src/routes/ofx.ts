import { and, eq } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';
import { generateId } from '../auth/crypto';
import { creditCards, importBatches, invoices, transactions } from '../db/schema';
import type { AppBindings } from '../types';
import {
  getOrCreateInvoiceForDate,
  getOrCreateInvoiceForReferenceMonth,
} from '../utils/invoice';
import { resolveInvoicePeriod } from '../utils/money';

export const ofxRoutes = new Hono<AppBindings>();

const BULK_INSERT_CHUNK_SIZE = 100;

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
  invoiceReferenceMonth: z
    .string()
    .regex(/^\d{4}-\d{2}$/)
    .optional(),
  items: z.array(ofxItemSchema),
});

ofxRoutes.post('/import', async (c) => {
  const parsed = commitOfxSchema.safeParse(await c.req.json());
  if (!parsed.success) return c.json({ error: parsed.error.flatten() }, 400);

  const db = c.get('db');
  const userId = c.get('user').id;
  const { fileName, targetType, targetId, invoiceReferenceMonth, items } = parsed.data;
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

  // 1. Resolver faturas únicas em memória (evita N queries no loop e respeita limite de 50 subrequests do Workers)
  const invoiceByMonth = new Map<string, typeof invoices.$inferSelect>();
  const invoiceDeltaById = new Map<string, number>();

  if (card) {
    if (invoiceReferenceMonth) {
      // Quando o usuário confirma/detecta a fatura do arquivo OFX, 100% das despesas vão para ela
      const inv = await getOrCreateInvoiceForReferenceMonth(db, userId, card, invoiceReferenceMonth);
      invoiceByMonth.set(invoiceReferenceMonth, inv);
    } else {
      const sampleDateByMonth = new Map<string, string>();
      for (const item of selectedItems) {
        if (item.suggestedType !== 'expense') continue;
        const { referenceMonth } = resolveInvoicePeriod(item.date, card.closingDay, card.dueDay);
        if (!sampleDateByMonth.has(referenceMonth)) {
          sampleDateByMonth.set(referenceMonth, item.date);
        }
      }

      for (const [referenceMonth, sampleDate] of sampleDateByMonth.entries()) {
        const inv = await getOrCreateInvoiceForDate(db, userId, card, sampleDate);
        invoiceByMonth.set(referenceMonth, inv);
      }
    }
  }

  // 2. Montar todos os lançamentos em memória e acumular totais por fatura
  const txRows: Array<typeof transactions.$inferInsert> = selectedItems.map((item) => {
    let invoiceId: string | null = null;

    if (card && item.suggestedType === 'expense') {
      const targetMonth =
        invoiceReferenceMonth ?? resolveInvoicePeriod(item.date, card.closingDay, card.dueDay).referenceMonth;
      const inv = invoiceByMonth.get(targetMonth);
      if (inv) {
        invoiceId = inv.id;
        invoiceDeltaById.set(inv.id, (invoiceDeltaById.get(inv.id) ?? 0) + item.amountCents);
      }
    }

    return {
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
    };
  });

  // 3. Persistir lote + bulk insert de transações + 1 update por fatura afetada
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

  for (let i = 0; i < txRows.length; i += BULK_INSERT_CHUNK_SIZE) {
    const chunk = txRows.slice(i, i + BULK_INSERT_CHUNK_SIZE);
    await db.insert(transactions).values(chunk);
  }

  for (const inv of invoiceByMonth.values()) {
    const addedCents = invoiceDeltaById.get(inv.id) ?? 0;
    if (addedCents > 0) {
      await db
        .update(invoices)
        .set({ totalCents: inv.totalCents + addedCents })
        .where(and(eq(invoices.id, inv.id), eq(invoices.userId, userId)));
    }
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

  // Agrupa abatimentos por fatura em memória (1 query por fatura única em vez de N queries)
  const subtractByInvoiceId = new Map<string, number>();
  for (const tx of txs) {
    if (tx.invoiceId) {
      subtractByInvoiceId.set(
        tx.invoiceId,
        (subtractByInvoiceId.get(tx.invoiceId) ?? 0) + tx.amountCents
      );
    }
  }

  for (const [invoiceId, subtractCents] of subtractByInvoiceId.entries()) {
    const invs = await db
      .select()
      .from(invoices)
      .where(and(eq(invoices.id, invoiceId), eq(invoices.userId, userId)))
      .limit(1);
    if (invs.length > 0) {
      await db
        .update(invoices)
        .set({ totalCents: Math.max(0, invs[0].totalCents - subtractCents) })
        .where(and(eq(invoices.id, invs[0].id), eq(invoices.userId, userId)));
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
