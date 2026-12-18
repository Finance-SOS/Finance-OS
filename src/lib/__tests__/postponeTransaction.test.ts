import { describe, expect, it } from 'vitest';
import type { Transaction } from '../../types';
import {
  canPostponeExpense,
  expandAndDeduplicateOccurrences,
  getInstallmentPayoffSummary,
  getExpensesToAutoPostpone,
  parsePostponedRecurrence,
  shiftDateByMonths,
  formatMonthShortYear,
} from '../dateUtils';
import { sanitizePreferences } from '../settings/preferences';
import {
  buildPostponeTransactionPlan,
  removeSeriesItemsById,
} from '../transactionOccurrences';

function applyPlan(list: Transaction[], tx: Transaction, monthsDelta = 1): Transaction[] {
  const plan = buildPostponeTransactionPlan(tx, monthsDelta);
  let next = [...list];
  if (plan.update) {
    next = next.map((item) => (item.id === plan.update!.id ? plan.update! : item));
  }
  if (plan.create) {
    next = [plan.create, ...next];
  }
  return next;
}

function monthOccurrences(items: Transaction[], year: number, monthIndex: number): Transaction[] {
  const start = new Date(year, monthIndex, 1, 0, 0, 0, 0);
  const end = new Date(year, monthIndex + 1, 0, 23, 59, 59, 999);
  return expandAndDeduplicateOccurrences(items, start, end);
}

