import { useMemo, useState, type FormEvent } from 'react';
import { CheckCircle2, CreditCard, Plus, Scale, Trash2 } from 'lucide-react';
import { FormField } from '@/components/ui/FormField';
import { formatBRL, parseCurrencyToCents } from '@/domain/money';
import type { DebtType } from '@/domain/types';
import { useFinanceOverview } from '@/hooks/useFinanceData';
import {
  createDebt,
  deleteDebt,
  markInvoicePaid,
  registerDebtPayment,
} from '@/services/debtService';

type SortBy = 'interest' | 'balance' | 'dueDay';

const DEBT_TYPES: Array<{ value: DebtType; label: string }> = [
  { value: 'loan', label: 'Empréstimo' },
  { value: 'financing', label: 'Financiamento' },
  { value: 'credit_card_revolving', label: 'Parcelamento de Fatura' },
  { value: 'personal', label: 'Dívida Pessoal' },
  { value: 'other', label: 'Outro' },
];

export function DebtsPage() {
  const { creditCards, invoices, debts, summary } = useFinanceOverview();

  const [sortBy, setSortBy] = useState<SortBy>('interest');
  const [name, setName] = useState('');
  const [creditor, setCreditor] = useState('');
  const [type, setType] = useState<DebtType>('loan');
  const [remaining, setRemaining] = useState('');
  const [monthlyInstallment, setMonthlyInstallment] = useState('');
  const [interestPercent, setInterestPercent] = useState('2,5');
  const [totalInstallments, setTotalInstallments] = useState('12');
  const [dueDay, setDueDay] = useState('10');
  const [error, setError] = useState<string | null>(null);

  const sortedActiveDebts = useMemo(() => {
    const active = debts.filter((d) => d.status === 'active');
    return [...active].sort((a, b) => {
      if (sortBy === 'interest') return b.interestRateMonthlyBps - a.interestRateMonthlyBps;
      if (sortBy === 'balance') return a.remainingBalanceCents - b.remainingBalanceCents;
      return a.dueDay - b.dueDay;
    });
  }, [debts, sortBy]);

  const unpaidInvoices = useMemo(
    () => invoices.filter((i) => i.status !== 'paid' && i.totalCents > i.paidCents),
    [invoices]
  );

  async function handleAddDebt(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!name.trim() || !remaining.trim()) {
      setError('Informe o nome e o saldo devedor atual.');
      return;
    }

    try {
      const remainingBalanceCents = Math.abs(parseCurrencyToCents(remaining));
      const monthlyInstallmentCents = monthlyInstallment.trim()
        ? Math.abs(parseCurrencyToCents(monthlyInstallment))
        : Math.ceil(remainingBalanceCents / Math.max(1, Number(totalInstallments) || 1));

      const rateFloat = Number(interestPercent.replace(',', '.')) || 0;
      const interestRateMonthlyBps = Math.round(rateFloat * 100);

      await createDebt({
        name,
        creditor: creditor || 'Credor',
        type,
        originalAmountCents: remainingBalanceCents,
        remainingBalanceCents,
        interestRateMonthlyBps,
        monthlyInstallmentCents,
        totalInstallments: Math.max(1, Number(totalInstallments) || 1),
        dueDay: Math.min(31, Math.max(1, Number(dueDay) || 10)),
      });

      setName('');
      setCreditor('');
      setRemaining('');
      setMonthlyInstallment('');
    } catch {
      setError('Valores monetários inválidos. Ex: 2500,00');
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
          Dívidas (Tudo que Devo)
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Visão transparente de tudo que você já deve — faturas/parcelas de cartão + empréstimos e
          financiamentos (sem despesas fixas/recorrentes).
        </p>
      </div>

      {/* Totalizador */}
      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl bg-gradient-to-br from-rose-500 to-pink-600 p-5 text-white shadow-lg shadow-rose-500/20">
          <p className="text-xs font-bold uppercase tracking-wider text-rose-50">Total de Dívidas</p>
          <p className="mt-2 text-3xl font-extrabold tabular-nums">
            {formatBRL(summary.totalDebtsCents)}
          </p>
          <p className="mt-1 text-xs text-rose-100">Exclui fixas/recorrentes</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/60">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Faturas & Parcelas de Cartão
          </p>
          <p className="mt-2 text-2xl font-extrabold tabular-nums text-rose-600 dark:text-rose-400">
            {formatBRL(summary.cardDebtsCents)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/60">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Empréstimos & Financiamentos
          </p>
          <p className="mt-2 text-2xl font-extrabold tabular-nums text-rose-600 dark:text-rose-400">
            {formatBRL(summary.loanDebtsCents)}
          </p>
        </div>
      </section>

      {/* Faturas em aberto */}
      {unpaidInvoices.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/60">
          <div className="flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-rose-500" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Faturas de Cartão em Aberto
            </h2>
          </div>
          <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
            {unpaidInvoices.map((inv) => {
              const card = creditCards.find((c) => c.id === inv.creditCardId);
              const openCents = Math.max(0, inv.totalCents - inv.paidCents);
              return (
                <div key={inv.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                  <div>
                    <p className="font-semibold text-slate-800 dark:text-slate-100">
                      {card?.name ?? 'Cartão'} • {inv.referenceMonth}
                    </p>
                    <p className="text-xs text-slate-400">Vencimento: {inv.dueDate}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-bold tabular-nums text-rose-600 dark:text-rose-400">
                      {formatBRL(openCents)}
                    </span>
                    <button
                      type="button"
                      onClick={() => markInvoicePaid(inv.id)}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-emerald-500/15 px-3 text-xs font-semibold text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Quitar Fatura
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Cadastrar nova dívida / empréstimo */}
      <form
        onSubmit={handleAddDebt}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/60"
      >
        <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
          Cadastrar Empréstimo / Financiamento / Dívida
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <FormField id="debt-name" label="Nome da dívida">
            <input
              id="debt-name"
              type="text"
              placeholder="Ex: Financiamento Moto"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </FormField>
          <FormField id="debt-creditor" label="Credor">
            <input
              id="debt-creditor"
              type="text"
              placeholder="Ex: Banco Inter"
              value={creditor}
              onChange={(e) => setCreditor(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </FormField>
          <FormField id="debt-type" label="Tipo">
            <select
              id="debt-type"
              value={type}
              onChange={(e) => setType(e.target.value as DebtType)}
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              {DEBT_TYPES.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </FormField>
          <FormField id="debt-remaining" label="Saldo devedor (R$)">
            <input
              id="debt-remaining"
              type="text"
              inputMode="decimal"
              placeholder="Ex: 4500,00"
              value={remaining}
              onChange={(e) => setRemaining(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm tabular-nums dark:border-slate-700 dark:bg-slate-950"
            />
          </FormField>
          <FormField id="debt-installment" label="Parcela mensal (R$)">
            <input
              id="debt-installment"
              type="text"
              inputMode="decimal"
              placeholder="Ex: 450,00"
              value={monthlyInstallment}
              onChange={(e) => setMonthlyInstallment(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm tabular-nums dark:border-slate-700 dark:bg-slate-950"
            />
          </FormField>
          <FormField id="debt-interest" label="Juros % ao mês">
            <input
              id="debt-interest"
              type="text"
              inputMode="decimal"
              placeholder="Ex: 2,5"
              value={interestPercent}
              onChange={(e) => setInterestPercent(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm tabular-nums dark:border-slate-700 dark:bg-slate-950"
            />
          </FormField>
          <FormField id="debt-total-installments" label="Total de parcelas">
            <input
              id="debt-total-installments"
              type="number"
              min={1}
              placeholder="Ex: 12"
              value={totalInstallments}
              onChange={(e) => setTotalInstallments(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </FormField>
          <FormField id="debt-due-day" label="Dia de vencimento">
            <input
              id="debt-due-day"
              type="number"
              min={1}
              max={31}
              placeholder="Ex: 15"
              value={dueDay}
              onChange={(e) => setDueDay(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </FormField>
        </div>
        <div className="mt-4 flex justify-end">
          <button
            type="submit"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-rose-500 to-pink-600 px-4 text-sm font-semibold text-white shadow-sm"
          >
            <Plus className="h-4 w-4" />
            Adicionar Dívida
          </button>
        </div>
        {error && <p className="mt-2 text-xs font-medium text-rose-500">{error}</p>}
      </form>

      {/* Lista de Dívidas Ativas */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
            <Scale className="h-4 w-4 text-rose-500" />
            Dívidas Ativas ({sortedActiveDebts.length})
          </h2>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortBy)}
            className="min-h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold dark:border-slate-800 dark:bg-slate-900"
          >
            <option value="interest">Ordenar: Maior Juros (Avalanche)</option>
            <option value="balance">Ordenar: Menor Saldo (Bola de Neve)</option>
            <option value="dueDay">Ordenar: Dia de Vencimento</option>
          </select>
        </div>

        {sortedActiveDebts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-400">
            Nenhuma dívida/empréstimo ativo cadastrado.
          </div>
        ) : (
          <div className="space-y-3">
            {sortedActiveDebts.map((debt) => (
              <div
                key={debt.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900/60"
              >
                <div>
                  <p className="text-base font-bold text-slate-900 dark:text-slate-50">
                    {debt.name}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {debt.creditor} • {(debt.interestRateMonthlyBps / 100).toFixed(2)}% a.m. •
                    Parcela {formatBRL(debt.monthlyInstallmentCents)} • {debt.paidInstallments}/
                    {debt.totalInstallments} pagas • Dia {debt.dueDay}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-lg font-extrabold tabular-nums text-rose-600 dark:text-rose-400">
                    {formatBRL(debt.remainingBalanceCents)}
                  </span>
                  <button
                    type="button"
                    onClick={() => registerDebtPayment(debt.id, debt.monthlyInstallmentCents, true)}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-emerald-500/15 px-3 text-xs font-semibold text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Pagar Parcela
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteDebt(debt.id)}
                    aria-label={`Excluir dívida ${debt.name}`}
                    className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 hover:bg-rose-500/10 hover:text-rose-500"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
