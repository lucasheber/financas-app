import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { AlertTriangle, Flame, Snowflake, TrendingUp } from 'lucide-react';
import { db } from '@/db/database';
import { calculateDashboardSummary } from '@/domain/balances';
import { formatBRL, parseCurrencyToCents } from '@/domain/money';
import { comparePayoffStrategies, projectCashflow } from '@/domain/plans';
import { cn } from '@/lib/utils';

type PlanTab = 'payoff' | 'cashflow' | 'goals_capacity';

export function PlansPage() {
  const [tab, setTab] = useState<PlanTab>('payoff');
  const [extraPayment, setExtraPayment] = useState('300,00');
  const [monthlyIncome, setMonthlyIncome] = useState('5000,00');
  const [horizon, setHorizon] = useState<3 | 6 | 12>(6);

  const referenceMonth = new Date().toISOString().slice(0, 7);

  const accounts = useLiveQuery(() => db.accounts.toArray(), []) ?? [];
  const piggyBanks = useLiveQuery(() => db.piggyBanks.toArray(), []) ?? [];
  const transactions = useLiveQuery(() => db.transactions.toArray(), []) ?? [];
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) ?? [];
  const debts = useLiveQuery(() => db.debts.toArray(), []) ?? [];
  const recurringExpenses = useLiveQuery(() => db.recurringExpenses.toArray(), []) ?? [];
  const goals = useLiveQuery(() => db.goals.where('status').equals('active').toArray(), []) ?? [];

  const extraPaymentCents = useMemo(() => {
    try {
      return Math.max(0, parseCurrencyToCents(extraPayment || '0'));
    } catch {
      return 0;
    }
  }, [extraPayment]);

  const monthlyIncomeCents = useMemo(() => {
    try {
      return Math.max(0, parseCurrencyToCents(monthlyIncome || '0'));
    } catch {
      return 0;
    }
  }, [monthlyIncome]);

  const payoffComparison = useMemo(
    () => comparePayoffStrategies(debts, extraPaymentCents),
    [debts, extraPaymentCents]
  );

  const dashboardSummary = useMemo(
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

  const cashflowPoints = useMemo(
    () =>
      projectCashflow({
        startingBalanceCents: dashboardSummary.currentBalanceCents,
        monthlyIncomeCents,
        recurringExpenses,
        debts,
        goals,
        invoices,
        months: horizon,
      }),
    [
      dashboardSummary.currentBalanceCents,
      monthlyIncomeCents,
      recurringExpenses,
      debts,
      goals,
      invoices,
      horizon,
    ]
  );

  const totalGoalsMonthlyCents = goals.reduce((s, g) => s + g.monthlyContributionCents, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
          Planos Financeiros
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Compare estratégias de quitação de dívidas, projete seu fluxo de caixa e acompanhe o
          esforço mensal das suas metas.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {[
          { id: 'payoff' as const, label: 'Quitação (Avalanche × Bola de Neve)' },
          { id: 'cashflow' as const, label: 'Projeção de Fluxo de Caixa' },
          { id: 'goals_capacity' as const, label: 'Plano de Metas' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={cn(
              'min-h-11 shrink-0 rounded-xl px-4 text-sm font-semibold transition-all',
              tab === item.id
                ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-sm shadow-violet-500/25'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Aba 1: Quitação de Dívidas */}
      {tab === 'payoff' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900/60">
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Aporte Extra Mensal para Acelerar Quitação
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Além das parcelas mínimas, quanto você consegue colocar a mais por mês?
              </p>
            </div>
            <input
              type="text"
              inputMode="decimal"
              value={extraPayment}
              onChange={(e) => setExtraPayment(e.target.value)}
              className="min-h-11 w-36 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm font-bold tabular-nums dark:border-slate-700 dark:bg-slate-950"
            />
          </div>

          {debts.filter((d) => d.status === 'active').length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-400">
              Cadastre suas dívidas ativas no módulo <strong>Dívidas</strong> para simular
              Avalanche vs. Bola de Neve.
            </div>
          ) : (
            <>
              {payoffComparison.interestSavedByAvalancheCents > 0 && (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
                  A estratégia <strong>Avalanche</strong> economiza{' '}
                  <span className="tabular-nums">
                    {formatBRL(payoffComparison.interestSavedByAvalancheCents)}
                  </span>{' '}
                  em juros em relação à Bola de Neve!
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                {/* Avalanche */}
                <div className="rounded-2xl border border-violet-200 bg-white p-5 shadow-xs dark:border-violet-500/30 dark:bg-slate-900/60">
                  <div className="flex items-center gap-2 text-violet-600 dark:text-violet-400">
                    <Flame className="h-5 w-5" />
                    <h3 className="text-base font-bold">Avalanche (Menor Juros)</h3>
                  </div>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Ataca primeiro a dívida com maior taxa de juros.
                  </p>
                  <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="text-xs text-slate-400">Prazo total</p>
                      <p className="text-xl font-extrabold text-slate-900 dark:text-slate-50">
                        {payoffComparison.avalanche.monthsToDebtFree} meses
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-400">Total em juros</p>
                      <p className="text-xl font-extrabold tabular-nums text-rose-600 dark:text-rose-400">
                        {formatBRL(payoffComparison.avalanche.totalInterestCents)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Bola de Neve */}
                <div className="rounded-2xl border border-sky-200 bg-white p-5 shadow-xs dark:border-sky-500/30 dark:bg-slate-900/60">
                  <div className="flex items-center gap-2 text-sky-600 dark:text-sky-400">
                    <Snowflake className="h-5 w-5" />
                    <h3 className="text-base font-bold">Bola de Neve (Vitórias Rápidas)</h3>
                  </div>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Ataca primeiro a dívida com menor saldo devedor.
                  </p>
                  <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="text-xs text-slate-400">Prazo total</p>
                      <p className="text-xl font-extrabold text-slate-900 dark:text-slate-50">
                        {payoffComparison.snowball.monthsToDebtFree} meses
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-400">Total em juros</p>
                      <p className="text-xl font-extrabold tabular-nums text-rose-600 dark:text-rose-400">
                        {formatBRL(payoffComparison.snowball.totalInterestCents)}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Aba 2: Projeção de Fluxo de Caixa */}
      {tab === 'cashflow' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900/60">
            <div className="flex items-center gap-3">
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Receita mensal estimada:
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={monthlyIncome}
                onChange={(e) => setMonthlyIncome(e.target.value)}
                className="min-h-10 w-32 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-bold tabular-nums dark:border-slate-700 dark:bg-slate-950"
              />
            </div>

            <div className="flex gap-1.5">
              {([3, 6, 12] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setHorizon(m)}
                  className={cn(
                    'min-h-9 rounded-lg px-3 text-xs font-semibold',
                    horizon === m
                      ? 'bg-violet-600 text-white'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                  )}
                >
                  {m} meses
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            {cashflowPoints.map((pt) => {
              const negative = pt.projectedBalanceCents < 0;
              return (
                <div
                  key={pt.monthLabel}
                  className={cn(
                    'flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 text-sm',
                    negative
                      ? 'border-rose-300 bg-rose-50/70 dark:border-rose-500/35 dark:bg-rose-500/10'
                      : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/60'
                  )}
                >
                  <div>
                    <p className="flex items-center gap-2 font-bold text-slate-900 dark:text-slate-100">
                      {negative && <AlertTriangle className="h-4 w-4 text-rose-500" />}
                      {pt.monthLabel}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Fixas {formatBRL(pt.recurringCents)} • Dívidas{' '}
                      {formatBRL(pt.debtPaymentsCents)} • Cartão {formatBRL(pt.cardInvoicesCents)} •
                      Metas {formatBRL(pt.goalContributionsCents)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-400">Saldo Projetado</p>
                    <p
                      className={cn(
                        'text-base font-extrabold tabular-nums',
                        negative
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-emerald-600 dark:text-emerald-400'
                      )}
                    >
                      {formatBRL(pt.projectedBalanceCents)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Aba 3: Plano de Metas */}
      {tab === 'goals_capacity' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/60">
          <div className="flex items-center gap-2 text-violet-600 dark:text-violet-400">
            <TrendingUp className="h-5 w-5" />
            <h2 className="text-base font-bold">Esforço Mensal Consolidado das Metas</h2>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Soma dos aportes mensais planejados em todas as suas metas ativas.
          </p>

          <p className="mt-4 text-3xl font-extrabold tabular-nums text-violet-600 dark:text-violet-400">
            {formatBRL(totalGoalsMonthlyCents)}
            <span className="text-sm font-medium text-slate-400"> / mês</span>
          </p>

          {goals.length > 0 && (
            <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
              {goals.map((g) => (
                <div key={g.id} className="flex items-center justify-between py-2.5 text-sm">
                  <span className="font-medium text-slate-800 dark:text-slate-100">{g.name}</span>
                  <span className="font-bold tabular-nums text-slate-700 dark:text-slate-200">
                    {formatBRL(g.monthlyContributionCents)}/mês
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
