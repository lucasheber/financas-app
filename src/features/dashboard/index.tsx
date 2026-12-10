import { Link } from 'react-router-dom';
import { ArrowRight, Settings, TrendingDown, Wallet } from 'lucide-react';
import { formatBRL } from '@/domain/money';

export function DashboardPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-50">Visão Geral</h1>
          <p className="text-sm text-slate-400">
            Bata o olho no seu Saldo Atual × Dívidas Atuais (sem despesas fixas/recorrentes).
          </p>
        </div>
        <Link
          to="/configuracoes"
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-3.5 text-xs font-medium text-slate-300 hover:bg-slate-800"
        >
          <Settings className="h-4 w-4" />
          <span className="hidden sm:inline">Contas no Dash</span>
        </Link>
      </div>

      {/* Hero: Saldo Atual x Dívidas Atuais */}
      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-5">
          <div className="flex items-center justify-between text-emerald-400">
            <span className="text-xs font-semibold uppercase tracking-wider">Saldo Atual</span>
            <Wallet className="h-4 w-4" />
          </div>
          <p className="mt-2 text-3xl font-bold tabular-nums text-slate-50">{formatBRL(0)}</p>
          <p className="mt-1 text-xs text-slate-400">
            Soma das contas habilitadas em Configurações
          </p>
        </div>

        <div className="rounded-2xl border border-rose-500/20 bg-rose-500/5 p-5">
          <div className="flex items-center justify-between text-rose-400">
            <span className="text-xs font-semibold uppercase tracking-wider">
              Dívidas Atuais (Tudo que Devo)
            </span>
            <TrendingDown className="h-4 w-4" />
          </div>
          <p className="mt-2 text-3xl font-bold tabular-nums text-slate-50">{formatBRL(0)}</p>
          <p className="mt-1 text-xs text-slate-400">
            Faturas + parcelas futuras + empréstimos (exclui fixas/recorrentes)
          </p>
        </div>
      </section>

      {/* Despesas Mensais */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-100">Despesas Mensais</h2>
            <p className="text-xs text-slate-400">
              Gastos do mês atual (variáveis + parcelas do mês + fixas/recorrentes)
            </p>
          </div>
          <span className="text-xl font-bold tabular-nums text-slate-100">{formatBRL(0)}</span>
        </div>
      </section>

      {/* Spec pointer */}
      <div className="flex items-center justify-between rounded-2xl border border-dashed border-slate-800 bg-slate-900/30 p-4 text-xs text-slate-400">
        <span>
          Scaffold M0 pronto. Próximo marco: <strong className="text-slate-200">M1</strong>{' '}
          (Contas, Caixinhas & Cartões) — veja <code>specs/03-features-dashboard-debts.md</code>.
        </span>
        <Link to="/contas" className="inline-flex items-center gap-1 text-emerald-400 hover:underline">
          Contas <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
