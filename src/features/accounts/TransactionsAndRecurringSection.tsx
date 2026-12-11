import { useState, type FormEvent } from 'react';
import { Plus, Repeat, Trash2 } from 'lucide-react';
import { FormField } from '@/components/ui/FormField';
import { formatBRL, parseCurrencyToCents } from '@/domain/money';
import type { Account, CreditCard, RecurringExpense, Transaction } from '@/domain/types';
import {
  createManualTransaction,
  createRecurringExpense,
  deleteRecurringExpense,
  deleteTransaction,
} from '@/services/financeService';

interface Props {
  accounts: Account[];
  creditCards: CreditCard[];
  transactions: Transaction[];
  recurringExpenses: RecurringExpense[];
}

export function TransactionsAndRecurringSection({
  accounts,
  creditCards,
  transactions,
  recurringExpenses,
}: Props) {
  const today = new Date().toISOString().slice(0, 10);

  // Manual transaction state
  const [txType, setTxType] = useState<'expense' | 'income'>('expense');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(today);
  const [target, setTarget] = useState<string>(
    accounts[0] ? `acc:${accounts[0].id}` : creditCards[0] ? `cc:${creditCards[0].id}` : ''
  );
  const [installments, setInstallments] = useState('1');
  const [isRecurring, setIsRecurring] = useState(false);
  const [txError, setTxError] = useState<string | null>(null);

  // Recurring expense state
  const [recName, setRecName] = useState('');
  const [recAmount, setRecAmount] = useState('');
  const [recDueDay, setRecDueDay] = useState('10');

  async function handleAddTransaction(e: FormEvent) {
    e.preventDefault();
    setTxError(null);
    if (!description.trim() || !amount.trim()) {
      setTxError('Informe descrição e valor.');
      return;
    }

    const effectiveTarget =
      target || (accounts[0] ? `acc:${accounts[0].id}` : creditCards[0] ? `cc:${creditCards[0].id}` : '');
    if (!effectiveTarget) {
      setTxError('Cadastre ao menos uma conta ou cartão primeiro.');
      return;
    }

    try {
      const amountCents = Math.abs(parseCurrencyToCents(amount));
      const [kind, id] = effectiveTarget.split(':');
      await createManualTransaction({
        type: txType,
        amountCents,
        date,
        description,
        accountId: kind === 'acc' ? id : undefined,
        creditCardId: kind === 'cc' ? id : undefined,
        isRecurring,
        installments: kind === 'cc' ? Math.max(1, Number(installments) || 1) : 1,
      });
      setDescription('');
      setAmount('');
      setInstallments('1');
      setIsRecurring(false);
    } catch {
      setTxError('Valor inválido. Ex: 120,50');
    }
  }

  async function handleAddRecurring(e: FormEvent) {
    e.preventDefault();
    if (!recName.trim() || !recAmount.trim()) return;
    try {
      const expectedAmountCents = Math.abs(parseCurrencyToCents(recAmount));
      await createRecurringExpense({
        name: recName,
        expectedAmountCents,
        dueDay: Math.min(31, Math.max(1, Number(recDueDay) || 10)),
      });
      setRecName('');
      setRecAmount('');
    } catch {
      // ignore invalid
    }
  }

  const sortedTxs = [...transactions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 20);

  return (
    <div className="space-y-6">
      {/* Novo Lançamento Manual */}
      <form
        onSubmit={handleAddTransaction}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/60"
      >
        <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
          Novo Lançamento Manual
        </h2>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <FormField id="tx-type" label="Tipo">
            <select
              id="tx-type"
              value={txType}
              onChange={(e) => setTxType(e.target.value as 'expense' | 'income')}
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="expense">Despesa</option>
              <option value="income">Receita</option>
            </select>
          </FormField>

          <FormField id="tx-description" label="Descrição">
            <input
              id="tx-description"
              type="text"
              placeholder="Ex: Mercado"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </FormField>

          <FormField id="tx-amount" label="Valor (R$)">
            <input
              id="tx-amount"
              type="text"
              inputMode="decimal"
              placeholder="Ex: 150,00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm tabular-nums dark:border-slate-700 dark:bg-slate-950"
            />
          </FormField>

          <FormField id="tx-target" label="Conta ou Cartão">
            <select
              id="tx-target"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="">Selecionar Conta/Cartão...</option>
              {accounts.map((a) => (
                <option key={a.id} value={`acc:${a.id}`}>
                  Conta: {a.name}
                </option>
              ))}
              {txType === 'expense' &&
                creditCards.map((c) => (
                  <option key={c.id} value={`cc:${c.id}`}>
                    Cartão: {c.name}
                  </option>
                ))}
            </select>
          </FormField>

          <FormField id="tx-date" label="Data">
            <input
              id="tx-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </FormField>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4">
            {target.startsWith('cc:') && txType === 'expense' && (
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
                Parcelas:
                <input
                  type="number"
                  min={1}
                  max={48}
                  value={installments}
                  onChange={(e) => setInstallments(e.target.value)}
                  className="w-16 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-950"
                />
              </label>
            )}

            <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
              <input
                type="checkbox"
                checked={isRecurring}
                onChange={(e) => setIsRecurring(e.target.checked)}
                className="h-4 w-4 rounded accent-amber-500"
              />
              Despesa fixa/recorrente (não entra em Dívidas Atuais)
            </label>
          </div>

          <button
            type="submit"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 text-sm font-semibold text-white shadow-sm"
          >
            <Plus className="h-4 w-4" />
            Registrar
          </button>
        </div>
        {txError && <p className="mt-2 text-xs font-medium text-rose-500">{txError}</p>}
      </form>

      {/* Despesas Fixas / Recorrentes */}
      <div className="rounded-2xl border border-amber-200 bg-white p-5 shadow-xs dark:border-amber-500/25 dark:bg-slate-900/60">
        <div className="flex items-center gap-2">
          <Repeat className="h-4 w-4 text-amber-500" />
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Despesas Fixas / Recorrentes
          </h2>
        </div>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Entram em <strong>Despesas Mensais</strong>, mas nunca inflam o total de{' '}
          <strong>Dívidas Atuais</strong>.
        </p>

        <form onSubmit={handleAddRecurring} className="mt-4 grid items-end gap-2 sm:grid-cols-4">
          <FormField id="rec-name" label="Despesa fixa">
            <input
              id="rec-name"
              type="text"
              placeholder="Ex: Aluguel, Internet"
              value={recName}
              onChange={(e) => setRecName(e.target.value)}
              className="min-h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
          </FormField>
          <FormField id="rec-amount" label="Valor mensal (R$)">
            <input
              id="rec-amount"
              type="text"
              inputMode="decimal"
              placeholder="Ex: 1800,00"
              value={recAmount}
              onChange={(e) => setRecAmount(e.target.value)}
              className="min-h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs tabular-nums dark:border-slate-700 dark:bg-slate-950"
            />
          </FormField>
          <FormField id="rec-due-day" label="Dia vencimento">
            <input
              id="rec-due-day"
              type="number"
              min={1}
              max={31}
              placeholder="Ex: 10"
              value={recDueDay}
              onChange={(e) => setRecDueDay(e.target.value)}
              className="min-h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
          </FormField>
          <button
            type="submit"
            className="min-h-10 rounded-xl bg-amber-500 px-3 text-xs font-semibold text-white hover:bg-amber-600"
          >
            + Adicionar Fixa
          </button>
        </form>

        {recurringExpenses.length > 0 && (
          <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
            {recurringExpenses.map((item) => (
              <div key={item.id} className="flex items-center justify-between py-2.5 text-sm">
                <div>
                  <p className="font-medium text-slate-800 dark:text-slate-100">{item.name}</p>
                  <p className="text-xs text-slate-400">Vence todo dia {item.dueDay}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-bold tabular-nums text-amber-600 dark:text-amber-400">
                    {formatBRL(item.expectedAmountCents)}
                  </span>
                  <button
                    type="button"
                    onClick={() => deleteRecurringExpense(item.id)}
                    className="text-slate-400 hover:text-rose-500"
                    aria-label={`Excluir ${item.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Últimos lançamentos */}
      {sortedTxs.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/60">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Últimos Lançamentos
          </h2>
          <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
            {sortedTxs.map((tx) => (
              <div key={tx.id} className="flex items-center justify-between py-2.5 text-sm">
                <div>
                  <p className="font-medium text-slate-800 dark:text-slate-100">
                    {tx.description}
                    {tx.isRecurring && (
                      <span className="ml-2 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                        Fixa
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-slate-400">{tx.date}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={
                      tx.type === 'income'
                        ? 'font-bold tabular-nums text-emerald-600 dark:text-emerald-400'
                        : 'font-bold tabular-nums text-rose-600 dark:text-rose-400'
                    }
                  >
                    {tx.type === 'income' ? '+' : '-'} {formatBRL(tx.amountCents)}
                  </span>
                  <button
                    type="button"
                    onClick={() => deleteTransaction(tx.id)}
                    aria-label={`Excluir ${tx.description}`}
                    className="text-slate-400 hover:text-rose-500"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
