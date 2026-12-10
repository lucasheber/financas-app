import { useLiveQuery } from 'dexie-react-hooks';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, AlertTriangle, Receipt, Settings, TrendingDown, Wallet } from 'lucide-react';
import { db } from '@/db/database';
import { calculateDashboardSummary } from '@/domain/balances';
import { formatBRL } from '@/domain/money';
import { cn } from '@/lib/utils';

export function DashboardPage() {
  const referenceMonth = new Date().toISOString().slice(0, 7);

  const accounts = useLiveQuery(() => db.accounts.toArray(), []) ?? [];
  const piggyBanks = useLiveQuery(() => db.piggyBanks.toArray(), []) ?? [];
  const transactions = useLiveQuery(() => db.transactions.toArray(), []) ?? [];
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) ?? [];
  const debts = useLiveQuery(() => db.debts.toArray(), []) ?? [];
  const recurringExpenses = useLiveQuery(() => db.recurringExpenses.toArray(), []) ?? [];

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

      {/* Hero: Saldo Atual x Dívidas Atuais (Paleta Viva) */}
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

        <div className="rounded-2xl bg-gradient-to-br from-rose-500 to-pink-600 p-5 text-white shadow-lg shadow-rose-500/20">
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
          <p className="mt-1 text-xs text-rose-50/90">
            Cartões: {formatBRL(summary.cardDebtsCents)} • Empréstimos:{' '}
            {formatBRL(summary.loanDebtsCents)}
          </p>
        </div>
      </section>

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
                Fixas/Recorrentes: <strong className="tabular-nums">{formatBRL(summary.monthlyRecurringCents)}</strong>{' '}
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

      {/* Atalho rápido */}
      <div className="flex items-center justify-between rounded-2xl border border-dashed border-violet-300 bg-violet-50/60 p-4 text-xs text-slate-600 dark:border-violet-500/30 dark:bg-violet-500/10 dark:text-slate-300">
        <span>
          Cadastre suas contas, caixinhas (ex: Nubank) e cartões para ver o painel ganhar vida!
        </span>
        <Link
          to="/contas"
          className="inline-flex shrink-0 items-center gap-1 font-semibold text-violet-600 hover:underline dark:text-violet-300"
        >
          Gerenciar Contas <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
