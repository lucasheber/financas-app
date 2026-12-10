import { db } from '@/db/database';
import { resolveInvoicePeriod } from '@/domain/balances';
import type { CreditCard, Invoice } from '@/domain/types';
import { createId } from '@/lib/id';

/**
 * Busca ou cria a fatura correspondente à data da compra no cartão.
 * Compartilhado entre lançamentos manuais e importação OFX (DRY).
 */
export async function getOrCreateInvoiceForDate(
  card: CreditCard,
  purchaseDate: string
): Promise<Invoice> {
  const period = resolveInvoicePeriod(purchaseDate, card.closingDay, card.dueDay);
  const existing = await db.invoices
    .where('[creditCardId+referenceMonth]')
    .equals([card.id, period.referenceMonth])
    .first();

  if (existing) {
    return existing;
  }

  const invoice: Invoice = {
    id: createId(),
    creditCardId: card.id,
    referenceMonth: period.referenceMonth,
    closingDate: period.closingDate,
    dueDate: period.dueDate,
    status: 'open',
    totalCents: 0,
    paidCents: 0,
  };
  await db.invoices.add(invoice);
  return invoice;
}
