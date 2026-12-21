import React, { useRef } from 'react';
import { formatCurrency } from '../../lib/utils';
import {
  useAnimatedNumber,
  useSparkBarsReveal,
  useStaggerReveal,
} from '../../hooks/useAnime';
import { pulseElement } from '../../lib/animeEffects';
import {
  TrendingUp,
  TrendingDown,
  Receipt,
  CheckCircle2,
  AlertTriangle,
  Wallet,
  ArrowUpRight,
} from 'lucide-react';

interface DashboardKPIsProps {
  income: number;
  baseMonthIncome?: number;
  previousMonthsCarryover?: number;
  savingsRate: number;
  currentMonthExpense: number;
  previousMonthsAverageExpense: number;
  diffPercentage: number;
  isHigherThanAverage: boolean;
  filteredTransactionsCount: number;
  pendingInvoicesCount: number;
  pendingTotal: number;
  overdueCount: number;
  paidInvoicesCount: number;
  paidTotal: number;
  paidPercentage: number;
  onNavigateToIncomes?: () => void;
  onNavigateToAll?: () => void;
  onNavigateToPending?: () => void;
  onNavigateToPaid?: () => void;
}

const SparkBars: React.FC<{ heights: number[]; accentClass?: string }> = ({
  heights,
  accentClass = 'bg-white/90',
}) => (
  <div className="flex items-end gap-0.75 h-9 shrink-0 select-none" aria-hidden="true">
    {heights.map((h, i) => {
      const isHighlight = i >= heights.length - 3;
      return (
        <span
          key={i}
          data-anime-spark-bar
          className={`w-0.75 rounded-full transition-all duration-300 ${
            isHighlight ? accentClass : 'bg-white/35'
          }`}
          style={{ height: `${Math.max(18, Math.min(100, h))}%` }}
        />
      );
    })}
  </div>
);

