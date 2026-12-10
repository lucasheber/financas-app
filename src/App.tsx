import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { DashboardPage } from '@/features/dashboard';
import { ThemeProvider } from '@/lib/theme';

const OfxImportPage = lazy(() =>
  import('@/features/ofx-import').then((m) => ({ default: m.OfxImportPage }))
);
const AccountsPage = lazy(() =>
  import('@/features/accounts').then((m) => ({ default: m.AccountsPage }))
);
const DebtsPage = lazy(() =>
  import('@/features/debts').then((m) => ({ default: m.DebtsPage }))
);
const InvestmentsPage = lazy(() =>
  import('@/features/investments').then((m) => ({ default: m.InvestmentsPage }))
);
const PlansPage = lazy(() =>
  import('@/features/plans').then((m) => ({ default: m.PlansPage }))
);
const SettingsPage = lazy(() =>
  import('@/features/settings').then((m) => ({ default: m.SettingsPage }))
);

function RouteFallback() {
  return (
    <div className="flex min-h-40 items-center justify-center text-sm text-slate-500 dark:text-slate-400">
      Carregando módulo...
    </div>
  );
}

export function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route element={<AppShell />}>
              <Route index element={<DashboardPage />} />
              <Route path="importar-ofx" element={<OfxImportPage />} />
              <Route path="contas" element={<AccountsPage />} />
              <Route path="dividas" element={<DebtsPage />} />
              <Route path="investimentos" element={<InvestmentsPage />} />
              <Route path="planos" element={<PlansPage />} />
              <Route path="configuracoes" element={<SettingsPage />} />
            </Route>
          </Routes>
        </Suspense>
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;
