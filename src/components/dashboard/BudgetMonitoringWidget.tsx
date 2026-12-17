import React, { useRef, useState } from 'react';
import { formatCurrency } from '../../lib/utils';
import { ChevronDown, ChevronUp } from 'lucide-react';
import {
  useAnimatedNumber,
  useProgressBarsReveal,
  useStaggerReveal,
} from '../../hooks/useAnime';

export interface CategoryBudgetAlert {
  catKey: string;
  catLabel: string;
  catColor: string;
  limit: number;
  spent: number;
  catPct: number;
  isOver: boolean;
}

export interface BudgetMetrics {
  hasBudgets: boolean;
  totalBudget: number;
  totalBudgetSpent: number;
  percentage: number;
  isOver: boolean;
  remaining: number;
  categoryAlerts: CategoryBudgetAlert[];
}

interface BudgetMonitoringWidgetProps {
  budgetMetrics: BudgetMetrics;
  monthName: string;
  year?: number;
  onNavigateToCategory?: (category: string) => void;
}

export const BudgetMonitoringWidget: React.FC<BudgetMonitoringWidgetProps> = ({
  budgetMetrics,
  monthName,
  year,
  onNavigateToCategory,
}) => {
  const [showAll, setShowAll] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const displayedAlerts = showAll
    ? budgetMetrics.categoryAlerts
    : budgetMetrics.categoryAlerts.slice(0, 4);

  const animatedPercentage = useAnimatedNumber(budgetMetrics.percentage, { decimals: 0 });
  const animatedSpent = useAnimatedNumber(budgetMetrics.totalBudgetSpent);

  useStaggerReveal(containerRef, '[data-anime-budget-card]', [showAll, displayedAlerts.length], {
    delayStep: 45,
    duration: 460,
    translateY: 12,
  });

  useProgressBarsReveal(containerRef, [
    budgetMetrics.percentage,
    showAll,
    displayedAlerts.length,
  ]);

  return (
    <div ref={containerRef} className="velora-card p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3.5 sm:pb-4 border-b border-zinc-200/70 dark:border-white/8">
        <div>
          <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <span>Orçamento mensal</span>
            {budgetMetrics.hasBudgets && (
              <span
                className={`text-[11px] font-medium px-2 py-0.5 rounded-md font-mono-numbers ${
                  budgetMetrics.isOver
                    ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
                    : budgetMetrics.percentage >= 80
                    ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300'
                    : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                }`}
              >
                {Math.round(animatedPercentage)}% usado
              </span>
            )}
          </h3>
          <p className="text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            {budgetMetrics.hasBudgets
              ? 'Limites definidos por categoria no período'
              : 'Nenhum limite configurado para as categorias'}
          </p>
        </div>

        <span className="text-xs font-medium text-zinc-400 dark:text-zinc-500">
          {monthName}{year ? ` ${year}` : ''}
        </span>
      </div>

      {budgetMetrics.hasBudgets ? (
        <div className="pt-3.5 sm:pt-4 space-y-3.5 sm:space-y-4">
          {/* Macro Budget Progress Bar */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-1 text-xs">
              <span className="text-zinc-500 dark:text-zinc-400">
                Gasto:{' '}
                <strong className="font-semibold font-mono-numbers text-zinc-900 dark:text-zinc-100">
                  {formatCurrency(animatedSpent)}
                </strong>{' '}
                de{' '}
                <strong className="font-semibold font-mono-numbers text-zinc-700 dark:text-zinc-300">
                  {formatCurrency(budgetMetrics.totalBudget)}
                </strong>
              </span>
              <span
                className={`font-mono-numbers font-medium ${
                  budgetMetrics.isOver
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {budgetMetrics.isOver
                  ? `Excedido em ${formatCurrency(budgetMetrics.totalBudgetSpent - budgetMetrics.totalBudget)}`
                  : `Disponível: ${formatCurrency(budgetMetrics.remaining)}`}
              </span>
            </div>

            <div className="w-full h-2 rounded-full bg-zinc-100 dark:bg-[#22252e] overflow-hidden">
              <div
                data-anime-progress
                className={`h-full rounded-full transition-all duration-500 ${
                  budgetMetrics.isOver
                    ? 'bg-rose-500'
                    : budgetMetrics.percentage >= 80
                    ? 'bg-amber-500'
                    : 'bg-emerald-500'
                }`}
                style={{ width: `${Math.min(100, Math.max(0, budgetMetrics.percentage))}%` }}
              />
            </div>
          </div>

          {/* Category Budget Cards */}
          <div className="space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
              {displayedAlerts.map((cat) => (
                <div
                  key={cat.catKey}
                  data-anime-budget-card
                  role="button"
                  tabIndex={0}
                  onClick={() => onNavigateToCategory?.(cat.catKey)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onNavigateToCategory?.(cat.catKey); } }}
                  className="min-h-29 p-3.5 rounded-2xl bg-(--surface-subtle) border border-(--border-hairline) hover:border-indigo-500/40 dark:hover:border-indigo-400/35 hover:-translate-y-0.5 hover:shadow-md transition-all cursor-pointer min-w-0 flex flex-col justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                  title="Filtrar transações desta categoria"
                >
                  <div className="flex items-center justify-between gap-1.5 mb-1.5">
                    <div className="flex items-center gap-1.5 min-w-0 truncate">
                      <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: cat.catColor }} />
                      <span className="text-[11px] sm:text-xs font-medium text-zinc-800 dark:text-zinc-200 truncate">
                        {cat.catLabel}
                      </span>
                    </div>
                    <span
                      className={`text-[10px] sm:text-[11px] font-medium font-mono-numbers shrink-0 ${
                        cat.isOver
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-zinc-500 dark:text-zinc-400'
                      }`}
                    >
                      {cat.catPct.toFixed(0)}%
                    </span>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-baseline justify-between text-xs text-zinc-500 dark:text-zinc-400">
                    <span className="font-semibold font-mono-numbers text-zinc-900 dark:text-zinc-100 truncate">
                      {formatCurrency(cat.spent)}
                    </span>
                    <span className="font-mono-numbers text-[10px] sm:text-[11px] truncate">
                      / {formatCurrency(cat.limit)}
                    </span>
                  </div>

                  <div className="w-full h-1.5 rounded-full bg-zinc-200/80 dark:bg-[#242730] mt-2 overflow-hidden">
                    <div
                      data-anime-progress
                      className={`h-full rounded-full ${cat.isOver ? 'bg-rose-500' : 'bg-indigo-600 dark:bg-indigo-500'}`}
                      style={{ width: `${Math.min(100, cat.catPct)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {budgetMetrics.categoryAlerts.length > 4 && (
              <div className="flex justify-center pt-1">
                <button
                  type="button"
                  onClick={() => setShowAll(!showAll)}
                  className="flex items-center gap-1 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 transition-colors py-1 px-3 rounded-lg hover:bg-zinc-100 dark:hover:bg-[#1c1f27] cursor-pointer"
                >
                  <span>
                    {showAll ? 'Mostrar menos' : `Ver todas (${budgetMetrics.categoryAlerts.length})`}
                  </span>
                  {showAll ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="pt-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400">
          <span>Você ainda não definiu limites mensais por categoria.</span>
          <span className="font-medium text-zinc-700 dark:text-zinc-300">
            Configure em Configurações &gt; Tetos & Metas
          </span>
        </div>
      )}
    </div>
  );
};