describe('Postpone invoice to next month', () => {
  it('shifts dates safely across year boundaries and month-end lengths', () => {
    expect(shiftDateByMonths('2026-12-05', 1)).toBe('2027-01-05');
    expect(shiftDateByMonths('2027-01-31', 1)).toBe('2027-02-28');
    expect(shiftDateByMonths('2026-12-31', 1)).toBe('2027-01-31');
    expect(formatMonthShortYear('2026-12')).toBe('Dez/26');
    expect(formatMonthShortYear('2027-01-05')).toBe('Jan/27');
  });

  it('moves a single expense from Dec 2026 to Jan 2027 and records origin month', () => {
    const base: Transaction = {
      id: '507f1f77bcf86cd799439011',
      type: 'expense',
      description: 'Óculos',
      amount: 85.5,
      date: '2026-12-05',
      category: 'saude',
      isFixed: false,
      isPaid: false,
    };

    const nextItems = applyPlan([base], base);
    expect(monthOccurrences(nextItems, 2026, 11)).toHaveLength(0);

    const jan = monthOccurrences(nextItems, 2027, 0);
    expect(jan).toHaveLength(1);
    expect(jan[0].date).toBe('2027-01-05');
    expect(parsePostponedRecurrence(jan[0].recurrence)).toEqual({
      parentId: null,
      originMonth: '2026-12',
    });
  });

  it('postpones a virtual occurrence of a fixed bill without duplicating or losing Jan', () => {
    const fixedBase: Transaction = {
      id: '507f1f77bcf86cd799439012',
      type: 'expense',
      description: 'Internet',
      amount: 165,
      date: '2026-10-05',
      category: 'tecnologia',
      isFixed: true,
      recurrence: 'mensal',
      isPaid: true,
    };

    const decBefore = monthOccurrences([fixedBase], 2026, 11);
    expect(decBefore).toHaveLength(1);
    expect(decBefore[0].originalDate).toBe('2026-10-05');

    const afterPostpone = applyPlan([fixedBase], decBefore[0]);

    // Dez/26 não exibe mais a fatura adiada
    expect(monthOccurrences(afterPostpone, 2026, 11)).toHaveLength(0);

    // Jan/27 exibe TANTO a fatura adiada de Dez/26 QUANTO a fatura normal de Jan/27
    const jan = monthOccurrences(afterPostpone, 2027, 0);
    expect(jan).toHaveLength(2);
    expect(jan.some((t) => parsePostponedRecurrence(t.recurrence)?.originMonth === '2026-12')).toBe(true);
    expect(jan.some((t) => t.isFixed && !parsePostponedRecurrence(t.recurrence))).toBe(true);

    // Fev/27 segue normalmente com 1 ocorrência
    expect(monthOccurrences(afterPostpone, 2027, 1)).toHaveLength(1);

    // Adiar a mesma fatura de Dez/26 novamente (Jan → Fev) preserva originMonth = 2026-12
    const postponedDoc = jan.find((t) => Boolean(parsePostponedRecurrence(t.recurrence)))!;
    const afterSecondPostpone = applyPlan(afterPostpone, postponedDoc);
    expect(monthOccurrences(afterSecondPostpone, 2026, 11)).toHaveLength(0);
    expect(monthOccurrences(afterSecondPostpone, 2027, 0)).toHaveLength(1);
    expect(monthOccurrences(afterSecondPostpone, 2027, 1)).toHaveLength(2);
  });

  it('postpones the base doc of a fixed bill created in Dec while preserving Jan recurrence', () => {
    const fixedBase: Transaction = {
      id: '507f1f77bcf86cd799439013',
      type: 'expense',
      description: 'Academia',
      amount: 99.9,
      date: '2026-12-05',
      category: 'saude',
      isFixed: true,
      recurrence: 'mensal',
      isPaid: false,
    };

    const afterPostpone = applyPlan([fixedBase], fixedBase);
    expect(monthOccurrences(afterPostpone, 2026, 11)).toHaveLength(0);
    expect(monthOccurrences(afterPostpone, 2027, 0)).toHaveLength(2);
    expect(monthOccurrences(afterPostpone, 2027, 1)).toHaveLength(1);
  });

  it('postpones the first installment of a series without shifting future installments or breaking payoff', () => {
    const instBase: Transaction = {
      id: '507f1f77bcf86cd799439014',
      type: 'expense',
      description: 'Celular',
      amount: 250,
      totalAmount: 1000,
      currentInstallment: 1,
      totalInstallments: 4,
      date: '2026-12-05',
      category: 'tecnologia',
      isFixed: false,
      isPaid: false,
    };

    const afterPostpone = applyPlan([instBase], instBase);
    expect(monthOccurrences(afterPostpone, 2026, 11)).toHaveLength(0);

    const jan = monthOccurrences(afterPostpone, 2027, 0);
    expect(jan).toHaveLength(2);
    expect(jan.map((t) => t.currentInstallment).sort()).toEqual([1, 2]);

    expect(monthOccurrences(afterPostpone, 2027, 1).map((t) => t.currentInstallment)).toEqual([3]);
    expect(monthOccurrences(afterPostpone, 2027, 2).map((t) => t.currentInstallment)).toEqual([4]);
    expect(monthOccurrences(afterPostpone, 2027, 3)).toHaveLength(0);

    const summary = getInstallmentPayoffSummary(jan[0], afterPostpone);
    expect(summary).not.toBeNull();
    expect(summary!.unpaidCount).toBe(4);
    expect(summary!.remainingAmount).toBe(1000);
  });

  it('deletes only the postponed child when removed individually, and cleans it up when parent series is deleted', () => {
    const fixedBase: Transaction = {
      id: '507f1f77bcf86cd799439015',
      type: 'expense',
      description: 'Streaming',
      amount: 50,
      date: '2026-10-05',
      category: 'lazer',
      isFixed: true,
      recurrence: 'mensal',
      isPaid: true,
    };
    const dec = monthOccurrences([fixedBase], 2026, 11)[0];
    const items = applyPlan([fixedBase], dec);
    const postponedChild = items.find((t) => Boolean(parsePostponedRecurrence(t.recurrence)))!;

    const afterDeleteChild = removeSeriesItemsById(items, postponedChild.id);
    expect(afterDeleteChild.some((t) => t.id === fixedBase.id)).toBe(true);
    expect(afterDeleteChild.some((t) => t.id === postponedChild.id)).toBe(false);

    const afterDeleteParent = removeSeriesItemsById(items, fixedBase.id);
    expect(afterDeleteParent).toHaveLength(0);
  });

  it('auto-postpone mode "month_turn" selects only unpaid bills from previous months and never loops', () => {
    const decBill: Transaction = {
      id: '507f1f77bcf86cd799439021',
      type: 'expense',
      description: 'Energia Dez',
      amount: 120,
      date: '2026-12-10',
      category: 'moradia',
      isFixed: false,
      isPaid: false,
    };
    const janBill: Transaction = {
      id: '507f1f77bcf86cd799439022',
      type: 'expense',
      description: 'Água Jan',
      amount: 60,
      date: '2027-01-02',
      category: 'moradia',
      isFixed: false,
      isPaid: false,
    };

    const refJan5 = new Date(2027, 0, 5, 12, 0, 0);
    expect(getExpensesToAutoPostpone([decBill, janBill], 'off', 5, refJan5)).toHaveLength(0);

    const candidates = getExpensesToAutoPostpone([decBill, janBill], 'month_turn', 5, refJan5);
    expect(candidates).toHaveLength(1);
    expect(candidates[0].tx.id).toBe(decBill.id);
    expect(candidates[0].monthsDelta).toBe(1);
    expect(candidates[0].targetDate).toBe('2027-01-10');

    // Após aplicar o plano, a mesma fatura não é selecionada novamente (sem loop)
    const afterApply = applyPlan([decBill, janBill], candidates[0].tx, candidates[0].monthsDelta);
    expect(getExpensesToAutoPostpone(afterApply, 'month_turn', 5, refJan5)).toHaveLength(0);
  });

  it('auto-postpone mode "after_days" respects threshold days, 90-day lookback, and never loops', () => {
    const overdue11d: Transaction = {
      id: '507f1f77bcf86cd799439023',
      type: 'expense',
      description: 'Academia',
      amount: 99.9,
      date: '2026-12-05',
      category: 'saude',
      isFixed: false,
      isPaid: false,
    };
    const overdue2d: Transaction = {
      id: '507f1f77bcf86cd799439024',
      type: 'expense',
      description: 'Streaming',
      amount: 39.9,
      date: '2026-12-14',
      category: 'lazer',
      isFixed: false,
      isPaid: false,
    };
    const ancientBill: Transaction = {
      id: '507f1f77bcf86cd799439025',
      type: 'expense',
      description: 'Conta antiga',
      amount: 50,
      date: '2025-05-05',
      category: 'outros',
      isFixed: false,
      isPaid: false,
    };

    const refDec16 = new Date(2026, 11, 16, 12, 0, 0);
    const candidates = getExpensesToAutoPostpone(
      [overdue11d, overdue2d, ancientBill],
      'after_days',
      5,
      refDec16
    );
    expect(candidates).toHaveLength(1);
    expect(candidates[0].tx.id).toBe(overdue11d.id);
    expect(candidates[0].targetDate).toBe('2027-01-05');

    const afterApply = applyPlan(
      [overdue11d, overdue2d, ancientBill],
      candidates[0].tx,
      candidates[0].monthsDelta
    );
    expect(getExpensesToAutoPostpone(afterApply, 'after_days', 5, refDec16)).toHaveLength(0);
  });

  it('never allows postponing fixed bills (manual guard & auto-postpone)', () => {
    const fixedBill: Transaction = {
      id: '507f1f77bcf86cd799439029',
      type: 'expense',
      description: 'Internet Fixa',
      amount: 165,
      date: '2026-12-05',
      category: 'tecnologia',
      isFixed: true,
      recurrence: 'mensal',
      isPaid: false,
    };
    const singleBill: Transaction = {
      id: '507f1f77bcf86cd799439030',
      type: 'expense',
      description: 'Óculos',
      amount: 85.5,
      date: '2026-12-05',
      category: 'saude',
      isFixed: false,
      isPaid: false,
    };

    expect(canPostponeExpense(fixedBill)).toBe(false);
    expect(canPostponeExpense(singleBill)).toBe(true);
    expect(canPostponeExpense({ ...singleBill, isPaid: true })).toBe(false);

    const refJan5 = new Date(2027, 0, 5, 12, 0, 0);
    const monthTurnCandidates = getExpensesToAutoPostpone(
      [fixedBill, singleBill],
      'month_turn',
      5,
      refJan5
    );
    expect(monthTurnCandidates.map((c) => c.tx.id)).toEqual([singleBill.id]);

    const refDec16 = new Date(2026, 11, 16, 12, 0, 0);
    const afterDaysCandidates = getExpensesToAutoPostpone(
      [fixedBill, singleBill],
      'after_days',
      5,
      refDec16
    );
    expect(afterDaysCandidates.map((c) => c.tx.id)).toEqual([singleBill.id]);
  });

  it('sanitizes auto-postpone preferences safely with defaults and clamping', () => {
    expect(sanitizePreferences({}).autoPostponeOverdue).toBe('off');
    expect(sanitizePreferences({}).autoPostponeAfterDays).toBe(5);
    expect(
      sanitizePreferences({ autoPostponeOverdue: 'after_days', autoPostponeAfterDays: 99 })
    ).toMatchObject({
      autoPostponeOverdue: 'after_days',
      autoPostponeAfterDays: 30,
    });
    expect(
      sanitizePreferences({ autoPostponeOverdue: 'invalid', autoPostponeAfterDays: 0 })
    ).toMatchObject({
      autoPostponeOverdue: 'off',
      autoPostponeAfterDays: 1,
    });
  });
});
