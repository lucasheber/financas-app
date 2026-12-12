import type { SelectHTMLAttributes } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  wrapperClassName?: string;
}

/**
 * Select padronizado na mesma altura (h-11) e estilo visual dos <input> em desktop e iOS Safari.
 * Usa `appearance-none` + ícone ChevronDown para evitar o encolhimento nativo do Safari/macOS.
 */
export function Select({ className, wrapperClassName, children, ...props }: SelectProps) {
  return (
    <div className={cn('relative w-full', wrapperClassName)}>
      <select
        {...props}
        className={cn(
          'h-11 w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2 pr-9 pl-3.5 text-sm text-slate-900 outline-none focus:border-violet-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100',
          className
        )}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-slate-400"
      />
    </div>
  );
}
