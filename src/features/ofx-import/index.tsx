import { useMemo, useState, type ChangeEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  FileUp,
  History,
  Repeat,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { FormField } from '@/components/ui/FormField';
import { Select } from '@/components/ui/Select';
import { formatIsoDateBR } from '@/domain/dates';
import { formatBRL } from '@/domain/money';
import {
  decodeOfxBuffer,
  detectInvoiceReferenceMonthFromOfx,
  parseOfxText,
  reconcileOfxTransactions,
  type ParsedOfxDocument,
  type ReconciledOfxItem,
} from '@/domain/ofx/parser';
import { useFinanceOverview } from '@/hooks/useFinanceData';
import { cn } from '@/lib/utils';
import { commitOfxImport, undoImportBatch } from '@/services/ofxImportService';

export function OfxImportPage() {
  const overview = useFinanceOverview();
  const accounts = useMemo(
    () => overview.accounts.filter((a) => !a.isArchived),
    [overview.accounts]
  );
  const creditCards = useMemo(
    () => overview.creditCards.filter((c) => !c.isArchived),
    [overview.creditCards]
  );
  const existingTransactions = overview.transactions;
  const rules = overview.categorizationRules;
  const batches = overview.importBatches;

  const [fileName, setFileName] = useState<string>('');
  const [parsedDoc, setParsedDoc] = useState<ParsedOfxDocument | null>(null);
  const [targetType, setTargetType] = useState<'account' | 'credit_card'>('account');
  const [targetId, setTargetId] = useState<string>('');
  const [invoiceReferenceMonth, setInvoiceReferenceMonth] = useState<string>('');
  const [overrides, setOverrides] = useState<
    Record<string, { selected?: boolean; isRecurring?: boolean }>
  >({});
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const reconciledItems: ReconciledOfxItem[] = useMemo(() => {
    if (!parsedDoc || !targetId) return [];
    const base = reconcileOfxTransactions({
      targetId,
      parsed: parsedDoc.transactions,
      existingTransactions,
      rules,
    });
    return base.map((item) => {
      const ov = overrides[item.tempId];
      if (!ov) return item;
      return {
        ...item,
        selected: ov.selected ?? item.selected,
        isRecurring: ov.isRecurring ?? item.isRecurring,
      };
    });
  }, [parsedDoc, targetId, existingTransactions, rules, overrides]);

  async function handleFileSelect(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setSuccessMsg(null);
    setOverrides({});

    try {
      const buffer = await file.arrayBuffer();
      const text = decodeOfxBuffer(buffer);
      const doc = parseOfxText(text);

      setFileName(file.name);
      setParsedDoc(doc);
      setTargetType(doc.targetType);
      setInvoiceReferenceMonth(
        doc.targetType === 'credit_card'
          ? detectInvoiceReferenceMonthFromOfx(file.name, text) ?? ''
          : ''
      );

      if (doc.targetType === 'credit_card') {
        setTargetId(creditCards[0]?.id ?? '');
      } else {
        setTargetId(accounts[0]?.id ?? '');
      }
    } catch (err) {
      setParsedDoc(null);
      setError(err instanceof Error ? err.message : 'Erro ao ler o arquivo OFX.');
    } finally {
      e.target.value = '';
    }
  }

  async function handleConfirmImport() {
    if (!parsedDoc || !targetId) return;
    setIsSaving(true);
    setError(null);
    try {
      const batch = await commitOfxImport({
        fileName,
        targetType,
        targetId,
        invoiceReferenceMonth:
          targetType === 'credit_card' && invoiceReferenceMonth
            ? invoiceReferenceMonth
            : undefined,
        items: reconciledItems,
      });
      setSuccessMsg(
        `Importação concluída: ${batch.importedCount} lançamentos salvos (${batch.duplicateCount} duplicados ignorados).`
      );
      setParsedDoc(null);
      setOverrides({});
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao salvar importação.');
    } finally {
      setIsSaving(false);
    }
  }

  const selectedCount = reconciledItems.filter((i) => i.selected).length;
  const duplicateCount = reconciledItems.filter((i) => i.isDuplicate).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
          Importar OFX
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Suporte a OFX 1.x (SGML — bancos BR) e 2.x (XML), deduplicação automática e conciliação
          antes de salvar.
        </p>
      </div>

      {/* Etapa 1: Upload OFX */}
      <section className="rounded-2xl border-2 border-dashed border-violet-300 bg-white p-6 text-center shadow-xs dark:border-violet-500/35 dark:bg-slate-900/60">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-md shadow-violet-500/25">
          <FileUp className="h-6 w-6" />
        </div>
        <h2 className="mt-3 text-base font-bold text-slate-900 dark:text-slate-100">
          Selecione seu extrato ou fatura (.ofx)
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Compatível com Nubank, Itaú, Inter, Bradesco, BB, Santander, BTG e app Arquivos/iCloud no
          iPhone.
        </p>

        <label className="mt-4 inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 text-sm font-semibold text-white shadow-sm shadow-violet-500/25 hover:opacity-95">
          <FileUp className="h-4 w-4" />
          Escolher arquivo .OFX
          <input
            type="file"
            accept=".ofx,.OFX,application/x-ofx,text/plain,*/*"
            onChange={handleFileSelect}
            className="hidden"
          />
        </label>
      </section>

      {error && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Etapa 2 & 3: Vincular Destino + Preview & Conciliação */}
      {parsedDoc && (
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/60">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-violet-600 dark:text-violet-400">
                Preview & Conciliação
              </p>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">{fileName}</h3>
              {parsedDoc.reportedBalanceCents !== undefined && (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Saldo informado no OFX:{' '}
                  <strong className="tabular-nums">
                    {formatBRL(parsedDoc.reportedBalanceCents)}
                  </strong>
                </p>
              )}
            </div>

            <div className="grid w-full gap-3 sm:flex sm:w-auto">
              <FormField id="ofx-target-type" label="Tipo de destino" className="sm:w-44">
                <Select
                  id="ofx-target-type"
                  value={targetType}
                  onChange={(e) => {
                    const nextType = e.target.value as 'account' | 'credit_card';
                    setTargetType(nextType);
                    setTargetId(
                      nextType === 'credit_card' ? creditCards[0]?.id ?? '' : accounts[0]?.id ?? ''
                    );
                  }}
                  className="text-xs font-semibold"
                >
                  <option value="account">Conta Bancária</option>
                  <option value="credit_card">Cartão de Crédito</option>
                </Select>
              </FormField>

              <FormField id="ofx-target-id" label="Conta / Cartão destino" className="sm:w-52">
                <Select
                  id="ofx-target-id"
                  value={targetId}
                  onChange={(e) => setTargetId(e.target.value)}
                  className="text-xs font-semibold"
                >
                  <option value="">Selecionar destino...</option>
                  {targetType === 'account'
                    ? accounts.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                        </option>
                      ))
                    : creditCards.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                </Select>
              </FormField>

              {targetType === 'credit_card' && (
                <FormField id="ofx-invoice-month" label="Fatura de referência" className="sm:w-44">
                  <input
                    id="ofx-invoice-month"
                    type="month"
                    value={invoiceReferenceMonth}
                    onChange={(e) => setInvoiceReferenceMonth(e.target.value)}
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-900 outline-none focus:border-violet-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </FormField>
              )}
            </div>
          </div>

          {!targetId ? (
            <div className="rounded-xl bg-amber-50 p-4 text-xs text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
              Cadastre ao menos uma{' '}
              <Link to="/contas" className="font-bold underline">
                Conta ou Cartão
              </Link>{' '}
              para vincular e importar este arquivo OFX.
            </div>
          ) : (
            <>
              {/* Contadores */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2 text-xs font-semibold">
                  <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-emerald-700 dark:text-emerald-300">
                    {selectedCount} para importar
                  </span>
                  <span className="rounded-full bg-slate-200 px-3 py-1 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    {duplicateCount} duplicadas ignoradas
                  </span>
                </div>

                <button
                  type="button"
                  disabled={selectedCount === 0 || isSaving}
                  onClick={handleConfirmImport}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-5 text-sm font-semibold text-white shadow-sm disabled:opacity-40"
                >
                  <Sparkles className="h-4 w-4" />
                  {isSaving ? 'Importando...' : `Confirmar (${selectedCount})`}
                </button>
              </div>

              {/* Lista de lançamentos */}
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {reconciledItems.map((item) => (
                  <div
                    key={item.tempId}
                    className={cn(
                      'flex flex-wrap items-center justify-between gap-3 py-3 text-sm',
                      item.isDuplicate && 'opacity-50'
                    )}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={item.selected}
                        onChange={(e) =>
                          setOverrides((prev) => ({
                            ...prev,
                            [item.tempId]: { ...prev[item.tempId], selected: e.target.checked },
                          }))
                        }
                        className="mt-1 h-4 w-4 rounded accent-violet-600"
                      />
                      <div>
                        <p className="font-semibold text-slate-800 dark:text-slate-100">
                          {item.description}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                          <span>{formatIsoDateBR(item.date)}</span>
                          {item.isDuplicate && (
                            <span className="rounded-full bg-slate-200 px-2 py-0.5 font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                              Duplicada ({item.duplicateReason})
                            </span>
                          )}
                          {item.installmentNumber && item.totalInstallments && (
                            <span className="rounded-full bg-violet-500/15 px-2 py-0.5 font-semibold text-violet-700 dark:text-violet-300">
                              Parcela {item.installmentNumber}/{item.totalInstallments}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      {item.suggestedType === 'expense' && (
                        <button
                          type="button"
                          onClick={() =>
                            setOverrides((prev) => ({
                              ...prev,
                              [item.tempId]: {
                                ...prev[item.tempId],
                                isRecurring: !item.isRecurring,
                              },
                            }))
                          }
                          className={cn(
                            'inline-flex min-h-8 items-center gap-1 rounded-full px-2.5 text-[11px] font-semibold transition-colors',
                            item.isRecurring
                              ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                              : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                          )}
                        >
                          <Repeat className="h-3 w-3" />
                          {item.isRecurring ? 'Fixa' : 'Comum'}
                        </button>
                      )}

                      <span
                        className={cn(
                          'font-bold tabular-nums',
                          item.suggestedType === 'income'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        )}
                      >
                        {item.suggestedType === 'income' ? '+' : '-'} {formatBRL(item.amountCents)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>
      )}

      {/* Histórico de Importações */}
      {batches.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/60">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-violet-500" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Histórico de Importações OFX
            </h2>
          </div>
          <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
            {batches.map((b) => (
              <div key={b.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <div>
                  <p className="font-semibold text-slate-800 dark:text-slate-100">{b.fileName}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {b.importedCount} importados • {b.duplicateCount} duplicados •{' '}
                    {formatIsoDateBR(b.importedAt)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => undoImportBatch(b.id)}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-rose-200 px-3 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-500/30 dark:text-rose-400 dark:hover:bg-rose-500/10"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Desfazer
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
