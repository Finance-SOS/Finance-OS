import React from 'react';
import { formatCurrency } from '../../lib/utils';
import {
  TrendingDownIcon,
  TrendingUpIcon,
  ChevronRight,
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
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
      {/* Card 1: Total em Faturas */}
      <div
        role="button"
        tabIndex={0}
        onClick={onNavigateToAll}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onNavigateToAll?.(); } }}
        className="card-hover-fx bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl p-3.5 sm:p-5 flex flex-col justify-between group cursor-pointer shadow-[0_1px_3px_rgba(15,23,42,0.05),0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        title="Ver todos os lançamentos"
      >
        <div>
          <div className="flex items-center justify-between gap-1.5 mb-1.5 sm:mb-2.5">
            <span className="text-[11px] sm:text-xs font-medium text-zinc-500 dark:text-zinc-400 truncate">
              Total em faturas
            </span>
            {previousMonthsAverageExpense > 0 && (
              <span
                className={`inline-flex items-center gap-0.5 px-1.5 sm:px-2 py-0.5 rounded-md text-[10px] sm:text-[11px] font-medium font-mono-numbers shrink-0 ${
                  isHigherThanAverage
                    ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
                    : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                }`}
                title="Em relação à média dos últimos 3 meses"
              >
                {isHigherThanAverage ? (
                  <TrendingUpIcon className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                ) : (
                  <TrendingDownIcon className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                )}
                <span>{Math.abs(diffPercentage).toFixed(0)}%</span>
              </span>
            )}
          </div>

          <h3 className="text-base sm:text-2xl font-semibold text-zinc-900 dark:text-zinc-100 tracking-tight font-mono-numbers truncate">
            {formatCurrency(currentMonthExpense)}
          </h3>
        </div>

        <div className="mt-2.5 sm:mt-4 pt-2 sm:pt-3 border-t border-zinc-100 dark:border-[#20232b] flex items-center justify-between text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400">
          <span className="truncate">{filteredTransactionsCount} itens</span>
          <span className="font-medium text-zinc-700 dark:text-zinc-300 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 flex items-center gap-0.5 transition-colors shrink-0">
            Abrir <ChevronRight className="w-3.5 h-3.5" />
          </span>
        </div>
      </div>

      {/* Card 2: Faturas Pendentes */}
      <div
        role="button"
        tabIndex={0}
        onClick={onNavigateToPending}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onNavigateToPending?.(); } }}
        className="card-hover-fx bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl p-3.5 sm:p-5 flex flex-col justify-between group cursor-pointer shadow-[0_1px_3px_rgba(15,23,42,0.05),0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        title="Filtrar faturas pendentes"
      >
        <div>
          <div className="flex items-center justify-between gap-1.5 mb-1.5 sm:mb-2.5">
            <span className="text-[11px] sm:text-xs font-medium text-zinc-500 dark:text-zinc-400 truncate">
              Pendentes
            </span>
            {pendingInvoicesCount > 0 ? (
              <span className="px-1.5 sm:px-2 py-0.5 rounded-md text-[10px] sm:text-[11px] font-medium bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 shrink-0">
                {pendingInvoicesCount}
              </span>
            ) : (
              <span className="px-1.5 sm:px-2 py-0.5 rounded-md text-[10px] sm:text-[11px] font-medium bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 shrink-0">
                Em dia
              </span>
            )}
          </div>

          <h3
            className={`text-base sm:text-2xl font-semibold tracking-tight font-mono-numbers truncate ${
              pendingTotal > 0
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-emerald-600 dark:text-emerald-400'
            }`}
          >
            {formatCurrency(pendingTotal)}
          </h3>
        </div>

        <div className="mt-2.5 sm:mt-4 pt-2 sm:pt-3 border-t border-zinc-100 dark:border-[#20232b] flex items-center justify-between text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400">
          <span className="truncate">Em aberto</span>
          <span className="font-medium text-zinc-700 dark:text-zinc-300 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 flex items-center gap-0.5 transition-colors shrink-0">
            Filtrar <ChevronRight className="w-3.5 h-3.5" />
          </span>
        </div>
      </div>

      {/* Card 3: Faturas Liquidadas */}
      <div
        role="button"
        tabIndex={0}
        onClick={onNavigateToPaid}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onNavigateToPaid?.(); } }}
        className="card-hover-fx bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl p-3.5 sm:p-5 flex flex-col justify-between group cursor-pointer shadow-[0_1px_3px_rgba(15,23,42,0.05),0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        title="Filtrar faturas pagas"
      >
        <div>
          <div className="flex items-center justify-between gap-1.5 mb-1.5 sm:mb-2.5">
            <span className="text-[11px] sm:text-xs font-medium text-zinc-500 dark:text-zinc-400 truncate">
              Pagas
            </span>
            <span className="text-[10px] sm:text-[11px] font-medium font-mono-numbers text-emerald-700 dark:text-emerald-400 shrink-0">
              {paidPercentage.toFixed(0)}%
            </span>
          </div>

          <h3 className="text-base sm:text-2xl font-semibold text-emerald-600 dark:text-emerald-400 tracking-tight font-mono-numbers truncate">
            {formatCurrency(paidTotal)}
          </h3>
        </div>

        <div className="mt-2.5 sm:mt-4 pt-2 sm:pt-3 border-t border-zinc-100 dark:border-[#20232b] space-y-1.5 sm:space-y-2">
          <div className="flex items-center justify-between text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400">
            <span className="truncate">{paidInvoicesCount} quitadas</span>
            <span className="font-medium text-zinc-700 dark:text-zinc-300 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 flex items-center gap-0.5 transition-colors shrink-0">
              Ver <ChevronRight className="w-3.5 h-3.5" />
            </span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-zinc-100 dark:bg-[#22252e] overflow-hidden">
            <div
              className="h-full bg-emerald-500 rounded-full transition-all duration-500"
              style={{ width: `${paidPercentage}%` }}
            />
          </div>
        </div>
      </div>

      {/* Card 4: Média Trimestral */}
      <div className="bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl p-3.5 sm:p-5 flex flex-col justify-between shadow-[0_1px_3px_rgba(15,23,42,0.05),0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none min-w-0">
        <div>
          <div className="flex items-center justify-between gap-1.5 mb-1.5 sm:mb-2.5">
            <span className="text-[11px] sm:text-xs font-medium text-zinc-500 dark:text-zinc-400 truncate">
              Média (3m)
            </span>
            <span className="hidden sm:inline text-[11px] font-medium text-zinc-400 dark:text-zinc-500 shrink-0">
              3 meses
            </span>
          </div>

          <h3 className="text-base sm:text-2xl font-semibold text-zinc-900 dark:text-zinc-100 tracking-tight font-mono-numbers truncate">
            {formatCurrency(previousMonthsAverageExpense)}
          </h3>
        </div>

        <div className="mt-2.5 sm:mt-4 pt-2 sm:pt-3 border-t border-zinc-100 dark:border-[#20232b] flex items-center justify-between gap-1 text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400">
          <span className="truncate">Dif.</span>
          <span
            className={`font-medium font-mono-numbers truncate ${
              isHigherThanAverage
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-emerald-600 dark:text-emerald-400'
            }`}
          >
            {isHigherThanAverage ? `+${formatCurrency(diffAbsolute)}` : `-${formatCurrency(diffAbsolute)}`}
          </span>
        </div>
      </div>
    </div>
  );
};
