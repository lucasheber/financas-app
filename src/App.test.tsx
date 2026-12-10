import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from './App';

describe('App shell smoke test', () => {
  it('renders the Dashboard with Saldo Atual and Dívidas Atuais cards', () => {
    render(<App />);
    expect(screen.getByText('Saldo Atual')).toBeInTheDocument();
    expect(screen.getByText('Dívidas Atuais (Tudo que Devo)')).toBeInTheDocument();
    expect(screen.getByText(/Despesas Mensais/i)).toBeInTheDocument();
  });
});
