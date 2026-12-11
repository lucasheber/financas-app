import { useMemo, useState, type FormEvent } from 'react';
import {
  Car,
  Home,
  Laptop,
  Music,
  PiggyBank as PiggyBankIcon,
  Plane,
  Plus,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { FormField } from '@/components/ui/FormField';
import { projectGoal } from '@/domain/goals';
import { formatBRL, parseCurrencyToCents } from '@/domain/money';
import type { GoalCategory } from '@/domain/types';
import { useFinanceOverview } from '@/hooks/useFinanceData';
import { contributeToGoal, createGoal, deleteGoal } from '@/services/goalService';

const ICON_MAP = {
  music: Music,
  shield: Shield,
  plane: Plane,
  car: Car,
  home: Home,
  laptop: Laptop,
  'trending-up': TrendingUp,
  sparkles: Sparkles,
  target: Target,
} as const;

type IconKey = keyof typeof ICON_MAP;

const COLOR_OPTIONS = [
  { label: 'Violeta', value: '#8b5cf6' },
  { label: 'Esmeralda', value: '#10b981' },
  { label: 'Rosa', value: '#ec4899' },
  { label: 'Azul', value: '#0ea5e9' },
  { label: 'Âmbar', value: '#f59e0b' },
];

const monthYearFormatter = new Intl.DateTimeFormat('pt-BR', {
  month: 'short',
  year: 'numeric',
});

export function InvestmentsPage() {
  const overview = useFinanceOverview();
  const accounts = useMemo(
    () => overview.accounts.filter((a) => !a.isArchived),
    [overview.accounts]
  );
  const piggyBanks = useMemo(
    () => overview.piggyBanks.filter((p) => !p.isArchived),
    [overview.piggyBanks]
  );
  const goals = overview.goals;

  const [name, setName] = useState('');
  const [icon, setIcon] = useState<IconKey>('music');
  const [color, setColor] = useState('#8b5cf6');
  const [category, setCategory] = useState<GoalCategory>('purchase');
  const [targetAmount, setTargetAmount] = useState('');
  const [currentAmount, setCurrentAmount] = useState('0,00');
  const [monthlyContribution, setMonthlyContribution] = useState('');
  const [annualYield, setAnnualYield] = useState('');
  const [piggyBankId, setPiggyBankId] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Simulador rápido por meta (goalId -> aporte mensal simulado em centavos)
  const [simulatedMonthly, setSimulatedMonthly] = useState<Record<string, number>>({});

  function handleSelectPiggyBank(nextId: string) {
    setPiggyBankId(nextId);
    const pb = piggyBanks.find((p) => p.id === nextId);
    if (pb) {
      setCurrentAmount((pb.balanceCents / 100).toFixed(2).replace('.', ','));
    }
  }

  async function handleAddGoal(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!name.trim() || !targetAmount.trim()) {
      setError('Informe o nome e o valor alvo da meta.');
      return;
    }

    try {
      const targetAmountCents = Math.abs(parseCurrencyToCents(targetAmount));
      const currentAmountCents = Math.abs(parseCurrencyToCents(currentAmount || '0'));
      const monthlyContributionCents = Math.abs(parseCurrencyToCents(monthlyContribution || '0'));
      const yieldFloat = Number(annualYield.replace(',', '.')) || 0;
      const expectedAnnualReturnBps = yieldFloat > 0 ? Math.round(yieldFloat * 100) : undefined;

      const selectedPiggy = piggyBanks.find((p) => p.id === piggyBankId);

      await createGoal({
        name,
        icon,
        color,
        category,
        targetAmountCents,
        currentAmountCents,
        monthlyContributionCents,
        expectedAnnualReturnBps,
        accountId: selectedPiggy?.accountId,
        piggyBankId: selectedPiggy?.id,
      });

      setName('');
      setTargetAmount('');
      setCurrentAmount('0,00');
      setMonthlyContribution('');
      setAnnualYield('');
      setPiggyBankId('');
    } catch {
      setError('Verifique os valores monetários informados. Ex: 2000,00');
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
          Metas, Caixinhas & Investimentos
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Crie objetivos vinculados às suas Caixinhas (ex: Nubank) e veja exatamente em quantos
          meses você conquista cada meta.
        </p>
      </div>

      {/* Formulário Nova Meta */}
      <form
        onSubmit={handleAddGoal}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/60"
      >
        <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
          Nova Meta / Objetivo
        </h2>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <FormField id="goal-name" label="Nome do objetivo">
            <input
              id="goal-name"
              type="text"
              placeholder="Ex: Pedaleira Guitarra"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </FormField>

          <FormField id="goal-category" label="Categoria">
            <select
              id="goal-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as GoalCategory)}
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="purchase">Compra / Equipamento</option>
              <option value="emergency_fund">Reserva de Emergência</option>
              <option value="travel">Viagem</option>
              <option value="investment">Investimento</option>
              <option value="retirement">Aposentadoria</option>
              <option value="custom">Outro</option>
            </select>
          </FormField>

          <FormField id="goal-piggy-bank" label="Caixinha vinculada (opcional)">
            <select
              id="goal-piggy-bank"
              value={piggyBankId}
              onChange={(e) => handleSelectPiggyBank(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="">Sem vínculo...</option>
              {piggyBanks.map((pb) => {
                const acc = accounts.find((a) => a.id === pb.accountId);
                return (
                  <option key={pb.id} value={pb.id}>
                    {acc ? `${acc.name} • ` : ''}
                    {pb.name} ({formatBRL(pb.balanceCents)})
                  </option>
                );
              })}
            </select>
          </FormField>

          <FormField id="goal-target" label="Valor da meta (R$)">
            <input
              id="goal-target"
              type="text"
              inputMode="decimal"
              placeholder="Ex: 2000,00"
              value={targetAmount}
              onChange={(e) => setTargetAmount(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm tabular-nums dark:border-slate-700 dark:bg-slate-950"
            />
          </FormField>

          <FormField id="goal-current" label="Valor já acumulado (R$)">
            <input
              id="goal-current"
              type="text"
              inputMode="decimal"
              placeholder="Ex: 500,00"
              value={currentAmount}
              onChange={(e) => setCurrentAmount(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm tabular-nums dark:border-slate-700 dark:bg-slate-950"
            />
          </FormField>

          <FormField id="goal-monthly" label="Aporte mensal (R$)">
            <input
              id="goal-monthly"
              type="text"
              inputMode="decimal"
              placeholder="Ex: 150,00"
              value={monthlyContribution}
              onChange={(e) => setMonthlyContribution(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm tabular-nums dark:border-slate-700 dark:bg-slate-950"
            />
          </FormField>
        </div>

        {/* Ícone, Cor e Rendimento opcional */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1">
              {(Object.keys(ICON_MAP) as IconKey[]).map((key) => {
                const IconComp = ICON_MAP[key];
                const active = icon === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setIcon(key)}
                    aria-label={`Ícone ${key}`}
                    className="flex h-9 w-9 items-center justify-center rounded-lg border transition-all"
                    style={{
                      borderColor: active ? color : 'transparent',
                      backgroundColor: active ? `${color}22` : undefined,
                      color: active ? color : undefined,
                    }}
                  >
                    <IconComp className="h-4 w-4" />
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5">
              {COLOR_OPTIONS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => setColor(c.value)}
                  aria-label={`Cor ${c.label}`}
                  className="h-6 w-6 rounded-full transition-transform"
                  style={{
                    backgroundColor: c.value,
                    transform: color === c.value ? 'scale(1.2)' : 'scale(1)',
                    boxShadow: color === c.value ? `0 0 0 2px #fff, 0 0 0 4px ${c.value}` : undefined,
                  }}
                />
              ))}
            </div>

            <input
              type="text"
              inputMode="decimal"
              placeholder="Rend. % a.a. (opc.)"
              value={annualYield}
              onChange={(e) => setAnnualYield(e.target.value)}
              className="min-h-9 w-36 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs tabular-nums dark:border-slate-700 dark:bg-slate-950"
            />
          </div>

          <button
            type="submit"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 text-sm font-semibold text-white shadow-sm shadow-violet-500/25"
          >
            <Plus className="h-4 w-4" />
            Criar Meta
          </button>
        </div>

        {error && <p className="mt-2 text-xs font-medium text-rose-500">{error}</p>}
      </form>

      {/* Cards de Metas */}
      {goals.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-400">
          Nenhuma meta criada ainda. Que tal testar cadastrando uma <strong>Pedaleira</strong> de R$
          2.000 com R$ 500 guardados e R$ 150/mês?
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {goals.map((goal) => {
            const IconComp = ICON_MAP[(goal.icon as IconKey) in ICON_MAP ? (goal.icon as IconKey) : 'target'];
            const linkedPiggy = piggyBanks.find((p) => p.id === goal.piggyBankId);
            const linkedAcc = accounts.find(
              (a) => a.id === (linkedPiggy?.accountId ?? goal.accountId)
            );
            const effectiveCurrentCents = linkedPiggy
              ? linkedPiggy.balanceCents
              : goal.currentAmountCents;

            const activeMonthly = simulatedMonthly[goal.id] ?? goal.monthlyContributionCents;
            const proj = projectGoal({
              targetAmountCents: goal.targetAmountCents,
              currentAmountCents: effectiveCurrentCents,
              monthlyContributionCents: activeMonthly,
              expectedAnnualReturnBps: goal.expectedAnnualReturnBps,
            });

            const maxSlider = Math.max(goal.monthlyContributionCents * 3, 100000);

            return (
              <div
                key={goal.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/60"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className="flex h-12 w-12 items-center justify-center rounded-2xl text-white shadow-sm"
                        style={{ backgroundColor: goal.color }}
                      >
                        <IconComp className="h-6 w-6" />
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-slate-900 dark:text-slate-50">
                          {goal.name}
                        </h3>
                        {(linkedAcc || linkedPiggy) && (
                          <span className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            <PiggyBankIcon className="h-3 w-3 text-violet-500" />
                            {linkedAcc ? `${linkedAcc.name}` : ''}
                            {linkedAcc && linkedPiggy ? ' • ' : ''}
                            {linkedPiggy ? linkedPiggy.name : ''}
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => deleteGoal(goal.id)}
                      aria-label={`Excluir meta ${goal.name}`}
                      className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 hover:bg-rose-500/10 hover:text-rose-500"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Barra de progresso */}
                  <div className="mt-4">
                    <div className="flex items-baseline justify-between text-xs font-semibold">
                      <span className="tabular-nums text-slate-700 dark:text-slate-200">
                        {formatBRL(effectiveCurrentCents)} de {formatBRL(goal.targetAmountCents)}
                      </span>
                      <span className="text-sm font-extrabold" style={{ color: goal.color }}>
                        {proj.progressPercent}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-3 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${proj.progressPercent}%`,
                          backgroundColor: goal.color,
                        }}
                      />
                    </div>
                    <p className="mt-1 text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                      Faltam {formatBRL(proj.remainingCents)}
                    </p>
                  </div>

                  {/* Destaque de Previsão em Meses */}
                  <div
                    className="mt-4 rounded-xl p-3 text-xs font-medium"
                    style={{ backgroundColor: `${goal.color}16` }}
                  >
                    {proj.monthsToGoal === 0 ? (
                      <p className="font-bold text-emerald-600 dark:text-emerald-400">
                        Meta conquistada! Parabéns!
                      </p>
                    ) : proj.monthsToGoal === null ? (
                      <p className="text-slate-600 dark:text-slate-300">
                        Defina um aporte mensal para calcular em quantos meses você conquista.
                      </p>
                    ) : (
                      <p className="text-slate-800 dark:text-slate-100">
                        Continuando com{' '}
                        <strong className="tabular-nums">{formatBRL(activeMonthly)}/mês</strong>,
                        você conquista em{' '}
                        <strong className="text-sm" style={{ color: goal.color }}>
                          {proj.monthsToGoal} {proj.monthsToGoal === 1 ? 'mês' : 'meses'}
                        </strong>
                        {proj.estimatedCompletionDate && (
                          <span> ({monthYearFormatter.format(proj.estimatedCompletionDate)})</span>
                        )}
                        .
                      </p>
                    )}
                  </div>

                  {/* Simulador rápido */}
                  {proj.remainingCents > 0 && (
                    <div className="mt-3">
                      <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          <SlidersHorizontal className="h-3 w-3" /> Simular aporte mensal
                        </span>
                        <span className="font-bold tabular-nums">{formatBRL(activeMonthly)}</span>
                      </div>
                      <input
                        type="range"
                        min={5000}
                        max={maxSlider}
                        step={5000}
                        value={activeMonthly || 5000}
                        onChange={(e) =>
                          setSimulatedMonthly((prev) => ({
                            ...prev,
                            [goal.id]: Number(e.target.value),
                          }))
                        }
                        className="mt-1 w-full accent-violet-600"
                      />
                    </div>
                  )}
                </div>

                {/* Ação rápida: Aportar */}
                {proj.remainingCents > 0 && goal.monthlyContributionCents > 0 && (
                  <div className="mt-4 flex justify-end border-t border-slate-100 pt-3 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => contributeToGoal(goal.id, goal.monthlyContributionCents)}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold text-white shadow-xs"
                      style={{ backgroundColor: goal.color }}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Aportar {formatBRL(goal.monthlyContributionCents)}
                    </button>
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
