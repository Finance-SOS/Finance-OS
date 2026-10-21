import React, { useState } from 'react';
import { formatCurrency } from '../../lib/utils';
import { Target, ChevronDown, ChevronUp } from 'lucide-react';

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
  year: number;
  onNavigateToCategory?: (category: string) => void;
}

export const BudgetMonitoringWidget: React.FC<BudgetMonitoringWidgetProps> = ({
  budgetMetrics,
  monthName,
  year,
  onNavigateToCategory,
}) => {
  const [showAll, setShowAll] = useState(false);
  const displayedAlerts = showAll 
    ? budgetMetrics.categoryAlerts 
    : budgetMetrics.categoryAlerts.slice(0, 4);

  return (
    <div className="bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs p-6 transition-all">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200/70 dark:border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center border border-indigo-500/20 shrink-0">
            <Target className="w-4.5 h-4.5 stroke-[2.2]" />
          </div>
          <div>
            <h3 className="text-base font-black text-slate-900 dark:text-zinc-100 flex items-center gap-2">
              Orçamento & Limites de Gastos
              {budgetMetrics.hasBudgets && (
                <span className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${
                  budgetMetrics.isOver 
                    ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30'
                    : budgetMetrics.percentage >= 80 
                      ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30'
                      : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                }`}>
                  {budgetMetrics.percentage.toFixed(0)}% do teto
                </span>
              )}
            </h3>
            <p className="text-[11px] font-bold text-slate-500 dark:text-zinc-400">
              {budgetMetrics.hasBudgets 
                ? 'Acompanhamento do teto mensal estabelecido para suas categorias'
                : 'Nenhum teto de gastos configurado para as categorias'}
            </p>
          </div>
        </div>

        <span className="text-xs font-black text-slate-500 dark:text-zinc-400 self-start sm:self-auto">
          {monthName} {year}
        </span>
      </div>

      {budgetMetrics.hasBudgets ? (
        <div className="pt-5 space-y-4">
          {/* Macro Budget Progress Bar */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-black">
              <span className="text-slate-600 dark:text-zinc-300">
                Consumido: <strong className="font-mono-numbers text-slate-900 dark:text-white">{formatCurrency(budgetMetrics.totalBudgetSpent)}</strong> de <strong className="font-mono-numbers text-indigo-600 dark:text-indigo-400">{formatCurrency(budgetMetrics.totalBudget)}</strong>
              </span>
              <span className={`font-mono-numbers font-black ${
                budgetMetrics.isOver ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'
              }`}>
                {budgetMetrics.isOver 
                  ? `Estourado por ${formatCurrency(budgetMetrics.totalBudgetSpent - budgetMetrics.totalBudget)}` 
                  : `Disponível: ${formatCurrency(budgetMetrics.remaining)}`}
              </span>
            </div>

            <div className="w-full h-3 rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden p-0.5 border border-slate-200/60 dark:border-white/10">
              <div 
                className={`h-full rounded-full transition-all duration-700 ease-out ${
                  budgetMetrics.isOver 
                    ? 'bg-rose-500 animate-pulse' 
                    : budgetMetrics.percentage >= 80 
                      ? 'bg-amber-500' 
                      : 'bg-emerald-500'
                }`}
                style={{ width: `${Math.min(100, Math.max(0, budgetMetrics.percentage))}%` }}
              />
            </div>
          </div>

          {/* Category Level Budget Chips */}
          <div className="space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
              {displayedAlerts.map((cat) => (
                <div 
                  key={cat.catKey}
                  onClick={() => onNavigateToCategory?.(cat.catKey)}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-[#0d1424] border border-slate-200 dark:border-slate-800 hover:border-indigo-400/50 transition-all cursor-pointer shadow-xs"
                  title="Clique para filtrar transações desta categoria"
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-1.5 truncate">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: cat.catColor }} />
                      <span className="text-xs font-bold text-slate-800 dark:text-zinc-200 truncate">{cat.catLabel}</span>
                    </div>
                    <span className={`text-[10px] font-black px-1.5 py-0.2 rounded-md ${
                      cat.isOver 
                        ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300 font-mono-numbers' 
                        : 'bg-slate-200/80 dark:bg-white/10 text-slate-700 dark:text-zinc-300 font-mono-numbers'
                    }`}>
                      {cat.catPct.toFixed(0)}%
                    </span>
                  </div>

                  <div className="flex items-baseline justify-between text-[11px] font-semibold text-slate-500 dark:text-zinc-400">
                    <span className="font-mono-numbers text-slate-900 dark:text-zinc-200">{formatCurrency(cat.spent)}</span>
                    <span className="font-mono-numbers text-[10px]">teto {formatCurrency(cat.limit)}</span>
                  </div>

                  <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-white/10 mt-2 overflow-hidden">
                    <div 
                      className={`h-full rounded-full ${cat.isOver ? 'bg-rose-500' : 'bg-indigo-500'}`}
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
                  className="flex items-center gap-1 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors py-1 px-3 rounded-lg hover:bg-indigo-50 dark:hover:bg-white/5 cursor-pointer"
                >
                  <span>{showAll ? 'Mostrar menos' : `Ver todas as ${budgetMetrics.categoryAlerts.length} categorias`}</span>
                  {showAll ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="pt-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs font-bold text-slate-500 dark:text-zinc-400">
          <span>Você ainda não definiu metas de gastos mensais por categoria.</span>
          <span className="text-indigo-600 dark:text-indigo-400 font-black">
            Configure em: Configurações &gt; Categorias & Orçamentos
          </span>
        </div>
      )}
    </div>
  );
};
