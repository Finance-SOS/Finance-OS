import React from 'react';
import {
  ShoppingBag,
  TrendingUp,
  AlertTriangle,
  Layers,
  ShieldCheck,
  DollarSign,
} from 'lucide-react';
import type { MonthlyForecastPoint } from '../../lib/futurePurchases';
import { formatCurrency } from '../../lib/utils';

export interface PlanningKpis {
  plannedCount: number;
  simulatedCount: number;
  totalPlannedValue: number;
  totalSimulatedValue: number;
  maxMonthlySimulatedImpact: number;
  avgFreeBalanceAfter: number;
  negativeMonths: MonthlyForecastPoint[];
  tightMonths: MonthlyForecastPoint[];
  viability: 'comfortable' | 'tight' | 'exceeded' | 'no_income';
}

interface PlanningSummaryKPIsProps {
  kpis: PlanningKpis;
  horizonMonths: 6 | 12;
}

export function PlanningSummaryKPIs({ kpis, horizonMonths }: PlanningSummaryKPIsProps) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
      {/* Card 1: Total Planejado */}
      <div className="bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl p-3.5 sm:p-5 shadow-2xs flex flex-col justify-between min-w-0">
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-[11px] sm:text-xs font-medium text-zinc-500 dark:text-zinc-400 truncate">
            Compras simuladas
          </span>
          <ShoppingBag className="w-4 h-4 text-zinc-400 shrink-0" />
        </div>
        <div className="mt-2">
          <div className="text-base sm:text-2xl font-semibold text-zinc-900 dark:text-zinc-100 tracking-tight font-mono-numbers truncate">
            {formatCurrency(kpis.totalSimulatedValue)}
          </div>
          <p className="text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400 mt-1 truncate">
            {kpis.simulatedCount} de {kpis.plannedCount} ativas
          </p>
        </div>
      </div>

      {/* Card 2: Impacto Mensal Máximo */}
      <div className="bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl p-3.5 sm:p-5 shadow-2xs flex flex-col justify-between min-w-0">
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-[11px] sm:text-xs font-medium text-zinc-500 dark:text-zinc-400 truncate">
            Pico mensal
          </span>
          <Layers className="w-4 h-4 text-zinc-400 shrink-0" />
        </div>
        <div className="mt-2">
          <div className="text-base sm:text-2xl font-semibold text-zinc-900 dark:text-zinc-100 tracking-tight font-mono-numbers truncate">
            +{formatCurrency(kpis.maxMonthlySimulatedImpact)}
          </div>
          <p className="text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400 mt-1 truncate">
            Maior parcela ({horizonMonths}m)
          </p>
        </div>
      </div>

      {/* Card 3: Folga Orçamentária Média */}
      <div className="bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl p-3.5 sm:p-5 shadow-2xs flex flex-col justify-between min-w-0">
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-[11px] sm:text-xs font-medium text-zinc-500 dark:text-zinc-400 truncate">
            Saldo livre ({horizonMonths}m)
          </span>
          <TrendingUp className="w-4 h-4 text-zinc-400 shrink-0" />
        </div>
        <div className="mt-2">
          <div
            className={`text-base sm:text-2xl font-semibold tracking-tight font-mono-numbers truncate ${
              kpis.avgFreeBalanceAfter >= 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {formatCurrency(kpis.avgFreeBalanceAfter)}
          </div>
          <p className="text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400 mt-1 truncate">
            Média mensal livre
          </p>
        </div>
      </div>

      {/* Card 4: Diagnóstico */}
      <div
        className={`rounded-2xl p-3.5 sm:p-5 border shadow-2xs flex flex-col justify-between min-w-0 ${
          kpis.viability === 'comfortable'
            ? 'bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/50'
            : kpis.viability === 'tight'
            ? 'bg-amber-50/60 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800/50'
            : kpis.viability === 'exceeded'
            ? 'bg-rose-50/60 dark:bg-rose-950/20 border-rose-200 dark:border-rose-800/50'
            : 'bg-white dark:bg-[#13151a] border-zinc-200 dark:border-[#242730]'
        }`}
      >
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-[11px] sm:text-xs font-medium text-zinc-500 dark:text-zinc-400 truncate">
            Viabilidade
          </span>
          {kpis.viability === 'comfortable' && <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />}
          {kpis.viability === 'tight' && <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />}
          {kpis.viability === 'exceeded' && <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />}
          {kpis.viability === 'no_income' && <DollarSign className="w-4 h-4 text-zinc-400 shrink-0" />}
        </div>
        <div className="mt-2">
          <div className="text-xs sm:text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
            {kpis.viability === 'comfortable' && 'Cabe no orçamento'}
            {kpis.viability === 'tight' && 'Margem apertada'}
            {kpis.viability === 'exceeded' && `Excedido (${kpis.negativeMonths.length}m)`}
            {kpis.viability === 'no_income' && 'Defina renda base'}
          </div>
          <p className="text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400 mt-1 line-clamp-2">
            {kpis.viability === 'comfortable' &&
              'As compras respeitam a receita projetada.'}
            {kpis.viability === 'tight' &&
              `Acima de 85% em ${kpis.tightMonths.map(m => m.label).join(', ')}.`}
            {kpis.viability === 'exceeded' &&
              `Saldo negativo em ${kpis.negativeMonths.map(m => m.label).join(', ')}.`}
            {kpis.viability === 'no_income' &&
              'Informe sua receita estimada abaixo.'}
          </p>
        </div>
      </div>
    </div>
  );
}
