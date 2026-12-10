import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/database';
import { calculateDashboardSummary } from '@/domain/balances';

/**
 * Hook centralizado para snapshot reativo dos dados financeiros + resumo do dashboard.
 * Evita acoplamento repetitivo de `useLiveQuery` em múltiplos componentes de página.
 */
export function useFinanceOverview(referenceMonth = new Date().toISOString().slice(0, 7)) {
  const accounts = useLiveQuery(() => db.accounts.toArray(), []) ?? [];
  const piggyBanks = useLiveQuery(() => db.piggyBanks.toArray(), []) ?? [];
  const creditCards = useLiveQuery(() => db.creditCards.toArray(), []) ?? [];
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) ?? [];
  const transactions = useLiveQuery(() => db.transactions.toArray(), []) ?? [];
  const debts = useLiveQuery(() => db.debts.toArray(), []) ?? [];
  const recurringExpenses = useLiveQuery(() => db.recurringExpenses.toArray(), []) ?? [];
  const activeGoals =
    useLiveQuery(() => db.goals.where('status').equals('active').toArray(), []) ?? [];

  const summary = useMemo(
    () =>
      calculateDashboardSummary({
        accounts,
        piggyBanks,
        transactions,
        invoices,
        debts,
        recurringExpenses,
        referenceMonth,
      }),
    [accounts, piggyBanks, transactions, invoices, debts, recurringExpenses, referenceMonth]
  );

  return {
    referenceMonth,
    accounts,
    piggyBanks,
    creditCards,
    invoices,
    transactions,
    debts,
    recurringExpenses,
    activeGoals,
    summary,
  };
}
