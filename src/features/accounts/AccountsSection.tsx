import { useState, type FormEvent } from 'react';
import {
  Check,
  Eye,
  EyeOff,
  Pencil,
  PiggyBank as PiggyBankIcon,
  Plus,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { FormField } from '@/components/ui/FormField';
import {
  calculateAccountBalanceCents,
  computeAdjustedInitialBalanceCents,
} from '@/domain/balances';
import { formatBRL, parseCurrencyToCents } from '@/domain/money';
import type { Account, AccountType, PiggyBank, Transaction } from '@/domain/types';
import {
  createAccount,
  createPiggyBank,
  deleteAccount,
  deletePiggyBank,
  updateAccountBalance,
} from '@/services/financeService';

interface Props {
  accounts: Account[];
  piggyBanks: PiggyBank[];
  transactions: Transaction[];
}

const ACCOUNT_TYPES: Array<{ value: AccountType; label: string }> = [
  { value: 'checking', label: 'Conta Corrente' },
  { value: 'savings', label: 'Poupança' },
  { value: 'cash', label: 'Carteira / Dinheiro' },
  { value: 'investment', label: 'Corretora / Investimento' },
];

export function AccountsSection({ accounts, piggyBanks, transactions }: Props) {
  const [name, setName] = useState('');
  const [institution, setInstitution] = useState('');
  const [type, setType] = useState<AccountType>('checking');
  const [initialBalance, setInitialBalance] = useState('0,00');
  const [showInDashboard, setShowInDashboard] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [piggyAccountId, setPiggyAccountId] = useState<string | null>(null);
  const [piggyName, setPiggyName] = useState('');
  const [piggyBalance, setPiggyBalance] = useState('0,00');
  const [piggyYield, setPiggyYield] = useState('100% CDI');

  const [editingBalanceAccountId, setEditingBalanceAccountId] = useState<string | null>(null);
  const [editingBalanceValue, setEditingBalanceValue] = useState('');
  const [isSavingBalance, setIsSavingBalance] = useState(false);

  function handleStartEditBalance(acc: Account, currentBalanceCents: number) {
    setError(null);
    setEditingBalanceAccountId(acc.id);
    setEditingBalanceValue((currentBalanceCents / 100).toFixed(2).replace('.', ','));
  }

  async function handleSaveBalance(e: FormEvent, acc: Account) {
    e.preventDefault();
    setError(null);
    try {
      const targetBalanceCents = parseCurrencyToCents(editingBalanceValue || '0');
      const nextInitialBalanceCents = computeAdjustedInitialBalanceCents(
        acc,
        transactions,
        targetBalanceCents
      );
      setIsSavingBalance(true);
      await updateAccountBalance(acc.id, nextInitialBalanceCents);
      setEditingBalanceAccountId(null);
      setEditingBalanceValue('');
    } catch {
      setError('Valor de saldo inválido. Ex: 1500,00');
    } finally {
      setIsSavingBalance(false);
    }
  }

  async function handleAddAccount(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError('Informe o nome da conta.');
      return;
    }
    try {
      const initialBalanceCents = parseCurrencyToCents(initialBalance || '0');
      await createAccount({
        name,
        institution: institution || name,
        type,
        initialBalanceCents,
        showInDashboard,
      });
      setName('');
      setInstitution('');
      setInitialBalance('0,00');
    } catch {
      setError('Valor de saldo inicial inválido. Ex: 1500,00');
    }
  }

  async function handleAddPiggy(e: FormEvent, accountId: string) {
    e.preventDefault();
    if (!piggyName.trim()) return;
    try {
      const balanceCents = parseCurrencyToCents(piggyBalance || '0');
      await createPiggyBank({
        accountId,
        name: piggyName,
        balanceCents,
        yieldLabel: piggyYield,
        showInDashboard: false,
      });
      setPiggyName('');
      setPiggyBalance('0,00');
      setPiggyAccountId(null);
    } catch {
      setError('Valor da caixinha inválido. Ex: 500,00');
    }
  }

  return (
    <div className="space-y-6">
      {/* Form Nova Conta */}
      <form
        onSubmit={handleAddAccount}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/60"
      >
        <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">Nova Conta</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <FormField id="account-name" label="Nome da conta">
            <input
              id="account-name"
              type="text"
              placeholder="Ex: Nubank"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 outline-none focus:border-violet-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </FormField>
          <FormField id="account-institution" label="Instituição (opcional)">
            <input
              id="account-institution"
              type="text"
              placeholder="Ex: Nu Pagamentos"
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 outline-none focus:border-violet-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </FormField>
          <FormField id="account-type" label="Tipo de conta">
            <select
              id="account-type"
              value={type}
              onChange={(e) => setType(e.target.value as AccountType)}
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:border-violet-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              {ACCOUNT_TYPES.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </FormField>
          <FormField id="account-initial-balance" label="Saldo inicial (R$)">
            <input
              id="account-initial-balance"
              type="text"
              inputMode="decimal"
              placeholder="Ex: 1500,00"
              value={initialBalance}
              onChange={(e) => setInitialBalance(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm tabular-nums text-slate-900 outline-none focus:border-violet-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </FormField>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={showInDashboard}
              onChange={(e) => setShowInDashboard(e.target.checked)}
              className="h-4 w-4 rounded accent-violet-600"
            />
            Exibir no Saldo Atual da Tela Inicial
          </label>

          <button
            type="submit"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-4 text-sm font-semibold text-white shadow-sm shadow-emerald-500/25 hover:opacity-95"
          >
            <Plus className="h-4 w-4" />
            Adicionar Conta
          </button>
        </div>

        {error && <p className="mt-2 text-xs font-medium text-rose-500">{error}</p>}
      </form>

      {/* Lista de Contas + Caixinhas */}
      {accounts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-400">
          Nenhuma conta cadastrada ainda. Crie sua primeira conta (ex: Nubank) acima!
        </div>
      ) : (
        <div className="space-y-4">
          {accounts.map((acc) => {
            const balanceCents = calculateAccountBalanceCents(acc, transactions);
            const accPiggies = piggyBanks.filter((p) => p.accountId === acc.id && !p.isArchived);

            return (
              <div
                key={acc.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/60"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-500/15 text-violet-600 dark:text-violet-400">
                      <Wallet className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-bold text-slate-900 dark:text-slate-50">
                          {acc.name}
                        </h3>
                        <span
                          className={
                            acc.showInDashboard
                              ? 'inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300'
                              : 'inline-flex items-center gap-1 rounded-full bg-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                          }
                        >
                          {acc.showInDashboard ? (
                            <>
                              <Eye className="h-3 w-3" /> No Dash
                            </>
                          ) : (
                            <>
                              <EyeOff className="h-3 w-3" /> Oculta
                            </>
                          )}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {acc.institution}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 sm:gap-3">
                    <span className="text-xl font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">
                      {formatBRL(balanceCents)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        editingBalanceAccountId === acc.id
                          ? setEditingBalanceAccountId(null)
                          : handleStartEditBalance(acc, balanceCents)
                      }
                      aria-label={`Atualizar saldo de ${acc.name}`}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Saldo
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setPiggyAccountId(piggyAccountId === acc.id ? null : acc.id)
                      }
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-violet-200 bg-violet-50 px-3 text-xs font-semibold text-violet-700 hover:bg-violet-100 dark:border-violet-500/30 dark:bg-violet-500/15 dark:text-violet-300"
                    >
                      <PiggyBankIcon className="h-3.5 w-3.5" />+ Caixinha
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteAccount(acc.id)}
                      aria-label={`Excluir conta ${acc.name}`}
                      className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 hover:bg-rose-500/10 hover:text-rose-500"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Form Atualizar Saldo da Conta */}
                {editingBalanceAccountId === acc.id && (
                  <form
                    onSubmit={(e) => handleSaveBalance(e, acc)}
                    className="mt-4 flex flex-wrap items-end gap-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5 dark:border-emerald-500/25 dark:bg-emerald-500/10"
                  >
                    <div className="min-w-48 flex-1">
                      <label
                        htmlFor={`edit-balance-${acc.id}`}
                        className="mb-1 block text-xs font-semibold text-emerald-900 dark:text-emerald-200"
                      >
                        Novo saldo atual de {acc.name} (R$)
                      </label>
                      <input
                        id={`edit-balance-${acc.id}`}
                        type="text"
                        inputMode="decimal"
                        value={editingBalanceValue}
                        onChange={(e) => setEditingBalanceValue(e.target.value)}
                        placeholder="Ex: 1500,00"
                        className="min-h-11 w-full rounded-xl border border-emerald-300 bg-white px-3.5 text-sm tabular-nums text-slate-900 outline-none focus:border-emerald-500 dark:border-emerald-700 dark:bg-slate-950 dark:text-slate-100"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={isSavingBalance}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-60"
                    >
                      <Check className="h-4 w-4" />
                      {isSavingBalance ? 'Salvando...' : 'Salvar saldo'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingBalanceAccountId(null)}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                    >
                      <X className="h-4 w-4" />
                      Cancelar
                    </button>
                  </form>
                )}

                {/* Form Nova Caixinha */}
                {piggyAccountId === acc.id && (
                  <form
                    onSubmit={(e) => handleAddPiggy(e, acc.id)}
                    className="mt-4 grid items-end gap-2 rounded-xl border border-violet-200 bg-violet-50/50 p-3 dark:border-violet-500/25 dark:bg-violet-500/10 sm:grid-cols-4"
                  >
                    <FormField id={`piggy-name-${acc.id}`} label="Nome da caixinha">
                      <input
                        id={`piggy-name-${acc.id}`}
                        type="text"
                        placeholder="Ex: Caixinha Pedaleira"
                        value={piggyName}
                        onChange={(e) => setPiggyName(e.target.value)}
                        className="min-h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-slate-950"
                      />
                    </FormField>
                    <FormField id={`piggy-balance-${acc.id}`} label="Saldo atual (R$)">
                      <input
                        id={`piggy-balance-${acc.id}`}
                        type="text"
                        inputMode="decimal"
                        placeholder="Ex: 500,00"
                        value={piggyBalance}
                        onChange={(e) => setPiggyBalance(e.target.value)}
                        className="min-h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs tabular-nums dark:border-slate-700 dark:bg-slate-950"
                      />
                    </FormField>
                    <FormField id={`piggy-yield-${acc.id}`} label="Rendimento">
                      <input
                        id={`piggy-yield-${acc.id}`}
                        type="text"
                        placeholder="Ex: 100% CDI"
                        value={piggyYield}
                        onChange={(e) => setPiggyYield(e.target.value)}
                        className="min-h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-slate-950"
                      />
                    </FormField>
                    <button
                      type="submit"
                      className="min-h-10 rounded-lg bg-violet-600 px-3 text-xs font-semibold text-white hover:bg-violet-500"
                    >
                      Salvar Caixinha
                    </button>
                  </form>
                )}

                {/* Lista de Caixinhas desta conta */}
                {accPiggies.length > 0 && (
                  <div className="mt-4 space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Caixinhas em {acc.name}
                    </p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {accPiggies.map((pb) => (
                        <div
                          key={pb.id}
                          className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-950/60"
                        >
                          <div className="flex items-center gap-2.5">
                            <PiggyBankIcon className="h-4 w-4 text-violet-500" />
                            <div>
                              <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                                {pb.name}
                              </p>
                              {pb.yieldLabel && (
                                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                  {pb.yieldLabel}
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold tabular-nums text-violet-600 dark:text-violet-400">
                              {formatBRL(pb.balanceCents)}
                            </span>
                            <button
                              type="button"
                              onClick={() => deletePiggyBank(pb.id)}
                              aria-label={`Excluir caixinha ${pb.name}`}
                              className="p-1 text-slate-400 hover:text-rose-500"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
