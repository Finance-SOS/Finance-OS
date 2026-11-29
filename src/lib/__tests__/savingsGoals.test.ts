import { describe, it, expect } from 'vitest';
import { generateCustomBlocks, getGoalStats, SAVINGS_TEMPLATES } from '../savingsGoals';
import type { SavingsGoal } from '../../types';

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
});
