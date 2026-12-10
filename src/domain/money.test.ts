import { describe, expect, it } from 'vitest';
import { addCents, formatBRL, parseCurrencyToCents, splitInstallmentsCents } from './money';

describe('money utilities (cents precision)', () => {
  it('formats cents to pt-BR BRL currency', () => {
    expect(formatBRL(15000).replace(/\u00a0/g, ' ')).toBe('R$ 150,00');
    expect(formatBRL(-4990).replace(/\u00a0/g, ' ')).toBe('-R$ 49,90');
  });

  it('parses Brazilian and OFX currency strings to exact integer cents', () => {
    expect(parseCurrencyToCents('R$ 1.234,56')).toBe(123456);
    expect(parseCurrencyToCents('-45.90')).toBe(-4590);
    expect(parseCurrencyToCents('2000')).toBe(200000);
    expect(parseCurrencyToCents('0,10')).toBe(10);
  });

  it('adds cents without floating point drift', () => {
    expect(addCents(10, 20)).toBe(30);
    expect(addCents(1999, 1, -500)).toBe(1500);
  });

  it('splits installments preserving exact sum with deterministic remainder on first installment', () => {
    const parts = splitInstallmentsCents(10000, 3);
    expect(parts).toEqual([3334, 3333, 3333]);
    expect(addCents(...parts)).toBe(10000);
  });
});
