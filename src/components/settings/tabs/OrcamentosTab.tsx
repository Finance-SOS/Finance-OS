import React from 'react';
import { CustomCategory, getCategoryBudget } from '../../../lib/settings';
import { categoryLabels, categoryColors } from '../../../lib/constants';
import { formatCurrency, getCurrencySymbol } from '../../../lib/utils';
import { Target, AlertTriangle } from 'lucide-react';

interface OrcamentosTabProps {
  budgets: Record<string, number>;
  onUpdateBudget: (catKey: string, value: string) => void;
  currentMonthSpent: Record<string, number>;
  budgetSummary: {
    totalCeiling: number;
    totalSpent: number;
    remaining: number;
    percentage: number;
  };
  allCategoryKeys: string[];
  categories: CustomCategory[];
}

export const OrcamentosTab: React.FC<OrcamentosTabProps> = ({
  budgets,
  onUpdateBudget,
  currentMonthSpent,
  budgetSummary,
  allCategoryKeys,
  categories,
}) => {
  const activeCount = allCategoryKeys.filter(key => {
    const cat = categories.find(c => c.id === key);
    return getCategoryBudget(budgets, key, cat?.label) > 0;
  }).length;

  return (
    <div className="bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl p-6 shadow-sm space-y-5 animate-in fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-zinc-200/50 dark:border-white/10">
        <div>
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <Target className="w-5 h-5 text-indigo-500" />
            <span>Tetos de Gastos Mensais</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-mono font-bold">
              {activeCount} {activeCount === 1 ? 'teto ativo' : 'tetos ativos'}
            </span>
          </h2>
          <p className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400">
            Defina o valor máximo que você autoriza gastar em cada categoria no mês
          </p>
        </div>
      </div>

      {/* Resumo do Orçamento Geral */}
      {budgetSummary.totalCeiling > 0 && (
        <div className="p-4 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <span className="text-[10px] font-bold uppercase text-zinc-400 dark:text-zinc-400">Total Orçado</span>
            <div className="text-sm font-bold text-zinc-900 dark:text-white font-mono-numbers">
              {formatCurrency(budgetSummary.totalCeiling)}
            </div>
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase text-zinc-400 dark:text-zinc-400">Total Gasto no Mês</span>
            <div className={`text-sm font-semibold font-mono-numbers ${
              budgetSummary.totalSpent > budgetSummary.totalCeiling ? 'text-rose-600 dark:text-rose-400' : 'text-zinc-900 dark:text-white'
            }`}>
              {formatCurrency(budgetSummary.totalSpent)}
            </div>
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase text-zinc-400 dark:text-zinc-400">Disponível no Teto</span>
            <div className="text-sm font-bold text-emerald-600 dark:text-emerald-400 font-mono-numbers">
              {formatCurrency(budgetSummary.remaining)} ({Math.max(0, 100 - budgetSummary.percentage)}%)
            </div>
          </div>
        </div>
      )}

      {/* Grid de Tetos por Categoria */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-125 overflow-y-auto pr-1">
        {allCategoryKeys.map(catKey => {
          const catObj = categories.find(c => c.id === catKey);
          const label = catObj?.label || categoryLabels[catKey] || catKey;
          const color = catObj?.color || categoryColors[catKey] || '#6366f1';
          const budgetVal = getCategoryBudget(budgets, catKey, catObj?.label);
          const spent = currentMonthSpent[catKey] || (catObj?.label ? currentMonthSpent[catObj.label] : 0) || 0;
          const percent = budgetVal > 0 ? Math.min(Math.round((spent / budgetVal) * 100), 100) : 0;
          const isOverBudget = budgetVal > 0 && spent > budgetVal;

          return (
            <div key={catKey} className="bg-zinc-50 dark:bg-[#181b21] p-4 rounded-2xl border border-zinc-200 dark:border-[#242730] space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-3.5 h-3.5 rounded-full shrink-0 shadow-xs" style={{ backgroundColor: color }} />
                  <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">{label}</span>
                </div>
                {isOverBudget && (
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" /> Limite Estourado
                  </span>
                )}
              </div>

              {/* Ceiling Input */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-zinc-400">Teto:</span>
                <input
                  type="number"
                  step="any"
                  aria-label={`Teto mensal para ${label}`}
                  placeholder={`Sem limite (${getCurrencySymbol()} 0,00)`}
                  value={budgetVal > 0 ? budgetVal : ''}
                  onChange={e => onUpdateBudget(catKey, e.target.value)}
                  className="flex-1 bg-white dark:bg-[#181b21] border border-zinc-300 dark:border-[#2f333e] rounded-xl px-3 py-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-100 outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 shadow-xs"
                />
              </div>

              {/* Progress Bar if budget set */}
              {budgetVal > 0 && (
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] font-bold text-zinc-500 dark:text-zinc-400">
                    <span>Gasto no mês: {formatCurrency(spent)}</span>
                    <span>{percent}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-zinc-200/60 dark:bg-zinc-800 overflow-hidden">
                    <div 
                      className={`h-full rounded-full transition-all duration-500 ${isOverBudget ? 'bg-rose-500' : 'bg-emerald-500'}`}
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
