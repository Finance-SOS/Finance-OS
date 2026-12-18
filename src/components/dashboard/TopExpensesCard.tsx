import React, { useMemo } from 'react';
import { Transaction } from '../../types';
import { formatCurrency, formatDate } from '../../lib/utils';
import { getCategoryLabel, getCategoryColor } from '../../lib/settings';
import { ChevronRight, Layers, Repeat, CreditCard, Zap } from 'lucide-react';
import {
  InvoiceEndMonthTooltip,
  useListInvoiceEndMonthHover,
} from '../ui/InvoiceEndMonthTooltip';

interface TopExpensesCardProps {
  topExpenses: Transaction[];
  allExpenses: Transaction[];
  onNavigateToCategory?: (category?: string) => void;
  onNavigateToAll?: () => void;
  onUpdateTransaction?: (tx: Transaction) => void;
}

export const TopExpensesCard: React.FC<TopExpensesCardProps> = ({
  topExpenses,
  allExpenses,
  onNavigateToCategory,
  onNavigateToAll,
  onUpdateTransaction,
}) => {
  const { hoveredInfo, hoveredRemainingInfo, hoveredAnchor, handleEnter, handleLeave } =
    useListInvoiceEndMonthHover();
  const composition = useMemo(() => {
    let fixedCount = 0;
    let installmentCount = 0;
    let singleCount = 0;

    allExpenses.forEach((tx) => {
      if (tx.isFixed) fixedCount += 1;
      else if (tx.totalInstallments && tx.totalInstallments > 1) installmentCount += 1;
      else singleCount += 1;
    });

    return { fixedCount, installmentCount, singleCount };
  }, [allExpenses]);

  return (
    <div className="velora-card p-5 sm:p-6 flex flex-col justify-between h-full">
      {/* Header */}
      <div className="flex items-start justify-between gap-2 mb-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-9 h-9 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shrink-0">
            <Layers className="w-4.5 h-4.5" />
          </span>
          <div className="min-w-0">
            <h3 className="text-[14px] font-semibold text-zinc-900 dark:text-zinc-50 leading-tight truncate">
              Maiores Faturas
            </h3>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
              Composição e principais saídas
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onNavigateToAll}
          className="text-xs font-medium text-indigo-600 dark:text-indigo-300 hover:underline inline-flex items-center gap-0.5 transition-colors cursor-pointer shrink-0"
        >
          Ver todas <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 3 Soft Pastel Composition Tiles (Velora "Staff on Duty" Style) */}
      <div className="grid grid-cols-3 gap-2 mb-4">
        <div className="rounded-2xl bg-[#f1edfe] dark:bg-violet-500/12 p-3">
          <div className="flex items-center justify-between gap-1 text-violet-700 dark:text-violet-300">
            <span className="text-[10.5px] font-medium truncate">Fixas</span>
            <Repeat className="w-3.5 h-3.5 shrink-0 opacity-80" />
          </div>
          <p className="text-lg font-semibold font-mono-numbers text-zinc-900 dark:text-white mt-1.5 leading-none">
            {composition.fixedCount}
          </p>
        </div>

        <div className="rounded-2xl bg-indigo-50/90 dark:bg-indigo-500/12 p-3">
          <div className="flex items-center justify-between gap-1 text-indigo-700 dark:text-indigo-300">
            <span className="text-[10.5px] font-medium truncate">Parceladas</span>
            <CreditCard className="w-3.5 h-3.5 shrink-0 opacity-80" />
          </div>
          <p className="text-lg font-semibold font-mono-numbers text-zinc-900 dark:text-white mt-1.5 leading-none">
            {composition.installmentCount}
          </p>
        </div>

        <div className="rounded-2xl bg-[#fef3e4] dark:bg-amber-500/12 p-3">
          <div className="flex items-center justify-between gap-1 text-amber-700 dark:text-amber-300">
            <span className="text-[10.5px] font-medium truncate">Avulsas</span>
            <Zap className="w-3.5 h-3.5 shrink-0 opacity-80" />
          </div>
          <p className="text-lg font-semibold font-mono-numbers text-zinc-900 dark:text-white mt-1.5 leading-none">
            {composition.singleCount}
          </p>
        </div>
      </div>

      {/* Compact Top Expenses List */}
      {topExpenses.length > 0 ? (
        <div className="space-y-2 flex-1">
          {topExpenses.slice(0, 4).map((tx, idx) => {
            const catLabel = getCategoryLabel(tx.category || 'outros');
            const catColor = getCategoryColor(tx.category || 'outros');

            return (
              <div
                key={`${tx.id || idx}-${tx.date}`}
                role="button"
                tabIndex={0}
                onClick={() => onNavigateToCategory?.(tx.category)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onNavigateToCategory?.(tx.category);
                  }
                }}
                onMouseEnter={(e) => handleEnter(tx, e)}
                onMouseLeave={handleLeave}
                className="flex items-center justify-between gap-2.5 p-2.5 rounded-2xl bg-(--surface-subtle) hover:bg-indigo-50/60 dark:hover:bg-white/[0.07] transition-colors cursor-pointer"
                title="Filtrar esta categoria"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-8 h-8 rounded-full flex items-center justify-center text-white text-[11px] font-bold shrink-0 shadow-2xs"
                    style={{ backgroundColor: catColor }}
                  >
                    {(tx.description?.[0] || catLabel[0] || 'F').toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                      {tx.description}
                    </p>
                    <p className="text-[10.5px] text-zinc-500 dark:text-zinc-400 truncate">
                      {catLabel} • {formatDate(tx.date)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-semibold font-mono-numbers text-zinc-900 dark:text-zinc-100">
                    {formatCurrency(tx.amount)}
                  </span>
                  {onUpdateTransaction && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onUpdateTransaction({ ...tx, isPaid: !tx.isPaid });
                      }}
                      title={tx.isPaid ? 'Marcar como pendente' : 'Marcar como paga'}
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                        tx.isPaid
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                          : 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${tx.isPaid ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                      {tx.isPaid ? 'Paga' : 'Aberta'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center py-6 text-xs text-zinc-400 dark:text-zinc-500">
          Nenhuma fatura registrada no período.
        </div>
      )}
      <InvoiceEndMonthTooltip
        info={hoveredInfo}
        remainingInfo={hoveredRemainingInfo}
        anchor={hoveredAnchor}
      />
    </div>
  );
};
