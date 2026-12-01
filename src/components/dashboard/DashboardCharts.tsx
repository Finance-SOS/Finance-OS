import React, { useState } from 'react';
import { formatCurrency, formatCompactCurrency } from '../../lib/utils';
import { CustomTooltip } from './DashboardTooltip';
import {
  CircleEllipsis,
  Activity,
  Gauge,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  TrendingDown,
  TrendingUp,
  BarChart3,
} from 'lucide-react';
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import type { BudgetMetrics } from './BudgetMonitoringWidget';
import type { UpcomingInvoiceItem } from './UpcomingBillsAlert';

export interface PieChartEntry {
  id: string;
  name: string;
  value: number;
  color: string;
}

export interface BarChartEntry {
  name: string;
  Faturas: number;
  Receitas: number;
}

interface SegmentedArcGaugeProps {
  percentage: number;
  label: string;
  tone?: 'teal' | 'amber' | 'rose';
}

const SegmentedArcGauge: React.FC<SegmentedArcGaugeProps> = ({
  percentage,
  label,
  tone = 'teal',
}) => {
  const segments = 26;
  const clamped = Math.max(0, Math.min(100, percentage));
  const filledCount = Math.round((clamped / 100) * segments);
  const cx = 120;
  const cy = 112;
  const radius = 84;

  const getFillColor = (idx: number) => {
    if (idx >= filledCount) return 'currentColor';
    if (tone === 'rose') return '#e11d48';
    if (tone === 'amber') return '#f59e0b';
    // Ocean teal gradient from deep teal to vibrant cyan-teal
    const t = idx / Math.max(1, segments - 1);
    return t < 0.5 ? '#0e7482' : '#1fa3ad';
  };

  return (
    <div className="relative w-full max-w-[240px] mx-auto flex flex-col items-center justify-center pt-2">
      <svg viewBox="0 0 240 132" className="w-full h-auto overflow-visible" aria-hidden="true">
        {Array.from({ length: segments }).map((_, i) => {
          const angleDeg = -180 + (i / (segments - 1)) * 180;
          const angleRad = (angleDeg * Math.PI) / 180;
          const x = cx + radius * Math.cos(angleRad);
          const y = cy + radius * Math.sin(angleRad);
          const isFilled = i < filledCount;
          return (
            <rect
              key={i}
              x={x - 3}
              y={y - 12}
              width="6"
              height="22"
              rx="3"
              transform={`rotate(${angleDeg + 90} ${x} ${y})`}
              className={isFilled ? '' : 'text-zinc-200/85 dark:text-white/10'}
              fill={getFillColor(i)}
            />
          );
        })}
      </svg>

      <div className="absolute bottom-2 inset-x-0 flex flex-col items-center text-center pointer-events-none">
        <span className="text-3xl sm:text-[34px] font-semibold font-mono-numbers tracking-tight text-zinc-900 dark:text-white leading-none">
          {Math.round(Math.max(0, percentage))}%
        </span>
        <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mt-1">
          {label}
        </span>
      </div>
    </div>
  );
};

interface VeloraTopBentoProps {
  pieData: PieChartEntry[];
  currentMonthExpense: number;
  currentMonthIncome: number;
  netBalance: number;
  paidTotal: number;
  pendingTotal: number;
  paidPercentage: number;
  paidInvoicesCount: number;
  totalExpensesCount: number;
  previousMonthsAverageExpense: number;
  diffPercentage: number;
  isHigherThanAverage: boolean;
  budgetMetrics: BudgetMetrics;
  upcomingInvoices: UpcomingInvoiceItem[];
  overdueCount: number;
  onNavigateToCategory?: (category: string) => void;
  onNavigateToPending?: () => void;
  onNavigateToAll?: () => void;
}

