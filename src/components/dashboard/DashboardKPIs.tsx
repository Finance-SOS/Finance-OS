import React from 'react';
import { formatCurrency } from '../../lib/utils';
import {
  TrendingDownIcon,
  TrendingUpIcon,
  ArrowUpRight,
} from 'lucide-react';

interface DashboardKPIsProps {
  currentMonthExpense: number;
  previousMonthsAverageExpense: number;
  diffPercentage: number;
  isHigherThanAverage: boolean;
  diffAbsolute: number;
  filteredTransactionsCount: number;
  pendingInvoicesCount: number;
  pendingTotal: number;
  paidInvoicesCount: number;
  paidTotal: number;
  paidPercentage: number;
  onNavigateToAll?: () => void;
  onNavigateToPending?: () => void;
  onNavigateToPaid?: () => void;
}

export const DashboardKPIs: React.FC<DashboardKPIsProps> = ({
  currentMonthExpense,
  previousMonthsAverageExpense,
  diffPercentage,
  isHigherThanAverage,
  diffAbsolute,
  filteredTransactionsCount,
  pendingInvoicesCount,
  pendingTotal,
  paidInvoicesCount,
  paidTotal,
  paidPercentage,
  onNavigateToAll,
  onNavigateToPending,
  onNavigateToPaid,
}) => {
  return (
    <section
      aria-label="Indicadores do período"
      className="bg-white dark:bg-[#181715] border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-zinc-200/80 dark:divide-zinc-800/80"
    >
      {/* 1: Total em Faturas */}
      <div
        role="button"
        tabIndex={0}
        onClick={onNavigateToAll}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onNavigateToAll?.();
          }
        }}
        className="p-4 sm:p-5 flex flex-col justify-between group cursor-pointer hover:bg-zinc-50/70 dark:hover:bg-zinc-800/30 transition-colors min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-100"
      >
        <div>
          <div className="flex items-center justify-between gap-1.5 mb-2">
            <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-400 dark:text-zinc-500 truncate">
              Total faturas
            </span>
            {previousMonthsAverageExpense > 0 && (
              <span
                className={`inline-flex items-center gap-0.5 text-[11px] font-mono-numbers font-medium shrink-0 ${
                  isHigherThanAverage
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-emerald-700 dark:text-emerald-400'
                }`}
                title="Em relação à média dos últimos 3 meses"
              >
                {isHigherThanAverage ? (
                  <TrendingUpIcon className="w-3 h-3" />
                ) : (
                  <TrendingDownIcon className="w-3 h-3" />
                )}
                <span>{Math.abs(diffPercentage).toFixed(0)}%</span>
              </span>
            )}
          </div>
          <p className="text-lg sm:text-2xl font-semibold text-zinc-950 dark:text-zinc-50 font-mono-numbers truncate">
            {formatCurrency(currentMonthExpense)}
          </p>
        </div>

        <div className="mt-3 flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
          <span className="truncate">{filteredTransactionsCount} lançamentos</span>
          <ArrowUpRight className="w-3.5 h-3.5 text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-zinc-100 transition-colors shrink-0" />
        </div>
      </div>

      {/* 2: Pendentes */}
      <div
        role="button"
        tabIndex={0}
        onClick={onNavigateToPending}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onNavigateToPending?.();
          }
        }}
        className="p-4 sm:p-5 flex flex-col justify-between group cursor-pointer hover:bg-zinc-50/70 dark:hover:bg-zinc-800/30 transition-colors min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-100"
      >
        <div>
          <div className="flex items-center justify-between gap-1.5 mb-2">
            <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-400 dark:text-zinc-500 truncate">
              Em aberto
            </span>
            <span
              className={`text-[11px] font-mono-numbers font-medium shrink-0 ${
                pendingInvoicesCount > 0
                  ? 'text-amber-700 dark:text-amber-400'
                  : 'text-emerald-700 dark:text-emerald-400'
              }`}
            >
              {pendingInvoicesCount > 0 ? `${pendingInvoicesCount} pend.` : 'Em dia'}
            </span>
          </div>
          <p
            className={`text-lg sm:text-2xl font-semibold font-mono-numbers truncate ${
              pendingTotal > 0
                ? 'text-amber-700 dark:text-amber-400'
                : 'text-emerald-700 dark:text-emerald-400'
            }`}
          >
            {formatCurrency(pendingTotal)}
          </p>
        </div>

        <div className="mt-3 flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
          <span className="truncate">Filtrar pendentes</span>
          <ArrowUpRight className="w-3.5 h-3.5 text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-zinc-100 transition-colors shrink-0" />
        </div>
      </div>

      {/* 3: Liquidadas */}
      <div
        role="button"
        tabIndex={0}
        onClick={onNavigateToPaid}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onNavigateToPaid?.();
          }
        }}
        className="p-4 sm:p-5 flex flex-col justify-between group cursor-pointer hover:bg-zinc-50/70 dark:hover:bg-zinc-800/30 transition-colors min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-100"
      >
        <div>
          <div className="flex items-center justify-between gap-1.5 mb-2">
            <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-400 dark:text-zinc-500 truncate">
              Liquidadas
            </span>
            <span className="text-[11px] font-mono-numbers font-medium text-emerald-700 dark:text-emerald-400 shrink-0">
              {paidPercentage.toFixed(0)}%
            </span>
          </div>
          <p className="text-lg sm:text-2xl font-semibold text-emerald-700 dark:text-emerald-400 font-mono-numbers truncate">
            {formatCurrency(paidTotal)}
          </p>
        </div>

        <div className="mt-3 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
            <span className="truncate">{paidInvoicesCount} quitadas</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-zinc-100 transition-colors shrink-0" />
          </div>
          <div className="w-full h-1 bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
            <div
              className="h-full bg-emerald-600 dark:bg-emerald-400 transition-all duration-500"
              style={{ width: `${paidPercentage}%` }}
            />
          </div>
        </div>
      </div>

      {/* 4: Média Trimestral */}
      <div className="p-4 sm:p-5 flex flex-col justify-between min-w-0">
        <div>
          <div className="flex items-center justify-between gap-1.5 mb-2">
            <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-400 dark:text-zinc-500 truncate">
              Média 3 meses
            </span>
          </div>
          <p className="text-lg sm:text-2xl font-semibold text-zinc-900 dark:text-zinc-100 font-mono-numbers truncate">
            {formatCurrency(previousMonthsAverageExpense)}
          </p>
        </div>

        <div className="mt-3 flex items-center justify-between gap-1 text-[11px] text-zinc-500 dark:text-zinc-400">
          <span className="truncate">Desvio</span>
          <span
            className={`font-medium font-mono-numbers truncate ${
              isHigherThanAverage
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-emerald-700 dark:text-emerald-400'
            }`}
          >
            {isHigherThanAverage ? `+${formatCurrency(diffAbsolute)}` : `-${formatCurrency(diffAbsolute)}`}
          </span>
        </div>
      </div>
    </section>
  );
};
