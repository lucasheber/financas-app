import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Receipt,
  Settings,
  Target,
  TrendingDown,
  Wallet,
} from 'lucide-react';
import { db } from '@/db/database';
import { calculateDashboardSummary } from '@/domain/balances';
import { projectGoal } from '@/domain/goals';
import { formatBRL } from '@/domain/money';
import { cn } from '@/lib/utils';

export function DashboardPage() {
  const [showDebtBreakdown, setShowDebtBreakdown] = useState(false);
  const referenceMonth = new Date().toISOString().slice(0, 7);

  const accounts = useLiveQuery(() => db.accounts.toArray(), []) ?? [];
  const piggyBanks = useLiveQuery(() => db.piggyBanks.toArray(), []) ?? [];
  const transactions = useLiveQuery(() => db.transactions.toArray(), []) ?? [];
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) ?? [];
  const debts = useLiveQuery(() => db.debts.toArray(), []) ?? [];
  const recurringExpenses = useLiveQuery(() => db.recurringExpenses.toArray(), []) ?? [];
  const goals = useLiveQuery(() => db.goals.where('status').equals('active').toArray(), []) ?? [];

  const summary = calculateDashboardSummary({
    accounts,
    piggyBanks,
    transactions,
    invoices,
    debts,
    recurringExpenses,
    referenceMonth,
  });

  const coversDebts = summary.netImmediateCents >= 0;
  const activeDebts = debts.filter((d) => d.status === 'active');

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Visão Geral
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Bata o olho no seu Saldo Atual × Dívidas Atuais (sem despesas fixas/recorrentes).
          </p>
        </div>
        <Link
          to="/configuracoes"
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 shadow-xs transition-colors hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <Settings className="h-4 w-4 text-violet-600 dark:text-violet-400" />
          <span className="hidden sm:inline">Contas no Dash</span>
        </Link>
      </div>

      {/* Hero: Saldo Atual x Dívidas Atuais */}
      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 p-5 text-white shadow-lg shadow-emerald-500/20">
          <div className="flex items-center justify-between text-emerald-50">
            <span className="text-xs font-bold uppercase tracking-wider">Saldo Atual</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15">
              <Wallet className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 text-3xl font-extrabold tabular-nums">
            {formatBRL(summary.currentBalanceCents)}
          </p>
          <p className="mt-1 text-xs text-emerald-50/90">
            {summary.includedAccountsCount}{' '}
            {summary.includedAccountsCount === 1 ? 'conta ativa' : 'contas ativas'} no dashboard
            {summary.includedPiggyBanksCount > 0 &&
              ` + ${summary.includedPiggyBanksCount} caixinha(s)`}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowDebtBreakdown((v) => !v)}
          className="rounded-2xl bg-gradient-to-br from-rose-500 to-pink-600 p-5 text-left text-white shadow-lg shadow-rose-500/20 transition-transform active:scale-[0.99]"
        >
          <div className="flex items-center justify-between text-rose-50">
            <span className="text-xs font-bold uppercase tracking-wider">
              Dívidas Atuais (Tudo que Devo)
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15">
              <TrendingDown className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 text-3xl font-extrabold tabular-nums">
            {formatBRL(summary.totalDebtsCents)}
          </p>
          <div className="mt-1 flex items-center justify-between text-xs text-rose-50/90">
            <span>
              Cartões: {formatBRL(summary.cardDebtsCents)} • Empréstimos:{' '}
              {formatBRL(summary.loanDebtsCents)}
            </span>
            {showDebtBreakdown ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </div>
        </button>
      </section>

      {/* Detalhamento clicável das Dívidas Atuais */}
      {showDebtBreakdown && (
        <section className="rounded-2xl border border-rose-200 bg-white p-5 shadow-xs dark:border-rose-500/30 dark:bg-slate-900/70">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Composição das Dívidas Atuais
            </h2>
            <Link
              to="/dividas"
              className="text-xs font-semibold text-rose-600 hover:underline dark:text-rose-400"
            >
              Ver módulo completo →
            </Link>
          </div>
          <div className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-600 dark:text-slate-300">
                Faturas & Parcelas de Cartão (sem recorrentes)
              </span>
              <span className="font-bold tabular-nums text-rose-600 dark:text-rose-400">
                {formatBRL(summary.cardDebtsCents)}
              </span>
            </div>
            {activeDebts.map((debt) => (
              <div key={debt.id} className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-300">
                  {debt.name} ({debt.creditor})
                </span>
                <span className="font-bold tabular-nums text-rose-600 dark:text-rose-400">
                  {formatBRL(debt.remainingBalanceCents)}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Indicador imediato: Saldo Atual - Dívidas Atuais */}
      <section
        className={cn(
          'flex items-center justify-between gap-4 rounded-2xl border p-4',
          coversDebts
            ? 'border-emerald-200 bg-emerald-50/80 text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200'
            : 'border-rose-200 bg-rose-50/80 text-rose-900 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200'
        )}
      >
        <div className="flex items-center gap-3">
          {coversDebts ? (
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <AlertTriangle className="h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
          )}
          <div>
            <p className="text-xs font-bold uppercase tracking-wide">
              Saldo Atual − Dívidas Atuais
            </p>
            <p className="text-xs opacity-85">
              {coversDebts
                ? 'Seu saldo atual cobre todas as suas dívidas atuais.'
                : 'Falta este valor para cobrir todas as suas dívidas atuais.'}
            </p>
          </div>
        </div>
        <span className="text-lg font-extrabold tabular-nums">
          {formatBRL(summary.netImmediateCents)}
        </span>
      </section>

      {/* Despesas Mensais */}
      <section className="rounded-2xl border border-amber-200 bg-white p-5 shadow-xs dark:border-amber-500/25 dark:bg-slate-900/70">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
              <Receipt className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Despesas Mensais ({referenceMonth})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Fixas/Recorrentes:{' '}
                <strong className="tabular-nums">{formatBRL(summary.monthlyRecurringCents)}</strong>{' '}
                • Variáveis/Parcelas:{' '}
                <strong className="tabular-nums">{formatBRL(summary.monthlyVariableCents)}</strong>
              </p>
            </div>
          </div>
          <span className="text-xl font-extrabold tabular-nums text-amber-600 dark:text-amber-400">
            {formatBRL(summary.monthlyExpensesCents)}
          </span>
        </div>
      </section>

      {/* Resumo de Metas / Objetivos */}
      {goals.length > 0 && (
        <section className="rounded-2xl border border-violet-200 bg-white p-5 shadow-xs dark:border-violet-500/25 dark:bg-slate-900/70">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
              <Target className="h-4 w-4 text-violet-500" />
              Metas em Andamento
            </h2>
            <Link
              to="/investimentos"
              className="text-xs font-semibold text-violet-600 hover:underline dark:text-violet-400"
            >
              Ver todas →
            </Link>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {goals.slice(0, 4).map((g) => {
              const proj = projectGoal({
                targetAmountCents: g.targetAmountCents,
                currentAmountCents: g.currentAmountCents,
                monthlyContributionCents: g.monthlyContributionCents,
                expectedAnnualReturnBps: g.expectedAnnualReturnBps,
              });
              return (
                <div
                  key={g.id}
                  className="rounded-xl border border-slate-100 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/60"
                >
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-slate-800 dark:text-slate-100">{g.name}</span>
                    <span className="text-violet-600 dark:text-violet-400">
                      {proj.progressPercent}%
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-violet-500 to-indigo-500"
                      style={{ width: `${proj.progressPercent}%` }}
                    />
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                    {formatBRL(g.currentAmountCents)} / {formatBRL(g.targetAmountCents)}
                    {proj.monthsToGoal !== null && proj.monthsToGoal > 0
                      ? ` • ~${proj.monthsToGoal} meses`
                      : ''}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Atalho rápido */}
      <div className="flex items-center justify-between rounded-2xl border border-dashed border-violet-300 bg-violet-50/60 p-4 text-xs text-slate-600 dark:border-violet-500/30 dark:bg-violet-500/10 dark:text-slate-300">
        <span>
          Importe seu extrato OFX ou gerencie suas contas, caixinhas e cartões para manter tudo em
          dia.
        </span>
        <Link
          to="/importar-ofx"
          className="inline-flex shrink-0 items-center gap-1 font-semibold text-violet-600 hover:underline dark:text-violet-300"
        >
          Importar OFX <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
