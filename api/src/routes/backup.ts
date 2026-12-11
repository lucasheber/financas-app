import { eq } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';
import {
  accounts,
  categories,
  categorizationRules,
  creditCards,
  debts,
  financialPlans,
  goals,
  importBatches,
  invoices,
  piggyBanks,
  recurringExpenses,
  transactions,
} from '../db/schema';
import type { AppBindings } from '../types';

export const backupRoutes = new Hono<AppBindings>();

const backupSchema = z.object({
  schemaVersion: z.literal(1),
  exportedAt: z.string(),
  data: z.object({
    accounts: z.array(z.record(z.any())).default([]),
    piggyBanks: z.array(z.record(z.any())).default([]),
    creditCards: z.array(z.record(z.any())).default([]),
    invoices: z.array(z.record(z.any())).default([]),
    transactions: z.array(z.record(z.any())).default([]),
    recurringExpenses: z.array(z.record(z.any())).default([]),
    debts: z.array(z.record(z.any())).default([]),
    goals: z.array(z.record(z.any())).default([]),
    financialPlans: z.array(z.record(z.any())).default([]),
    categories: z.array(z.record(z.any())).default([]),
    categorizationRules: z.array(z.record(z.any())).default([]),
    importBatches: z.array(z.record(z.any())).default([]),
  }),
});

backupRoutes.get('/export', async (c) => {
  const db = c.get('db');
  const userId = c.get('user').id;

  const [
    userAccounts,
    userPiggyBanks,
    userCreditCards,
    userInvoices,
    userTransactions,
    userRecurringExpenses,
    userDebts,
    userGoals,
    userFinancialPlans,
    userCategories,
    userRules,
    userImportBatches,
  ] = await Promise.all([
    db.select().from(accounts).where(eq(accounts.userId, userId)),
    db.select().from(piggyBanks).where(eq(piggyBanks.userId, userId)),
    db.select().from(creditCards).where(eq(creditCards.userId, userId)),
    db.select().from(invoices).where(eq(invoices.userId, userId)),
    db.select().from(transactions).where(eq(transactions.userId, userId)),
    db.select().from(recurringExpenses).where(eq(recurringExpenses.userId, userId)),
    db.select().from(debts).where(eq(debts.userId, userId)),
    db.select().from(goals).where(eq(goals.userId, userId)),
    db.select().from(financialPlans).where(eq(financialPlans.userId, userId)),
    db.select().from(categories).where(eq(categories.userId, userId)),
    db.select().from(categorizationRules).where(eq(categorizationRules.userId, userId)),
    db.select().from(importBatches).where(eq(importBatches.userId, userId)),
  ]);

  const stripUserId = <T extends { userId?: string }>(rows: T[]) =>
    rows.map(({ userId: _ignored, ...rest }) => rest);

  return c.json({
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    data: {
      accounts: stripUserId(userAccounts),
      piggyBanks: stripUserId(userPiggyBanks),
      creditCards: stripUserId(userCreditCards),
      invoices: stripUserId(userInvoices),
      transactions: stripUserId(userTransactions),
      recurringExpenses: stripUserId(userRecurringExpenses),
      debts: stripUserId(userDebts),
      goals: stripUserId(userGoals),
      financialPlans: stripUserId(userFinancialPlans),
      categories: stripUserId(userCategories),
      categorizationRules: stripUserId(userRules),
      importBatches: stripUserId(userImportBatches),
    },
  });
});

backupRoutes.post('/import', async (c) => {
  const parsed = backupSchema.safeParse(await c.req.json());
  if (!parsed.success) {
    return c.json({ error: 'Arquivo de backup inválido', details: parsed.error.flatten() }, 400);
  }

  const db = c.get('db');
  const userId = c.get('user').id;
  const { data } = parsed.data;

  // Limpa apenas os dados do usuário autenticado (isolamento total)
  await Promise.all([
    db.delete(transactions).where(eq(transactions.userId, userId)),
    db.delete(invoices).where(eq(invoices.userId, userId)),
    db.delete(piggyBanks).where(eq(piggyBanks.userId, userId)),
    db.delete(accounts).where(eq(accounts.userId, userId)),
    db.delete(creditCards).where(eq(creditCards.userId, userId)),
    db.delete(recurringExpenses).where(eq(recurringExpenses.userId, userId)),
    db.delete(debts).where(eq(debts.userId, userId)),
    db.delete(goals).where(eq(goals.userId, userId)),
    db.delete(financialPlans).where(eq(financialPlans.userId, userId)),
    db.delete(categories).where(eq(categories.userId, userId)),
    db.delete(categorizationRules).where(eq(categorizationRules.userId, userId)),
    db.delete(importBatches).where(eq(importBatches.userId, userId)),
  ]);

  const withUser = <T extends Record<string, unknown>>(items: T[]) =>
    items.map((item) => ({ ...item, userId }));

  if (data.accounts.length > 0) {
    await db
      .insert(accounts)
      .values(withUser(data.accounts) as Array<typeof accounts.$inferInsert>);
  }
  if (data.piggyBanks.length > 0) {
    await db
      .insert(piggyBanks)
      .values(withUser(data.piggyBanks) as Array<typeof piggyBanks.$inferInsert>);
  }
  if (data.creditCards.length > 0) {
    await db
      .insert(creditCards)
      .values(withUser(data.creditCards) as Array<typeof creditCards.$inferInsert>);
  }
  if (data.invoices.length > 0) {
    await db
      .insert(invoices)
      .values(withUser(data.invoices) as Array<typeof invoices.$inferInsert>);
  }
  if (data.transactions.length > 0) {
    await db
      .insert(transactions)
      .values(withUser(data.transactions) as Array<typeof transactions.$inferInsert>);
  }
  if (data.recurringExpenses.length > 0) {
    await db
      .insert(recurringExpenses)
      .values(withUser(data.recurringExpenses) as Array<typeof recurringExpenses.$inferInsert>);
  }
  if (data.debts.length > 0) {
    await db.insert(debts).values(withUser(data.debts) as Array<typeof debts.$inferInsert>);
  }
  if (data.goals.length > 0) {
    await db.insert(goals).values(withUser(data.goals) as Array<typeof goals.$inferInsert>);
  }
  if (data.financialPlans.length > 0) {
    await db
      .insert(financialPlans)
      .values(withUser(data.financialPlans) as Array<typeof financialPlans.$inferInsert>);
  }
  if (data.categories.length > 0) {
    await db
      .insert(categories)
      .values(withUser(data.categories) as Array<typeof categories.$inferInsert>);
  }
  if (data.categorizationRules.length > 0) {
    await db
      .insert(categorizationRules)
      .values(withUser(data.categorizationRules) as Array<typeof categorizationRules.$inferInsert>);
  }
  if (data.importBatches.length > 0) {
    await db
      .insert(importBatches)
      .values(withUser(data.importBatches) as Array<typeof importBatches.$inferInsert>);
  }

  return c.json({ ok: true });
});
