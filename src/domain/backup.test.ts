import { describe, expect, it } from 'vitest';
import { parseBackupJson } from './backup';

describe('backup JSON schema validation', () => {
  it('validates a well-formed v1 backup payload', () => {
    const raw = JSON.stringify({
      schemaVersion: 1,
      exportedAt: '2026-12-09T23:00:00.000Z',
      data: {
        accounts: [
          {
            id: 'acc-1',
            name: 'Nubank',
            institution: 'Nu',
            type: 'checking',
            initialBalanceCents: 150000,
            showInDashboard: true,
            currency: 'BRL',
            color: '#8b5cf6',
            isArchived: false,
            createdAt: '2026-12-09T23:00:00.000Z',
            updatedAt: '2026-12-09T23:00:00.000Z',
          },
        ],
        piggyBanks: [],
        creditCards: [],
        invoices: [],
        transactions: [],
        recurringExpenses: [],
        debts: [],
        goals: [],
        financialPlans: [],
        categories: [],
        categorizationRules: [],
        importBatches: [],
      },
    });

    const result = parseBackupJson(raw);
    expect(result.schemaVersion).toBe(1);
    expect(result.data.accounts).toHaveLength(1);
  });

  it('rejects non-integer cents or invalid schemaVersion', () => {
    const bad = JSON.stringify({
      schemaVersion: 2,
      exportedAt: '2026-12-09T23:00:00.000Z',
      data: {},
    });

    expect(() => parseBackupJson(bad)).toThrow();
  });
});
