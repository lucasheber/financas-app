import { describe, expect, it } from 'vitest';
import { formatIsoDateBR, formatReferenceMonthBR } from './dates';

describe('date display formatters (pt-BR)', () => {
  it('formats ISO date YYYY-MM-DD and ISO timestamps to dd/MM/yyyy', () => {
    expect(formatIsoDateBR('2026-12-11')).toBe('11/12/2026');
    expect(formatIsoDateBR('2026-01-05T14:30:00.000Z')).toBe('05/01/2026');
    expect(formatIsoDateBR('invalido')).toBe('invalido');
  });

  it('formats referenceMonth YYYY-MM to MM/yyyy', () => {
    expect(formatReferenceMonthBR('2026-12')).toBe('12/2026');
    expect(formatReferenceMonthBR('2027-01')).toBe('01/2027');
    expect(formatReferenceMonthBR('outro')).toBe('outro');
  });
});
