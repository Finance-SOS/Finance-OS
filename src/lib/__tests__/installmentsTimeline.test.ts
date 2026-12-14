import { describe, it, expect } from 'vitest';
import { buildInstallmentsTimeline } from '../installmentsTimeline';
import type { Transaction } from '../../types';

function makeExpense(overrides: Partial<Transaction> = {}): Transaction {
  return {
    id: 'exp-1',
    description: 'Compra parcelada',
    amount: 200,
    type: 'expense',
    category: 'tecnologia',
    date: '2026-10-10',
    isFixed: false,
    isPaid: false,
    ...overrides,
  };
}

describe('installmentsTimeline', () => {
  it('retorna relatório zerado para lista vazia e ignora receitas', () => {
    const emptyReport = buildInstallmentsTimeline([], 2026, 9, 6); // Out/2026, 6 meses
    expect(emptyReport.points).toHaveLength(6);
    expect(emptyReport.points[0].monthKey).toBe('2026-10');
    expect(emptyReport.points[0].monthLabel).toBe('Out/26');
    expect(emptyReport.points[5].monthKey).toBe('2027-03');
    expect(emptyReport.points[5].fullLabel).toBe('Março de 2027');
    expect(emptyReport.activeInstallments).toEqual([]);
    expect(emptyReport.totalRemainingDebt).toBe(0);
    expect(emptyReport.currentMonthTotalCommitted).toBe(0);
    expect(emptyReport.hasAnyFixedExpenses).toBe(false);
    expect(emptyReport.hasAnyActiveInstallments).toBe(false);
    expect(emptyReport.nextReliefMonth).toBeNull();

    const incomeOnly: Transaction[] = [
      {
        id: 'inc-1',
        description: 'Salário',
        amount: 5000,
        type: 'income',
        category: 'salario',
        date: '2026-10-05',
        isFixed: true,
        recurrence: 'mensal',
        isPaid: true,
      },
    ];
    const incomeOnlyReport = buildInstallmentsTimeline(incomeOnly, 2026, 9, 12);
    expect(incomeOnlyReport.points).toHaveLength(12);
    expect(incomeOnlyReport.hasAnyFixedExpenses).toBe(false);
    expect(incomeOnlyReport.totalRemainingDebt).toBe(0);
  });

  it('projeta parcelamento multi-mês sem duplicar parcelas concretas pagas e calcula saldo devedor restante', () => {
    const baseId = '507f1f77bcf86cd799439011';
    const expenses: Transaction[] = [
      // Parcela 1/4 em Out/2026 (paga)
      makeExpense({
        id: baseId,
        description: 'Notebook',
        amount: 500,
        totalAmount: 2000,
        currentInstallment: 1,
        totalInstallments: 4,
        date: '2026-10-10',
        isPaid: true,
      }),
      // Parcela concreta 2/4 em Nov/2026 já materializada e paga (não deve duplicar com a projeção virtual)
      makeExpense({
        id: 'child-nov',
        description: 'Notebook',
        amount: 500,
        totalAmount: 2000,
        currentInstallment: 2,
        totalInstallments: 4,
        date: '2026-11-10',
        recurrence: baseId,
        isPaid: true,
      }),
    ];

    const report = buildInstallmentsTimeline(expenses, 2026, 9, 6); // Out/2026 .. Mar/2027

    // Out, Nov, Dez, Jan = 500 cada (sem dupla contagem em Nov); Fev e Mar = 0
    expect(report.points.map((p) => p.installmentsTotal)).toEqual([500, 500, 500, 500, 0, 0]);
    expect(report.points[3].monthKey).toBe('2027-01');
    expect(report.points[3].endingCount).toBe(1);
    expect(report.points[3].endingAmount).toBe(500);
    expect(report.points[3].endingDescriptions).toEqual(['Notebook']);

    expect(report.hasAnyActiveInstallments).toBe(true);
    expect(report.activeInstallments).toHaveLength(1);
    expect(report.activeInstallments[0]).toMatchObject({
      id: baseId,
      description: 'Notebook',
      installmentAmount: 500,
      currentInstallment: 1,
      totalInstallments: 4,
      remainingInstallments: 2, // Dez e Jan em aberto (Out e Nov pagas)
      remainingAmount: 1000,
      endMonthKey: '2027-01',
    });
    expect(report.totalRemainingDebt).toBe(1000);
    expect(report.nextReliefMonth).toMatchObject({
      monthKey: '2027-01',
      freedAmount: 500,
      endingCount: 1,
      endingDescriptions: ['Notebook'],
    });
  });

  it('projeta despesas fixas recorrentes separadas de parcelamentos em 12 meses', () => {
    const expenses: Transaction[] = [
      makeExpense({
        id: 'fix-aluguel',
        description: 'Aluguel',
        amount: 2200,
        date: '2026-01-05',
        isFixed: true,
        recurrence: 'mensal',
      }),
      makeExpense({
        id: 'inst-tv',
        description: 'Smart TV',
        amount: 300,
        totalAmount: 900,
        currentInstallment: 1,
        totalInstallments: 3,
        date: '2026-10-15',
        isPaid: false,
      }),
    ];

    const report = buildInstallmentsTimeline(expenses, 2026, 9, 12); // Out/2026 .. Set/2027
    expect(report.points).toHaveLength(12);
    expect(report.hasAnyFixedExpenses).toBe(true);
    expect(report.currentMonthFixedTotal).toBe(2200);
    expect(report.currentMonthInstallmentsTotal).toBe(300);
    expect(report.currentMonthTotalCommitted).toBe(2500);

    // Todos os 12 meses têm 2200 de fixas
    expect(report.points.every((p) => p.fixedTotal === 2200)).toBe(true);
    // Parcelamento dura 3 meses (Out, Nov, Dez)
    expect(report.points.slice(0, 4).map((p) => p.totalCommitted)).toEqual([2500, 2500, 2500, 2200]);
    // Dívida restante conta apenas parcelamentos (3 x 300 = 900), nunca fixas
    expect(report.totalRemainingDebt).toBe(900);
    expect(report.nextReliefMonth).toMatchObject({
      monthKey: '2026-12',
      freedAmount: 300,
      endingCount: 1,
    });
  });

  it('agrega múltiplos parcelamentos terminando no mesmo mês e calcula nextReliefMonth além do horizonte de 6 meses', () => {
    const expenses: Transaction[] = [
      // Termina em Dez/2026 (dentro do horizonte de 6m)
      makeExpense({
        id: 'p1',
        description: 'Fone Bluetooth',
        amount: 100,
        currentInstallment: 1,
        totalInstallments: 3,
        date: '2026-10-10',
      }),
      // Também termina em Dez/2026 com valor maior (deve ordenar antes no desempate)
      makeExpense({
        id: 'p2',
        description: 'Monitor 4K',
        amount: 400,
        currentInstallment: 2,
        totalInstallments: 4,
        date: '2026-10-15',
      }),
    ];

    const report = buildInstallmentsTimeline(expenses, 2026, 9, 6);
    expect(report.nextReliefMonth).toMatchObject({
      monthKey: '2026-12',
      freedAmount: 500,
      endingCount: 2,
    });
    expect(report.nextReliefMonth?.endingDescriptions).toEqual(
      expect.arrayContaining(['Fone Bluetooth', 'Monitor 4K'])
    );
    expect(report.activeInstallments.map((i) => i.description)).toEqual([
      'Monitor 4K',
      'Fone Bluetooth',
    ]);
    // 3x100 + 3x400 = 1500
    expect(report.totalRemainingDebt).toBe(1500);

    // Agora um parcelamento longo (10x) em um horizonte curto de 6 meses:
    // termina em Jul/2027 (fora do gráfico de 6m), mas nextReliefMonth e totalRemainingDebt consideram toda a série
    const longInstallment = [
      makeExpense({
        id: 'long-1',
        description: 'Sofá Retrátil',
        amount: 350,
        currentInstallment: 1,
        totalInstallments: 10,
        date: '2026-10-20',
      }),
    ];

    const shortHorizonReport = buildInstallmentsTimeline(longInstallment, 2026, 9, 6);
    expect(shortHorizonReport.points.every((p) => p.endingCount === 0)).toBe(true);
    expect(shortHorizonReport.totalRemainingDebt).toBe(3500); // 10 x 350
    expect(shortHorizonReport.nextReliefMonth).toMatchObject({
      monthKey: '2027-07',
      freedAmount: 350,
      endingCount: 1,
      endingDescriptions: ['Sofá Retrátil'],
    });
  });

  it('ignora parcelas quitadas antecipadamente (recurrence: "quitado") sem colidir chaves nem projetar dívida ativa', () => {
    const settledExpenses: Transaction[] = [
      makeExpense({
        id: 'settled-1',
        description: 'Celular Antigo',
        amount: 300,
        currentInstallment: 1,
        totalInstallments: 10,
        date: '2026-10-10',
        isPaid: true,
        recurrence: 'quitado',
      }),
      makeExpense({
        id: 'settled-2',
        description: 'Notebook Antigo',
        amount: 500,
        currentInstallment: 2,
        totalInstallments: 6,
        date: '2026-10-15',
        isPaid: true,
        recurrence: 'quitado',
      }),
    ];

    const report = buildInstallmentsTimeline(settledExpenses, 2026, 9, 6);
    expect(report.hasAnyActiveInstallments).toBe(false);
    expect(report.activeInstallments).toEqual([]);
    expect(report.totalRemainingDebt).toBe(0);
    expect(report.nextReliefMonth).toBeNull();
    expect(report.points.every((p) => p.installmentsTotal === 0)).toBe(true);
  });
});