export const VeloraTopBento: React.FC<VeloraTopBentoProps> = ({
  pieData,
  currentMonthExpense,
  currentMonthIncome,
  netBalance,
  paidTotal,
  pendingTotal,
  paidPercentage,
  paidInvoicesCount,
  totalExpensesCount,
  previousMonthsAverageExpense,
  diffPercentage,
  isHigherThanAverage,
  budgetMetrics,
  upcomingInvoices,
  overdueCount,
  onNavigateToCategory,
  onNavigateToPending,
  onNavigateToAll,
}) => {
  const [catChartMode, setCatChartMode] = useState<'lollipop' | 'donut'>('lollipop');
  const [gaugeMode, setGaugeMode] = useState<'paid' | 'budget'>('paid');
  const [hoveredCatIndex, setHoveredCatIndex] = useState<number | null>(null);

  const topCategories = pieData.slice(0, 8);
  const maxCatValue = Math.max(...topCategories.map((c) => c.value), 1);

  const activeGaugePct =
    gaugeMode === 'budget' && budgetMetrics.hasBudgets
      ? budgetMetrics.percentage
      : paidPercentage;

  const gaugeTone: 'teal' | 'amber' | 'rose' =
    gaugeMode === 'budget' && budgetMetrics.hasBudgets
      ? budgetMetrics.isOver
        ? 'rose'
        : budgetMetrics.percentage >= 80
        ? 'amber'
        : 'teal'
      : 'teal';

  const incomeCommitPct =
    currentMonthIncome > 0
      ? Math.min(100, Math.round((currentMonthExpense / currentMonthIncome) * 100))
      : currentMonthExpense > 0
      ? 100
      : 0;

  const overBudgetCount = budgetMetrics.categoryAlerts.filter((c) => c.isOver).length;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
      {/* CARD 1 (Left, 5 cols): Despesas por Categoria — Estilo "Patient Admissions" */}
      <div className="lg:col-span-5 velora-card p-5 sm:p-6 flex flex-col justify-between">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-2xl bg-[#eef6f7] dark:bg-teal-950/50 text-[#156773] dark:text-teal-300 flex items-center justify-center shrink-0">
              <Activity className="w-4.5 h-4.5" />
            </span>
            <div className="min-w-0">
              <h3 className="text-[14px] font-semibold text-zinc-900 dark:text-zinc-50 leading-tight truncate">
                Despesas por Categoria
              </h3>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                Clique em uma categoria para filtrar
              </p>
            </div>
          </div>

          <div className="inline-flex items-center p-0.5 rounded-full bg-zinc-100 dark:bg-white/8 shrink-0">
            <button
              type="button"
              onClick={() => setCatChartMode('lollipop')}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                catChartMode === 'lollipop'
                  ? 'bg-[#143d48] text-white shadow-xs'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              Linhas
            </button>
            <button
              type="button"
              onClick={() => setCatChartMode('donut')}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                catChartMode === 'donut'
                  ? 'bg-[#143d48] text-white shadow-xs'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              Rosca
            </button>
          </div>
        </div>

        {/* Big Metric Headline */}
        <div className="mt-4 flex items-baseline gap-2.5 flex-wrap">
          <span className="text-2xl sm:text-[30px] font-semibold font-mono-numbers tracking-tight text-zinc-950 dark:text-white leading-none">
            {formatCurrency(currentMonthExpense)}
          </span>
          {previousMonthsAverageExpense > 0 && (
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold font-mono-numbers ${
                isHigherThanAverage
                  ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-300'
                  : 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
              }`}
            >
              {isHigherThanAverage ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
              {isHigherThanAverage ? '+' : '-'}
              {Math.abs(diffPercentage).toFixed(1)}% vs média 3m
            </span>
          )}
        </div>

        {/* Chart Area */}
        {pieData.length > 0 ? (
          catChartMode === 'lollipop' ? (
            <div className="mt-5 mb-2">
              <div className="relative h-44 sm:h-48 flex items-end justify-between gap-2 px-2 pt-8 pb-1 border-b border-dashed border-zinc-200 dark:border-white/10">
                {/* Horizontal guide lines */}
                <div className="absolute inset-x-0 top-10 border-t border-dashed border-zinc-100 dark:border-white/5 pointer-events-none" />
                <div className="absolute inset-x-0 top-1/2 border-t border-dashed border-zinc-100 dark:border-white/5 pointer-events-none" />

                {topCategories.map((cat, idx) => {
                  const pctHeight = Math.max(14, (cat.value / maxCatValue) * 100);
                  const pctOfTotal =
                    currentMonthExpense > 0 ? ((cat.value / currentMonthExpense) * 100).toFixed(0) : '0';
                  const isPeak = idx === 0;
                  const isHighlighted = hoveredCatIndex === idx || (hoveredCatIndex === null && isPeak);

                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => onNavigateToCategory?.(cat.id || cat.name)}
                      onMouseEnter={() => setHoveredCatIndex(idx)}
                      onMouseLeave={() => setHoveredCatIndex(null)}
                      className="relative flex-1 h-full flex flex-col items-center justify-end group cursor-pointer focus-visible:outline-none"
                      title={`${cat.name}: ${formatCurrency(cat.value)} (${pctOfTotal}%)`}
                    >
                      {/* Floating Dark Pill Callout on Hover or Peak */}
                      {isHighlighted && (
                        <div className="absolute -top-1 z-20 px-2 py-0.5 rounded-full bg-[#13313b] text-white text-[10px] font-semibold font-mono-numbers whitespace-nowrap shadow-md pointer-events-none">
                          {formatCompactCurrency(cat.value)} · {pctOfTotal}%
                        </div>
                      )}

                      {/* Lollipop Stem + Circular Dot */}
                      <div
                        className="relative w-full flex flex-col items-center justify-end transition-all duration-300"
                        style={{ height: `${pctHeight}%` }}
                      >
                        <span
                          className="w-3 h-3 rounded-full shrink-0 shadow-xs ring-3 ring-white dark:ring-[#121e24] group-hover:scale-125 transition-transform z-10"
                          style={{ backgroundColor: cat.color }}
                        />
                        <span
                          className="w-[2.5px] flex-1 rounded-full opacity-65 group-hover:opacity-100 transition-opacity -mt-1"
                          style={{ backgroundColor: cat.color }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* X Labels */}
              <div className="flex items-center justify-between gap-2 px-2 mt-2">
                {topCategories.map((cat, idx) => (
                  <span
                    key={cat.id}
                    className={`flex-1 text-center text-[10px] truncate transition-colors ${
                      hoveredCatIndex === idx || (hoveredCatIndex === null && idx === 0)
                        ? 'font-semibold text-zinc-900 dark:text-white'
                        : 'text-zinc-400 dark:text-zinc-500'
                    }`}
                  >
                    {cat.name.split(' ')[0]}
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <div className="relative h-52 flex items-center justify-center my-2">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius="58%"
                    outerRadius="85%"
                    paddingAngle={2.5}
                    dataKey="value"
                    stroke="none"
                    onClick={(_data, index) => {
                      const entry = pieData[index];
                      if (entry) onNavigateToCategory?.(entry.id || entry.name);
                    }}
                    className="cursor-pointer"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip totalExpense={currentMonthExpense} />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-4">
                <span className="text-[10px] font-medium uppercase tracking-wider text-zinc-400">Total</span>
                <span className="text-sm font-semibold font-mono-numbers text-zinc-900 dark:text-white">
                  {formatCurrency(currentMonthExpense)}
                </span>
              </div>
            </div>
          )
        ) : (
          <div className="h-48 flex flex-col items-center justify-center text-zinc-400 dark:text-zinc-500 text-xs gap-2">
            <CircleEllipsis className="w-7 h-7 opacity-40" />
            <span>Nenhuma fatura registrada no período.</span>
          </div>
        )}

        {/* Filter Chips */}
        {pieData.length > 0 && (
          <div className="pt-3 border-t border-zinc-100 dark:border-white/8 flex gap-1.5 overflow-x-auto no-scrollbar">
            {pieData.slice(0, 6).map((entry) => {
              const pct = currentMonthExpense > 0 ? ((entry.value / currentMonthExpense) * 100).toFixed(0) : '0';
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => onNavigateToCategory?.(entry.id || entry.name)}
                  className="shrink-0 bg-[#f4f8f9] dark:bg-white/[0.05] hover:bg-[#e8f1f3] dark:hover:bg-white/10 px-2.5 py-1 rounded-full flex items-center gap-1.5 text-[11px] transition-colors cursor-pointer"
                >
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: entry.color }} />
                  <span className="font-medium text-zinc-700 dark:text-zinc-200 max-w-24 truncate">{entry.name}</span>
                  <span className="font-mono-numbers text-zinc-400 dark:text-zinc-500">{pct}%</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* CARD 2 (Middle, 4 cols): Execução & Orçamento — Estilo "Bed Occupancy" com Radial Gauge */}
      <div className="lg:col-span-4 velora-card p-5 sm:p-6 flex flex-col justify-between">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-2xl bg-[#eef6f7] dark:bg-teal-950/50 text-[#156773] dark:text-teal-300 flex items-center justify-center shrink-0">
              <Gauge className="w-4.5 h-4.5" />
            </span>
            <div className="min-w-0">
              <h3 className="text-[14px] font-semibold text-zinc-900 dark:text-zinc-50 leading-tight truncate">
                {gaugeMode === 'budget' && budgetMetrics.hasBudgets ? 'Uso do Orçamento' : 'Quitação do Mês'}
              </h3>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                {gaugeMode === 'budget' && budgetMetrics.hasBudgets
                  ? `Teto de ${formatCurrency(budgetMetrics.totalBudget)}`
                  : `${paidInvoicesCount} de ${totalExpensesCount} faturas quitadas`}
              </p>
            </div>
          </div>

          {budgetMetrics.hasBudgets && (
            <div className="inline-flex items-center p-0.5 rounded-full bg-zinc-100 dark:bg-white/8 shrink-0">
              <button
                type="button"
                onClick={() => setGaugeMode('paid')}
                className={`px-2 py-1 rounded-full text-[10.5px] font-semibold transition-colors cursor-pointer ${
                  gaugeMode === 'paid'
                    ? 'bg-[#143d48] text-white'
                    : 'text-zinc-500 dark:text-zinc-400'
                }`}
              >
                Pagas
              </button>
              <button
                type="button"
                onClick={() => setGaugeMode('budget')}
                className={`px-2 py-1 rounded-full text-[10.5px] font-semibold transition-colors cursor-pointer ${
                  gaugeMode === 'budget'
                    ? 'bg-[#143d48] text-white'
                    : 'text-zinc-500 dark:text-zinc-400'
                }`}
              >
                Teto
              </button>
            </div>
          )}
        </div>

        {/* Segmented Semi-Circle Gauge */}
        <div className="my-4">
          <SegmentedArcGauge
            percentage={activeGaugePct}
            label={
              gaugeMode === 'budget' && budgetMetrics.hasBudgets
                ? budgetMetrics.isOver
                  ? 'acima do teto'
                  : 'do teto utilizado'
                : 'pago no período'
            }
            tone={gaugeTone}
          />
        </div>

        {/* Bottom 3-Column Soft Tinted Tray */}
        <div className="bg-[#f4f8f9] dark:bg-white/[0.04] rounded-2xl p-3.5 grid grid-cols-3 gap-2 divide-x divide-zinc-200/70 dark:divide-white/8">
          <div className="min-w-0 pr-1">
            <div className="flex items-center gap-1.5 text-[10.5px] text-zinc-500 dark:text-zinc-400">
              <span className="w-1.5 h-1.5 rounded-full bg-[#158391] shrink-0" />
              <span className="truncate">{gaugeMode === 'budget' && budgetMetrics.hasBudgets ? 'Gasto' : 'Pago'}</span>
            </div>
            <p className="text-xs sm:text-[13px] font-semibold font-mono-numbers text-zinc-900 dark:text-zinc-100 mt-1 truncate">
              {formatCurrency(gaugeMode === 'budget' && budgetMetrics.hasBudgets ? budgetMetrics.totalBudgetSpent : paidTotal)}
            </p>
          </div>

          <div className="min-w-0 pl-2 pr-1">
            <div className="flex items-center gap-1.5 text-[10.5px] text-zinc-500 dark:text-zinc-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
              <span className="truncate">{gaugeMode === 'budget' && budgetMetrics.hasBudgets ? 'Disponível' : 'Saldo'}</span>
            </div>
            <p className="text-xs sm:text-[13px] font-semibold font-mono-numbers text-zinc-900 dark:text-zinc-100 mt-1 truncate">
              {formatCurrency(gaugeMode === 'budget' && budgetMetrics.hasBudgets ? budgetMetrics.remaining : netBalance)}
            </p>
          </div>

          <div className="min-w-0 pl-2">
            <div className="flex items-center gap-1.5 text-[10.5px] text-zinc-500 dark:text-zinc-400">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" />
              <span className="truncate">Em aberto</span>
            </div>
            <p className="text-xs sm:text-[13px] font-semibold font-mono-numbers text-zinc-900 dark:text-zinc-100 mt-1 truncate">
              {formatCurrency(pendingTotal)}
            </p>
          </div>
        </div>
      </div>

      {/* CARD 3 (Right, 3 cols): Central de Atenção — DARK FEATURE CARD estilo "Critical Care" */}
      <div className="lg:col-span-3 velora-dark-feature p-5 text-white flex flex-col justify-between gap-4 relative overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-xl bg-white/12 border border-white/15 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4 text-teal-200" />
            </span>
            <div className="min-w-0">
              <h3 className="text-[14px] font-semibold text-white leading-tight truncate">
                Central de Atenção
              </h3>
              <p className="text-[11px] text-white/65 truncate mt-0.5">
                Vencimentos & limites
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-violet-400/20 border border-violet-300/30 text-violet-100 text-[10px] font-semibold shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-violet-300" />
            Ao vivo
          </span>
        </div>

        {/* 2 Inner Frosted Dark Stat Tiles */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl bg-white/[0.08] border border-white/12 p-3">
            <p className="text-lg sm:text-xl font-semibold font-mono-numbers text-white leading-tight">
              {paidInvoicesCount}
              <span className="text-white/50 text-sm font-normal"> / {totalExpensesCount}</span>
            </p>
            <p className="text-[10.5px] text-white/65 mt-1 truncate">Faturas pagas</p>
          </div>

          <div className="rounded-2xl bg-white/[0.08] border border-white/12 p-3">
            <p className="text-lg sm:text-xl font-semibold font-mono-numbers text-white leading-tight">
              {overdueCount > 0 ? overdueCount : overBudgetCount}
              <span className="text-xs font-medium text-white/70 ml-1">
                {overdueCount > 0 ? 'atras.' : overBudgetCount > 0 ? 'tetos' : 'ok'}
              </span>
            </p>
            <p className="text-[10.5px] text-white/65 mt-1 truncate">
              {overdueCount > 0 ? 'Contas vencidas' : 'Alertas de teto'}
            </p>
          </div>
        </div>

        {/* 2 Sleek Gradient Progress Bars */}
        <div className="space-y-3">
          <div>
            <div className="flex items-center justify-between text-[11px] mb-1.5">
              <span className="text-white/80 font-medium">Comprometimento</span>
              <span className="font-mono-numbers font-semibold text-white">{incomeCommitPct}%</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-white/12 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-400 via-violet-400 to-fuchsia-300 transition-all duration-500"
                style={{ width: `${Math.min(100, incomeCommitPct)}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-[11px] mb-1.5">
              <span className="text-white/80 font-medium">Taxa de quitação</span>
              <span className="font-mono-numbers font-semibold text-white">{Math.round(paidPercentage)}%</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-white/12 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-teal-400 to-emerald-300 transition-all duration-500"
                style={{ width: `${Math.min(100, paidPercentage)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Crisp White Action Strip at Bottom */}
        <div className="bg-white text-zinc-900 rounded-2xl p-3 flex items-center justify-between gap-2 shadow-md">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 ${
                overdueCount > 0
                  ? 'bg-rose-50 text-rose-600'
                  : upcomingInvoices.length > 0
                  ? 'bg-amber-50 text-amber-600'
                  : 'bg-emerald-50 text-emerald-600'
              }`}
            >
              {overdueCount > 0 || upcomingInvoices.length > 0 ? (
                <AlertTriangle className="w-3.5 h-3.5" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5" />
              )}
            </span>
            <div className="min-w-0">
              <p className="text-[11.5px] font-semibold text-zinc-900 truncate leading-tight">
                {overdueCount > 0
                  ? `${overdueCount} atrasada(s)`
                  : upcomingInvoices.length > 0
                  ? `${upcomingInvoices.length} vencendo`
                  : 'Tudo em dia'}
              </p>
              <p className="text-[10px] text-zinc-500 truncate mt-0.5">
                {upcomingInvoices[0]?.description || 'Sem pendências críticas'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={upcomingInvoices.length > 0 ? onNavigateToPending : onNavigateToAll}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#133842] hover:bg-[#194a57] text-white text-[10.5px] font-semibold transition-colors cursor-pointer shrink-0"
          >
            <span>Ver</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </div>
    </div>
  );
};

interface SemesterFlowCardProps {
  barData: BarChartEntry[];
  previousMonthsAverageExpense: number;
}

export const SemesterFlowCard: React.FC<SemesterFlowCardProps> = ({
  barData,
  previousMonthsAverageExpense,
}) => {
  return (
    <div className="velora-card p-5 sm:p-6 flex flex-col justify-between h-full">
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-9 h-9 rounded-2xl bg-[#eef6f7] dark:bg-teal-950/50 text-[#156773] dark:text-teal-300 flex items-center justify-center shrink-0">
            <BarChart3 className="w-4.5 h-4.5" />
          </span>
          <div className="min-w-0">
            <h3 className="text-[14px] font-semibold text-zinc-900 dark:text-zinc-50 leading-tight truncate">
              Evolução Semestral
            </h3>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
              Receitas vs Faturas (6 meses)
            </p>
          </div>
        </div>
      </div>

      {/* Teal & Lavender Legend */}
      <div className="flex items-center gap-4 text-[11px] font-medium text-zinc-600 dark:text-zinc-400 mb-2">
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-[#158391]" />
          Receitas
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-[#a78bfa]" />
          Faturas
        </span>
      </div>

      <div className="h-52 my-1">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={barData} margin={{ top: 10, right: 4, left: -20, bottom: 0 }} barGap={4}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--chart-grid)" />
            <XAxis
              dataKey="name"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 10.5, fill: 'var(--chart-text)', fontWeight: 500 }}
              dy={6}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 10.5, fill: 'var(--chart-text)', fontWeight: 500 }}
              tickFormatter={(val) => formatCompactCurrency(Number(val))}
            />
            <Tooltip cursor={{ fill: 'rgba(21, 131, 145, 0.06)' }} content={<CustomTooltip />} />
            <Bar
              dataKey="Receitas"
              name="Receitas"
              fill="#158391"
              radius={[7, 7, 7, 7]}
              maxBarSize={14}
            />
            <Bar
              dataKey="Faturas"
              name="Faturas"
              fill="#a78bfa"
              radius={[7, 7, 7, 7]}
              maxBarSize={14}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="pt-3 mt-1 border-t border-zinc-100 dark:border-white/8 flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
        <span>Média mensal (3m)</span>
        <span className="font-semibold font-mono-numbers text-zinc-900 dark:text-zinc-100">
          {formatCurrency(previousMonthsAverageExpense)}
        </span>
      </div>
    </div>
  );
};
