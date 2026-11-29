import React from 'react';
import { formatCurrency, formatCompactCurrency } from '../../lib/utils';
import { CustomTooltip } from './DashboardTooltip';
import { CircleEllipsis } from 'lucide-react';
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

interface DashboardChartsProps {
  pieData: PieChartEntry[];
  barData: BarChartEntry[];
  currentMonthExpense: number;
  previousMonthsAverageExpense: number;
  onNavigateToCategory?: (category: string) => void;
}

export const DashboardCharts: React.FC<DashboardChartsProps> = ({
  pieData,
  barData,
  currentMonthExpense,
  previousMonthsAverageExpense,
  onNavigateToCategory,
}) => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
      {/* Categories Donut Chart */}
      <div className="lg:col-span-7 bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl shadow-[0_1px_3px_rgba(15,23,42,0.05),0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none p-4 sm:p-6 flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2 pb-3.5 sm:pb-4 mb-2 border-b border-zinc-100 dark:border-[#20232b]">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Despesas por categoria
            </h3>
            <p className="text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 truncate">
              Toque em uma categoria para filtrar
            </p>
          </div>

          <span className="text-[11px] sm:text-xs font-medium text-zinc-500 dark:text-zinc-400 shrink-0">
            {pieData.length} {pieData.length === 1 ? 'cat.' : 'cats.'}
          </span>
        </div>

        {pieData.length > 0 ? (
          <div className="relative h-56 sm:h-68 flex items-center justify-center my-1 sm:my-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius="58%"
                  outerRadius="84%"
                  paddingAngle={2}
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

            {/* Centered Donut Summary */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-4">
              <span className="text-[11px] font-medium text-zinc-400 dark:text-zinc-500">
                Total
              </span>
              <span className="text-sm sm:text-lg font-semibold font-mono-numbers text-zinc-900 dark:text-zinc-100">
                {formatCurrency(currentMonthExpense)}
              </span>
            </div>
          </div>
        ) : (
          <div className="h-52 sm:h-68 flex flex-col items-center justify-center text-zinc-400 dark:text-zinc-500 text-xs gap-2">
            <CircleEllipsis className="w-7 h-7 opacity-40" />
            <span>Nenhuma fatura registrada no período.</span>
          </div>
        )}

        {/* Category Legend Chips */}
        <div className="pt-3.5 sm:pt-4 border-t border-zinc-100 dark:border-[#20232b] flex sm:flex-wrap gap-1.5 overflow-x-auto sm:overflow-visible no-scrollbar pb-0.5">
          {pieData.map((entry, index) => {
            const pct = currentMonthExpense > 0 ? ((entry.value / currentMonthExpense) * 100).toFixed(0) : '0';
            return (
              <button
                key={index}
                type="button"
                onClick={() => onNavigateToCategory?.(entry.id || entry.name)}
                className="shrink-0 bg-zinc-50 dark:bg-[#181b21] px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 sm:gap-2 text-xs border border-zinc-200/80 dark:border-[#272a34] hover:border-zinc-300 dark:hover:border-[#363a47] transition-colors cursor-pointer"
                title={`Filtrar ${entry.name}`}
              >
                <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: entry.color }} />
                <span className="font-medium text-zinc-800 dark:text-zinc-200 truncate max-w-28 sm:max-w-32">
                  {entry.name}
                </span>
                <span className="font-mono-numbers text-[11px] text-zinc-500 dark:text-zinc-400">
                  {pct}%
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 6-Month Dual Bar Chart */}
      <div className="lg:col-span-5 bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl shadow-[0_1px_3px_rgba(15,23,42,0.05),0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none p-4 sm:p-6 flex flex-col justify-between">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3.5 sm:pb-4 mb-2 border-b border-zinc-100 dark:border-[#20232b]">
          <div>
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Evolução semestral
            </h3>
            <p className="text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Receitas e despesas dos últimos 6 meses
            </p>
          </div>

          <div className="flex items-center gap-3 text-[11px] font-medium text-zinc-600 dark:text-zinc-400">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              Receitas
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-rose-500" />
              Faturas
            </span>
          </div>
        </div>

        <div className="h-56 sm:h-68 my-1 sm:my-2">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={barData} margin={{ top: 12, right: 8, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--chart-grid)" />
              <XAxis
                dataKey="name"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: 'var(--chart-text)', fontWeight: 500 }}
                dy={8}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: 'var(--chart-text)', fontWeight: 500 }}
                tickFormatter={(val) => formatCompactCurrency(Number(val))}
              />
              <Tooltip
                cursor={{ fill: 'rgba(76, 110, 245, 0.06)' }}
                content={<CustomTooltip />}
              />
              <Bar
                dataKey="Receitas"
                name="Receitas"
                fill="#059669"
                radius={[5, 5, 0, 0]}
                maxBarSize={18}
              />
              <Bar
                dataKey="Faturas"
                name="Faturas"
                fill="#e11d48"
                radius={[5, 5, 0, 0]}
                maxBarSize={18}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="pt-4 border-t border-zinc-100 dark:border-[#20232b] flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
          <span>Média mensal (3m)</span>
          <span className="font-semibold font-mono-numbers text-zinc-900 dark:text-zinc-100">
            {formatCurrency(previousMonthsAverageExpense)}
          </span>
        </div>
      </div>
    </div>
  );
};
