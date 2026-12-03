import { describe, it, expect } from 'vitest';
import {
  getTopCategorySeries,
  computeGaugeDisplay,
  computeIncomeCommitPct,
  getOverBudgetCount,
  type PieChartEntry,
} from '../../components/dashboard/charts/chartDataHelpers';
import type { BudgetMetrics } from '../../components/dashboard/BudgetMonitoringWidget';

function makeBudgetMetrics(overrides: Partial<BudgetMetrics> = {}): BudgetMetrics {
  return {
    hasBudgets: true,
    totalBudget: 2000,
    totalBudgetSpent: 1000,
    percentage: 50,
    isOver: false,
    remaining: 1000,
    categoryAlerts: [],
    ...overrides,
  };
}

describe('chartDataHelpers', () => {
  describe('getTopCategorySeries', () => {
    it('limita a lista ao padrão de 8 categorias e calcula o maior valor', () => {
      const data: PieChartEntry[] = Array.from({ length: 10 }, (_, idx) => ({
        id: `cat-${idx + 1}`,
        name: `Categoria ${idx + 1}`,
        value: (10 - idx) * 100,
        color: '#000000',
      }));

      const { topCategories, maxCatValue } = getTopCategorySeries(data);
      expect(topCategories).toHaveLength(8);
      expect(topCategories[0].id).toBe('cat-1');
      expect(topCategories[7].id).toBe('cat-8');
      expect(maxCatValue).toBe(1000);
    });

    it('respeita limite customizado e trata dados vazios ou com valores zerados sem divisão por zero', () => {
      const empty = getTopCategorySeries([]);
      expect(empty.topCategories).toEqual([]);
      expect(empty.maxCatValue).toBe(1);

      const allZero = getTopCategorySeries(
        [
          { id: 'a', name: 'A', value: 0, color: '#111' },
          { id: 'b', name: 'B', value: 0, color: '#222' },
        ],
        5
      );
      expect(allZero.topCategories).toHaveLength(2);
      expect(allZero.maxCatValue).toBe(1);

      const limited = getTopCategorySeries(
        [
          { id: 'a', name: 'A', value: 300, color: '#111' },
          { id: 'b', name: 'B', value: 500, color: '#222' },
          { id: 'c', name: 'C', value: 100, color: '#333' },
        ],
        2
      );
      expect(limited.topCategories).toHaveLength(2);
      expect(limited.maxCatValue).toBe(500);
    });
  });

  describe('computeGaugeDisplay', () => {
    it('exibe progresso de pagamento parcial no modo paid', () => {
      const result = computeGaugeDisplay('paid', makeBudgetMetrics(), 62);
      expect(result).toEqual({
        percentage: 62,
        tone: 'teal',
        label: 'pago no período',
        isBudgetActive: false,
      });
    });

    it('faz fallback para modo pago quando gaugeMode é budget mas não há orçamentos configurados', () => {
      const noBudgets = makeBudgetMetrics({
        hasBudgets: false,
        totalBudget: 0,
        totalBudgetSpent: 0,
        percentage: 0,
        isOver: false,
      });

      const result = computeGaugeDisplay('budget', noBudgets, 40);
      expect(result).toEqual({
        percentage: 40,
        tone: 'teal',
        label: 'pago no período',
        isBudgetActive: false,
      });
    });

    it('usa tom teal abaixo de 80%, amber entre 80% e 100% e rose quando acima do teto', () => {
      const healthy = computeGaugeDisplay(
        'budget',
        makeBudgetMetrics({ percentage: 79.9, isOver: false }),
        50
      );
      expect(healthy).toEqual({
        percentage: 79.9,
        tone: 'teal',
        label: 'do teto utilizado',
        isBudgetActive: true,
      });

      const warning = computeGaugeDisplay(
        'budget',
        makeBudgetMetrics({ percentage: 80, isOver: false }),
        50
      );
      expect(warning).toEqual({
        percentage: 80,
        tone: 'amber',
        label: 'do teto utilizado',
        isBudgetActive: true,
      });

      const over = computeGaugeDisplay(
        'budget',
        makeBudgetMetrics({ percentage: 124, isOver: true }),
        100
      );
      expect(over).toEqual({
        percentage: 124,
        tone: 'rose',
        label: 'acima do teto',
        isBudgetActive: true,
      });
    });
  });

  describe('computeIncomeCommitPct', () => {
    it('calcula percentual comprometido corretamente e limita a 100%', () => {
      expect(computeIncomeCommitPct(1500, 5000)).toBe(30);
      expect(computeIncomeCommitPct(1, 3)).toBe(33);
      expect(computeIncomeCommitPct(2, 3)).toBe(67);
      expect(computeIncomeCommitPct(6500, 5000)).toBe(100);
    });

    it('trata corretamente totais zerados de receita e despesa', () => {
      expect(computeIncomeCommitPct(0, 0)).toBe(0);
      expect(computeIncomeCommitPct(0, 4000)).toBe(0);
      expect(computeIncomeCommitPct(250, 0)).toBe(100);
    });
  });

  describe('getOverBudgetCount', () => {
    it('conta apenas categorias que excederam o orçamento', () => {
      expect(getOverBudgetCount(makeBudgetMetrics({ categoryAlerts: [] }))).toBe(0);

      const metrics = makeBudgetMetrics({
        categoryAlerts: [
          {
            catKey: 'alimentacao',
            catLabel: 'Alimentação',
            catColor: '#f97316',
            limit: 800,
            spent: 950,
            catPct: 118.75,
            isOver: true,
          },
          {
            catKey: 'lazer',
            catLabel: 'Lazer',
            catColor: '#8b5cf6',
            limit: 400,
            spent: 200,
            catPct: 50,
            isOver: false,
          },
          {
            catKey: 'transporte',
            catLabel: 'Transporte',
            catColor: '#3b82f6',
            limit: 300,
            spent: 350,
            catPct: 116.67,
            isOver: true,
          },
        ],
      });

      expect(getOverBudgetCount(metrics)).toBe(2);
    });
  });
});
