import {
  Compass,
  CreditCard,
  FileUp,
  LayoutDashboard,
  Moon,
  Scale,
  Settings,
  Sun,
  Target,
} from 'lucide-react';
import { NavLink, Outlet } from 'react-router-dom';
import { useTheme } from '@/lib/theme';
import { cn } from '@/lib/utils';

const desktopNav = [
  { to: '/', label: 'Visão Geral', icon: LayoutDashboard, end: true },
  { to: '/importar-ofx', label: 'Importar OFX', icon: FileUp },
  { to: '/contas', label: 'Contas & Cartões', icon: CreditCard },
  { to: '/dividas', label: 'Dívidas', icon: Scale },
  { to: '/investimentos', label: 'Metas & Caixinhas', icon: Target },
  { to: '/planos', label: 'Planos', icon: Compass },
  { to: '/configuracoes', label: 'Configurações', icon: Settings },
];

const mobileTabNav = [
  { to: '/', label: 'Início', icon: LayoutDashboard, end: true },
  { to: '/contas', label: 'Contas', icon: CreditCard },
  { to: '/importar-ofx', label: 'OFX', icon: FileUp },
  { to: '/investimentos', label: 'Metas', icon: Target },
  { to: '/dividas', label: 'Dívidas', icon: Scale },
];

export function AppShell() {
  const { resolvedTheme, toggleTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100 md:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200/80 bg-white dark:border-slate-800/80 dark:bg-slate-900/70 md:flex md:flex-col">
        <div className="flex h-16 items-center justify-between border-b border-slate-200/80 px-5 dark:border-slate-800/80">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm shadow-emerald-500/30">
              <LayoutDashboard className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold tracking-tight text-slate-900 dark:text-slate-50">
                Finanças
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Local-First • SDD</p>
            </div>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Mudar para tema claro' : 'Mudar para tema escuro'}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-amber-300 dark:hover:bg-slate-700"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-3" aria-label="Navegação principal">
          {desktopNav.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'flex min-h-11 items-center gap-3 rounded-xl px-3.5 text-sm font-medium transition-all',
                  isActive
                    ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-sm shadow-violet-500/25'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                )
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>

      {/* Main Content */}
      <div className="flex min-h-screen flex-1 flex-col">
        {/* Mobile Header (iOS safe-area aware) */}
        <header className="safe-pt sticky top-0 z-20 flex items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 py-2.5 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/90 md:hidden">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 text-white">
              <LayoutDashboard className="h-4 w-4" />
            </div>
            <span className="text-base font-bold tracking-tight">Finanças</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Mudar para tema claro' : 'Mudar para tema escuro'}
              className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-amber-300 dark:hover:bg-slate-800"
            >
              {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>
            <NavLink
              to="/planos"
              aria-label="Planos"
              className={({ isActive }) =>
                cn(
                  'flex h-11 w-11 items-center justify-center rounded-xl transition-colors',
                  isActive
                    ? 'bg-violet-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
                )
              }
            >
              <Compass className="h-5 w-5" />
            </NavLink>
            <NavLink
              to="/configuracoes"
              aria-label="Configurações"
              className={({ isActive }) =>
                cn(
                  'flex h-11 w-11 items-center justify-center rounded-xl transition-colors',
                  isActive
                    ? 'bg-violet-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
                )
              }
            >
              <Settings className="h-5 w-5" />
            </NavLink>
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 pb-28 md:px-8 md:py-8 md:pb-10">
          <Outlet />
        </main>

        {/* Mobile Bottom Tab Bar (iOS HIG >= 44px touch targets + safe-area) */}
        <nav
          aria-label="Navegação inferior"
          className="safe-pb fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/80 bg-white/95 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/95 md:hidden"
        >
          <div className="grid grid-cols-5 px-2 py-1.5">
            {mobileTabNav.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  cn(
                    'flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-semibold transition-colors',
                    isActive
                      ? 'text-violet-600 dark:text-violet-400'
                      : 'text-slate-500 dark:text-slate-400'
                  )
                }
              >
                <Icon className="h-5 w-5" />
                <span>{label}</span>
              </NavLink>
            ))}
          </div>
        </nav>
      </div>
    </div>
  );
}
