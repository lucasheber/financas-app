import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme, type ThemePreference } from '@/lib/theme';
import { cn } from '@/lib/utils';

const themeOptions: Array<{ value: ThemePreference; label: string; icon: typeof Sun }> = [
  { value: 'light', label: 'Claro', icon: Sun },
  { value: 'dark', label: 'Escuro', icon: Moon },
  { value: 'system', label: 'Sistema', icon: Monitor },
];

export function SettingsPage() {
  const { theme, setTheme } = useTheme();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
          Configurações
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Personalize o tema, escolha quais contas aparecem no Saldo Atual da Tela Inicial e faça
          backup local.
        </p>
      </div>

      {/* Aparência / Tema */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/60">
        <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">Aparência</h2>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Escolha entre tema claro, escuro ou acompanhar automaticamente o sistema (iOS/macOS).
        </p>

        <div className="mt-4 grid grid-cols-3 gap-2">
          {themeOptions.map(({ value, label, icon: Icon }) => {
            const active = theme === value;
            return (
              <button
                key={value}
                type="button"
                onClick={() => setTheme(value)}
                className={cn(
                  'flex min-h-12 items-center justify-center gap-2 rounded-xl border text-sm font-semibold transition-all',
                  active
                    ? 'border-violet-600 bg-violet-600 text-white shadow-sm shadow-violet-500/25'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800'
                )}
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Contas no Dashboard (Marco M1) */}
      <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-5 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-300">
        <p className="font-semibold text-slate-900 dark:text-slate-100">
          Contas exibidas no Saldo da Tela Inicial & Backup JSON
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Será habilitado no <strong>Marco M1</strong> conforme{' '}
          <code className="text-emerald-600 dark:text-emerald-400">
            specs/03-features-dashboard-debts.md
          </code>
          .
        </p>
      </section>
    </div>
  );
}
