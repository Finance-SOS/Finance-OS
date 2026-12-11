import { describe, it, expect } from 'vitest';
import {
  extractAmountFromText,
  parseSimulationCommand,
  parseTransactionCommand,
  processFinanceBotMessage,
  type BotContext,
} from '../financeBot';
import type { CustomAccount, CustomCategory } from '../settings';
import type { Transaction } from '../../types';

const TEST_CATEGORIES: CustomCategory[] = [
  { id: 'alimentacao', label: 'Alimentação', color: '#f97316', icon: 'Utensils', keywords: ['ifood', 'mercado', 'pizza'] },
  { id: 'transporte', label: 'Transporte', color: '#3b82f6', icon: 'Car', keywords: ['uber', 'gasolina'] },
  { id: 'tecnologia', label: 'Tecnologia', color: '#38bdf8', icon: 'Laptop', keywords: ['notebook', 'celular'] },
  { id: 'moradia', label: 'Moradia', color: '#8b5cf6', icon: 'Home', keywords: ['internet', 'aluguel', 'luz'] },
  { id: 'outros', label: 'Outros', color: '#6b7280', icon: 'CircleEllipsis' },
];

const TEST_ACCOUNTS: CustomAccount[] = [
  { id: 'pix', label: 'Pix', color: '#14b8a6' },
  { id: 'cartao_credito', label: 'Cartão de Crédito', color: '#8b5cf6' },
  { id: 'cartao_debito', label: 'Cartão de Débito', color: '#6366f1' },
  { id: 'nubank', label: 'Nubank', color: '#820ad1' },
];

function makeBaseContext(overrides: Partial<BotContext> = {}): BotContext {
  const expenses: Transaction[] = [
    {
      id: 'tx1',
      date: '2026-12-05',
      description: 'iFood Almoço',
      amount: 650,
      category: 'alimentacao',
      type: 'expense',
      account: 'cartao_credito',
      isPaid: true,
    },
    {
      id: 'tx2',
      date: '2026-12-10',
      description: 'Notebook Dell',
      amount: 400,
      totalAmount: 2400,
      currentInstallment: 2,
      totalInstallments: 6,
      category: 'tecnologia',
      type: 'expense',
      account: 'cartao_credito',
      isPaid: false,
    },
  ];

  const incomes: Transaction[] = [
    {
      id: 'inc1',
      date: '2026-12-01',
      description: 'Salário',
      amount: 5000,
      category: 'outros',
      type: 'income',
      account: 'pix',
      isPaid: true,
      isFixed: true,
      recurrence: 'mensal',
    },
  ];

  return {
    userName: 'Rafael Silva',
    transactions: [...expenses, ...incomes],
    expenses,
    incomes,
    filteredExpenses: expenses,
    filteredIncomes: incomes,
    currentMonthIncome: 5000,
    currentMonthExpense: 1050,
    currentCashBalance: 4350,
    dashboardBalanceWithCarryover: 3950,
    selectedMonth: 11, // Dezembro
    selectedYear: 2026,
    upcomingBills: [
      {
        ...expenses[1],
        diffDays: -1,
        urgency: 'overdue',
      },
    ],
    upcomingIncomes: [],
    categories: TEST_CATEGORIES,
    accounts: TEST_ACCOUNTS,
    budgets: { alimentacao: 500, tecnologia: 800 },
    today: new Date(2026, 11, 11),
    ...overrides,
  };
}

