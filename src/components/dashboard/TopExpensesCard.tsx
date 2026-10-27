import React from 'react';
import { Transaction } from '../../types';
import { formatCurrency, formatDate } from '../../lib/utils';
import { getCategoryLabel, getCategoryColor } from '../../lib/settings';
import { CreditCard, CheckCircle2, Clock, ChevronRight } from 'lucide-react';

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
    <div className="bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs p-6 space-y-4">
      <div className="flex items-center justify-between pb-4 border-b border-slate-200/60 dark:border-white/10">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-600 dark:text-indigo-400">
            <CreditCard className="w-5 h-5 stroke-[2.5]" />
          </div>
          <div>
            <h3 className="text-base font-black text-slate-900 dark:text-zinc-100">
              Maiores Faturas do Período
            </h3>
            <p className="text-[11px] font-bold text-slate-500 dark:text-zinc-400">
              Principais compromissos financeiros ordenados por valor
            </p>
          </div>
        </div>

        <button 
          type="button"
          onClick={onNavigateToAll}
          className="text-xs font-black px-3 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/20 text-slate-700 dark:text-zinc-300 transition-colors inline-flex items-center gap-1 cursor-pointer"
        >
          Top 5 Lançamentos <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {topExpenses.map((tx, idx) => {
          const catLabel = getCategoryLabel(tx.category || 'outros');
          const catColor = getCategoryColor(tx.category || 'outros');

          return (
            <div 
              key={tx.id || idx}
              onClick={() => onNavigateToCategory?.(tx.category)}
              className="bg-slate-50 dark:bg-[#0d1424] p-4 rounded-2xl flex flex-col justify-between border border-slate-200 dark:border-slate-800 hover:border-indigo-400/50 transition-all hover:-translate-y-0.5 cursor-pointer"
              title="Clique para filtrar esta categoria"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span 
                    className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md truncate max-w-28 text-white"
                    style={{ backgroundColor: catColor }}
                  >
                    {catLabel}
                  </span>
                  {onUpdateTransaction ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onUpdateTransaction({ ...tx, isPaid: !tx.isPaid });
                      }}
                      title={tx.isPaid ? "Clique para desmarcar como paga (tornar pendente)" : "Clique para marcar como paga"}
                      className={`text-[10px] font-black px-2 py-0.5 rounded-md border transition-all flex items-center gap-1 cursor-pointer select-none shadow-xs ${
                        tx.isPaid 
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 hover:bg-amber-500/20 hover:text-amber-800 dark:hover:text-amber-200 hover:border-amber-500/40' 
                          : 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30 hover:bg-emerald-500/20 hover:text-emerald-800 dark:hover:text-emerald-200 hover:border-emerald-500/40'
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
                    <span className="text-[10px] font-black text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5">
                      <CheckCircle2 className="w-3 h-3" /> Paga
                    </span>
                  ) : (
                    <span className="text-[10px] font-black text-amber-600 dark:text-amber-400 flex items-center gap-0.5">
                      <Clock className="w-3 h-3" /> Aberta
                    </span>
                  )}
                </div>

                <h4 className="text-xs font-black text-slate-900 dark:text-zinc-100 truncate mb-1" title={tx.description}>
                  {tx.description}
                </h4>

                {tx.totalInstallments && tx.totalInstallments > 1 && (
                  <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 block mb-2">
                    Parcela {tx.currentInstallment || 1} de {tx.totalInstallments}
                  </span>
                )}
              </div>

              <div className="mt-3 pt-2 border-t border-slate-200/50 dark:border-white/10 flex items-baseline justify-between">
                <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-500">
                  {formatDate(tx.date)}
                </span>
                <span className="text-sm font-black font-mono-numbers text-slate-900 dark:text-white">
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