export const DashboardKPIs: React.FC<DashboardKPIsProps> = ({
  income,
  baseMonthIncome,
  previousMonthsCarryover = 0,
  savingsRate,
  currentMonthExpense,
  previousMonthsAverageExpense,
  diffPercentage,
  isHigherThanAverage,
  filteredTransactionsCount,
  pendingInvoicesCount,
  pendingTotal,
  overdueCount,
  paidInvoicesCount,
  paidTotal,
  paidPercentage,
  onNavigateToIncomes,
  onNavigateToAll,
  onNavigateToPending,
  onNavigateToPaid,
}) => {
  const sectionRef = useRef<HTMLElement>(null);

  const animatedIncome = useAnimatedNumber(income);
  const animatedExpense = useAnimatedNumber(currentMonthExpense);
  const animatedPaidPct = useAnimatedNumber(paidPercentage, { decimals: 0 });
  const animatedPaidTotal = useAnimatedNumber(paidTotal);
  const animatedPendingCount = useAnimatedNumber(pendingInvoicesCount, { decimals: 0 });
  const animatedPendingTotal = useAnimatedNumber(pendingTotal);

  useStaggerReveal(sectionRef, '[data-anime-kpi]', [], {
    delayStep: 85,
    duration: 640,
    translateY: 20,
    blurPx: 9,
  });

  useSparkBarsReveal(sectionRef, [income, currentMonthExpense, paidPercentage, overdueCount]);

  return (
    <section
      ref={sectionRef}
      aria-label="Indicadores do período"
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4"
    >
      {/* 1: Receitas / Entradas */}
      <div
        data-anime-kpi
        role="button"
        tabIndex={0}
        onClick={(e) => {
          pulseElement(e.currentTarget, 'subtle');
          onNavigateToIncomes?.();
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onNavigateToIncomes?.();
          }
        }}
        className="velora-glass rounded-2xl p-4 sm:p-4.5 min-h-29 text-white hover:bg-white/20 dark:hover:bg-white/12 hover:-translate-y-0.5 hover:shadow-lg transition-all cursor-pointer group flex flex-col justify-between gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
              <Wallet className="w-4 h-4 text-white/95" />
            </span>
            <span className="text-xs font-medium text-white/80 truncate">
              {previousMonthsCarryover !== 0 ? 'Receitas + Saldo Ant.' : 'Receitas do Período'}
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-400/20 border border-emerald-300/30 text-emerald-100 text-[10.5px] font-semibold font-mono-numbers">
              <TrendingUp className="w-3 h-3" />
              {income > 0 ? `${savingsRate.toFixed(0)}% livre` : 'Sem entrada'}
            </span>
            <ArrowUpRight className="w-3.5 h-3.5 text-white/0 group-hover:text-white/80 transition-all -translate-x-0.5 group-hover:translate-x-0" />
          </div>
        </div>

        <div className="flex items-end justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xl sm:text-2xl font-medium tracking-tight font-mono-numbers text-white truncate">
              {formatCurrency(animatedIncome)}
            </p>
            <p
              className="text-[11px] text-white/70 mt-0.5 truncate font-mono-numbers"
              title={
                previousMonthsCarryover !== 0
                  ? `Receitas do período: ${formatCurrency(baseMonthIncome ?? 0)} | Saldo dos meses anteriores: ${previousMonthsCarryover >= 0 ? '+' : ''}${formatCurrency(previousMonthsCarryover)}`
                  : undefined
              }
            >
              {previousMonthsCarryover !== 0
                ? `Mês: ${formatCurrency(baseMonthIncome ?? 0)} · Ant: ${previousMonthsCarryover >= 0 ? '+' : ''}${formatCurrency(previousMonthsCarryover)}`
                : 'entradas vencidas/confirmadas'}
            </p>
          </div>
          <SparkBars heights={[38, 45, 52, 48, 60, 58, 72, 68, 82, 90, 96]} accentClass="bg-emerald-300/95" />
        </div>
      </div>

      {/* 2: Total em Faturas */}
      <div
        data-anime-kpi
        role="button"
        tabIndex={0}
        onClick={(e) => {
          pulseElement(e.currentTarget, 'subtle');
          onNavigateToAll?.();
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onNavigateToAll?.();
          }
        }}
        className="velora-glass rounded-2xl p-4 sm:p-4.5 min-h-29 text-white hover:bg-white/20 dark:hover:bg-white/12 hover:-translate-y-0.5 hover:shadow-lg transition-all cursor-pointer group flex flex-col justify-between gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
              <Receipt className="w-4 h-4 text-white/95" />
            </span>
            <span className="text-xs font-medium text-white/80 truncate">Total em Faturas</span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {previousMonthsAverageExpense > 0 ? (
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-semibold font-mono-numbers border ${
                  isHigherThanAverage
                    ? 'bg-amber-400/20 border-amber-300/35 text-amber-100'
                    : 'bg-emerald-400/20 border-emerald-300/30 text-emerald-100'
                }`}
                title="Comparado à média dos últimos 3 meses"
              >
                {isHigherThanAverage ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                {isHigherThanAverage ? '+' : '-'}
                {Math.abs(diffPercentage).toFixed(0)}%
              </span>
            ) : (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-white/15 text-white/85 text-[10.5px] font-medium">
                {filteredTransactionsCount} itens
              </span>
            )}
            <ArrowUpRight className="w-3.5 h-3.5 text-white/0 group-hover:text-white/80 transition-all -translate-x-0.5 group-hover:translate-x-0" />
          </div>
        </div>

        <div className="flex items-end justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xl sm:text-2xl font-medium tracking-tight font-mono-numbers text-white truncate">
              {formatCurrency(animatedExpense)}
            </p>
            <p className="text-[11px] text-white/65 mt-0.5 truncate">
              {filteredTransactionsCount} {filteredTransactionsCount === 1 ? 'lançamento' : 'lançamentos'} no período
            </p>
          </div>
          <SparkBars heights={[42, 56, 48, 65, 62, 74, 68, 80, 72, 86, 78]} accentClass="bg-white/95" />
        </div>
      </div>

      {/* 3: Faturas Liquidadas / Execução */}
      <div
        data-anime-kpi
        role="button"
        tabIndex={0}
        onClick={(e) => {
          pulseElement(e.currentTarget, 'subtle');
          onNavigateToPaid?.();
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onNavigateToPaid?.();
          }
        }}
        className="velora-glass rounded-2xl p-4 sm:p-4.5 min-h-29 text-white hover:bg-white/20 dark:hover:bg-white/12 hover:-translate-y-0.5 hover:shadow-lg transition-all cursor-pointer group flex flex-col justify-between gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4 text-white/95" />
            </span>
            <span className="text-xs font-medium text-white/80 truncate">Faturas Quitadas</span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/15 border border-white/20 text-white/95 text-[10.5px] font-semibold font-mono-numbers">
              {paidInvoicesCount} pagas
            </span>
            <ArrowUpRight className="w-3.5 h-3.5 text-white/0 group-hover:text-white/80 transition-all -translate-x-0.5 group-hover:translate-x-0" />
          </div>
        </div>

        <div className="flex items-end justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-baseline gap-1.5">
              <p className="text-xl sm:text-2xl font-medium tracking-tight font-mono-numbers text-white">
                {Math.round(animatedPaidPct)}%
              </p>
              <span className="text-[11px] text-white/65 truncate font-mono-numbers">
                {formatCurrency(animatedPaidTotal)}
              </span>
            </div>
            <p className="text-[11px] text-white/65 mt-0.5 truncate">do total do período</p>
          </div>
          <SparkBars heights={[30, 38, 44, 52, 58, 66, 70, 76, 84, 88, Math.max(25, paidPercentage)]} accentClass="bg-indigo-200" />
        </div>
      </div>

      {/* 4: Pendências & Alertas */}
      <div
        data-anime-kpi
        role="button"
        tabIndex={0}
        onClick={(e) => {
          pulseElement(e.currentTarget, 'subtle');
          onNavigateToPending?.();
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onNavigateToPending?.();
          }
        }}
        className="velora-glass rounded-2xl p-4 sm:p-4.5 min-h-29 text-white hover:bg-white/20 dark:hover:bg-white/12 hover:-translate-y-0.5 hover:shadow-lg transition-all cursor-pointer group flex flex-col justify-between gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4 text-white/95" />
            </span>
            <span className="text-xs font-medium text-white/80 truncate">Pendências</span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {overdueCount > 0 ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500/85 text-white text-[10.5px] font-semibold shadow-xs">
                ▲ {overdueCount} {overdueCount === 1 ? 'atrasada' : 'atrasadas'}
              </span>
            ) : pendingInvoicesCount > 0 ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400/25 border border-amber-300/35 text-amber-100 text-[10.5px] font-semibold">
                {pendingInvoicesCount} abertas
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-400/25 border border-emerald-300/35 text-emerald-100 text-[10.5px] font-semibold">
                Em dia
              </span>
            )}
            <ArrowUpRight className="w-3.5 h-3.5 text-white/0 group-hover:text-white/80 transition-all -translate-x-0.5 group-hover:translate-x-0" />
          </div>
        </div>

        <div className="flex items-end justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-baseline gap-2">
              <p className="text-xl sm:text-2xl font-medium tracking-tight font-mono-numbers text-white">
                {String(Math.max(0, Math.round(animatedPendingCount))).padStart(2, '0')}
              </p>
              <span className="text-[11px] text-white/75 font-mono-numbers truncate">
                {formatCurrency(animatedPendingTotal)}
              </span>
            </div>
            <p className="text-[11px] text-white/65 mt-0.5 truncate">
              {pendingInvoicesCount > 0 ? 'aguardando pagamento' : 'nenhuma fatura pendente'}
            </p>
          </div>
          <SparkBars
            heights={overdueCount > 0 ? [35, 42, 50, 40, 62, 55, 70, 65, 82, 92, 85] : [28, 32, 30, 36, 34, 42, 38, 45, 40, 35, 30]}
            accentClass={overdueCount > 0 ? 'bg-rose-300' : 'bg-white/85'}
          />
        </div>
      </div>
    </section>
  );
};
