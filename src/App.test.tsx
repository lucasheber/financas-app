import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { queryClient } from '@/lib/queryClient';
import App from './App';

const MOCK_OVERVIEW = {
  accounts: [],
  piggyBanks: [],
  creditCards: [],
  invoices: [],
  transactions: [],
  recurringExpenses: [],
  debts: [],
  goals: [],
  financialPlans: [],
  categories: [],
  categorizationRules: [],
  importBatches: [],
};

describe('App shell smoke test', () => {
  beforeEach(() => {
    queryClient.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('redireciona para a tela de login Google quando não autenticado', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ error: 'Não autenticado' }), { status: 401 })
    );

    render(<App />);
    expect(await screen.findByText('Entrar com Google')).toBeInTheDocument();
  });

  it('renderiza o Dashboard com Saldo Atual e Dívidas Atuais quando autenticado', async () => {
    window.history.pushState({}, '', '/');
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('/api/auth/me')) {
        return new Response(
          JSON.stringify({
            user: {
              id: 'user-1',
              email: 'permitido@gmail.com',
              name: 'Lucas',
              avatarUrl: null,
            },
          }),
          { status: 200 }
        );
      }
      return new Response(JSON.stringify(MOCK_OVERVIEW), { status: 200 });
    });

    render(<App />);
    expect(await screen.findByText('Saldo Atual')).toBeInTheDocument();
    expect(screen.getByText('Dívidas Atuais (Tudo que Devo)')).toBeInTheDocument();
    expect(screen.getByText(/Despesas Mensais/i)).toBeInTheDocument();
  });
});
