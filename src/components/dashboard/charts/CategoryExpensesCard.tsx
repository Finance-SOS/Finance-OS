import React, { useRef, useState } from 'react';
import { formatCurrency, formatCompactCurrency } from '../../../lib/utils';
import { useChartSweep } from '../../../hooks/useAnime';
import { CustomTooltip } from '../DashboardTooltip';
import {
  CircleEllipsis,
  Activity,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { PieChartEntry, getTopCategorySeries } from './chartDataHelpers';

export interface CategoryExpensesCardProps {
  pieData: PieChartEntry[];
  currentMonthExpense: number;
  previousMonthsAverageExpense: number;
  diffPercentage: number;
  isHigherThanAverage: boolean;
  onNavigateToCategory?: (category: string) => void;
}

export const CategoryExpensesCard: React.FC<CategoryExpensesCardProps> = ({
  pieData,
  currentMonthExpense,
  previousMonthsAverageExpense,
  diffPercentage,
  isHigherThanAverage,
  onNavigateToCategory,
}) => {
  const [catChartMode, setCatChartMode] = useState<'lollipop' | 'donut'>('lollipop');
  const [hoveredCatIndex, setHoveredCatIndex] = useState<number | null>(null);
  const chartAreaRef = useRef<HTMLDivElement>(null);

  const { topCategories, maxCatValue } = getTopCategorySeries(pieData, 8);
  useChartSweep(chartAreaRef, [catChartMode, currentMonthExpense, topCategories.length], {
    duration: 820,
    delay: 60,
  });

  return (
    <div className="lg:col-span-5 velora-card p-5 sm:p-6 flex flex-col justify-between">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-9 h-9 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shrink-0">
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
                ? 'bg-indigo-700 text-white shadow-xs'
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
                ? 'bg-indigo-700 text-white shadow-xs'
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
      <div ref={chartAreaRef}>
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
                      <div className="absolute -top-1 z-20 px-2 py-0.5 rounded-full bg-indigo-900 text-white text-[10px] font-semibold font-mono-numbers whitespace-nowrap shadow-md pointer-events-none">
                        {formatCompactCurrency(cat.value)} · {pctOfTotal}%
                      </div>
                    )}

                    {/* Lollipop Stem + Circular Dot */}
                    <div
                      className="relative w-full flex flex-col items-center justify-end transition-all duration-300"
                      style={{ height: `${pctHeight}%` }}
                    >
                      <span
                        className="w-3 h-3 rounded-full shrink-0 shadow-xs ring-3 ring-white dark:ring-(--surface-card) group-hover:scale-125 transition-transform z-10"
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
      </div>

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
                className="shrink-0 bg-(--surface-subtle) hover:bg-indigo-50 dark:hover:bg-white/10 px-2.5 py-1 rounded-full flex items-center gap-1.5 text-[11px] transition-colors cursor-pointer"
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
  );
};
