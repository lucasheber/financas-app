import { useEffect, useMemo, useState } from 'react';
import { useFinanceOverview } from '@/hooks/useFinanceData';
import { cn } from '@/lib/utils';
import { ensureDefaultCategories } from '@/services/financeService';
import { AccountsSection } from './AccountsSection';
import { CreditCardsSection } from './CreditCardsSection';
import { TransactionsAndRecurringSection } from './TransactionsAndRecurringSection';

type Tab = 'accounts' | 'cards' | 'transactions';

const TABS: Array<{ id: Tab; label: string }> = [
  { id: 'accounts', label: 'Contas & Caixinhas' },
  { id: 'cards', label: 'Cartões' },
  { id: 'transactions', label: 'Lançamentos & Fixas' },
];

export function AccountsPage() {
  const [tab, setTab] = useState<Tab>('accounts');

  useEffect(() => {
    void ensureDefaultCategories();
  }, []);

  const overview = useFinanceOverview();
  const accounts = useMemo(
    () => overview.accounts.filter((a) => !a.isArchived),
    [overview.accounts]
  );
  const piggyBanks = useMemo(
    () => overview.piggyBanks.filter((p) => !p.isArchived),
    [overview.piggyBanks]
  );
  const creditCards = useMemo(
    () => overview.creditCards.filter((c) => !c.isArchived),
    [overview.creditCards]
  );
  const { invoices, transactions, recurringExpenses } = overview;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
          Contas, Caixinhas & Cartões
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Cadastre contas, múltiplas caixinhas (ex: Nubank), cartões com faturas automáticas e
          despesas fixas.
        </p>
      </div>

      {/* Sub-navigation tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={cn(
              'min-h-11 shrink-0 rounded-xl px-4 text-sm font-semibold transition-all',
              tab === item.id
                ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-sm shadow-violet-500/25'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'accounts' && (
        <AccountsSection
          accounts={accounts}
          piggyBanks={piggyBanks}
          transactions={transactions}
        />
      )}

      {tab === 'cards' && <CreditCardsSection creditCards={creditCards} invoices={invoices} />}

      {tab === 'transactions' && (
        <TransactionsAndRecurringSection
          accounts={accounts}
          creditCards={creditCards}
          transactions={transactions}
          recurringExpenses={recurringExpenses}
        />
      )}
    </div>
  );
}
