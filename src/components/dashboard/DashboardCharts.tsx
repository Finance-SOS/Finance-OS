import React from 'react';
import type { BudgetMetrics } from './BudgetMonitoringWidget';
import type { UpcomingInvoiceItem } from './UpcomingBillsAlert';
import type { PieChartEntry, BarChartEntry } from './charts/chartDataHelpers';
import { CategoryExpensesCard } from './charts/CategoryExpensesCard';
import { ExecutionBudgetGaugeCard } from './charts/ExecutionBudgetGaugeCard';
import { AttentionCenterCard } from './charts/AttentionCenterCard';
import { SemesterFlowCard } from './charts/SemesterFlowCard';

export type { PieChartEntry, BarChartEntry };
export { SemesterFlowCard };

interface VeloraTopBentoProps {
  pieData: PieChartEntry[];
  currentMonthExpense: number;
  currentMonthIncome: number;
  netBalance: number;
  paidTotal: number;
  pendingTotal: number;
  paidPercentage: number;
  paidInvoicesCount: number;
  totalExpensesCount: number;
  previousMonthsAverageExpense: number;
  diffPercentage: number;
  isHigherThanAverage: boolean;
  budgetMetrics: BudgetMetrics;
  upcomingInvoices: UpcomingInvoiceItem[];
  overdueCount: number;
  onNavigateToCategory?: (category: string) => void;
  onNavigateToPending?: () => void;
  onNavigateToAll?: () => void;
}

export const VeloraTopBento: React.FC<VeloraTopBentoProps> = ({
  pieData,
  currentMonthExpense,
  currentMonthIncome,
  netBalance,
  paidTotal,
  pendingTotal,
  paidPercentage,
  paidInvoicesCount,
  totalExpensesCount,
  previousMonthsAverageExpense,
  diffPercentage,
  isHigherThanAverage,
  budgetMetrics,
  upcomingInvoices,
  overdueCount,
  onNavigateToCategory,
  onNavigateToPending,
  onNavigateToAll,
}) => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">
      {/* CARD 1 (Left, 5 cols): Despesas por Categoria — Estilo "Patient Admissions" */}
      <CategoryExpensesCard
        pieData={pieData}
        currentMonthExpense={currentMonthExpense}
        previousMonthsAverageExpense={previousMonthsAverageExpense}
        diffPercentage={diffPercentage}
        isHigherThanAverage={isHigherThanAverage}
        onNavigateToCategory={onNavigateToCategory}
      />

      {/* CARD 2 (Middle, 4 cols): Execução & Orçamento — Estilo "Bed Occupancy" com Radial Gauge */}
      <ExecutionBudgetGaugeCard
        netBalance={netBalance}
        paidTotal={paidTotal}
        pendingTotal={pendingTotal}
        paidPercentage={paidPercentage}
        paidInvoicesCount={paidInvoicesCount}
        totalExpensesCount={totalExpensesCount}
        budgetMetrics={budgetMetrics}
      />

      {/* CARD 3 (Right, 3 cols): Central de Atenção — DARK FEATURE CARD estilo "Critical Care" */}
      <AttentionCenterCard
        currentMonthExpense={currentMonthExpense}
        currentMonthIncome={currentMonthIncome}
        paidPercentage={paidPercentage}
        paidInvoicesCount={paidInvoicesCount}
        totalExpensesCount={totalExpensesCount}
        budgetMetrics={budgetMetrics}
        upcomingInvoices={upcomingInvoices}
        overdueCount={overdueCount}
        onNavigateToPending={onNavigateToPending}
        onNavigateToAll={onNavigateToAll}
      />
    </div>
  );
};
