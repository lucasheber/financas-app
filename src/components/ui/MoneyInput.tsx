import type { FocusEvent } from 'react';
import { formatCurrencyInputOnBlur, sanitizeCurrencyInput } from '@/domain/money';
import { cn } from '@/lib/utils';

export interface MoneyInputProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  allowNegative?: boolean;
  className?: string;
  inputClassName?: string;
  'aria-label'?: string;
}

/**
 * Input monetário BRL padronizado:
 * - Digitação natural ("200" = R$ 200,00; "200,50" = R$ 200,50)
 * - Seleciona todo o conteúdo ao focar para evitar concatenação acidental (ex: "200" + "0,00" = "2000,00")
 * - Formata automaticamente para padrão brasileiro no blur ("1.500,00")
 */
export function MoneyInput({
  id,
  value,
  onChange,
  placeholder = '0,00',
  allowNegative = false,
  className,
  inputClassName,
  'aria-label': ariaLabel,
}: MoneyInputProps) {
  function handleFocus(e: FocusEvent<HTMLInputElement>) {
    if (e.currentTarget.value) {
      e.currentTarget.select();
    }
  }

  return (
    <div className={cn('relative flex items-center', className)}>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-3.5 text-xs font-semibold text-slate-400 dark:text-slate-500"
      >
        R$
      </span>
      <input
        id={id}
        type="text"
        inputMode="decimal"
        aria-label={ariaLabel}
        placeholder={placeholder}
        value={value}
        onFocus={handleFocus}
        onChange={(e) => onChange(sanitizeCurrencyInput(e.target.value, allowNegative))}
        onBlur={() => onChange(formatCurrencyInputOnBlur(value, allowNegative))}
        className={cn(
          'min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3.5 pl-9 text-sm tabular-nums text-slate-900 outline-none focus:border-violet-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100',
          inputClassName
        )}
      />
    </div>
  );
}
