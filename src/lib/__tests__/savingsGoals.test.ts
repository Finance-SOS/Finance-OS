import { describe, it, expect } from 'vitest';
import {
  calculateGoalForecast,
  computeFinancialSurplusContext,
  formatGoalMonthYear,
  generateCustomBlocks,
  getGoalStats,
  pickPendingBlocksForMonthlyTarget,
  SAVINGS_TEMPLATES,
  suggestTargetDateForAmount,
} from '../savingsGoals';
import type { SavingsGoal, Transaction } from '../../types';

describe('savingsGoals helpers', () => {
  it('gera blocos iguais com soma exata em centavos e sem blocos R$ 0,00', () => {
    const blocks = generateCustomBlocks({
      mode: 'equal',
      blockCount: 3,
      targetAmount: 100,
      fixedBlockAmount: 0,
      stepAmount: 0,
    });
    expect(blocks).toHaveLength(3);
    const total = Number(blocks.reduce((sum, b) => sum + b.amount, 0).toFixed(2));
    expect(total).toBe(100);
    expect(blocks.every((b) => b.amount > 0)).toBe(true);

    // Valor-alvo menor que count * 0.01 não pode gerar blocos zerados
    const tinyBlocks = generateCustomBlocks({
      mode: 'equal',
      blockCount: 100,
      targetAmount: 0.5,
      fixedBlockAmount: 0,
      stepAmount: 0,
    });
    expect(tinyBlocks).toHaveLength(100);
    expect(tinyBlocks.every((b) => b.amount >= 0.01)).toBe(true);
  });

  it('gera blocos progressivos e de valor fixo corretamente', () => {
    const prog = generateCustomBlocks({
      mode: 'progressive',
      blockCount: 4,
      targetAmount: 0,
      fixedBlockAmount: 0,
      stepAmount: 10,
    });
    expect(prog.map((b) => b.amount)).toEqual([10, 20, 30, 40]);

    const fixed = generateCustomBlocks({
      mode: 'fixed_value',
      blockCount: 5,
      targetAmount: 0,
      fixedBlockAmount: 25.5,
      stepAmount: 0,
    });
    expect(fixed.map((b) => b.amount)).toEqual([25.5, 25.5, 25.5, 25.5, 25.5]);
  });

  it('calcula estatísticas precisas de progresso da meta', () => {
    const goal: SavingsGoal = {
      id: 'g-1',
      title: 'Reserva',
      color: '#10b981',
      targetAmount: 100,
      blocks: [
        { index: 1, amount: 33.33, saved: true },
        { index: 2, amount: 33.33, saved: true },
        { index: 3, amount: 33.34, saved: false },
      ],
    };

    const stats = getGoalStats(goal);
    expect(stats.totalBlocks).toBe(3);
    expect(stats.savedBlocks).toBe(2);
    expect(stats.remainingBlocks).toBe(1);
    expect(stats.savedAmount).toBe(66.66);
    expect(stats.remainingAmount).toBe(33.34);
    expect(stats.isCompleted).toBe(false);
  });

  it('garante que todos os templates oficiais somam exatamente seu targetAmount', () => {
    for (const tpl of SAVINGS_TEMPLATES) {
      const blocks = tpl.generateBlocks();
      expect(blocks).toHaveLength(tpl.blockCount);
      const sum = Number(blocks.reduce((acc, b) => acc + b.amount, 0).toFixed(2));
      expect(sum).toBe(tpl.targetAmount);
    }
  });

  it('calcula sobra mensal média a partir dos últimos 3 meses de transações', () => {
    const txs: Transaction[] = [
      { id: '1', date: '2026-10-05', description: 'Salário', amount: 5000, type: 'income', category: 'salario', isPaid: true },
      { id: '2', date: '2026-10-15', description: 'Aluguel', amount: 3000, type: 'expense', category: 'moradia', isPaid: true },
      { id: '3', date: '2026-11-05', description: 'Salário', amount: 5000, type: 'income', category: 'salario', isPaid: true },
      { id: '4', date: '2026-11-15', description: 'Aluguel', amount: 3200, type: 'expense', category: 'moradia', isPaid: true },
      // Mês futuro deve ser ignorado na média
      { id: '5', date: '2027-02-05', description: 'Futuro', amount: 9000, type: 'income', category: 'salario', isPaid: false },
    ];

    const ctx = computeFinancialSurplusContext({
      transactions: txs,
      activeGoalsCount: 1,
      referenceDate: new Date(2026, 10, 20), // 2026-11-20
    });

    expect(ctx.monthsSampled).toBe(2);
    expect(ctx.averageMonthlyIncome).toBe(5000);
    expect(ctx.averageMonthlyExpense).toBe(3100);
    expect(ctx.monthlySurplus).toBe(1900);
  });

  it('projeta alcance pelo histórico real de depósitos e avalia prazo desejado + sugestão inteligente', () => {
    const goal: SavingsGoal = {
      id: 'g-2',
      title: 'Viagem',
      color: '#10b981',
      targetAmount: 3000,
      targetDate: '2027-04-01',
      createdAt: '2026-10-01T12:00:00.000Z',
      blocks: [
        { index: 1, amount: 500, saved: true, savedAt: '2026-10-01T12:00:00.000Z' },
        { index: 2, amount: 500, saved: true, savedAt: '2026-11-01T12:00:00.000Z' },
        { index: 3, amount: 200, saved: false },
        { index: 4, amount: 800, saved: false },
        { index: 5, amount: 1000, saved: false },
      ],
    };

    const ctx = {
      averageMonthlyIncome: 6000,
      averageMonthlyExpense: 4000,
      monthlySurplus: 2000,
      activeGoalsCount: 1,
      monthsSampled: 2,
    };

    const forecast = calculateGoalForecast(goal, ctx, new Date(2026, 11, 1)); // 2026-12-01

    expect(forecast.paceSource).toBe('deposit_history');
    expect(forecast.estimatedMonthlyPace).toBeGreaterThan(450);
    expect(forecast.estimatedCompletionDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(forecast.status).toBe('on_track');
    expect(forecast.smartSource).toBe('surplus');
    expect(forecast.scenarios).toHaveLength(3);
    expect(forecast.scenarios[0].monthlyAmount).toBeLessThan(forecast.scenarios[1].monthlyAmount);
    expect(forecast.scenarios[1].monthlyAmount).toBeLessThan(forecast.scenarios[2].monthlyAmount);
    expect(forecast.recommendedNextBlock).not.toBeNull();
  });

  it('sinaliza prazo vencido e prazo acima da folga mensal com sugestão inteligente', () => {
    const baseBlocks = generateCustomBlocks({
      mode: 'equal',
      blockCount: 10,
      targetAmount: 10000,
      fixedBlockAmount: 0,
      stepAmount: 0,
    });
    const ctx = {
      averageMonthlyIncome: 4000,
      averageMonthlyExpense: 3500,
      monthlySurplus: 500,
      activeGoalsCount: 1,
      monthsSampled: 1,
    };

    const overdue = calculateGoalForecast(
      { id: 'g-3', title: 'Carro', color: '#0ea5e9', targetAmount: 10000, targetDate: '2026-01-01', blocks: baseBlocks },
      ctx,
      new Date(2026, 5, 1)
    );
    expect(overdue.status).toBe('overdue');

    const tightGoal = calculateGoalForecast(
      { id: 'g-4', title: 'Carro Rápido', color: '#0ea5e9', targetAmount: 10000, targetDate: '2026-08-01', blocks: baseBlocks },
      ctx,
      new Date(2026, 5, 1)
    );
    expect(tightGoal.status).toBe('unrealistic');
    expect(tightGoal.suggestedTargetDate > '2026-08-01').toBe(true);

    const quickSuggestion = suggestTargetDateForAmount({
      targetAmount: 3000,
      blockCount: 30,
      financialContext: ctx,
      referenceDate: new Date(2026, 5, 1),
    });
    expect(quickSuggestion.smartSource).toBe('surplus');
    expect(quickSuggestion.suggestedDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('alinha sugestões inteligentes a combinações reais de blocos pendentes (sem centavos quebrados)', () => {
    const template5k = SAVINGS_TEMPLATES.find((t) => t.id === 'meta-5000')!;
    const blocks = template5k.generateBlocks().map((b, idx) => ({
      ...b,
      saved: idx < 8, // 5x R$20 + 3x R$40 já guardados
    }));

    const forecast = calculateGoalForecast(
      {
        id: 'g-5k',
        title: template5k.title,
        color: template5k.color,
        targetAmount: template5k.targetAmount,
        blocks,
      },
      {
        averageMonthlyIncome: 3000,
        averageMonthlyExpense: 2517.55,
        monthlySurplus: 482.45,
        activeGoalsCount: 1,
        monthsSampled: 2,
      },
      new Date(2027, 0, 1)
    );

    expect(forecast.scenarios).toHaveLength(3);
    for (const sc of forecast.scenarios) {
      expect(sc.suggestedBlocks.length).toBeGreaterThan(0);
      const exactSum = Number(
        sc.suggestedBlocks.reduce((acc, b) => acc + b.amount, 0).toFixed(2)
      );
      expect(sc.monthlyAmount).toBe(exactSum);
      // Todos os blocos da Reserva de R$ 5.000 são múltiplos inteiros de R$ 10
      expect(sc.monthlyAmount % 10).toBe(0);
    }
    expect(forecast.scenarios[0].monthlyAmount).toBeLessThan(forecast.scenarios[1].monthlyAmount);
    expect(forecast.scenarios[1].monthlyAmount).toBeLessThan(forecast.scenarios[2].monthlyAmount);

    // Picker direto garante soma exata sem repetir índices
    const picked = pickPendingBlocksForMonthlyTarget(
      blocks.filter((b) => !b.saved),
      168.86
    );
    expect(picked.total).toBe(170);
    expect(new Set(picked.blocks.map((b) => b.index)).size).toBe(picked.blocks.length);

    // Formatação de mês/ano não capitaliza o "de"
    expect(formatGoalMonthYear('2028-12-10')).not.toContain(' De ');
  });
});
