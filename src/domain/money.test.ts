import { describe, expect, it } from 'vitest';
import {
  addCents,
  formatBRL,
  formatCentsToInput,
  formatCurrencyInputOnBlur,
  parseCurrencyToCents,
  sanitizeCurrencyInput,
  splitInstallmentsCents,
} from './money';

describe('money utilities (cents precision)', () => {
  it('formats cents to pt-BR BRL currency', () => {
    expect(formatBRL(15000).replace(/\u00a0/g, ' ')).toBe('R$ 150,00');
    expect(formatBRL(-4990).replace(/\u00a0/g, ' ')).toBe('-R$ 49,90');
  });

  it('parses Brazilian and OFX currency strings to exact integer cents', () => {
    expect(parseCurrencyToCents('200')).toBe(20000);
    expect(parseCurrencyToCents('200,50')).toBe(20050);
    expect(parseCurrencyToCents('1.200')).toBe(120000);
    expect(parseCurrencyToCents('1.200,00')).toBe(120000);
    expect(parseCurrencyToCents('R$ 1.234,56')).toBe(123456);
    expect(parseCurrencyToCents('-45.90')).toBe(-4590);
    expect(parseCurrencyToCents('2000')).toBe(200000);
    expect(parseCurrencyToCents('0,50')).toBe(50);
    expect(parseCurrencyToCents('0,10')).toBe(10);
  });

  it('sanitizes and formats currency input naturally without inflating 200 to 2000', () => {
    expect(sanitizeCurrencyInput('200')).toBe('200');
    expect(sanitizeCurrencyInput('R$ 200,509')).toBe('200,50');
    expect(sanitizeCurrencyInput('-150,25', true)).toBe('-150,25');
    expect(sanitizeCurrencyInput('-150,25', false)).toBe('150,25');

    expect(formatCurrencyInputOnBlur('200')).toBe('200,00');
    expect(formatCurrencyInputOnBlur('1500')).toBe('1.500,00');
    expect(formatCurrencyInputOnBlur('1.200,5')).toBe('1.200,50');
    expect(formatCurrencyInputOnBlur('')).toBe('');
    expect(formatCentsToInput(20000)).toBe('200,00');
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
