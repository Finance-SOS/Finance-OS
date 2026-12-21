import React from 'react';
import { CustomCategory, getCategoryBudget } from '../../../lib/settings';
import { categoryLabels, categoryColors } from '../../../lib/constants';
import { formatCurrency, getCurrencySymbol } from '../../../lib/utils';
import { Target } from 'lucide-react';
import { StatusPill } from '../../ui/StatusPill';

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
  const activeCount = allCategoryKeys.filter((key) => {
    const cat = categories.find((c) => c.id === key);
    return getCategoryBudget(budgets, key, cat?.label) > 0;
  }).length;

  return (
    <div className="velora-card p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-(--border-hairline)">
        <div className="flex items-center gap-3">
          <span className="w-9 h-9 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300 border border-indigo-500/20 flex items-center justify-center shrink-0">
            <Target className="w-4.5 h-4.5" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
              Tetos de Gastos Mensais
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Defina o valor máximo que você autoriza gastar em cada categoria no mês.
            </p>
          </div>
        </div>

        <StatusPill tone={activeCount > 0 ? 'success' : 'neutral'} size="xs" className="self-start sm:self-auto">
          {activeCount} {activeCount === 1 ? 'teto ativo' : 'tetos ativos'}
        </StatusPill>
      </div>

      {/* Resumo do Orçamento Geral */}
      {budgetSummary.totalCeiling > 0 && (
        <div className="p-4 rounded-2xl bg-(--surface-subtle) border border-(--border-hairline) grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <span className="text-[10.5px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Total Orçado
            </span>
            <div className="text-base font-semibold text-zinc-900 dark:text-white font-mono-numbers mt-0.5">
              {formatCurrency(budgetSummary.totalCeiling)}
            </div>
          </div>
          <div>
            <span className="text-[10.5px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Gasto no Mês
            </span>
            <div
              className={`text-base font-semibold font-mono-numbers mt-0.5 ${
                budgetSummary.totalSpent > budgetSummary.totalCeiling
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-zinc-900 dark:text-white'
              }`}
            >
              {formatCurrency(budgetSummary.totalSpent)}
            </div>
          </div>
          <div>
            <span className="text-[10.5px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Disponível no Teto
            </span>
            <div className="text-base font-semibold text-emerald-600 dark:text-emerald-400 font-mono-numbers mt-0.5">
              {formatCurrency(budgetSummary.remaining)} ({Math.max(0, 100 - budgetSummary.percentage)}%)
            </div>
          </div>
        </div>
      )}

      {/* Grid de Tetos por Categoria */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 max-h-132 overflow-y-auto pr-1">
        {allCategoryKeys.map((catKey) => {
          const catObj = categories.find((c) => c.id === catKey);
          const label = catObj?.label || categoryLabels[catKey] || catKey;
          const color = catObj?.color || categoryColors[catKey] || '#6366f1';
          const budgetVal = getCategoryBudget(budgets, catKey, catObj?.label);
          const spent =
            currentMonthSpent[catKey] || (catObj?.label ? currentMonthSpent[catObj.label] : 0) || 0;
          const percent = budgetVal > 0 ? Math.min(Math.round((spent / budgetVal) * 100), 100) : 0;
          const isOverBudget = budgetVal > 0 && spent > budgetVal;

          return (
            <div
              key={catKey}
              className="bg-(--surface-subtle) p-4 rounded-2xl border border-(--border-hairline) space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: color }}
                  />
                  <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                    {label}
                  </span>
                </div>
                {isOverBudget && (
                  <StatusPill tone="danger" size="xs">
                    Limite estourado
                  </StatusPill>
                )}
              </div>

              {/* Ceiling Input */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Teto:</span>
                <input
                  type="number"
                  step="any"
                  aria-label={`Teto mensal para ${label}`}
                  placeholder={`Sem limite (${getCurrencySymbol()} 0,00)`}
                  value={budgetVal > 0 ? budgetVal : ''}
                  onChange={(e) => onUpdateBudget(catKey, e.target.value)}
                  className="flex-1 bg-(--surface-card) border border-(--border-hairline) rounded-xl px-3 py-1.5 text-xs font-medium font-mono-numbers text-zinc-800 dark:text-zinc-100 outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 placeholder:font-sans"
                />
              </div>

              {/* Progress Bar if budget set */}
              {budgetVal > 0 && (
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[11px] font-medium text-zinc-500 dark:text-zinc-400 font-mono-numbers">
                    <span>Gasto: {formatCurrency(spent)}</span>
                    <span>{percent}%</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-zinc-200/70 dark:bg-white/10 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isOverBudget ? 'bg-rose-500' : 'bg-emerald-500'
                      }`}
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
