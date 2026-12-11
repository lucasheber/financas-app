import { addCents, assertCents } from './money';
import type {
  Account,
  Debt,
  Invoice,
  PiggyBank,
  RecurringExpense,
  Transaction,
} from './types';

/**
 * Calcula o saldo atual de uma conta com base no saldo inicial e nas transações efetivadas (cleared).
 */
export function calculateAccountBalanceCents(
  account: Pick<Account, 'id' | 'initialBalanceCents'>,
  transactions: Transaction[]
): number {
  let balance = account.initialBalanceCents;
  assertCents(balance, 'initialBalanceCents');

  for (const tx of transactions) {
    if (tx.accountId !== account.id || tx.status !== 'cleared') continue;
    assertCents(tx.amountCents, 'tx.amountCents');

    switch (tx.type) {
      case 'income':
      case 'investment_redemption':
        balance += tx.amountCents;
        break;
      case 'expense':
      case 'invoice_payment':
      case 'investment_contribution':
        balance -= tx.amountCents;
        break;
      case 'transfer':
        // Transferências usam convenção: se `transferPeerId` indica entrada/saída,
        // armazenamos o efeito líquido por convenção explícita:
        // amountCents pode ser negativo (saída) ou positivo (entrada) somente em transferências.
        balance += tx.amountCents;
        break;
    }
  }

  return balance;
}

/**
 * Calcula o novo `initialBalanceCents` necessário para que o saldo atual da conta
 * passe a ser exatamente `targetBalanceCents`, preservando todas as transações existentes.
 */
export function computeAdjustedInitialBalanceCents(
  account: Pick<Account, 'id' | 'initialBalanceCents'>,
  transactions: Transaction[],
  targetBalanceCents: number
): number {
  assertCents(targetBalanceCents, 'targetBalanceCents');
  const currentBalanceCents = calculateAccountBalanceCents(account, transactions);
  return account.initialBalanceCents + (targetBalanceCents - currentBalanceCents);
}

/**
 * Resolve o mês de referência (YYYY-MM), data de fechamento e data de vencimento da fatura
 * para uma compra feita no cartão em `purchaseDate` ("YYYY-MM-DD").
 */
export function resolveInvoicePeriod(
  purchaseDate: string,
  closingDay: number,
  dueDay: number
): { referenceMonth: string; closingDate: string; dueDate: string } {
  const [yearStr, monthStr, dayStr] = purchaseDate.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr); // 1..12
  const day = Number(dayStr);

  // Se a compra foi no dia do fechamento ou depois, cai na fatura do mês seguinte
  let closingYear = year;
  let closingMonth = month;
  if (day >= closingDay) {
    closingMonth += 1;
    if (closingMonth > 12) {
      closingMonth = 1;
      closingYear += 1;
    }
  }

  // Se o dia de vencimento é menor que o dia de fechamento, vence no mês seguinte ao fechamento
  let dueYear = closingYear;
  let dueMonth = closingMonth;
  if (dueDay < closingDay) {
    dueMonth += 1;
    if (dueMonth > 12) {
      dueMonth = 1;
      dueYear += 1;
    }
  }

  const pad = (n: number) => String(n).padStart(2, '0');
  const clampDay = (y: number, m: number, d: number) => {
    const maxDay = new Date(y, m, 0).getDate();
    return Math.min(d, maxDay);
  };

  const closingDate = `${closingYear}-${pad(closingMonth)}-${pad(
    clampDay(closingYear, closingMonth, closingDay)
  )}`;
  const dueDate = `${dueYear}-${pad(dueMonth)}-${pad(clampDay(dueYear, dueMonth, dueDay))}`;
  const referenceMonth = `${dueYear}-${pad(dueMonth)}`;

  return { referenceMonth, closingDate, dueDate };
}

/**
 * Soma N meses a uma data "YYYY-MM-DD", preservando o dia (com clamp no fim do mês).
 */
export function addMonthsToIsoDate(isoDate: string, monthsToAdd: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const totalMonths = y * 12 + (m - 1) + monthsToAdd;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonth = (totalMonths % 12) + 1;
  const maxDay = new Date(targetYear, targetMonth, 0).getDate();
  const targetDay = Math.min(d, maxDay);
  return `${targetYear}-${String(targetMonth).padStart(2, '0')}-${String(targetDay).padStart(2, '0')}`;
}

export interface DashboardSummary {
  currentBalanceCents: number;
  includedAccountsCount: number;
  includedPiggyBanksCount: number;
  totalDebtsCents: number;
  cardDebtsCents: number;
  loanDebtsCents: number;
  netImmediateCents: number;
  monthlyExpensesCents: number;
  monthlyRecurringCents: number;
  monthlyVariableCents: number;
}

