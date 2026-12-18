import React, { useRef } from 'react';
import { formatCurrency, formatCompactCurrency } from '../../../lib/utils';
import { useChartSweep } from '../../../hooks/useAnime';
import { CustomTooltip } from '../DashboardTooltip';
import { BarChart3 } from 'lucide-react';
import {
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import type { BarChartEntry } from './chartDataHelpers';

export interface SemesterFlowCardProps {
  barData: BarChartEntry[];
  previousMonthsAverageExpense: number;
}

export const SemesterFlowCard: React.FC<SemesterFlowCardProps> = ({
  barData,
  previousMonthsAverageExpense,
}) => {
  const chartWrapRef = useRef<HTMLDivElement>(null);
  const sweepKey = barData.map((d) => `${d.name}:${d.Faturas}:${d.Receitas}`).join('|');
  useChartSweep(chartWrapRef, [sweepKey], { duration: 860, delay: 90 });

  return (
    <div className="velora-card p-5 sm:p-6 flex flex-col justify-between h-full">
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-9 h-9 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shrink-0">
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
          <span className="w-2 h-2 rounded-full bg-indigo-500" />
          Receitas
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-[#a78bfa]" />
          Faturas
        </span>
      </div>

      <div ref={chartWrapRef} className="h-52 my-1">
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
            <Tooltip cursor={{ fill: 'color-mix(in srgb, var(--accent-500) 8%, transparent)' }} content={<CustomTooltip />} />
            <Bar
              dataKey="Receitas"
              name="Receitas"
              fill="var(--accent-500)"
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
