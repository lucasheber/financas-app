import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { AccountsPage } from '@/features/accounts';
import { DashboardPage } from '@/features/dashboard';
import { DebtsPage } from '@/features/debts';
import { InvestmentsPage } from '@/features/investments';
import { OfxImportPage } from '@/features/ofx-import';
import { PlansPage } from '@/features/plans';
import { SettingsPage } from '@/features/settings';
import { ThemeProvider } from '@/lib/theme';

export function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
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
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;
