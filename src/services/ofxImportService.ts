import { db } from '@/db/database';
import { resolveInvoicePeriod } from '@/domain/balances';
import type { ReconciledOfxItem } from '@/domain/ofx/parser';
import type { ImportBatch, Invoice, Transaction } from '@/domain/types';

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export async function commitOfxImport(params: {
  fileName: string;
  targetType: 'account' | 'credit_card';
  targetId: string;
  items: ReconciledOfxItem[];
}): Promise<ImportBatch> {
  const { fileName, targetType, targetId, items } = params;
  const now = new Date().toISOString();
  const batchId = createId();

  const selectedItems = items.filter((i) => i.selected);
  const duplicateCount = items.filter((i) => i.isDuplicate).length;

  const batch: ImportBatch = {
    id: batchId,
    fileName,
    targetType,
    targetId,
    importedAt: now,
    totalParsed: items.length,
    importedCount: selectedItems.length,
    duplicateCount,
    errorCount: 0,
  };

  await db.transaction(
    'rw',
    [db.importBatches, db.transactions, db.invoices, db.creditCards],
    async () => {
      await db.importBatches.add(batch);

      const card = targetType === 'credit_card' ? await db.creditCards.get(targetId) : undefined;
      if (targetType === 'credit_card' && !card) {
        throw new Error('Cartão de crédito destino não encontrado.');
      }

      for (const item of selectedItems) {
        let invoiceId: string | undefined;

        if (card && item.suggestedType === 'expense') {
          const period = resolveInvoicePeriod(item.date, card.closingDay, card.dueDay);
          let inv = await db.invoices
            .where('[creditCardId+referenceMonth]')
            .equals([card.id, period.referenceMonth])
            .first();

          if (!inv) {
            inv = {
              id: createId(),
              creditCardId: card.id,
              referenceMonth: period.referenceMonth,
              closingDate: period.closingDate,
              dueDate: period.dueDate,
              status: 'open',
              totalCents: 0,
              paidCents: 0,
            } satisfies Invoice;
            await db.invoices.add(inv);
          }

          invoiceId = inv.id;
          await db.invoices.update(inv.id, {
            totalCents: inv.totalCents + item.amountCents,
          });
        }

        const tx: Transaction = {
          id: createId(),
          accountId: targetType === 'account' ? targetId : undefined,
          creditCardId: targetType === 'credit_card' ? targetId : undefined,
          invoiceId,
          type: item.suggestedType,
          amountCents: item.amountCents,
          date: item.date,
          description: item.description,
          categoryId: item.categoryId,
          status: 'cleared',
          isRecurring: item.isRecurring,
          installmentNumber: item.installmentNumber,
          totalInstallments: item.totalInstallments,
          fitId: item.fitId || undefined,
          importHash: item.importHash,
          importBatchId: batchId,
          createdAt: now,
          updatedAt: now,
        };

        await db.transactions.add(tx);
      }
    }
  );

  return batch;
}

export async function undoImportBatch(batchId: string): Promise<void> {
  await db.transaction('rw', [db.importBatches, db.transactions, db.invoices], async () => {
    const txs = await db.transactions.where('importBatchId').equals(batchId).toArray();

    for (const tx of txs) {
      if (tx.invoiceId) {
        const inv = await db.invoices.get(tx.invoiceId);
        if (inv) {
          await db.invoices.update(inv.id, {
            totalCents: Math.max(0, inv.totalCents - tx.amountCents),
          });
        }
      }
    }

    await db.transactions.where('importBatchId').equals(batchId).delete();
    await db.importBatches.delete(batchId);
  });
}
