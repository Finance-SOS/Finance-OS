import { describe, expect, it } from 'vitest';
import type { Transaction } from '../../types';
import {
  matchesTransactionSearch,
  matchesTransactionKind,
  compareTransactions,
} from '../useTransactionTableState';
import { buildTransactionGroups } from '../../components/tables/tableGrouping';

const CATS = [
  { id: 'alimentacao', label: 'Alimentação', color: '#f97316' },
  { id: 'tecnologia', label: 'Tecnologia', color: '#3b82f6' },
  { id: 'salario', label: 'Salário', color: '#10b981' },
];

const ACCS = [
  { id: 'nubank', label: 'Cartão Nubank', color: '#8b5cf6' },
  { id: 'itau', label: 'Conta Itaú', color: '#f59e0b' },
];

const SAMPLE_EXPENSES: Transaction[] = [
  {
    id: '1',
    type: 'expense',
    description: 'Internet Fibra',
    amount: 165.0,
    date: '2026-12-05',
    category: 'tecnologia',
    account: 'nubank',
    group: 'Casa',
    isFixed: true,
    isPaid: false,
  },
  {
    id: '2',
    type: 'expense',
    description: 'Celular Anderson',
    amount: 571.4,
    totalAmount: 5714.0,
    currentInstallment: 2,
    totalInstallments: 10,
    date: '2026-12-05',
    category: 'tecnologia',
    account: 'nubank',
    isFixed: false,
    isPaid: false,
  },
  {
    id: '3',
    type: 'expense',
    description: 'Almoço Restaurante',
    amount: 48.9,
    date: '2026-12-20',
    category: 'alimentacao',
    account: 'itau',
    isFixed: false,
    isPaid: true,
  },
];

describe('Faturas & Receitas table enhancements', () => {
  it('matches search across description, account label, category label and formatted amount', () => {
    expect(matchesTransactionSearch(SAMPLE_EXPENSES[0], 'nubank', CATS, ACCS)).toBe(true);
    expect(matchesTransactionSearch(SAMPLE_EXPENSES[1], '571,40', CATS, ACCS)).toBe(true);
    expect(matchesTransactionSearch(SAMPLE_EXPENSES[2], 'alimentacao 48,90', CATS, ACCS)).toBe(true);
    expect(matchesTransactionSearch(SAMPLE_EXPENSES[2], 'almoco itau', CATS, ACCS)).toBe(true);
    expect(matchesTransactionSearch(SAMPLE_EXPENSES[2], 'nubank', CATS, ACCS)).toBe(false);
  });

  it('filters transactions by kind (fixed, installment, single)', () => {
    expect(SAMPLE_EXPENSES.filter((t) => matchesTransactionKind(t, 'fixed')).map((t) => t.id)).toEqual(['1']);
    expect(SAMPLE_EXPENSES.filter((t) => matchesTransactionKind(t, 'installment')).map((t) => t.id)).toEqual(['2']);
    expect(SAMPLE_EXPENSES.filter((t) => matchesTransactionKind(t, 'single')).map((t) => t.id)).toEqual(['3']);
  });

  it('keeps fixed items first only in default sort and respects explicit column sort', () => {
    const defaultSorted = [...SAMPLE_EXPENSES].sort((a, b) => compareTransactions(a, b, null));
    expect(defaultSorted[0].id).toBe('1');

    const byAmountDesc = [...SAMPLE_EXPENSES].sort((a, b) =>
      compareTransactions(a, b, { key: 'amount', direction: 'desc' })
    );
    expect(byAmountDesc.map((t) => t.id)).toEqual(['2', '1', '3']);

    const byAmountAsc = [...SAMPLE_EXPENSES].sort((a, b) =>
      compareTransactions(a, b, { key: 'amount', direction: 'asc' })
    );
    expect(byAmountAsc.map((t) => t.id)).toEqual(['3', '1', '2']);
  });

  it('builds grouped buckets by account and folder with accurate subtotals and overdue counts', () => {
    const byAccount = buildTransactionGroups(SAMPLE_EXPENSES, 'account', 'expense', ACCS, '2026-12-16');
    expect(byAccount.map((g) => g.key)).toEqual(['nubank', 'itau']);
    expect(byAccount[0].totalAmount).toBeCloseTo(736.4, 2);
    expect(byAccount[0].pendingAmount).toBeCloseTo(736.4, 2);
    expect(byAccount[0].overdueCount).toBe(2);
    expect(byAccount[1].settledAmount).toBeCloseTo(48.9, 2);
    expect(byAccount[1].overdueCount).toBe(0);

    const byFolder = buildTransactionGroups(SAMPLE_EXPENSES, 'folder', 'expense', ACCS, '2026-12-16');
    expect(byFolder[0].key).toBe('Casa');
    expect(byFolder[1].key).toBe('__none__');
  });
});
