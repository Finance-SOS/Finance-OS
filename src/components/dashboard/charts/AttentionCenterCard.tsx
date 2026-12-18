import React, { useRef } from 'react';
import { AlertTriangle, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useAnimatedNumber, useProgressBarsReveal } from '../../../hooks/useAnime';
import type { BudgetMetrics } from '../BudgetMonitoringWidget';
import type { UpcomingInvoiceItem } from '../UpcomingBillsAlert';
import { computeIncomeCommitPct, getOverBudgetCount } from './chartDataHelpers';

export interface AttentionCenterCardProps {
  currentMonthExpense: number;
  currentMonthIncome: number;
  paidPercentage: number;
  paidInvoicesCount: number;
  totalExpensesCount: number;
  budgetMetrics: BudgetMetrics;
  upcomingInvoices: UpcomingInvoiceItem[];
  overdueCount: number;
  onNavigateToPending?: () => void;
  onNavigateToAll?: () => void;
}

export const AttentionCenterCard: React.FC<AttentionCenterCardProps> = ({
  currentMonthExpense,
  currentMonthIncome,
  paidPercentage,
  paidInvoicesCount,
  totalExpensesCount,
  budgetMetrics,
  upcomingInvoices,
  overdueCount,
  onNavigateToPending,
  onNavigateToAll,
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const incomeCommitPct = computeIncomeCommitPct(currentMonthExpense, currentMonthIncome);
  const overBudgetCount = getOverBudgetCount(budgetMetrics);
  const animatedCommitPct = useAnimatedNumber(incomeCommitPct, { duration: 760, decimals: 0 });
  const animatedPaidPct = useAnimatedNumber(paidPercentage, { duration: 760, decimals: 0 });

  useProgressBarsReveal(cardRef, [incomeCommitPct, paidPercentage]);

  return (
    <div
      ref={cardRef}
      className="lg:col-span-3 velora-dark-feature p-5 text-white flex flex-col justify-between gap-4 relative overflow-hidden"
    >
      {/* Squire-style Aurora Beam + Subtle Film Grain */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-12 squire-aurora-beam z-0"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 squire-grain z-0"
      />

      {/* Header */}
      <div className="relative z-10 flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-xl bg-white/12 border border-white/15 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-4 h-4 text-indigo-200" />
          </span>
          <div className="min-w-0">
            <h3 className="text-[14px] font-semibold text-white leading-tight truncate">
              Central de Atenção
            </h3>
            <p className="text-[11px] text-white/65 truncate mt-0.5">
              Vencimentos & limites
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-violet-400/20 border border-violet-300/30 text-violet-100 text-[10px] font-semibold shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-violet-300" />
          Ao vivo
        </span>
      </div>

      {/* 2 Inner Frosted Dark Stat Tiles */}
      <div className="relative z-10 grid grid-cols-2 gap-2.5">
        <div className="rounded-2xl bg-white/8 border border-white/12 p-3">
          <p className="text-lg sm:text-xl font-semibold font-mono-numbers text-white leading-tight">
            {paidInvoicesCount}
            <span className="text-white/50 text-sm font-normal"> / {totalExpensesCount}</span>
          </p>
          <p className="text-[10.5px] text-white/65 mt-1 truncate">Faturas pagas</p>
        </div>

        <div className="rounded-2xl bg-white/8 border border-white/12 p-3">
          <p className="text-lg sm:text-xl font-semibold font-mono-numbers text-white leading-tight">
            {overdueCount > 0 ? overdueCount : overBudgetCount}
            <span className="text-xs font-medium text-white/70 ml-1">
              {overdueCount > 0 ? 'atras.' : overBudgetCount > 0 ? 'tetos' : 'ok'}
            </span>
          </p>
          <p className="text-[10.5px] text-white/65 mt-1 truncate">
            {overdueCount > 0 ? 'Contas vencidas' : 'Alertas de teto'}
          </p>
        </div>
      </div>

      {/* 2 Sleek Gradient Progress Bars */}
      <div className="relative z-10 space-y-3">
        <div>
          <div className="flex items-center justify-between text-[11px] mb-1.5">
            <span className="text-white/80 font-medium">Comprometimento</span>
            <span className="font-mono-numbers font-semibold text-white">{Math.round(animatedCommitPct)}%</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-white/12 overflow-hidden">
            <div
              data-anime-progress
              className="h-full rounded-full bg-linear-to-r from-indigo-400 via-violet-400 to-fuchsia-300 transition-all duration-500"
              style={{ width: `${Math.min(100, incomeCommitPct)}%` }}
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between text-[11px] mb-1.5">
            <span className="text-white/80 font-medium">Taxa de quitação</span>
            <span className="font-mono-numbers font-semibold text-white">{Math.round(animatedPaidPct)}%</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-white/12 overflow-hidden">
            <div
              data-anime-progress
              className="h-full rounded-full bg-linear-to-r from-indigo-400 to-indigo-200 transition-all duration-500"
              style={{ width: `${Math.min(100, paidPercentage)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Crisp White Action Strip at Bottom */}
      <div className="relative z-10 bg-white text-zinc-900 rounded-2xl p-3 flex items-center justify-between gap-2 shadow-md">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 ${
              overdueCount > 0
                ? 'bg-rose-50 text-rose-600'
                : upcomingInvoices.length > 0
                ? 'bg-amber-50 text-amber-600'
                : 'bg-emerald-50 text-emerald-600'
            }`}
          >
            {overdueCount > 0 || upcomingInvoices.length > 0 ? (
              <AlertTriangle className="w-3.5 h-3.5" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5" />
            )}
          </span>
          <div className="min-w-0">
            <p className="text-[11.5px] font-semibold text-zinc-900 truncate leading-tight">
              {overdueCount > 0
                ? `${overdueCount} atrasada(s)`
                : upcomingInvoices.length > 0
                ? `${upcomingInvoices.length} vencendo`
                : 'Tudo em dia'}
            </p>
            <p className="text-[10px] text-zinc-500 truncate mt-0.5">
              {upcomingInvoices[0]?.description || 'Sem pendências críticas'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={upcomingInvoices.length > 0 ? onNavigateToPending : onNavigateToAll}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-indigo-700 hover:bg-indigo-800 text-white text-[10.5px] font-semibold transition-colors cursor-pointer shrink-0"
        >
          <span>Ver</span>
          <ArrowRight className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
};
