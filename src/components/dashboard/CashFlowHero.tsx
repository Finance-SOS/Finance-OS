import React from 'react';
import { formatCurrency } from '../../lib/utils';
import { Plus, ShoppingBag } from 'lucide-react';

interface CashFlowHeroProps {
  hasIncome: boolean;
  income: number;
  expense: number;
  netBalance: number;
  savingsRate: number;
  monthName: string;
  year?: number;
  onOpenNewIncome?: () => void;
  onNavigateToPlanning?: () => void;
}

export const CashFlowHero: React.FC<CashFlowHeroProps> = ({
  hasIncome,
  income,
  expense,
  netBalance,
  savingsRate,
  monthName,
  year,
  onOpenNewIncome,
  onNavigateToPlanning,
}) => {
  if (!hasIncome) {
    return (
      <div className="bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3.5 sm:gap-4 shadow-[0_1px_3px_rgba(15,23,42,0.05),0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none">
        <div>
          <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Adicione suas receitas de {monthName}{year && !monthName.includes(String(year)) ? ` ${year}` : ''}
          </h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Registre salário ou entradas para calcular saldo líquido, taxa de poupança e margem disponível.
          </p>
        </div>
        <div className="grid grid-cols-2 sm:flex items-center gap-2 shrink-0 w-full sm:w-auto sm:justify-end">
          {onNavigateToPlanning && (
            <button
              type="button"
              onClick={onNavigateToPlanning}
              className="inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-xl bg-zinc-100 hover:bg-zinc-200/80 dark:bg-[#1d2028] dark:hover:bg-[#252933] text-zinc-700 dark:text-zinc-200 font-medium text-xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
              <span>Simular compras</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenNewIncome}
            className="inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" />
            <span>Cadastrar receita</span>
          </button>
        </div>
      </div>
    );
  }

  const expenseRatio = income > 0 ? Math.min(100, Math.max(0, (expense / income) * 100)) : 0;

  return (
    <div className="bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl shadow-[0_1px_3px_rgba(15,23,42,0.05),0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none overflow-hidden">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 sm:px-6 py-3.5 sm:py-4 bg-zinc-50/70 dark:bg-transparent border-b border-zinc-200/70 dark:border-[#20232b]">
        <div className="flex items-center gap-2 flex-wrap">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Balanço do período
          </h2>
          <span className="text-xs font-medium text-zinc-400 dark:text-zinc-500">
            {monthName} {year}
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {onNavigateToPlanning && (
            <button
              type="button"
              onClick={onNavigateToPlanning}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200/80 dark:bg-[#1c1f27] dark:hover:bg-[#242832] text-zinc-700 dark:text-zinc-200 font-medium text-[11px] sm:text-xs transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400 shrink-0" />
              <span className="hidden xs:inline sm:inline">Planejar compra</span>
              <span className="xs:hidden sm:hidden">Simular</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenNewIncome}
            className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60 font-medium text-[11px] sm:text-xs transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" />
            <span>Receita</span>
          </button>
        </div>
      </div>

      {/* Unified 2x2 (mobile) / 4-Column (desktop) Ledger Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-zinc-100 dark:bg-[#20232b]">
        {/* Receitas */}
        <div className="bg-white dark:bg-[#13151a] p-3.5 sm:p-5 sm:px-6 min-w-0">
          <div className="text-[11px] sm:text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1 sm:mb-1.5">
            Receitas
          </div>
          <p className="text-base sm:text-2xl font-semibold text-emerald-600 dark:text-emerald-400 font-mono-numbers tracking-tight truncate">
            +{formatCurrency(income)}
          </p>
        </div>

        {/* Despesas */}
        <div className="bg-white dark:bg-[#13151a] p-3.5 sm:p-5 sm:px-6 min-w-0">
          <div className="text-[11px] sm:text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1 sm:mb-1.5">
            Faturas do mês
          </div>
          <p className="text-base sm:text-2xl font-semibold text-zinc-900 dark:text-zinc-100 font-mono-numbers tracking-tight truncate">
            -{formatCurrency(expense)}
          </p>
        </div>

        {/* Saldo Líquido */}
        <div className="bg-white dark:bg-[#13151a] p-3.5 sm:p-5 sm:px-6 min-w-0">
          <div className="flex items-center justify-between gap-1.5 mb-1 sm:mb-1.5">
            <span className="text-[11px] sm:text-xs font-medium text-zinc-500 dark:text-zinc-400 truncate">
              Saldo líquido
            </span>
            <span
              className={`text-[10px] sm:text-[11px] font-medium px-1.5 sm:px-2 py-0.5 rounded-md shrink-0 ${
                netBalance >= 0
                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
              }`}
            >
              {netBalance >= 0 ? 'Positivo' : 'Déficit'}
            </span>
          </div>
          <p
            className={`text-base sm:text-2xl font-semibold font-mono-numbers tracking-tight truncate ${
              netBalance >= 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {formatCurrency(netBalance)}
          </p>
        </div>

        {/* Taxa de Poupança */}
        <div className="bg-white dark:bg-[#13151a] p-3.5 sm:p-5 sm:px-6 flex flex-col justify-between min-w-0">
          <div className="flex items-center justify-between gap-1 text-[11px] sm:text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1 sm:mb-1.5">
            <span className="truncate">Poupança</span>
            <span className="text-[10px] sm:text-[11px] text-zinc-400 dark:text-zinc-500 font-mono-numbers shrink-0">
              {expenseRatio.toFixed(0)}% gasto
            </span>
          </div>
          <div>
            <p className="text-base sm:text-2xl font-semibold text-zinc-900 dark:text-zinc-100 font-mono-numbers tracking-tight">
              {savingsRate.toFixed(1)}%
            </p>
            <div className="w-full h-1.5 rounded-full bg-zinc-100 dark:bg-[#22252e] mt-1.5 sm:mt-2 overflow-hidden">
              <div
                className="h-full bg-indigo-600 dark:bg-indigo-500 rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, Math.max(0, savingsRate))}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