describe('Finance Bot (100% local engine)', () => {
  it('extracts Brazilian currency values, decimals, and k/mil suffixes cleanly', () => {
    expect(extractAmountFromText('Gastei R$ 45,90 no iFood')?.amount).toBe(45.9);
    expect(extractAmountFromText('Paguei 1.250,50 de aluguel')?.amount).toBe(1250.5);
    expect(extractAmountFromText('Recebi 3,5k de salário')?.amount).toBe(3500);
    expect(extractAmountFromText('Parcelei 2 mil em 10x')?.amount).toBe(2000);
  });

  it('parses expense draft with auto category, account, date, and default Pendente status', () => {
    const draft = parseTransactionCommand('Gastei 45,90 no iFood no pix ontem', {
      categories: TEST_CATEGORIES,
      accounts: TEST_ACCOUNTS,
      transactions: [],
      today: new Date(2026, 11, 11),
    });

    expect(draft).not.toBeNull();
    expect(draft?.type).toBe('expense');
    expect(draft?.amount).toBe(45.9);
    expect(draft?.category).toBe('alimentacao');
    expect(draft?.account).toBe('pix');
    expect(draft?.date).toBe('2026-12-10');
    expect(draft?.isPaid).toBe(false);
    expect(draft?.description.toLowerCase()).toContain('ifood');
  });

  it('parses installment expenses both by total value and per-installment value', () => {
    const byTotal = parseTransactionCommand('Parcelei 1200 em 6x notebook no Nubank', {
      categories: TEST_CATEGORIES,
      accounts: TEST_ACCOUNTS,
      transactions: [],
      today: new Date(2026, 11, 11),
    });
    expect(byTotal?.totalInstallments).toBe(6);
    expect(byTotal?.amount).toBe(200);
    expect(byTotal?.totalAmount).toBe(1200);
    expect(byTotal?.account).toBe('nubank');
    expect(byTotal?.category).toBe('tecnologia');

    const byInstallment = parseTransactionCommand('Comprei 4x de 150 celular pago', {
      categories: TEST_CATEGORIES,
      accounts: TEST_ACCOUNTS,
      transactions: [],
      today: new Date(2026, 11, 11),
    });
    expect(byInstallment?.totalInstallments).toBe(4);
    expect(byInstallment?.amount).toBe(150);
    expect(byInstallment?.totalAmount).toBe(600);
    expect(byInstallment?.isPaid).toBe(true);
  });

  it('parses income and recurring fixed expense commands', () => {
    const income = parseTransactionCommand('Recebi 3500 salario no pix hoje', {
      categories: TEST_CATEGORIES,
      accounts: TEST_ACCOUNTS,
      transactions: [],
      today: new Date(2026, 11, 11),
    });
    expect(income?.type).toBe('income');
    expect(income?.amount).toBe(3500);
    expect(income?.isPaid).toBe(true);

    const fixed = parseTransactionCommand('Lançar 119,90 internet mensal dia 15', {
      categories: TEST_CATEGORIES,
      accounts: TEST_ACCOUNTS,
      transactions: [],
      today: new Date(2026, 11, 11),
    });
    expect(fixed?.isFixed).toBe(true);
    expect(fixed?.recurrence).toBe('mensal');
    expect(fixed?.date).toBe('2026-12-15');
    expect(fixed?.category).toBe('moradia');
  });

  it('simulates purchases and classifies comfortable vs exceeded budgets accurately', () => {
    const ctx = makeBaseContext();

    const parsed = parseSimulationCommand('Posso comprar um celular de 2400 em 12x?');
    expect(parsed?.totalAmount).toBe(2400);
    expect(parsed?.installments).toBe(12);

    const comfortable = processFinanceBotMessage('Posso comprar um celular de 2400 em 12x?', ctx);
    expect(comfortable.simulation?.verdict).toBe('comfortable');
    expect(comfortable.simulation?.monthlyImpact).toBe(200);

    const exceeded = processFinanceBotMessage('Posso comprar um carro de 20000 em 2x?', ctx);
    expect(exceeded.simulation?.verdict).toBe('exceeded');
  });

  it('answers summary, category, bills, budgets, installments, and saving tips queries', () => {
    const ctx = makeBaseContext();

    const summary = processFinanceBotMessage('Resumo do mês', ctx);
    expect(summary.metrics?.length).toBeGreaterThanOrEqual(3);
    expect(summary.text).toContain('Dezembro/2026');

    const catRes = processFinanceBotMessage('Quanto gastei com alimentação?', ctx);
    expect(catRes.text).toContain('Alimentação');
    expect(catRes.metrics?.some((m) => m.label === 'Teto Mensal')).toBe(true);

    const bills = processFinanceBotMessage('Quais contas vencem em breve?', ctx);
    expect(bills.text).toContain('atrasada');

    const budgets = processFinanceBotMessage('Como estão meus orçamentos?', ctx);
    expect(budgets.text).toContain('ultrapassou');

    const installments = processFinanceBotMessage('Como estão meus parcelamentos?', ctx);
    expect(installments.bullets?.some((b) => b.includes('Notebook Dell'))).toBe(true);

    const tips = processFinanceBotMessage('Me dê dicas para economizar', ctx);
    expect(tips.bullets?.length).toBeGreaterThan(0);
    expect(tips.bullets?.[0]).toContain('Alimentação');
  });
});
