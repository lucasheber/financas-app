/**
 * Helpers monetários e de datas puros em centavos inteiros (paridade com src/domain/).
 */

export function splitInstallmentsCents(totalCents: number, installments: number): number[] {
  if (!Number.isInteger(totalCents) || totalCents <= 0) {
    throw new Error('totalCents deve ser um inteiro positivo.');
  }
  if (!Number.isInteger(installments) || installments <= 0) {
    throw new Error('installments deve ser um inteiro positivo.');
  }
  const base = Math.floor(totalCents / installments);
  const remainder = totalCents - base * installments;
  return Array.from({ length: installments }, (_, idx) => (idx === 0 ? base + remainder : base));
}

export function addMonthsToIsoDate(isoDate: string, monthsToAdd: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const totalMonths = y * 12 + (m - 1) + monthsToAdd;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonth = (totalMonths % 12) + 1;
  const maxDay = new Date(targetYear, targetMonth, 0).getDate();
  const clampedDay = Math.min(d, maxDay);
  return `${targetYear}-${String(targetMonth).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;
}

export function buildInvoicePeriodForReferenceMonth(
  referenceMonth: string,
  closingDay: number,
  dueDay: number
): { referenceMonth: string; closingDate: string; dueDate: string } {
  const [refYear, refMonth] = referenceMonth.split('-').map(Number);

  const maxCloseDay = new Date(refYear, refMonth, 0).getDate();
  const closingDate = `${refYear}-${String(refMonth).padStart(2, '0')}-${String(
    Math.min(closingDay, maxCloseDay)
  ).padStart(2, '0')}`;

  let dueYear = refYear;
  let dueMonth = refMonth;
  if (dueDay < closingDay) {
    dueMonth += 1;
    if (dueMonth > 12) {
      dueMonth = 1;
      dueYear += 1;
    }
  }

  const maxDueDay = new Date(dueYear, dueMonth, 0).getDate();
  const dueDate = `${dueYear}-${String(dueMonth).padStart(2, '0')}-${String(
    Math.min(dueDay, maxDueDay)
  ).padStart(2, '0')}`;

  return {
    referenceMonth: `${refYear}-${String(refMonth).padStart(2, '0')}`,
    closingDate,
    dueDate,
  };
}

export function resolveInvoicePeriod(
  purchaseDateIso: string,
  closingDay: number,
  dueDay: number
): { referenceMonth: string; closingDate: string; dueDate: string } {
  const [year, month, day] = purchaseDateIso.split('-').map(Number);
  let refYear = year;
  let refMonth = month;

  // Compras no dia do fechamento ou depois entram na fatura do mês seguinte (paridade com src/domain/balances.ts)
  if (day >= closingDay) {
    refMonth += 1;
    if (refMonth > 12) {
      refMonth = 1;
      refYear += 1;
    }
  }

  return buildInvoicePeriodForReferenceMonth(
    `${refYear}-${String(refMonth).padStart(2, '0')}`,
    closingDay,
    dueDay
  );
}
