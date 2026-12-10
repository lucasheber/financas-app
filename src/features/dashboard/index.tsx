import { Link } from 'react-router-dom';
import { ArrowRight, Receipt, Settings, TrendingDown, Wallet } from 'lucide-react';
import { formatBRL } from '@/domain/money';

export function DashboardPage() {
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
          <p className="mt-2 text-3xl font-extrabold tabular-nums">{formatBRL(0)}</p>
          <p className="mt-1 text-xs text-emerald-50/90">
            Soma das contas habilitadas em Configurações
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
          <p className="mt-2 text-3xl font-extrabold tabular-nums">{formatBRL(0)}</p>
          <p className="mt-1 text-xs text-rose-50/90">
            Faturas + parcelas futuras + empréstimos (exclui fixas/recorrentes)
          </p>
        </div>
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
                Despesas Mensais
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Gastos do mês atual (variáveis + parcelas do mês + fixas/recorrentes)
              </p>
            </div>
          </div>
          <span className="text-xl font-extrabold tabular-nums text-amber-600 dark:text-amber-400">
            {formatBRL(0)}
          </span>
        </div>
      </section>

      {/* Spec pointer */}
      <div className="flex items-center justify-between rounded-2xl border border-dashed border-violet-300 bg-violet-50/60 p-4 text-xs text-slate-600 dark:border-violet-500/30 dark:bg-violet-500/10 dark:text-slate-300">
        <span>
          Scaffold M0 pronto. Próximo marco:{' '}
          <strong className="text-violet-700 dark:text-violet-300">M1</strong> (Contas, Caixinhas &
          Cartões) — veja <code>specs/03-features-dashboard-debts.md</code>.
        </span>
        <Link
          to="/contas"
          className="inline-flex items-center gap-1 font-semibold text-violet-600 hover:underline dark:text-violet-300"
        >
          Contas <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
