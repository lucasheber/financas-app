const brlFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

export function assertCents(value: number, label = 'value'): void {
  if (!Number.isInteger(value)) {
    throw new Error(`Expected integer cents for ${label}, received ${value}`);
  }
}

export function formatBRL(cents: number): string {
  assertCents(cents, 'cents');
  return brlFormatter.format(cents / 100);
}

/**
 * Converte string monetária ("1.234,56", "-45.90", "R$ 150,00") para inteiro em centavos
 * sem usar aritmética de ponto flutuante.
 */
export function parseCurrencyToCents(raw: string): number {
  const cleaned = raw.replace(/[R$\s]/g, '').trim();
  if (!cleaned) {
    throw new Error('Empty currency string');
  }

  const isNegative = cleaned.startsWith('-');
  const unsigned = cleaned.replace(/^[+-]/, '');

  let normalized = unsigned;
  const hasComma = unsigned.includes(',');
  const hasDot = unsigned.includes('.');

  if (hasComma && hasDot) {
    // Decide decimal separator by the rightmost symbol
    if (unsigned.lastIndexOf(',') > unsigned.lastIndexOf('.')) {
      normalized = unsigned.replace(/\./g, '').replace(',', '.');
    } else {
      normalized = unsigned.replace(/,/g, '');
    }
  } else if (hasComma) {
    normalized = unsigned.replace(',', '.');
  }

  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) {
    throw new Error(`Invalid currency format: "${raw}"`);
  }

  const [wholePart, fracPart = ''] = normalized.split('.');
  const cents = Number(wholePart) * 100 + Number(fracPart.padEnd(2, '0'));
  return isNegative ? -cents : cents;
}

export function addCents(...values: number[]): number {
  let total = 0;
  for (const v of values) {
    assertCents(v);
    total += v;
  }
  return total;
}

/**
 * Divide um total em centavos em N parcelas inteiras.
 * Qualquer resto de centavos é aplicado de forma determinística na primeira parcela,
 * garantindo que a soma das parcelas seja exatamente igual ao total original.
 */
export function splitInstallmentsCents(totalCents: number, installments: number): number[] {
  assertCents(totalCents, 'totalCents');
  if (!Number.isInteger(installments) || installments <= 0) {
    throw new Error(`Installments must be a positive integer, received ${installments}`);
  }

  const base = Math.trunc(totalCents / installments);
  const remainder = totalCents - base * installments;

  return Array.from({ length: installments }, (_, idx) =>
    idx === 0 ? base + remainder : base
  );
}
