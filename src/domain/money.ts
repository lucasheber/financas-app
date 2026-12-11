const brlFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

const brlInputFormatter = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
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
 * Formata centavos inteiros para exibição editável em inputs BRL (ex: 123456 -> "1.234,56").
 */
export function formatCentsToInput(cents: number): string {
  assertCents(cents, 'cents');
  return brlInputFormatter.format(cents / 100);
}

/**
 * Converte string monetária ("200", "1.200", "1.234,56", "-45.90", "R$ 150,00") para inteiro em centavos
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
  } else if (hasDot && /^\d{1,3}(\.\d{3})+$/.test(unsigned)) {
    // Formato brasileiro de milhar sem vírgula (ex: "1.200" ou "1.250.000")
    normalized = unsigned.replace(/\./g, '');
  }

  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) {
    throw new Error(`Invalid currency format: "${raw}"`);
  }

  const [wholePart, fracPart = ''] = normalized.split('.');
  const cents = Number(wholePart) * 100 + Number(fracPart.padEnd(2, '0'));
  return isNegative ? -cents : cents;
}

/**
 * Sanitiza digitação em campo monetário BRL permitindo digitação natural
 * (ex: "200" = R$ 200,00; "200,50" = R$ 200,50; "1.200,00" = R$ 1.200,00).
 */
export function sanitizeCurrencyInput(raw: string, allowNegative = false): string {
  const trimmed = raw.replace(/[R$\s]/g, '');
  if (!trimmed) return '';

  const isNeg = allowNegative && trimmed.startsWith('-');
  const body = trimmed.replace(/[^0-9.,]/g, '');

  const firstComma = body.indexOf(',');
  let sanitized = body;
  if (firstComma !== -1) {
    const intPart = body.slice(0, firstComma).replace(/,/g, '');
    const decPart = body
      .slice(firstComma + 1)
      .replace(/[.,]/g, '')
      .slice(0, 2);
    sanitized = `${intPart},${decPart}`;
  }

  return isNeg ? `-${sanitized}` : sanitized;
}

/**
 * Formata o valor digitado ao sair do campo (blur) para padrão BRL ("200" -> "200,00", "1500" -> "1.500,00").
 */
export function formatCurrencyInputOnBlur(raw: string, allowNegative = false): string {
  const trimmed = raw.trim();
  if (!trimmed || trimmed === '-') return '';
  try {
    const cents = parseCurrencyToCents(trimmed);
    if (!allowNegative && cents < 0) {
      return formatCentsToInput(Math.abs(cents));
    }
    return formatCentsToInput(cents);
  } catch {
    return trimmed;
  }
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
