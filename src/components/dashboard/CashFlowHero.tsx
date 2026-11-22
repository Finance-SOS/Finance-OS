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
  year: number;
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
      <div className="bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-2xs">
        <div>
          <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Adicione suas receitas de {monthName} {year}
          </h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Registre salário ou entradas para calcular saldo líquido, taxa de poupança e margem disponível.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-end">
          {onNavigateToPlanning && (
            <button
              type="button"
              onClick={onNavigateToPlanning}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-zinc-100 hover:bg-zinc-200/80 dark:bg-[#1d2028] dark:hover:bg-[#252933] text-zinc-700 dark:text-zinc-200 font-medium text-xs transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Simular compras</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenNewIncome}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Cadastrar receita</span>
          </button>
        </div>
      </div>
    );
  }

  const expenseRatio = income > 0 ? Math.min(100, Math.max(0, (expense / income) * 100)) : 0;

  return (
    <div className="bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl shadow-2xs overflow-hidden">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 sm:px-6 py-4 border-b border-zinc-100 dark:border-[#20232b]">
        <div className="flex items-center gap-2.5 flex-wrap">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Balanço do período
          </h2>
          <span className="text-xs font-medium text-zinc-400 dark:text-zinc-500">
            {monthName} {year}
          </span>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {onNavigateToPlanning && (
            <button
              type="button"
              onClick={onNavigateToPlanning}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200/80 dark:bg-[#1c1f27] dark:hover:bg-[#242832] text-zinc-700 dark:text-zinc-200 font-medium text-xs transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
              <span>Planejar compra</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenNewIncome}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60 font-medium text-xs transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Receita</span>
          </button>
        </div>
      </div>

      {/* Unified 4-Column Ledger Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-zinc-100 dark:divide-[#20232b]">
        {/* Receitas */}
        <div className="p-5 sm:px-6">
          <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1.5">
            Receitas
          </div>
          <p className="text-2xl font-semibold text-emerald-600 dark:text-emerald-400 font-mono-numbers tracking-tight">
            +{formatCurrency(income)}
          </p>
        </div>

        {/* Despesas */}
        <div className="p-5 sm:px-6">
          <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1.5">
            Faturas do mês
          </div>
          <p className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100 font-mono-numbers tracking-tight">
            -{formatCurrency(expense)}
          </p>
        </div>

        {/* Saldo Líquido */}
        <div className="p-5 sm:px-6">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Saldo líquido
            </span>
            <span
              className={`text-[11px] font-medium px-2 py-0.5 rounded-md ${
                netBalance >= 0
                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
              }`}
            >
              {netBalance >= 0 ? 'Positivo' : 'Déficit'}
            </span>
          </div>
          <p
            className={`text-2xl font-semibold font-mono-numbers tracking-tight ${
              netBalance >= 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {formatCurrency(netBalance)}
          </p>
        </div>

        {/* Taxa de Poupança */}
        <div className="p-5 sm:px-6 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1.5">
            <span>Taxa de poupança</span>
            <span className="text-[11px] text-zinc-400 dark:text-zinc-500 font-mono-numbers">
              {expenseRatio.toFixed(0)}% gasto
            </span>
          </div>
          <div>
            <p className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100 font-mono-numbers tracking-tight">
              {savingsRate.toFixed(1)}%
            </p>
            <div className="w-full h-1.5 rounded-full bg-zinc-100 dark:bg-[#22252e] mt-2 overflow-hidden">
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
