import { describe, it, expect } from 'vitest';
import {
  isIncomeDue,
  setDayInDateString,
  getDayFromDateString,
  didVirtualOccurrenceDayChange,
  getOccurrences,
  expandAndDeduplicateOccurrences,
  getTransactionKey,
  addMonthsToDateString,
  calculatePreviousMonthsCarryover,
  calculateCurrentCashBalance,
  getIncomesDueTodayToAutoPay,
  getDueAlerts,
  getInstallmentPayoffSummary,
  getInstallmentRemainingInfo,
  getTransactionEndMonthInfo,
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

    it('retorna true quando a receita futura é marcada manualmente como recebida (isPaid=true)', () => {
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

    it('projeta recorrência anual apenas no mês correspondente de anos seguintes', () => {
      const annualTx: Transaction = {
        id: 'tx-annual',
        date: '2026-03-15',
        description: 'IPVA',
        amount: 1800,
        category: 'impostos',
        type: 'expense',
        isFixed: true,
        recurrence: 'anual',
        isPaid: true,
      };
      expect(getOccurrences(annualTx, new Date(2026, 3, 1), new Date(2026, 3, 30))).toHaveLength(0);
      const nextYear = getOccurrences(annualTx, new Date(2027, 2, 1), new Date(2027, 2, 31));
      expect(nextYear).toHaveLength(1);
      expect(nextYear[0].date).toBe('2027-03-15');
      expect(nextYear[0].isPaid).toBe(false);
    });

    it('projeta recorrência semanal a cada 7 dias e deduplica apenas a semana paga', () => {
      const weeklyTx: Transaction = {
        id: 'tx-weekly',
        date: '2026-11-02',
        description: 'Feira Semanal',
        amount: 150,
        category: 'alimentacao',
        type: 'expense',
        isFixed: true,
        recurrence: 'semanal',
        isPaid: true,
      };
      const paidSecondWeek: Transaction = {
        id: 'tx-weekly-concrete-1',
        date: '2026-11-09',
        description: 'Feira Semanal',
        amount: 165,
        category: 'alimentacao',
        type: 'expense',
        isFixed: false,
        recurrence: 'tx-weekly',
        isPaid: true,
      };

      const occs = expandAndDeduplicateOccurrences(
        [weeklyTx, paidSecondWeek],
        new Date(2026, 10, 1),
        new Date(2026, 10, 30)
      );
      // 2026-11-02, 2026-11-09 (concrete override), 2026-11-16, 2026-11-23, 2026-11-30 -> 5 ocorrências
      expect(occs).toHaveLength(5);
      const nov9 = occs.find((o) => o.date === '2026-11-09');
      expect(nov9?.id).toBe('tx-weekly-concrete-1');
      expect(nov9?.amount).toBe(165);
      expect(nov9?.isPaid).toBe(true);
      const nov16 = occs.find((o) => o.date === '2026-11-16');
      expect(nov16?.isPaid).toBe(false);
    });
  });

  describe('getTransactionKey & addMonthsToDateString', () => {
    it('gera chave composta para ocorrências virtuais e ID simples para reais', () => {
      const concrete: Transaction = {
        id: 'tx-1',
        date: '2026-11-05',
        description: 'Internet',
        amount: 120,
        category: 'moradia',
        type: 'expense',
      };
      const virtual: Transaction = {
        ...concrete,
        date: '2026-12-05',
        originalDate: '2026-11-05',
      };
      expect(getTransactionKey(concrete)).toBe('tx-1');
      expect(getTransactionKey(virtual)).toBe('tx-1__2026-12-05');
    });

    it('soma meses preservando o último dia válido do mês (ex: 31 jan + 1 mês -> 28 fev)', () => {
      expect(addMonthsToDateString('2026-01-31', 1)).toBe('2026-02-28');
      expect(addMonthsToDateString('2028-01-31', 1)).toBe('2028-02-29');
      expect(addMonthsToDateString('2026-01-31', 3)).toBe('2026-04-30');
      expect(addMonthsToDateString('2026-11-15', 2)).toBe('2027-01-15');
    });
  });

  describe('calculatePreviousMonthsCarryover & calculateCurrentCashBalance', () => {
    it('calcula saldo remanescente acumulado dos meses anteriores (receitas passadas - faturas passadas)', () => {
      const incomes: Transaction[] = [
        {
          id: 'inc-fixed',
          date: '2026-09-05',
          description: 'Salário',
          amount: 5000,
          category: 'outros',
          type: 'income',
          isFixed: true,
          isPaid: true,
        },
      ];
      const expenses: Transaction[] = [
        {
          id: 'exp-sep',
          date: '2026-09-10',
          description: 'Aluguel Set',
          amount: 3500,
          category: 'moradia',
          type: 'expense',
          isPaid: true,
        },
        {
          id: 'exp-oct',
          date: '2026-10-10',
          description: 'Aluguel Out',
          amount: 4000,
          category: 'moradia',
          type: 'expense',
          isPaid: true,
        },
        {
          id: 'exp-nov',
          date: '2026-11-10',
          description: 'Aluguel Nov',
          amount: 3000,
          category: 'moradia',
          type: 'expense',
          isPaid: false,
        },
      ];

      // Para Novembro (start = 2026-11-01): Set (+1500) + Out (+1000) = +2500
      const res = calculatePreviousMonthsCarryover(
        incomes,
        expenses,
        new Date(2026, 10, 1),
        '2026-11-30'
      );
      expect(res.previousIncome).toBe(10000);
      expect(res.previousExpense).toBe(7500);
      expect(res.carryover).toBe(2500);
    });

    it('calcula o Caixa atual com receitas vencidas/recebidas até hoje menos faturas já pagas (incluindo pagas antecipadas)', () => {
      const incomes: Transaction[] = [
        {
          id: 'inc-oct',
          date: '2026-10-05',
          description: 'Salário Out',
          amount: 5000,
          category: 'outros',
          type: 'income',
          isPaid: true,
        },
        {
          id: 'inc-nov',
          date: '2026-11-05',
          description: 'Salário Nov',
          amount: 5000,
          category: 'outros',
          type: 'income',
          isPaid: false, // já venceu em 2026-11-05 (<= 2026-11-20)
        },
        {
          id: 'inc-dec-unpaid',
          date: '2026-12-05',
          description: 'Salário Dez',
          amount: 5000,
          category: 'outros',
          type: 'income',
          isPaid: false, // futuro e ainda não recebido -> não contabiliza antes do vencimento
        },
        {
          id: 'inc-dec-early',
          date: '2026-12-03',
          description: 'Freela Recebido Antecipado',
          amount: 300,
          category: 'outros',
          type: 'income',
          isPaid: true, // futuro, mas marcado manualmente como recebido -> entra no caixa
        },
      ];

      const expenses: Transaction[] = [
        {
          id: 'exp-oct-paid',
          date: '2026-10-15',
          description: 'Fatura Out Paga',
          amount: 3000,
          category: 'moradia',
          type: 'expense',
          isPaid: true,
        },
        {
          id: 'exp-nov-unpaid',
          date: '2026-11-15',
          description: 'Fatura Nov Aberta',
          amount: 1500,
          category: 'lazer',
          type: 'expense',
          isPaid: false, // pendente -> não desconta do caixa real
        },
        {
          id: 'exp-dec-prepaid',
          date: '2026-12-02',
          description: 'Fatura Dez Paga Antecipada',
          amount: 500,
          category: 'moradia',
          type: 'expense',
          isPaid: true, // paga antecipadamente -> desconta do caixa real
        },
      ];

      // Receitas vencidas até 2026-11-20 (5000 + 5000) + recebida antecipadamente (300) = 10300
      // Faturas pagas = 3000 + 500 = 3500
      // Caixa real = 6800
      const cash = calculateCurrentCashBalance(incomes, expenses, new Date(2026, 10, 20));
      expect(cash).toBe(6800);
    });
  });

  describe('getIncomesDueTodayToAutoPay & getDueAlerts', () => {
    it('identifica apenas receitas que vencem hoje e ainda não estão pagas para baixa automática', () => {
      const incomes: Transaction[] = [
        {
          id: 'inc-today-unpaid',
          date: '2026-11-30',
          description: 'Freela Hoje',
          amount: 1200,
          category: 'outros',
          type: 'income',
          isPaid: false,
        },
        {
          id: 'inc-today-paid',
          date: '2026-11-30',
          description: 'Bônus Já Pago',
          amount: 500,
          category: 'outros',
          type: 'income',
          isPaid: true,
        },
        {
          id: 'inc-tomorrow',
          date: '2026-12-01',
          description: 'Salário Amanhã',
          amount: 5000,
          category: 'outros',
          type: 'income',
          isPaid: false,
        },
      ];

      const toAutoPay = getIncomesDueTodayToAutoPay(incomes, new Date(2026, 10, 30));
      expect(toAutoPay).toHaveLength(1);
      expect(toAutoPay[0].id).toBe('inc-today-unpaid');
    });

    it('gera avisos de faturas e receitas prestes a vencer inclusive cruzando virada de mês e mantém receita de hoje no aviso mesmo após paga', () => {
      const refDate = new Date(2026, 10, 30); // 30/11/2026
      const incomes: Transaction[] = [
        {
          id: 'inc-today',
          date: '2026-11-30',
          description: 'Adiantamento Hoje',
          amount: 1500,
          category: 'outros',
          type: 'income',
          isPaid: true, // mesmo após marcada como paga, continua visível no aviso do dia
        },
        {
          id: 'inc-next-month',
          date: '2026-12-02',
          description: 'Salário Dezembro',
          amount: 5000,
          category: 'outros',
          type: 'income',
          isPaid: false,
        },
      ];
      const expenses: Transaction[] = [
        {
          id: 'exp-next-month',
          date: '2026-12-01',
          description: 'Aluguel Dezembro',
          amount: 2000,
          category: 'moradia',
          type: 'expense',
          isPaid: false,
        },
        {
          id: 'exp-far',
          date: '2026-12-15',
          description: 'Internet',
          amount: 120,
          category: 'moradia',
          type: 'expense',
          isPaid: false,
        },
      ];

      const { upcomingBills, upcomingIncomes } = getDueAlerts(incomes, expenses, 3, refDate);
      expect(upcomingBills).toHaveLength(1);
      expect(upcomingBills[0].id).toBe('exp-next-month');
      expect(upcomingBills[0].urgency).toBe('soon');
      expect(upcomingBills[0].diffDays).toBe(1);

      expect(upcomingIncomes).toHaveLength(2);
      expect(upcomingIncomes[0].id).toBe('inc-today');
      expect(upcomingIncomes[0].urgency).toBe('today');
      expect(upcomingIncomes[1].id).toBe('inc-next-month');
      expect(upcomingIncomes[1].urgency).toBe('soon');
      expect(upcomingIncomes[1].diffDays).toBe(2);
    });
  });

  describe('didVirtualOccurrenceDayChange & concrete sibling metadata', () => {
    it('não trata ajuste automático de fim de mês (31 → 28/29/30) como alteração de dia', () => {
      expect(didVirtualOccurrenceDayChange('2026-01-31', '2026-02-28', 'mensal')).toBe(false);
      expect(didVirtualOccurrenceDayChange('2028-01-31', '2028-02-29', 'mensal')).toBe(false);
      expect(didVirtualOccurrenceDayChange('2026-01-31', '2026-04-30', 'mensal')).toBe(false);
      expect(didVirtualOccurrenceDayChange('2026-01-31', '2026-02-15', 'mensal')).toBe(true);
    });

    it('não trata próxima semana de recorrência semanal como alteração de dia', () => {
      expect(didVirtualOccurrenceDayChange('2026-12-01', '2026-12-08', 'semanal')).toBe(false);
      expect(didVirtualOccurrenceDayChange('2026-12-01', '2026-12-22', 'semanal')).toBe(false);
      expect(didVirtualOccurrenceDayChange('2026-12-01', '2026-12-09', 'semanal')).toBe(true);
    });

    it('preserva isFixed/totalInstallments em ocorrência concreta sem duplicar ou re-expandir série', () => {
      const parentInst: Transaction = {
        id: '65f0a1b2c3d4e5f6a7b8c9d0',
        date: '2026-10-10',
        description: 'Celular',
        amount: 400,
        totalAmount: 1200,
        currentInstallment: 1,
        totalInstallments: 3,
        category: 'tecnologia',
        type: 'expense',
        isPaid: true,
      };
      const paidNovConcrete: Transaction = {
        id: '65f0a1b2c3d4e5f6a7b8c9d1',
        date: '2026-11-10',
        description: 'Celular',
        amount: 400,
        totalAmount: 1200,
        currentInstallment: 2,
        totalInstallments: 3,
        category: 'tecnologia',
        type: 'expense',
        recurrence: '65f0a1b2c3d4e5f6a7b8c9d0',
        isPaid: true,
      };

      const nov = expandAndDeduplicateOccurrences(
        [parentInst, paidNovConcrete],
        new Date(2026, 10, 1),
        new Date(2026, 10, 30)
      );
      expect(nov).toHaveLength(1);
      expect(nov[0].id).toBe('65f0a1b2c3d4e5f6a7b8c9d1');
      expect(nov[0].totalInstallments).toBe(3);
      expect(nov[0].currentInstallment).toBe(2);
      expect(nov[0].isPaid).toBe(true);

      // Dezembro deve ter apenas a parcela 3 projetada do pai (o filho de novembro NÃO deve re-expandir)
      const dec = expandAndDeduplicateOccurrences(
        [parentInst, paidNovConcrete],
        new Date(2026, 11, 1),
        new Date(2026, 11, 31)
      );
      expect(dec).toHaveLength(1);
      expect(dec[0].currentInstallment).toBe(3);
    });
  });

  describe('getInstallmentPayoffSummary', () => {
    it('calcula parcelas pagas, restantes e saldo devedor de uma compra parcelada', () => {
      const baseTx: Transaction = {
        id: '65f0a1b2c3d4e5f6a7b8c9a1',
        date: '2026-10-10',
        description: 'Notebook',
        amount: 250,
        totalAmount: 1500,
        currentInstallment: 1,
        totalInstallments: 6,
        category: 'tecnologia',
        type: 'expense',
        isPaid: true,
      };
      const paidNovSibling: Transaction = {
        id: '65f0a1b2c3d4e5f6a7b8c9a2',
        date: '2026-11-10',
        description: 'Notebook',
        amount: 250,
        totalAmount: 1500,
        currentInstallment: 2,
        totalInstallments: 6,
        category: 'tecnologia',
        type: 'expense',
        recurrence: '65f0a1b2c3d4e5f6a7b8c9a1',
        isPaid: true,
      };
      const virtualDec: Transaction = {
        ...baseTx,
        originalDate: baseTx.date,
        date: '2026-12-10',
        currentInstallment: 3,
        isPaid: false,
      };

      const summary = getInstallmentPayoffSummary(virtualDec, [baseTx, paidNovSibling]);
      expect(summary).not.toBeNull();
      expect(summary?.paidCount).toBe(2);
      expect(summary?.unpaidCount).toBe(4);
      expect(summary?.paidAmount).toBe(500);
      expect(summary?.remainingAmount).toBe(1000);
    });

    it('retorna unpaidCount=0 para parcela de histórico já quitado (recurrence=quitado) e null para à vista/fixa', () => {
      const settledPast: Transaction = {
        id: '65f0a1b2c3d4e5f6a7b8c9b1',
        date: '2026-10-10',
        description: 'Notebook',
        amount: 250,
        totalAmount: 1500,
        currentInstallment: 1,
        totalInstallments: 6,
        category: 'tecnologia',
        type: 'expense',
        recurrence: 'quitado',
        isPaid: true,
      };
      const summarySettled = getInstallmentPayoffSummary(settledPast, [settledPast]);
      expect(summarySettled?.unpaidCount).toBe(0);

      const singleTx: Transaction = {
        id: '65f0a1b2c3d4e5f6a7b8c9b2',
        date: '2026-12-01',
        description: 'Mercado',
        amount: 120,
        category: 'alimentacao',
        type: 'expense',
        isPaid: false,
      };
      expect(getInstallmentPayoffSummary(singleTx, [singleTx])).toBeNull();
    });
  });

  describe('getTransactionEndMonthInfo', () => {
    it('calcula o mês final corretamente para fatura parcelada cruzando virada de ano', () => {
      const info = getTransactionEndMonthInfo({
        date: '2026-12-10',
        currentInstallment: 3,
        totalInstallments: 12,
        isFixed: false,
      });

      expect(info).toEqual({
        kind: 'installment',
        endDateIso: '2027-09-10',
        endMonthShort: 'Set/2027',
        endMonthLong: 'Setembro de 2027',
        remainingAfterCurrent: 9,
        headline: 'Vai até Setembro de 2027',
        detail: 'Parcela 3/12 · faltam 9 meses',
        compactBadge: 'Até Set/2027',
      });
    });

    it('indica última parcela quando currentInstallment === totalInstallments', () => {
      const info = getTransactionEndMonthInfo({
        date: '2026-12-10',
        currentInstallment: 6,
        totalInstallments: 6,
        isFixed: false,
      });

      expect(info?.headline).toBe('Termina em Dezembro de 2026');
      expect(info?.detail).toBe('Última parcela (6/6)');
      expect(info?.remainingAfterCurrent).toBe(0);
    });

    it('retorna informação adequada para fatura fixa e para pagamento à vista', () => {
      const fixedInfo = getTransactionEndMonthInfo({
        date: '2026-12-05',
        isFixed: true,
        recurrence: 'mensal',
      });
      expect(fixedInfo?.kind).toBe('fixed');
      expect(fixedInfo?.headline).toBe('Fatura recorrente (sem mês de término)');
      expect(fixedInfo?.detail).toBe('Recorrência mensal');

      const singleInfo = getTransactionEndMonthInfo({
        date: '2026-12-15',
        isFixed: false,
      });
      expect(singleInfo?.kind).toBe('single');
      expect(singleInfo?.headline).toBe('Vai até Dezembro de 2026');
      expect(singleInfo?.detail).toBe('Pagamento único (à vista)');
    });
  });

  describe('getInstallmentRemainingInfo', () => {
    it('retorna null para faturas à vista ou despesas fixas', () => {
      expect(getInstallmentRemainingInfo({ amount: 120, isFixed: false })).toBeNull();
      expect(getInstallmentRemainingInfo({ amount: 120, isFixed: true, totalInstallments: 12 })).toBeNull();
    });

    it('calcula corretamente o valor restante quando a parcela atual está pendente vs paga', () => {
      const pending = getInstallmentRemainingInfo({
        amount: 200,
        totalAmount: 2400,
        currentInstallment: 3,
        totalInstallments: 12,
        isPaid: false,
      });
      // Parcelas 1 e 2 pagas (400), restam 10 parcelas (3..12 = 2000)
      expect(pending).toEqual({
        remainingAmount: 2000,
        paidAmount: 400,
        totalAmount: 2400,
        unpaidCount: 10,
        paidCount: 2,
        totalInstallments: 12,
        progressPercent: 17,
      });

      const paidCurrent = getInstallmentRemainingInfo({
        amount: 200,
        totalAmount: 2400,
        currentInstallment: 3,
        totalInstallments: 12,
        isPaid: true,
      });
      // Parcelas 1..3 pagas (600), restam 9 parcelas (4..12 = 1800)
      expect(paidCurrent).toEqual({
        remainingAmount: 1800,
        paidAmount: 600,
        totalAmount: 2400,
        unpaidCount: 9,
        paidCount: 3,
        totalInstallments: 12,
        progressPercent: 25,
      });
    });

    it('usa o resumo real da série (payoffSummary) quando fornecido e trata séries quitadas', () => {
      const baseTx: Transaction = {
        id: '66f1234567890abcdef12345',
        date: '2026-10-10',
        description: 'Notebook',
        amount: 500,
        totalAmount: 2000,
        category: 'tecnologia',
        type: 'expense',
        currentInstallment: 1,
        totalInstallments: 4,
        isPaid: true,
      };
      const paidSecond: Transaction = {
        ...baseTx,
        id: '66f1234567890abcdef12346',
        date: '2026-11-10',
        currentInstallment: 2,
        recurrence: baseTx.id,
        isPaid: true,
      };
      const summary = getInstallmentPayoffSummary(baseTx, [baseTx, paidSecond]);
      const rem = getInstallmentRemainingInfo(baseTx, summary);
      expect(rem?.remainingAmount).toBe(1000);
      expect(rem?.paidAmount).toBe(1000);
      expect(rem?.unpaidCount).toBe(2);
      expect(rem?.paidCount).toBe(2);
      expect(rem?.progressPercent).toBe(50);

      const settled = getInstallmentRemainingInfo({
        amount: 500,
        totalAmount: 2000,
        currentInstallment: 4,
        totalInstallments: 4,
        recurrence: 'quitado',
        isPaid: true,
      });
      expect(settled?.remainingAmount).toBe(0);
      expect(settled?.progressPercent).toBe(100);
    });
  });
});
