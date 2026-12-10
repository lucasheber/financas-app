import { z } from 'zod';

const isoString = z.string().min(1);
const intCents = z.number().int();

export const backupSchema = z.object({
  schemaVersion: z.literal(1),
  exportedAt: isoString,
  data: z.object({
    accounts: z.array(
      z.object({
        id: z.string(),
        name: z.string(),
        institution: z.string(),
        type: z.enum(['checking', 'savings', 'cash', 'investment']),
        initialBalanceCents: intCents,
        showInDashboard: z.boolean(),
        currency: z.literal('BRL'),
        bankCode: z.string().optional(),
        accountNumber: z.string().optional(),
        color: z.string(),
        isArchived: z.boolean(),
        createdAt: isoString,
        updatedAt: isoString,
      })
    ),
    piggyBanks: z.array(
      z.object({
        id: z.string(),
        accountId: z.string(),
        name: z.string(),
        balanceCents: intCents,
        yieldLabel: z.string().optional(),
        expectedAnnualReturnBps: z.number().int().optional(),
        showInDashboard: z.boolean(),
        icon: z.string(),
        color: z.string(),
        isArchived: z.boolean(),
        createdAt: isoString,
        updatedAt: isoString,
      })
    ),
    creditCards: z.array(
      z.object({
        id: z.string(),
        name: z.string(),
        institution: z.string(),
        limitCents: intCents,
        closingDay: z.number().int().min(1).max(31),
        dueDay: z.number().int().min(1).max(31),
        paymentAccountId: z.string().optional(),
        lastFourDigits: z.string().optional(),
        color: z.string(),
        isArchived: z.boolean(),
        createdAt: isoString,
        updatedAt: isoString,
      })
    ),
    invoices: z.array(
      z.object({
        id: z.string(),
        creditCardId: z.string(),
        referenceMonth: z.string(),
        closingDate: z.string(),
        dueDate: z.string(),
        status: z.enum(['open', 'closed', 'paid', 'partial']),
        totalCents: intCents,
        paidCents: intCents,
      })
    ),
    transactions: z.array(
      z.object({
        id: z.string(),
        accountId: z.string().optional(),
        creditCardId: z.string().optional(),
        invoiceId: z.string().optional(),
        piggyBankId: z.string().optional(),
        type: z.enum([
          'income',
          'expense',
          'transfer',
          'invoice_payment',
          'investment_contribution',
          'investment_redemption',
        ]),
        amountCents: intCents,
        date: z.string(),
        description: z.string(),
        categoryId: z.string().optional(),
        status: z.enum(['cleared', 'pending']),
        isRecurring: z.boolean(),
        recurringExpenseId: z.string().optional(),
        installmentGroupId: z.string().optional(),
        installmentNumber: z.number().int().optional(),
        totalInstallments: z.number().int().optional(),
        transferPeerId: z.string().optional(),
        fitId: z.string().optional(),
        importHash: z.string().optional(),
        importBatchId: z.string().optional(),
        notes: z.string().optional(),
        createdAt: isoString,
        updatedAt: isoString,
      })
    ),
    recurringExpenses: z.array(
      z.object({
        id: z.string(),
        name: z.string(),
        categoryId: z.string().optional(),
        expectedAmountCents: intCents,
        dueDay: z.number().int().min(1).max(31),
        accountId: z.string().optional(),
        creditCardId: z.string().optional(),
        isActive: z.boolean(),
        createdAt: isoString,
        updatedAt: isoString,
      })
    ),
    debts: z.array(z.any()),
    goals: z.array(z.any()),
    financialPlans: z.array(z.any()),
    categories: z.array(z.any()),
    categorizationRules: z.array(z.any()),
    importBatches: z.array(z.any()),
  }),
});

export type BackupPayload = z.infer<typeof backupSchema>;

export function parseBackupJson(rawJson: string): BackupPayload {
  const parsed = JSON.parse(rawJson);
  return backupSchema.parse(parsed);
}
