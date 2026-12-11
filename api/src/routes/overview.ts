import { desc, eq } from 'drizzle-orm';
import { Hono } from 'hono';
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

export const overviewRoutes = new Hono<AppBindings>();

overviewRoutes.get('/', async (c) => {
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
    db
      .select()
      .from(importBatches)
      .where(eq(importBatches.userId, userId))
      .orderBy(desc(importBatches.importedAt)),
  ]);

  return c.json({
    accounts: userAccounts,
    piggyBanks: userPiggyBanks,
    creditCards: userCreditCards,
    invoices: userInvoices,
    transactions: userTransactions,
    recurringExpenses: userRecurringExpenses,
    debts: userDebts,
    goals: userGoals,
    financialPlans: userFinancialPlans,
    categories: userCategories,
    categorizationRules: userRules,
    importBatches: userImportBatches,
  });
});