/**
 * Motor puro de agregação da Tela Inicial ("Bater o Olho"):
 * - Saldo Atual: apenas contas e caixinhas com `showInDashboard === true` e não arquivadas.
 * - Dívidas Atuais ("Tudo que Devo"): faturas não pagas (excluindo transações `isRecurring`) + dívidas ativas.
 * - Despesas Mensais: despesas do mês (YYYY-MM) + despesas fixas/recorrentes ativas.
 */
export function calculateDashboardSummary(params: {
  accounts: Account[];
  piggyBanks: PiggyBank[];
  transactions: Transaction[];
  invoices: Invoice[];
  debts: Debt[];
  recurringExpenses: RecurringExpense[];
  referenceMonth: string; // YYYY-MM
}): DashboardSummary {
  const {
    accounts,
    piggyBanks,
    transactions,
    invoices,
    debts,
    recurringExpenses,
    referenceMonth,
  } = params;

  const activeDashboardAccounts = accounts.filter((a) => !a.isArchived && a.showInDashboard);
  const accountsBalance = activeDashboardAccounts.reduce(
    (sum, acc) => addCents(sum, calculateAccountBalanceCents(acc, transactions)),
    0
  );

  const activeDashboardPiggyBanks = piggyBanks.filter((p) => !p.isArchived && p.showInDashboard);
  const piggyBanksBalance = activeDashboardPiggyBanks.reduce(
    (sum, pb) => addCents(sum, pb.balanceCents),
    0
  );

  const currentBalanceCents = addCents(accountsBalance, piggyBanksBalance);

  // Dívidas de cartão: faturas não totalmente pagas, descontando compras marcadas como `isRecurring`
  const unpaidInvoices = invoices.filter((inv) => inv.status !== 'paid');
  const unpaidInvoiceIds = new Set(unpaidInvoices.map((inv) => inv.id));

  const nonRecurringCardTotal = transactions
    .filter(
      (tx) =>
        tx.invoiceId &&
        unpaidInvoiceIds.has(tx.invoiceId) &&
        tx.type === 'expense' &&
        !tx.isRecurring
    )
    .reduce((sum, tx) => addCents(sum, tx.amountCents), 0);

  const totalPaidOnUnpaidInvoices = unpaidInvoices.reduce(
    (sum, inv) => addCents(sum, inv.paidCents),
    0
  );

  const cardDebtsCents = Math.max(0, nonRecurringCardTotal - totalPaidOnUnpaidInvoices);

  const loanDebtsCents = debts
    .filter((d) => d.status === 'active')
    .reduce((sum, d) => addCents(sum, d.remainingBalanceCents), 0);

  const totalDebtsCents = addCents(cardDebtsCents, loanDebtsCents);
  const netImmediateCents = currentBalanceCents - totalDebtsCents;

  // Despesas Mensais (mês de referência YYYY-MM)
  const monthExpenseTxs = transactions.filter(
    (tx) => tx.type === 'expense' && tx.date.startsWith(referenceMonth)
  );

  const txRecurringInMonth = monthExpenseTxs
    .filter((tx) => tx.isRecurring)
    .reduce((sum, tx) => addCents(sum, tx.amountCents), 0);

  const monthlyVariableCents = monthExpenseTxs
    .filter((tx) => !tx.isRecurring)
    .reduce((sum, tx) => addCents(sum, tx.amountCents), 0);

  // Soma despesas fixas cadastradas que ainda não possuem transação vinculada neste mês
  const linkedRecurringIds = new Set(
    monthExpenseTxs.map((tx) => tx.recurringExpenseId).filter(Boolean)
  );
  const pendingRecurringPlans = recurringExpenses
    .filter((re) => re.isActive && !linkedRecurringIds.has(re.id))
    .reduce((sum, re) => addCents(sum, re.expectedAmountCents), 0);

  const monthlyRecurringCents = addCents(txRecurringInMonth, pendingRecurringPlans);
  const monthlyExpensesCents = addCents(monthlyRecurringCents, monthlyVariableCents);

  return {
    currentBalanceCents,
    includedAccountsCount: activeDashboardAccounts.length,
    includedPiggyBanksCount: activeDashboardPiggyBanks.length,
    totalDebtsCents,
    cardDebtsCents,
    loanDebtsCents,
    netImmediateCents,
    monthlyExpensesCents,
    monthlyRecurringCents,
    monthlyVariableCents,
  };
}
