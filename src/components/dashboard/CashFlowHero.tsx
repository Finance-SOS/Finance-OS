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
  const periodText = `${monthName}${year && !monthName.includes(String(year)) ? ` ${year}` : ''}`;

  if (!hasIncome) {
    return (
      <div className="bg-white dark:bg-[#181715] border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-400 dark:text-zinc-500">
            Balanço • {periodText}
          </p>
          <h3 className="font-editorial text-2xl text-zinc-900 dark:text-zinc-100 mt-1">
            Registre suas receitas deste período
          </h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 max-w-xl">
            Adicione salário ou entradas para acompanhar saldo líquido, margem livre e taxa de poupança automaticamente.
          </p>
        </div>
        <div className="grid grid-cols-2 sm:flex items-center gap-2 shrink-0 w-full sm:w-auto sm:justify-end">
          {onNavigateToPlanning && (
            <button
              type="button"
              onClick={onNavigateToPlanning}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 h-9 rounded-lg bg-zinc-50 hover:bg-zinc-100 dark:bg-zinc-800/70 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 font-medium text-xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
              <span>Simular compras</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenNewIncome}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 h-9 rounded-lg bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-950 font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap"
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
    <section className="bg-white dark:bg-[#181715] border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden">
      {/* Editorial Balance Headline */}
      <div className="p-5 sm:p-7 flex flex-col md:flex-row md:items-end justify-between gap-5 border-b border-zinc-200/80 dark:border-zinc-800/80">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-400 dark:text-zinc-500">
              Saldo líquido • {periodText}
            </span>
            <span
              className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded border ${
                netBalance >= 0
                  ? 'border-emerald-200 dark:border-emerald-900/70 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400'
                  : 'border-rose-200 dark:border-rose-900/70 bg-rose-50/70 dark:bg-rose-950/30 text-rose-700 dark:text-rose-400'
              }`}
            >
              {netBalance >= 0 ? 'Superávit' : 'Déficit'}
            </span>
          </div>

          <p
            className={`mt-2 text-3xl sm:text-[42px] leading-none font-semibold font-mono-numbers tracking-tight truncate ${
              netBalance >= 0
                ? 'text-zinc-950 dark:text-zinc-50'
                : 'text-rose-700 dark:text-rose-400'
            }`}
          >
            {formatCurrency(netBalance)}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onNavigateToPlanning && (
            <button
              type="button"
              onClick={onNavigateToPlanning}
              className="inline-flex items-center gap-1.5 px-3 h-8.5 rounded-lg bg-zinc-50 hover:bg-zinc-100 dark:bg-zinc-800/70 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 font-medium text-xs transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400 shrink-0" />
              <span>Planejar compra</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenNewIncome}
            className="inline-flex items-center gap-1.5 px-3 h-8.5 rounded-lg bg-white hover:bg-zinc-50 dark:bg-[#141412] dark:hover:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-100 font-medium text-xs transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>Receita</span>
          </button>
        </div>
      </div>

      {/* Hairline 3-Column Ledger Breakdown */}
      <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-zinc-200/80 dark:divide-zinc-800/80 bg-zinc-50/40 dark:bg-[#141412]/50">
        <div className="px-5 py-4 sm:px-7">
          <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">Receitas do período</p>
          <p className="mt-1 text-lg sm:text-xl font-semibold text-emerald-700 dark:text-emerald-400 font-mono-numbers">
            +{formatCurrency(income)}
          </p>
        </div>

        <div className="px-5 py-4 sm:px-7">
          <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">Faturas e despesas</p>
          <p className="mt-1 text-lg sm:text-xl font-semibold text-zinc-900 dark:text-zinc-100 font-mono-numbers">
            -{formatCurrency(expense)}
          </p>
        </div>

        <div className="px-5 py-4 sm:px-7 flex flex-col justify-between">
          <div className="flex items-center justify-between text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
            <span>Taxa de poupança</span>
            <span className="font-mono-numbers text-zinc-400 dark:text-zinc-500">
              {expenseRatio.toFixed(0)}% comprometido
            </span>
          </div>
          <div className="mt-1.5 flex items-center gap-3">
            <span className="text-lg sm:text-xl font-semibold text-zinc-900 dark:text-zinc-100 font-mono-numbers shrink-0">
              {savingsRate.toFixed(1)}%
            </span>
            <div className="flex-1 h-1.5 bg-zinc-200 dark:bg-zinc-800 rounded-xs overflow-hidden">
              <div
                className="h-full bg-indigo-600 dark:bg-indigo-400 transition-all duration-500"
                style={{ width: `${Math.min(100, Math.max(0, savingsRate))}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
