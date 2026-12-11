import { useState, type FormEvent } from 'react';
import { CreditCard as CardIcon, Plus, Trash2 } from 'lucide-react';
import { FormField } from '@/components/ui/FormField';
import { formatBRL, parseCurrencyToCents } from '@/domain/money';
import type { CreditCard, Invoice } from '@/domain/types';
import { createCreditCard, deleteCreditCard } from '@/services/financeService';

interface Props {
  creditCards: CreditCard[];
  invoices: Invoice[];
}

export function CreditCardsSection({ creditCards, invoices }: Props) {
  const [name, setName] = useState('');
  const [institution, setInstitution] = useState('');
  const [limit, setLimit] = useState('5000,00');
  const [closingDay, setClosingDay] = useState('10');
  const [dueDay, setDueDay] = useState('17');
  const [error, setError] = useState<string | null>(null);

  async function handleAddCard(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError('Informe o nome do cartão.');
      return;
    }
    try {
      const limitCents = parseCurrencyToCents(limit || '0');
      await createCreditCard({
        name,
        institution: institution || name,
        limitCents,
        closingDay: Math.min(31, Math.max(1, Number(closingDay) || 10)),
        dueDay: Math.min(31, Math.max(1, Number(dueDay) || 17)),
      });
      setName('');
      setInstitution('');
    } catch {
      setError('Limite inválido. Ex: 5000,00');
    }
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleAddCard}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/60"
      >
        <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
          Novo Cartão de Crédito
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <FormField id="card-name" label="Nome do cartão">
            <input
              id="card-name"
              type="text"
              placeholder="Ex: Nubank Roxo"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </FormField>
          <FormField id="card-institution" label="Banco (opcional)">
            <input
              id="card-institution"
              type="text"
              placeholder="Ex: Nubank"
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </FormField>
          <FormField id="card-limit" label="Limite (R$)">
            <input
              id="card-limit"
              type="text"
              inputMode="decimal"
              placeholder="Ex: 5000,00"
              value={limit}
              onChange={(e) => setLimit(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm tabular-nums dark:border-slate-700 dark:bg-slate-950"
            />
          </FormField>
          <FormField id="card-closing-day" label="Dia fechamento">
            <input
              id="card-closing-day"
              type="number"
              min={1}
              max={31}
              placeholder="Ex: 10"
              value={closingDay}
              onChange={(e) => setClosingDay(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </FormField>
          <FormField id="card-due-day" label="Dia vencimento">
            <input
              id="card-due-day"
              type="number"
              min={1}
              max={31}
              placeholder="Ex: 17"
              value={dueDay}
              onChange={(e) => setDueDay(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </FormField>
        </div>
        <div className="mt-4 flex justify-end">
          <button
            type="submit"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-rose-500 to-pink-600 px-4 text-sm font-semibold text-white shadow-sm shadow-rose-500/25 hover:opacity-95"
          >
            <Plus className="h-4 w-4" />
            Adicionar Cartão
          </button>
        </div>
        {error && <p className="mt-2 text-xs font-medium text-rose-500">{error}</p>}
      </form>

      {creditCards.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-400">
          Nenhum cartão cadastrado ainda.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {creditCards.map((card) => {
            const cardInvoices = invoices.filter(
              (inv) => inv.creditCardId === card.id && inv.status !== 'paid'
            );
            const usedCents = cardInvoices.reduce(
              (sum, inv) => sum + Math.max(0, inv.totalCents - inv.paidCents),
              0
            );
            const availableCents = Math.max(0, card.limitCents - usedCents);
            const usedPct =
              card.limitCents > 0 ? Math.min(100, Math.round((usedCents / card.limitCents) * 100)) : 0;

            return (
              <div
                key={card.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/60"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400">
                      <CardIcon className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-slate-900 dark:text-slate-50">
                        {card.name}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Fecha dia {card.closingDay} • Vence dia {card.dueDay}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteCreditCard(card.id)}
                    aria-label={`Excluir cartão ${card.name}`}
                    className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 hover:bg-rose-500/10 hover:text-rose-500"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-4">
                  <div className="flex justify-between text-xs font-medium">
                    <span className="text-rose-600 dark:text-rose-400">
                      Usado: <strong className="tabular-nums">{formatBRL(usedCents)}</strong>
                    </span>
                    <span className="text-emerald-600 dark:text-emerald-400">
                      Livre: <strong className="tabular-nums">{formatBRL(availableCents)}</strong>
                    </span>
                  </div>
                  <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-rose-500 to-pink-500 transition-all"
                      style={{ width: `${usedPct}%` }}
                    />
                  </div>
                  <p className="mt-1 text-right text-[11px] tabular-nums text-slate-400">
                    Limite total: {formatBRL(card.limitCents)} ({usedPct}%)
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
