import React, { useState } from 'react';
import { formatCurrency } from '../../../lib/utils';
import { Gauge } from 'lucide-react';
import type { BudgetMetrics } from '../BudgetMonitoringWidget';
import { SegmentedArcGauge } from './SegmentedArcGauge';
import { computeGaugeDisplay } from './chartDataHelpers';

export interface ExecutionBudgetGaugeCardProps {
  netBalance: number;
  paidTotal: number;
  pendingTotal: number;
  paidPercentage: number;
  paidInvoicesCount: number;
  totalExpensesCount: number;
  budgetMetrics: BudgetMetrics;
}

export const ExecutionBudgetGaugeCard: React.FC<ExecutionBudgetGaugeCardProps> = ({
  netBalance,
  paidTotal,
  pendingTotal,
  paidPercentage,
  paidInvoicesCount,
  totalExpensesCount,
  budgetMetrics,
}) => {
  const [gaugeMode, setGaugeMode] = useState<'paid' | 'budget'>('paid');
  const { percentage, tone, label, isBudgetActive } = computeGaugeDisplay(
    gaugeMode,
    budgetMetrics,
    paidPercentage
  );

  return (
    <div className="lg:col-span-4 velora-card p-5 sm:p-6 flex flex-col justify-between">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-9 h-9 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shrink-0">
            <Gauge className="w-4.5 h-4.5" />
          </span>
          <div className="min-w-0">
            <h3 className="text-[14px] font-semibold text-zinc-900 dark:text-zinc-50 leading-tight truncate">
              {isBudgetActive ? 'Uso do Orçamento' : 'Quitação do Mês'}
            </h3>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
              {isBudgetActive
                ? `Teto de ${formatCurrency(budgetMetrics.totalBudget)}`
                : `${paidInvoicesCount} de ${totalExpensesCount} faturas quitadas`}
            </p>
          </div>
        </div>

        {budgetMetrics.hasBudgets && (
          <div className="inline-flex items-center p-0.5 rounded-full bg-zinc-100 dark:bg-white/8 shrink-0">
            <button
              type="button"
              onClick={() => setGaugeMode('paid')}
              className={`px-2 py-1 rounded-full text-[10.5px] font-semibold transition-colors cursor-pointer ${
                gaugeMode === 'paid'
                  ? 'bg-indigo-700 text-white'
                  : 'text-zinc-500 dark:text-zinc-400'
              }`}
            >
              Pagas
            </button>
            <button
              type="button"
              onClick={() => setGaugeMode('budget')}
              className={`px-2 py-1 rounded-full text-[10.5px] font-semibold transition-colors cursor-pointer ${
                gaugeMode === 'budget'
                  ? 'bg-indigo-700 text-white'
                  : 'text-zinc-500 dark:text-zinc-400'
              }`}
            >
              Teto
            </button>
          </div>
        )}
      </div>

      {/* Segmented Semi-Circle Gauge */}
      <div className="my-4">
        <SegmentedArcGauge percentage={percentage} label={label} tone={tone} />
      </div>

      {/* Bottom 3-Column Soft Tinted Tray */}
      <div className="bg-(--surface-subtle) rounded-2xl p-3.5 grid grid-cols-3 gap-2 divide-x divide-zinc-200/70 dark:divide-white/8">
        <div className="min-w-0 pr-1">
          <div className="flex items-center gap-1.5 text-[10.5px] text-zinc-500 dark:text-zinc-400">
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0" />
            <span className="truncate">{isBudgetActive ? 'Gasto' : 'Pago'}</span>
          </div>
          <p className="text-xs sm:text-[13px] font-semibold font-mono-numbers text-zinc-900 dark:text-zinc-100 mt-1 truncate">
            {formatCurrency(isBudgetActive ? budgetMetrics.totalBudgetSpent : paidTotal)}
          </p>
        </div>

        <div className="min-w-0 pl-2 pr-1">
          <div className="flex items-center gap-1.5 text-[10.5px] text-zinc-500 dark:text-zinc-400">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
            <span className="truncate">{isBudgetActive ? 'Disponível' : 'Saldo'}</span>
          </div>
          <p className="text-xs sm:text-[13px] font-semibold font-mono-numbers text-zinc-900 dark:text-zinc-100 mt-1 truncate">
            {formatCurrency(isBudgetActive ? budgetMetrics.remaining : netBalance)}
          </p>
        </div>

        <div className="min-w-0 pl-2">
          <div className="flex items-center gap-1.5 text-[10.5px] text-zinc-500 dark:text-zinc-400">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" />
            <span className="truncate">Em aberto</span>
          </div>
          <p className="text-xs sm:text-[13px] font-semibold font-mono-numbers text-zinc-900 dark:text-zinc-100 mt-1 truncate">
            {formatCurrency(pendingTotal)}
          </p>
        </div>
      </div>
    </div>
  );
};
