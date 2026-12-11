import { useMemo, useState, type ChangeEvent } from 'react';
import { Download, LogOut, Monitor, Moon, PiggyBank, Sun, Upload, Wallet } from 'lucide-react';
import { useAuth } from '@/features/auth/AuthContext';
import { useFinanceOverview } from '@/hooks/useFinanceData';
import { useTheme, type ThemePreference } from '@/lib/theme';
import { cn } from '@/lib/utils';
import {
  exportBackupJson,
  importBackupJson,
  toggleAccountDashboard,
  togglePiggyBankDashboard,
} from '@/services/financeService';

const themeOptions: Array<{ value: ThemePreference; label: string; icon: typeof Sun }> = [
  { value: 'light', label: 'Claro', icon: Sun },
  { value: 'dark', label: 'Escuro', icon: Moon },
  { value: 'system', label: 'Sistema', icon: Monitor },
];

export function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const { user, logout } = useAuth();
  const [backupMessage, setBackupMessage] = useState<{
    kind: 'success' | 'error';
    text: string;
  } | null>(null);

  const overview = useFinanceOverview();
  const accounts = useMemo(
    () => overview.accounts.filter((a) => !a.isArchived),
    [overview.accounts]
  );
  const piggyBanks = useMemo(
    () => overview.piggyBanks.filter((p) => !p.isArchived),
    [overview.piggyBanks]
  );

  async function handleExportBackup() {
    const json = await exportBackupJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `financas-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupMessage({ kind: 'success', text: 'Backup JSON exportado com sucesso.' });
  }

  async function handleImportBackup(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      await importBackupJson(text);
      setBackupMessage({ kind: 'success', text: 'Backup restaurado com sucesso!' });
    } catch {
      setBackupMessage({
        kind: 'error',
        text: 'Arquivo de backup inválido ou corrompido. Nenhum dado foi alterado.',
      });
    } finally {
      e.target.value = '';
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
          Configurações
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Personalize o tema, escolha quais contas aparecem no Saldo Atual da Tela Inicial e
          gerencie seu backup na nuvem.
        </p>
      </div>

      {/* Conta Google conectada */}
      {user && (
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/60">
          <div className="flex items-center gap-3">
            {user.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.name}
                className="h-11 w-11 rounded-full border border-slate-200 object-cover dark:border-slate-700"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-violet-600 text-sm font-bold text-white">
                {user.name.slice(0, 1).toUpperCase()}
              </div>
            )}
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-slate-100">{user.name}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{user.email}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void logout()}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/20"
          >
            <LogOut className="h-4 w-4" />
            Sair da conta
          </button>
        </section>
      )}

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

      {/* Contas exibidas no Saldo da Tela Inicial */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/60">
        <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
          Contas exibidas no Saldo da Tela Inicial
        </h2>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Habilite somente as contas (e caixinhas) que você quer somar no Saldo Atual do dashboard.
        </p>

        {accounts.length === 0 ? (
          <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
            Nenhuma conta cadastrada ainda. Cadastre em <strong>Contas & Cartões</strong>.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
            {accounts.map((acc) => {
              const accPiggies = piggyBanks.filter((p) => p.accountId === acc.id);
              return (
                <div key={acc.id} className="py-3">
                  <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3">
                    <span className="flex items-center gap-2.5 text-sm font-semibold text-slate-800 dark:text-slate-100">
                      <Wallet className="h-4 w-4 text-emerald-500" />
                      {acc.name}
                    </span>
                    <input
                      type="checkbox"
                      checked={acc.showInDashboard}
                      onChange={(e) => toggleAccountDashboard(acc.id, e.target.checked)}
                      className="h-5 w-5 rounded accent-emerald-600"
                    />
                  </label>

                  {accPiggies.map((pb) => (
                    <label
                      key={pb.id}
                      className="mt-1 flex min-h-11 cursor-pointer items-center justify-between gap-3 pl-7"
                    >
                      <span className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
                        <PiggyBank className="h-3.5 w-3.5 text-violet-500" />
                        {pb.name}
                      </span>
                      <input
                        type="checkbox"
                        checked={pb.showInDashboard}
                        onChange={(e) => togglePiggyBankDashboard(pb.id, e.target.checked)}
                        className="h-5 w-5 rounded accent-violet-600"
                      />
                    </label>
                  ))}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Backup & Restauração JSON */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/60">
        <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
          Backup Local (JSON)
        </h2>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Seus dados ficam apenas neste dispositivo. Exporte backups periódicos para segurança ou
          migração.
        </p>

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleExportBackup}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-4 text-sm font-semibold text-white shadow-sm"
          >
            <Download className="h-4 w-4" />
            Exportar Backup JSON
          </button>

          <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800">
            <Upload className="h-4 w-4" />
            Restaurar Backup
            <input
              type="file"
              accept="application/json,.json"
              onChange={handleImportBackup}
              className="hidden"
            />
          </label>
        </div>

        {backupMessage && (
          <p
            className={cn(
              'mt-3 text-xs font-semibold',
              backupMessage.kind === 'success' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'
            )}
          >
            {backupMessage.text}
          </p>
        )}
      </section>
    </div>
  );
}
