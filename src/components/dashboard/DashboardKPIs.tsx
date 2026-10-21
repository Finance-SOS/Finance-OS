import React from 'react';
import { formatCurrency } from '../../lib/utils';
import { 
  Receipt, 
  TrendingDownIcon, 
  TrendingUpIcon, 
  Clock, 
  CheckCircle2, 
  CalendarDays, 
  ChevronRight 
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
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
      
      {/* Card 1: Total em Faturas */}
      <div 
        onClick={onNavigateToAll}
        className="bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 border-t-[3px] border-t-rose-500 rounded-2xl shadow-xs hover:border-rose-400 dark:hover:border-rose-500 hover:-translate-y-0.5 p-5 sm:p-6 flex flex-col justify-between group transition-all cursor-pointer"
        title="Clique para ver todos os lançamentos"
      >
        <div>
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-zinc-400 group-hover:text-rose-600 dark:group-hover:text-rose-400 transition-colors">
              Total em Faturas
            </span>
            {previousMonthsAverageExpense > 0 && (
              <div 
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black border transition-all ${
                  isHigherThanAverage
                    ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30'
                    : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                }`}
                title="Comparação em relação à média dos últimos 3 meses"
              >
                {isHigherThanAverage ? <TrendingUpIcon className="w-3 h-3 stroke-[2.5]" /> : <TrendingDownIcon className="w-3 h-3 stroke-[2.5]" />}
                <span>{Math.abs(diffPercentage).toFixed(1)}%</span>
              </div>
            )}
          </div>

          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-2xl sm:text-3xl font-black text-rose-600 dark:text-rose-400 tracking-tight font-mono-numbers drop-shadow-xs">
              {formatCurrency(currentMonthExpense)}
            </h3>
            <div className="w-10 h-10 rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center border border-rose-500/20 group-hover:scale-105 transition-transform shrink-0">
              <Receipt className="w-5 h-5 stroke-[2.2]" />
            </div>
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-slate-200/60 dark:border-white/10 flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-zinc-400">
          <span>{filteredTransactionsCount} lançamentos</span>
          <span className="font-bold text-slate-700 dark:text-zinc-300 flex items-center gap-1 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
            Ver tabela <ChevronRight className="w-3 h-3" />
          </span>
        </div>
      </div>

      {/* Card 2: Faturas Pendentes */}
      <div 
        onClick={onNavigateToPending}
        className="bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 border-t-[3px] border-t-amber-500 rounded-2xl shadow-xs hover:border-amber-400 dark:hover:border-amber-500 hover:-translate-y-0.5 p-5 sm:p-6 flex flex-col justify-between group transition-all cursor-pointer"
        title="Clique para filtrar apenas faturas pendentes"
      >
        <div>
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-zinc-400 group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
              Faturas Pendentes
            </span>
            {pendingInvoicesCount > 0 ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping" />
                {pendingInvoicesCount} {pendingInvoicesCount === 1 ? 'aberta' : 'abertas'}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                <CheckCircle2 className="w-3 h-3" />
                Zerado
              </span>
            )}
          </div>

          <div className="flex items-baseline justify-between gap-2">
            <h3 className={`text-2xl sm:text-3xl font-black tracking-tight font-mono-numbers drop-shadow-xs ${
              pendingTotal > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'
            }`}>
              {formatCurrency(pendingTotal)}
            </h3>
            <div className="w-10 h-10 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center border border-amber-500/20 group-hover:scale-105 transition-transform shrink-0">
              <Clock className="w-5 h-5 stroke-[2.2]" />
            </div>
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-slate-200/60 dark:border-white/10 flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-zinc-400">
          <span>Aguardando quitação</span>
          <span className="font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
            Filtrar pendentes <ChevronRight className="w-3 h-3" />
          </span>
        </div>
      </div>

      {/* Card 3: Faturas Liquidadas */}
      <div 
        onClick={onNavigateToPaid}
        className="bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 border-t-[3px] border-t-emerald-500 rounded-2xl shadow-xs hover:border-emerald-400 dark:hover:border-emerald-500 hover:-translate-y-0.5 p-5 sm:p-6 flex flex-col justify-between group transition-all cursor-pointer"
        title="Clique para filtrar apenas faturas pagas"
      >
        <div>
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-zinc-400 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
              Faturas Liquidadas
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
              {paidPercentage.toFixed(0)}% pago
            </span>
          </div>

          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400 tracking-tight font-mono-numbers drop-shadow-xs">
              {formatCurrency(paidTotal)}
            </h3>
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center border border-emerald-500/20 group-hover:scale-105 transition-transform shrink-0">
              <CheckCircle2 className="w-5 h-5 stroke-[2.2]" />
            </div>
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-slate-200/60 dark:border-white/10 flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-zinc-400">
            <span>{paidInvoicesCount} de {filteredTransactionsCount} pagas</span>
            <span className="font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
              Ver pagas <ChevronRight className="w-3 h-3" />
            </span>
          </div>
          {/* Visual Progress Bar */}
          <div className="w-full h-1.5 rounded-full bg-slate-200/70 dark:bg-white/10 overflow-hidden">
            <div 
              className="h-full bg-linear-to-r from-emerald-500 to-teal-400 rounded-full transition-all duration-700 ease-out"
              style={{ width: `${paidPercentage}%` }}
            />
          </div>
        </div>
      </div>

      {/* Card 4: Média Histórica (3 Meses) */}
      <div className="bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 border-t-[3px] border-t-indigo-500 rounded-2xl shadow-xs hover:border-slate-300 dark:hover:border-slate-700 p-5 sm:p-6 flex flex-col justify-between group transition-all">
        <div>
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              Média Trimestral
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-500/30">
              3 meses
            </span>
          </div>

          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight font-mono-numbers drop-shadow-xs">
              {formatCurrency(previousMonthsAverageExpense)}
            </h3>
            <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center border border-indigo-500/20 group-hover:scale-105 transition-transform shrink-0">
              <CalendarDays className="w-5 h-5 stroke-[2.2]" />
            </div>
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-slate-200/60 dark:border-white/10 flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-zinc-400">
          <span>Comparativo do mês</span>
          <span className={`font-bold ${isHigherThanAverage ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
            {isHigherThanAverage ? `+${formatCurrency(diffAbsolute)}` : `-${formatCurrency(diffAbsolute)}`}
          </span>
        </div>
      </div>

    </div>
  );
};
