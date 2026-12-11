import { and, eq } from 'drizzle-orm';
import { generateId } from '../auth/crypto';
import type { Database } from '../db/client';
import { invoices } from '../db/schema';
import { resolveInvoicePeriod } from './money';

export async function getOrCreateInvoiceForDate(
  db: Database,
  userId: string,
  card: { id: string; closingDay: number; dueDay: number },
  purchaseDateIso: string
) {
  const period = resolveInvoicePeriod(purchaseDateIso, card.closingDay, card.dueDay);

  const existing = await db
    .select()
    .from(invoices)
    .where(
      and(
        eq(invoices.userId, userId),
        eq(invoices.creditCardId, card.id),
        eq(invoices.referenceMonth, period.referenceMonth)
      )
    )
    .limit(1);

  if (existing.length > 0) {
    return existing[0];
  }

  const created = {
    id: generateId(),
    userId,
    creditCardId: card.id,
    referenceMonth: period.referenceMonth,
    closingDate: period.closingDate,
    dueDate: period.dueDate,
    status: 'open',
    totalCents: 0,
    paidCents: 0,
  };

  await db.insert(invoices).values(created);
  return created;
}
