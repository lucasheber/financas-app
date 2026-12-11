import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { calculateDashboardSummary } from '@/domain/balances';
import type {
  Account,
  CategorizationRule,
  Category,
  CreditCard,
  Debt,
  FinancialPlan,
  Goal,
  ImportBatch,
  Invoice,
  PiggyBank,
  RecurringExpense,
  Transaction,
} from '@/domain/types';
import { apiFetch } from '@/lib/apiClient';
import { FINANCE_OVERVIEW_QUERY_KEY } from '@/lib/queryClient';

export interface FinanceOverviewPayload {
  accounts: Account[];
  piggyBanks: PiggyBank[];
  creditCards: CreditCard[];
  invoices: Invoice[];
  transactions: Transaction[];
  recurringExpenses: RecurringExpense[];
  debts: Debt[];
  goals: Goal[];
  financialPlans: FinancialPlan[];
  categories: Category[];
  categorizationRules: CategorizationRule[];
  importBatches: ImportBatch[];
}

const EMPTY_OVERVIEW: FinanceOverviewPayload = {
  accounts: [],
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
};

/**
 * Hook centralizado para snapshot reativo dos dados financeiros + resumo do dashboard.
 * Consome GET /api/overview via TanStack Query com invalidação automática após mutações.
 */
export function useFinanceOverview(referenceMonth = new Date().toISOString().slice(0, 7)) {
  const { data = EMPTY_OVERVIEW, isLoading, error } = useQuery({
    queryKey: FINANCE_OVERVIEW_QUERY_KEY,
    queryFn: () => apiFetch<FinanceOverviewPayload>('/api/overview'),
  });

  const activeGoals = useMemo(
    () => data.goals.filter((g) => g.status === 'active'),
    [data.goals]
  );

  const summary = useMemo(
    () =>
      calculateDashboardSummary({
        accounts: data.accounts,
        piggyBanks: data.piggyBanks,
        transactions: data.transactions,
        invoices: data.invoices,
        debts: data.debts,
        recurringExpenses: data.recurringExpenses,
        referenceMonth,
      }),
    [
      data.accounts,
      data.piggyBanks,
      data.transactions,
      data.invoices,
      data.debts,
      data.recurringExpenses,
      referenceMonth,
    ]
  );

  return {
    referenceMonth,
    isLoading,
    error,
    accounts: data.accounts,
    piggyBanks: data.piggyBanks,
    creditCards: data.creditCards,
    invoices: data.invoices,
    transactions: data.transactions,
    debts: data.debts,
    recurringExpenses: data.recurringExpenses,
    goals: data.goals,
    activeGoals,
    financialPlans: data.financialPlans,
    categories: data.categories,
    categorizationRules: data.categorizationRules,
    importBatches: data.importBatches,
    summary,
  };
}
