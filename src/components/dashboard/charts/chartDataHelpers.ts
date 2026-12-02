import type { BudgetMetrics } from '../BudgetMonitoringWidget';

export interface PieChartEntry {
  id: string;
  name: string;
  value: number;
  color: string;
}

export interface BarChartEntry {
  name: string;
  Faturas: number;
  Receitas: number;
}

export type GaugeTone = 'teal' | 'amber' | 'rose';

export function getTopCategorySeries(pieData: PieChartEntry[], limit = 8) {
  const topCategories = pieData.slice(0, limit);
  const maxCatValue = Math.max(...topCategories.map((c) => c.value), 1);
  return { topCategories, maxCatValue };
}

export function computeGaugeDisplay(
  gaugeMode: 'paid' | 'budget',
  budgetMetrics: BudgetMetrics,
  paidPercentage: number
): { percentage: number; tone: GaugeTone; label: string; isBudgetActive: boolean } {
  const isBudgetActive = gaugeMode === 'budget' && budgetMetrics.hasBudgets;

  const percentage = isBudgetActive ? budgetMetrics.percentage : paidPercentage;

  const tone: GaugeTone = isBudgetActive
    ? budgetMetrics.isOver
      ? 'rose'
      : budgetMetrics.percentage >= 80
      ? 'amber'
      : 'teal'
    : 'teal';

  const label = isBudgetActive
    ? budgetMetrics.isOver
      ? 'acima do teto'
      : 'do teto utilizado'
    : 'pago no período';

  return { percentage, tone, label, isBudgetActive };
}

export function computeIncomeCommitPct(
  currentMonthExpense: number,
  currentMonthIncome: number
): number {
  if (currentMonthIncome > 0) {
    return Math.min(100, Math.round((currentMonthExpense / currentMonthIncome) * 100));
  }
  return currentMonthExpense > 0 ? 100 : 0;
}

export function getOverBudgetCount(budgetMetrics: BudgetMetrics): number {
  return budgetMetrics.categoryAlerts.filter((c) => c.isOver).length;
}
