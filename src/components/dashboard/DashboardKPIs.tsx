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
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Card 1: Total em Faturas */}
      <div
        onClick={onNavigateToAll}
        className="card-hover-fx bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl p-5 flex flex-col justify-between group cursor-pointer shadow-2xs"
        title="Ver todos os lançamentos"
      >
        <div>
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Total em faturas
            </span>
            {previousMonthsAverageExpense > 0 && (
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium font-mono-numbers ${
                  isHigherThanAverage
                    ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
                    : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                }`}
                title="Em relação à média dos últimos 3 meses"
              >
                {isHigherThanAverage ? (
                  <TrendingUpIcon className="w-3 h-3" />
                ) : (
                  <TrendingDownIcon className="w-3 h-3" />
                )}
                <span>{Math.abs(diffPercentage).toFixed(1)}%</span>
              </span>
            )}
          </div>

          <h3 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100 tracking-tight font-mono-numbers">
            {formatCurrency(currentMonthExpense)}
          </h3>
        </div>

        <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-[#20232b] flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
          <span>{filteredTransactionsCount} lançamentos</span>
          <span className="font-medium text-zinc-700 dark:text-zinc-300 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 flex items-center gap-0.5 transition-colors">
            Abrir <ChevronRight className="w-3.5 h-3.5" />
          </span>
        </div>
      </div>

      {/* Card 2: Faturas Pendentes */}
      <div
        onClick={onNavigateToPending}
        className="card-hover-fx bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl p-5 flex flex-col justify-between group cursor-pointer shadow-2xs"
        title="Filtrar faturas pendentes"
      >
        <div>
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Pendentes
            </span>
            {pendingInvoicesCount > 0 ? (
              <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                {pendingInvoicesCount} {pendingInvoicesCount === 1 ? 'aberta' : 'abertas'}
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                Em dia
              </span>
            )}
          </div>

          <h3
            className={`text-2xl font-semibold tracking-tight font-mono-numbers ${
              pendingTotal > 0
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-emerald-600 dark:text-emerald-400'
            }`}
          >
            {formatCurrency(pendingTotal)}
          </h3>
        </div>

        <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-[#20232b] flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
          <span>Aguardando pagamento</span>
          <span className="font-medium text-zinc-700 dark:text-zinc-300 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 flex items-center gap-0.5 transition-colors">
            Filtrar <ChevronRight className="w-3.5 h-3.5" />
          </span>
        </div>
      </div>

      {/* Card 3: Faturas Liquidadas */}
      <div
        onClick={onNavigateToPaid}
        className="card-hover-fx bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl p-5 flex flex-col justify-between group cursor-pointer shadow-2xs"
        title="Filtrar faturas pagas"
      >
        <div>
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Pagas
            </span>
            <span className="text-[11px] font-medium font-mono-numbers text-emerald-700 dark:text-emerald-400">
              {paidPercentage.toFixed(0)}%
            </span>
          </div>

          <h3 className="text-2xl font-semibold text-emerald-600 dark:text-emerald-400 tracking-tight font-mono-numbers">
            {formatCurrency(paidTotal)}
          </h3>
        </div>

        <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-[#20232b] space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
            <span>{paidInvoicesCount} quitadas</span>
            <span className="font-medium text-zinc-700 dark:text-zinc-300 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 flex items-center gap-0.5 transition-colors">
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
      <div className="bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl p-5 flex flex-col justify-between shadow-2xs">
        <div>
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Média trimestral
            </span>
            <span className="text-[11px] font-medium text-zinc-400 dark:text-zinc-500">
              3 meses
            </span>
          </div>

          <h3 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100 tracking-tight font-mono-numbers">
            {formatCurrency(previousMonthsAverageExpense)}
          </h3>
        </div>

        <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-[#20232b] flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
          <span>Diferença no mês</span>
          <span
            className={`font-medium font-mono-numbers ${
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
