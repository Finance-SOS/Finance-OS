import React from 'react';
import { Transaction } from '../../types';
import { formatCurrency, formatDate } from '../../lib/utils';
import { getCategoryLabel, getCategoryColor } from '../../lib/settings';
import { CheckCircle2, Clock, ChevronRight } from 'lucide-react';

interface TopExpensesCardProps {
  topExpenses: Transaction[];
  onNavigateToCategory?: (category?: string) => void;
  onNavigateToAll?: () => void;
  onUpdateTransaction?: (tx: Transaction) => void;
}

export const TopExpensesCard: React.FC<TopExpensesCardProps> = ({
  topExpenses,
  onNavigateToCategory,
  onNavigateToAll,
  onUpdateTransaction,
}) => {
  if (topExpenses.length === 0) return null;

  return (
    <div className="bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl shadow-2xs p-4 sm:p-6 space-y-3.5 sm:space-y-4">
      <div className="flex items-center justify-between gap-2 pb-3 sm:pb-3.5 border-b border-zinc-100 dark:border-[#20232b]">
        <div>
          <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Maiores faturas do período
          </h3>
          <p className="text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Principais despesas ordenadas por valor
          </p>
        </div>

        <button
          type="button"
          onClick={onNavigateToAll}
          className="text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white inline-flex items-center gap-0.5 transition-colors cursor-pointer shrink-0"
        >
          Ver todas <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="flex sm:grid sm:grid-cols-2 lg:grid-cols-5 gap-2.5 sm:gap-3 overflow-x-auto sm:overflow-visible no-scrollbar snap-x snap-mandatory -mx-1 px-1 pb-0.5">
        {topExpenses.map((tx, idx) => {
          const catLabel = getCategoryLabel(tx.category || 'outros');
          const catColor = getCategoryColor(tx.category || 'outros');

          return (
            <div
              key={tx.id || idx}
              role="button"
              tabIndex={0}
              onClick={() => onNavigateToCategory?.(tx.category)}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onNavigateToCategory?.(tx.category); } }}
              className="w-60 sm:w-auto shrink-0 snap-start card-hover-fx bg-zinc-50/70 dark:bg-[#181b21] p-3.5 sm:p-4 rounded-xl flex flex-col justify-between border border-zinc-200/80 dark:border-[#272a34] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              title="Filtrar esta categoria"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-zinc-600 dark:text-zinc-400 truncate max-w-28">
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: catColor }} />
                    <span className="truncate">{catLabel}</span>
                  </span>
                  {onUpdateTransaction ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onUpdateTransaction({ ...tx, isPaid: !tx.isPaid });
                      }}
                      title={tx.isPaid ? 'Marcar como pendente' : 'Marcar como paga'}
                      className={`text-[11px] font-medium px-2 py-0.5 rounded-md transition-colors flex items-center gap-1 cursor-pointer select-none ${
                        tx.isPaid
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 hover:bg-amber-50 hover:text-amber-700'
                          : 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 hover:bg-emerald-50 hover:text-emerald-700'
                      }`}
                    >
                      {tx.isPaid ? (
                        <>
                          <CheckCircle2 className="w-3 h-3" /> Paga
                        </>
                      ) : (
                        <>
                          <Clock className="w-3 h-3" /> Aberta
                        </>
                      )}
                    </button>
                  ) : tx.isPaid ? (
                    <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5">
                      <CheckCircle2 className="w-3 h-3" /> Paga
                    </span>
                  ) : (
                    <span className="text-[11px] font-medium text-amber-600 dark:text-amber-400 flex items-center gap-0.5">
                      <Clock className="w-3 h-3" /> Aberta
                    </span>
                  )}
                </div>

                <h4 className="text-[13px] font-semibold text-zinc-900 dark:text-zinc-100 truncate mb-1" title={tx.description}>
                  {tx.description}
                </h4>

                {tx.totalInstallments && tx.totalInstallments > 1 && (
                  <span className="text-[11px] text-zinc-500 dark:text-zinc-400 block">
                    Parcela {tx.currentInstallment || 1}/{tx.totalInstallments}
                  </span>
                )}
              </div>

              <div className="mt-3 pt-2.5 border-t border-zinc-200/70 dark:border-[#242730] flex items-baseline justify-between">
                <span className="text-[11px] text-zinc-400 dark:text-zinc-500">
                  {formatDate(tx.date)}
                </span>
                <span className="text-sm font-semibold font-mono-numbers text-zinc-900 dark:text-zinc-100">
                  {formatCurrency(tx.amount)}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
