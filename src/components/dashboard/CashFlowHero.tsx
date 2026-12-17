import React, { useRef } from 'react';
import { formatCurrency } from '../../lib/utils';
import { Plus, ShoppingBag, ArrowDownLeft, ArrowUpRight, Sparkles, Wallet } from 'lucide-react';
import { useAnimatedNumber, useProgressBarsReveal } from '../../hooks/useAnime';

interface CashFlowHeroProps {
  hasIncome: boolean;
  income: number;
  baseMonthIncome?: number;
  previousMonthsCarryover?: number;
  expense: number;
  paidTotal: number;
  pendingTotal: number;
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
  baseMonthIncome,
  previousMonthsCarryover = 0,
  expense,
  paidTotal,
  pendingTotal,
  netBalance,
  savingsRate,
  monthName,
  year,
  onOpenNewIncome,
  onNavigateToPlanning,
}) => {
  const sectionRef = useRef<HTMLElement>(null);
  const periodText = `${monthName}${year && !monthName.includes(String(year)) ? ` ${year}` : ''}`;

  const totalScale = Math.max(income, expense, 1);
  const paidPct = Math.min(100, (paidTotal / totalScale) * 100);
  const pendingPct = Math.min(Math.max(0, 100 - paidPct), (pendingTotal / totalScale) * 100);
  const freePct = Math.max(0, 100 - paidPct - pendingPct);

  const animatedNetBalance = useAnimatedNumber(netBalance);
  const animatedPaid = useAnimatedNumber(paidTotal);
  const animatedPending = useAnimatedNumber(pendingTotal);
  const animatedIncome = useAnimatedNumber(income);
  const animatedExpense = useAnimatedNumber(expense);
  const animatedSavingsRate = useAnimatedNumber(savingsRate, { decimals: 0 });

  useProgressBarsReveal(sectionRef, [paidPct, pendingPct, freePct]);

  return (
    <section ref={sectionRef} className="velora-card p-5 sm:p-6 flex flex-col justify-between h-full">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-9 h-9 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shrink-0">
            <Wallet className="w-4.5 h-4.5" />
          </span>
          <div className="min-w-0">
            <h3 className="text-[14px] font-semibold text-zinc-900 dark:text-zinc-50 leading-tight truncate">
              Fluxo de Caixa
            </h3>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate mt-0.5 capitalize">
              {periodText}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {onNavigateToPlanning && (
            <button
              type="button"
              onClick={onNavigateToPlanning}
              className="p-2 rounded-full bg-zinc-100 hover:bg-zinc-200/80 dark:bg-white/8 dark:hover:bg-white/14 text-zinc-600 dark:text-zinc-300 transition-colors cursor-pointer"
              title="Simular compras futuras"
              aria-label="Simular compras futuras"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
            </button>
          )}
          {onOpenNewIncome && (
            <button
              type="button"
              onClick={onOpenNewIncome}
              className="inline-flex items-center gap-1 px-2.5 h-8 rounded-full bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/60 text-indigo-600 dark:text-indigo-300 text-[11px] font-semibold transition-colors cursor-pointer"
              title="Adicionar receita"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Receita</span>
            </button>
          )}
        </div>
      </div>

      {/* Headline Balance + Multi-Segment Pill Bar */}
      <div className="my-5">
        <div className="flex items-baseline gap-2 flex-wrap">
          <p
            className={`text-2xl sm:text-[30px] leading-none font-semibold font-mono-numbers tracking-tight ${
              netBalance >= 0
                ? 'text-zinc-950 dark:text-zinc-50'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {formatCurrency(animatedNetBalance)}
          </p>
          <span className="text-xs text-zinc-400 dark:text-zinc-500 font-medium">
            {hasIncome ? (netBalance >= 0 ? 'saldo livre' : 'déficit') : 'sem receita lançada'}
          </span>
        </div>

        {previousMonthsCarryover !== 0 && (
          <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/45 text-[11px] font-medium text-indigo-600 dark:text-indigo-300 font-mono-numbers">
            <span>Saldo anterior:</span>
            <strong className="font-semibold">
              {previousMonthsCarryover >= 0 ? '+' : ''}
              {formatCurrency(previousMonthsCarryover)}
            </strong>
            <span className="text-zinc-400 dark:text-zinc-500">·</span>
            <span className="text-zinc-500 dark:text-zinc-400">
              Mês: {formatCurrency(baseMonthIncome ?? 0)}
            </span>
          </div>
        )}

        {/* Multi-segment horizontal pill progress bar (Velora "Inpatients" style) */}
        <div className="mt-4 flex items-center gap-1.5 h-3 w-full">
          {paidPct > 0 && (
            <div
              data-anime-progress
              className="h-full rounded-full bg-linear-to-r from-indigo-700 to-indigo-400 transition-all duration-500"
              style={{ width: `${Math.max(6, paidPct)}%` }}
              title={`Pago: ${formatCurrency(paidTotal)}`}
            />
          )}
          {pendingPct > 0 && (
            <div
              data-anime-progress
              className="h-full rounded-full bg-amber-400 transition-all duration-500"
              style={{ width: `${Math.max(6, pendingPct)}%` }}
              title={`Em aberto: ${formatCurrency(pendingTotal)}`}
            />
          )}
          {freePct > 0 && hasIncome && (
            <div
              data-anime-progress
              className="h-full rounded-full bg-emerald-200 dark:bg-emerald-500/30 transition-all duration-500"
              style={{ width: `${Math.max(6, freePct)}%` }}
              title={`Livre: ${formatCurrency(Math.max(0, netBalance))}`}
            />
          )}
          {paidPct === 0 && pendingPct === 0 && !hasIncome && (
            <div className="h-full w-full rounded-full bg-zinc-100 dark:bg-white/8" />
          )}
        </div>

        {/* 3 Colored-Dot Breakdown Stats */}
        <div className="grid grid-cols-3 gap-2 mt-4">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
              <span className="w-2 h-2 rounded-full bg-indigo-500 shrink-0" />
              <span className="truncate">Pago</span>
            </div>
            <p className="text-sm font-semibold font-mono-numbers text-zinc-900 dark:text-zinc-100 mt-1 truncate">
              {formatCurrency(animatedPaid)}
            </p>
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
              <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
              <span className="truncate">Pendente</span>
            </div>
            <p className="text-sm font-semibold font-mono-numbers text-zinc-900 dark:text-zinc-100 mt-1 truncate">
              {formatCurrency(animatedPending)}
            </p>
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
              <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
              <span className="truncate">Receitas</span>
            </div>
            <p className="text-sm font-semibold font-mono-numbers text-zinc-900 dark:text-zinc-100 mt-1 truncate">
              {formatCurrency(animatedIncome)}
            </p>
          </div>
        </div>
      </div>

      {/* Bottom 3 Micro-Metric Chips */}
      <div className="pt-3.5 border-t border-zinc-100 dark:border-white/8 grid grid-cols-3 gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-7 h-7 rounded-full bg-indigo-700 text-white flex items-center justify-center shrink-0">
            <ArrowDownLeft className="w-3.5 h-3.5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold font-mono-numbers text-zinc-900 dark:text-zinc-100 truncate">
              {formatCurrency(animatedExpense)}
            </p>
            <p className="text-[10px] text-zinc-400 dark:text-zinc-500 truncate">Saídas</p>
          </div>
        </div>

        <div className="flex items-center gap-2 min-w-0">
          <span className="w-7 h-7 rounded-full bg-zinc-100 dark:bg-white/10 text-zinc-700 dark:text-zinc-200 flex items-center justify-center shrink-0">
            <ArrowUpRight className="w-3.5 h-3.5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold font-mono-numbers text-zinc-900 dark:text-zinc-100 truncate">
              {formatCurrency(animatedIncome)}
            </p>
            <p className="text-[10px] text-zinc-400 dark:text-zinc-500 truncate">Entradas</p>
          </div>
        </div>

        <div className="flex items-center gap-2 min-w-0">
          <span className="w-7 h-7 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
            <Sparkles className="w-3.5 h-3.5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold font-mono-numbers text-emerald-700 dark:text-emerald-300 truncate">
              {Math.round(animatedSavingsRate)}%
            </p>
            <p className="text-[10px] text-zinc-400 dark:text-zinc-500 truncate">Poupança</p>
          </div>
        </div>
      </div>
    </section>
  );
};
