import { lazy, Suspense } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { AuthProvider, useAuth } from '@/features/auth/AuthContext';
import { LoginPage } from '@/features/auth/LoginPage';
import { DashboardPage } from '@/features/dashboard';
import { queryClient } from '@/lib/queryClient';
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

function RequireAuth() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-slate-50 text-sm text-slate-500 dark:bg-slate-950 dark:text-slate-400">
        Verificando sessão segura...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}

function PublicOnlyLogin() {
  const { user, isLoading } = useAuth();
  if (isLoading) return null;
  if (user) return <Navigate to="/" replace />;
  return <LoginPage />;
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
            <Suspense fallback={<RouteFallback />}>
              <Routes>
                <Route path="/login" element={<PublicOnlyLogin />} />
                <Route element={<RequireAuth />}>
                  <Route element={<AppShell />}>
                    <Route index element={<DashboardPage />} />
                    <Route path="importar-ofx" element={<OfxImportPage />} />
                    <Route path="contas" element={<AccountsPage />} />
                    <Route path="dividas" element={<DebtsPage />} />
                    <Route path="investimentos" element={<InvestmentsPage />} />
                    <Route path="planos" element={<PlansPage />} />
                    <Route path="configuracoes" element={<SettingsPage />} />
                  </Route>
                </Route>
              </Routes>
            </Suspense>
          </BrowserRouter>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
