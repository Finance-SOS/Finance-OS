import React from 'react';
import { Plus } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
} from 'recharts';
import type { MonthlyForecastPoint } from '../../lib/futurePurchases';
import { formatCurrency, formatCompactCurrency } from '../../lib/utils';

export function ForecastTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: MonthlyForecastPoint }>;
}) {
  if (!active || !payload || !payload.length) return null;
  const point = payload[0].payload;
  return (
    <div className="bg-white/95 dark:bg-[#13151a]/95 backdrop-blur-md border border-zinc-200 dark:border-[#2f333e] rounded-2xl p-3.5 shadow-xl text-xs space-y-2 min-w-56">
      <div className="font-semibold text-zinc-900 dark:text-white border-b border-zinc-100 dark:border-[#242730] pb-1.5 flex items-center justify-between">
        <span>{point.fullLabel}</span>
        <span className="text-[10px] px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-[#1c2028] text-zinc-600 dark:text-zinc-300">
          {point.commitmentPercentage.toFixed(0)}% da renda
        </span>
      </div>
      <div className="space-y-1 font-semibold">
        <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
          <span>Receita Prevista:</span>
          <span>{formatCurrency(point.projectedIncome)}</span>
        </div>
        <div className="flex justify-between text-zinc-600 dark:text-zinc-300">
          <span>Já Comprometido:</span>
          <span>{formatCurrency(point.committedExpenses)}</span>
        </div>
        <div className="flex justify-between text-violet-600 dark:text-violet-400 font-bold">
          <span>+ Compras Futuras:</span>
          <span>{formatCurrency(point.simulatedPurchasesAmount)}</span>
        </div>
        <div className="border-t border-zinc-100 dark:border-[#242730] pt-1.5 flex justify-between font-semibold">
          <span className="text-zinc-700 dark:text-zinc-200">Saldo Livre Final:</span>
          <span
            className={
              point.freeBalanceAfterSimulation >= 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }
          >
            {formatCurrency(point.freeBalanceAfterSimulation)}
          </span>
        </div>
      </div>
      {point.activePlannedItems.length > 0 && (
        <div className="pt-1 border-t border-zinc-100 dark:border-[#242730]">
          <p className="text-[10px] font-semibold uppercase text-violet-500 mb-1">
            Compras neste mês:
          </p>
          <div className="space-y-0.5 max-h-28 overflow-y-auto">
            {point.activePlannedItems.map((ap) => (
              <div key={ap.id} className="flex justify-between text-[11px] text-zinc-600 dark:text-zinc-300">
                <span className="truncate max-w-36">
                  • {ap.title}{' '}
                  {ap.totalInstallments > 1 ? `(${ap.installmentNumber}/${ap.totalInstallments})` : ''}
                </span>
                <span className="font-bold">{formatCurrency(ap.monthlyImpact)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

interface PlanningForecastChartProps {
  forecastPoints: MonthlyForecastPoint[];
  fallbackMonthlyIncome: number;
  customBaseIncome: string;
  onBaseIncomeChange: (value: string) => void;
  horizonMonths: 6 | 12;
  onHorizonChange: (months: 6 | 12) => void;
  onNewPurchase: () => void;
}

export function PlanningForecastChart({
  forecastPoints,
  fallbackMonthlyIncome,
  customBaseIncome,
  onBaseIncomeChange,
  horizonMonths,
  onHorizonChange,
  onNewPurchase,
}: PlanningForecastChartProps) {
  return (
    <div className="bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl p-4 sm:p-6 shadow-2xs">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 sm:gap-4 pb-4 sm:pb-5 border-b border-zinc-100 dark:border-[#20232b]">
        <div>
          <h3 className="text-sm sm:text-base font-semibold text-zinc-900 dark:text-zinc-100">
            Projeção dos próximos meses
          </h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Compare o que já está comprometido com o impacto das compras planejadas
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Base Monthly Income Input */}
          <div className="flex-1 sm:flex-initial flex items-center justify-between gap-2 bg-zinc-50 dark:bg-[#181b21] border border-zinc-200 dark:border-[#272a34] rounded-xl px-3 py-1.5">
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
              Renda base:
            </span>
            <input
              type="number"
              min="0"
              step="100"
              placeholder={fallbackMonthlyIncome > 0 ? String(Math.round(fallbackMonthlyIncome)) : 'Ex: 5000'}
              value={customBaseIncome}
              onChange={e => onBaseIncomeChange(e.target.value)}
              className="w-20 sm:w-24 text-right sm:text-left bg-transparent text-xs font-semibold font-mono-numbers text-zinc-900 dark:text-zinc-100 outline-none"
              title="Receita mensal usada como referência nos meses futuros sem receita cadastrada"
            />
          </div>

          {/* Horizon Selector */}
          <div className="flex items-center bg-zinc-100 dark:bg-[#181b21] border border-zinc-200 dark:border-[#272a34] rounded-xl p-0.5">
            <button
              type="button"
              onClick={() => onHorizonChange(6)}
              className={`px-2.5 sm:px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                horizonMonths === 6
                  ? 'bg-white dark:bg-[#242730] text-zinc-900 dark:text-white shadow-2xs'
                  : 'text-zinc-500 dark:text-zinc-400'
              }`}
            >
              6m
            </button>
            <button
              type="button"
              onClick={() => onHorizonChange(12)}
              className={`px-2.5 sm:px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                horizonMonths === 12
                  ? 'bg-white dark:bg-[#242730] text-zinc-900 dark:text-white shadow-2xs'
                  : 'text-zinc-500 dark:text-zinc-400'
              }`}
            >
              12m
            </button>
          </div>

          {/* Primary CTA */}
          <button
            type="button"
            onClick={onNewPurchase}
            className="w-full sm:w-auto flex items-center justify-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-xs font-medium cursor-pointer transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nova compra</span>
          </button>
        </div>
      </div>

      {/* Stacked Bar Chart */}
      <div className="h-56 sm:h-72 w-full mt-4 sm:mt-5">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={forecastPoints} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148, 163, 184, 0.15)" />
            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 11, fontWeight: 700, fill: '#94a3b8' }}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 11, fontWeight: 700, fill: '#94a3b8' }}
              tickFormatter={(v) => formatCompactCurrency(Number(v))}
            />
            <Tooltip
              cursor={{ fill: 'rgba(99, 102, 241, 0.06)' }}
              content={<ForecastTooltip />}
            />
            {fallbackMonthlyIncome > 0 && (
              <ReferenceLine
                y={fallbackMonthlyIncome}
                stroke="#10b981"
                strokeDasharray="4 4"
                label={{
                  value: 'Renda Base',
                  position: 'insideTopRight',
                  fill: '#10b981',
                  fontSize: 10,
                  fontWeight: 800,
                }}
              />
            )}
            <Bar
              dataKey="committedExpenses"
              name="Despesas Já Comprometidas"
              stackId="expenses"
              fill="#6366f1"
              radius={[0, 0, 6, 6]}
              maxBarSize={48}
            />
            <Bar
              dataKey="simulatedPurchasesAmount"
              name="+ Compras Planejadas (Simulação)"
              stackId="expenses"
              fill="#a855f7"
              radius={[8, 8, 0, 0]}
              maxBarSize={48}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Monthly Timeline Cards Strip */}
      <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {forecastPoints.map(point => {
          const isNegative = point.projectedIncome > 0 && point.freeBalanceAfterSimulation < 0;
          return (
            <div
              key={point.monthKey}
              className={`rounded-2xl p-3.5 border transition-all ${
                isNegative
                  ? 'bg-rose-500/5 dark:bg-rose-950/20 border-rose-500/40'
                  : point.simulatedPurchasesAmount > 0
                  ? 'bg-violet-500/5 dark:bg-violet-950/15 border-violet-500/30'
                  : 'bg-zinc-50/70 dark:bg-[#13151a]/50 border-zinc-200/70 dark:border-[#242730]'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-zinc-900 dark:text-white">{point.label}</span>
                <span
                  className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-md ${
                    isNegative
                      ? 'bg-rose-500/20 text-rose-600 dark:text-rose-300'
                      : 'bg-zinc-200/70 dark:bg-[#1c2028] text-zinc-600 dark:text-zinc-400'
                  }`}
                >
                  {point.commitmentPercentage.toFixed(0)}%
                </span>
              </div>

              <div className="space-y-1 text-[11px]">
                <div className="flex justify-between text-zinc-500 dark:text-zinc-400">
                  <span>Atual:</span>
                  <span className="font-bold text-zinc-700 dark:text-zinc-200">
                    {formatCurrency(point.committedExpenses)}
                  </span>
                </div>
                <div className="flex justify-between text-violet-600 dark:text-violet-400">
                  <span>+ Futuras:</span>
                  <span className="font-semibold">{formatCurrency(point.simulatedPurchasesAmount)}</span>
                </div>
                <div className="pt-1 border-t border-zinc-200/60 dark:border-[#242730] flex justify-between font-semibold">
                  <span className="text-zinc-500 dark:text-zinc-400">Livre:</span>
                  <span
                    className={
                      point.freeBalanceAfterSimulation >= 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }
                  >
                    {formatCurrency(point.freeBalanceAfterSimulation)}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
