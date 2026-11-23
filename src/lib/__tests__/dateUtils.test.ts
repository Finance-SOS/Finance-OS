import { describe, it, expect } from 'vitest';
import {
  isIncomeDue,
  setDayInDateString,
  getDayFromDateString,
  getOccurrences,
} from '../dateUtils';
import type { Transaction } from '../../types';

describe('dateUtils', () => {
  describe('setDayInDateString & getDayFromDateString', () => {
    it('extrai e ajusta o dia preservando ano e mês', () => {
      expect(getDayFromDateString('2026-11-23')).toBe(23);
      expect(setDayInDateString('2026-11-23', 5)).toBe('2026-11-05');
    });

    it('limita dia 31 para o último dia válido de fevereiro (não bissexto e bissexto)', () => {
      expect(setDayInDateString('2026-02-10', 31)).toBe('2026-02-28');
      expect(setDayInDateString('2028-02-10', 31)).toBe('2028-02-29');
    });

    it('limita valores fora da faixa 1..31', () => {
      expect(setDayInDateString('2026-05-10', 0)).toBe('2026-05-01');
      expect(setDayInDateString('2026-05-10', 45)).toBe('2026-05-31');
    });
  });

  describe('isIncomeDue', () => {
    const baseIncome: Transaction = {
      id: 'inc-1',
      date: '2026-11-25',
      description: 'Salário',
      amount: 5000,
      category: 'outros',
      type: 'income',
      isPaid: false,
    };

    it('retorna false para despesas', () => {
      expect(isIncomeDue({ ...baseIncome, type: 'expense', date: '2026-11-01' }, '2026-11-23')).toBe(false);
    });

    it('retorna false quando a receita ainda vai vencer e não foi marcada como recebida', () => {
      expect(isIncomeDue(baseIncome, '2026-11-23')).toBe(false);
    });

    it('retorna true na data exata do vencimento ou após o vencimento', () => {
      expect(isIncomeDue({ ...baseIncome, date: '2026-11-23' }, '2026-11-23')).toBe(true);
      expect(isIncomeDue({ ...baseIncome, date: '2026-11-10' }, '2026-11-23')).toBe(true);
    });

    it('retorna true mesmo com data futura se o usuário marcou como recebida (isPaid=true)', () => {
      expect(isIncomeDue({ ...baseIncome, date: '2026-11-30', isPaid: true }, '2026-11-23')).toBe(true);
    });
  });

  describe('getOccurrences', () => {
    it('projeta transação fixa para meses futuros com isPaid=false', () => {
      const fixedTx: Transaction = {
        id: 'tx-fix',
        date: '2026-10-05',
        description: 'Aluguel',
        amount: 2000,
        category: 'moradia',
        type: 'expense',
        isFixed: true,
        isPaid: true,
      };
      const occs = getOccurrences(fixedTx, new Date(2026, 10, 1), new Date(2026, 10, 30));
      expect(occs).toHaveLength(1);
      expect(occs[0].date).toBe('2026-11-05');
      expect(occs[0].originalDate).toBe('2026-10-05');
      expect(occs[0].isPaid).toBe(false);
    });

    it('projeta parcelas corretamente dentro do limite de totalInstallments', () => {
      const instTx: Transaction = {
        id: 'tx-inst',
        date: '2026-10-10',
        description: 'Notebook',
        amount: 500,
        totalAmount: 1500,
        currentInstallment: 1,
        totalInstallments: 3,
        category: 'tecnologia',
        type: 'expense',
        isPaid: true,
      };
      const nov = getOccurrences(instTx, new Date(2026, 10, 1), new Date(2026, 10, 30));
      expect(nov).toHaveLength(1);
      expect(nov[0].currentInstallment).toBe(2);

      const jan = getOccurrences(instTx, new Date(2027, 0, 1), new Date(2027, 0, 31));
      expect(jan).toHaveLength(0);
    });
  });
});
