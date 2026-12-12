/**
 * Formatadores puros de data para exibição visual no padrão brasileiro (dd/MM/yyyy e MM/yyyy).
 * O armazenamento interno (domínio, API e banco) permanece em ISO (YYYY-MM-DD / YYYY-MM).
 */

/**
 * Converte "YYYY-MM-DD" (ou ISO timestamp "YYYY-MM-DDTHH:mm:ss...") em "dd/MM/yyyy".
 * Retorna a string original caso não siga o formato ISO esperado.
 */
export function formatIsoDateBR(isoDate: string): string {
  const datePart = isoDate.slice(0, 10);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(datePart);
  if (!match) return isoDate;
  const [, year, month, day] = match;
  return `${day}/${month}/${year}`;
}

/**
 * Converte "YYYY-MM" em "MM/yyyy" (ex: "2026-12" -> "12/2026").
 */
export function formatReferenceMonthBR(referenceMonth: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(referenceMonth.trim());
  if (!match) return referenceMonth;
  const [, year, month] = match;
  return `${month}/${year}`;
}
