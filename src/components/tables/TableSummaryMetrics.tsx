import { useRef } from 'react';
import { formatCurrency } from '../../lib/utils';
import {
  useAnimatedNumber,
  useProgressBarsReveal,
  useStaggerReveal,
} from '../../hooks/useAnime';
import { pulseElement } from '../../lib/animeEffects';

export interface ExpenseSummaryMetricsData {
  total: number;
  paid: number;
  pending: number;
  overdue: number;
  totalCount: number;
  paidCount: number;
  pendingCount: number;
  overdueCount: number;
  paidPercentage: number;
  pendingPercentage: number;
  overduePercentage: number;
}

interface ExpenseSummaryMetricsProps {
  metrics: ExpenseSummaryMetricsData;
  statusFilter: string;
  onStatusFilterChange: (status: string) => void;
}

export function ExpenseSummaryMetrics({
  metrics,
  statusFilter,
  onStatusFilterChange,
}: ExpenseSummaryMetricsProps) {
  const gridRef = useRef<HTMLDivElement>(null);
  const animatedTotal = useAnimatedNumber(metrics.total);
  const animatedPaid = useAnimatedNumber(metrics.paid);
  const animatedPending = useAnimatedNumber(metrics.pending);
  const animatedOverdue = useAnimatedNumber(metrics.overdue);

  useStaggerReveal(gridRef, '[data-anime-metric]', [], {
    delayStep: 75,
    duration: 580,
    translateY: 16,
    blurPx: 8,
  });
  useProgressBarsReveal(gridRef, [metrics.paidPercentage, metrics.pendingPercentage, metrics.overduePercentage]);

  return (
    <div ref={gridRef} className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5 print:hidden">
      {/* Card 1: Total Faturas */}
      <div
        data-anime-metric
        role="button"
        tabIndex={0}
        aria-pressed={statusFilter === 'all'}
        onClick={(e) => {
          pulseElement(e.currentTarget, 'subtle');
          onStatusFilterChange('all');
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onStatusFilterChange('all');
          }
        }}
        className={`card-hover-fx bg-(--surface-card) border rounded-2xl p-3.5 sm:p-4.5 min-h-29 flex flex-col justify-between group cursor-pointer shadow-2xs ${
          statusFilter === 'all'
            ? 'border-indigo-500 ring-2 ring-indigo-500/15'
            : 'border-(--border-hairline)'
        }`}
        title="Exibir todas as faturas"
      >
        <div>
          <div className="flex items-center justify-between gap-1.5 mb-1.5">
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 truncate">Total em faturas</p>
            <span className="text-[10.5px] font-medium text-zinc-400 dark:text-zinc-500 font-mono-numbers shrink-0">
              {metrics.totalCount}
            </span>
          </div>
          <p className="text-base sm:text-xl font-semibold text-zinc-900 dark:text-zinc-100 font-mono-numbers tracking-tight truncate">
            {formatCurrency(animatedTotal)}
          </p>
        </div>
        <div className="mt-2.5 pt-2 border-t border-(--border-hairline) flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
          <span className="truncate">{metrics.totalCount} despesas</span>
          <span
            className={`font-medium shrink-0 ml-1 ${
              statusFilter === 'all'
                ? 'text-indigo-600 dark:text-indigo-400'
                : 'text-zinc-600 dark:text-zinc-300'
            }`}
          >
            {statusFilter === 'all' ? 'Ativo' : 'Todas'}
          </span>
        </div>
      </div>

      {/* Card 2: Pagas */}
      <div
        data-anime-metric
        role="button"
        tabIndex={0}
        aria-pressed={statusFilter === 'paid'}
        onClick={(e) => {
          pulseElement(e.currentTarget, 'subtle');
          onStatusFilterChange(statusFilter === 'paid' ? 'all' : 'paid');
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onStatusFilterChange(statusFilter === 'paid' ? 'all' : 'paid');
          }
        }}
        className={`card-hover-fx bg-(--surface-card) border rounded-2xl p-3.5 sm:p-4.5 min-h-29 flex flex-col justify-between group cursor-pointer shadow-2xs ${
          statusFilter === 'paid'
            ? 'border-emerald-500 ring-2 ring-emerald-500/15'
            : 'border-(--border-hairline)'
        }`}
        title="Filtrar faturas pagas"
      >
        <div>
          <div className="flex items-center justify-between gap-1.5 mb-1.5">
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 truncate">Pagas</p>
            <span className="text-[10.5px] font-medium text-emerald-700 dark:text-emerald-400 font-mono-numbers shrink-0">
              {metrics.paidCount} ({metrics.paidPercentage.toFixed(0)}%)
            </span>
          </div>
          <p className="text-base sm:text-xl font-semibold text-emerald-600 dark:text-emerald-400 font-mono-numbers tracking-tight truncate">
            {formatCurrency(animatedPaid)}
          </p>
        </div>
        <div className="mt-2.5 pt-2 border-t border-(--border-hairline) space-y-1.5">
          <div className="w-full h-1.5 bg-zinc-100 dark:bg-white/8 rounded-full overflow-hidden">
            <div
              data-anime-progress
              className="h-full bg-emerald-500 rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, metrics.paidPercentage)}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
            <span className="truncate">{metrics.paidPercentage.toFixed(0)}% quitado</span>
            <span
              className={`font-medium shrink-0 ml-1 ${
                statusFilter === 'paid'
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-zinc-600 dark:text-zinc-300'
              }`}
            >
              {statusFilter === 'paid' ? 'Ativo' : 'Filtrar'}
            </span>
          </div>
        </div>
      </div>

      {/* Card 3: Pendentes */}
      <div
        data-anime-metric
        role="button"
        tabIndex={0}
        aria-pressed={statusFilter === 'pending'}
        onClick={(e) => {
          pulseElement(e.currentTarget, 'subtle');
          onStatusFilterChange(statusFilter === 'pending' ? 'all' : 'pending');
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onStatusFilterChange(statusFilter === 'pending' ? 'all' : 'pending');
          }
        }}
        className={`card-hover-fx bg-(--surface-card) border rounded-2xl p-3.5 sm:p-4.5 min-h-29 flex flex-col justify-between group cursor-pointer shadow-2xs ${
          statusFilter === 'pending'
            ? 'border-amber-500 ring-2 ring-amber-500/15'
            : 'border-(--border-hairline)'
        }`}
        title="Filtrar faturas pendentes"
      >
        <div>
          <div className="flex items-center justify-between gap-1.5 mb-1.5">
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 truncate">Pendentes</p>
            <span className="text-[10.5px] font-medium text-amber-700 dark:text-amber-400 font-mono-numbers shrink-0">
              {metrics.pendingCount}
            </span>
          </div>
          <p className="text-base sm:text-xl font-semibold text-amber-600 dark:text-amber-400 font-mono-numbers tracking-tight truncate">
            {formatCurrency(animatedPending)}
          </p>
        </div>
        <div className="mt-2.5 pt-2 border-t border-(--border-hairline) space-y-1.5">
          <div className="w-full h-1.5 bg-zinc-100 dark:bg-white/8 rounded-full overflow-hidden">
            <div
              data-anime-progress
              className="h-full bg-amber-500 rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, metrics.pendingPercentage)}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
            <span className="truncate">{metrics.pendingPercentage.toFixed(0)}% aberto</span>
            <span
              className={`font-medium shrink-0 ml-1 ${
                statusFilter === 'pending'
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-zinc-600 dark:text-zinc-300'
              }`}
            >
              {statusFilter === 'pending' ? 'Ativo' : 'Filtrar'}
            </span>
          </div>
        </div>
      </div>

      {/* Card 4: Atrasadas */}
      <div
        data-anime-metric
        role="button"
        tabIndex={0}
        aria-pressed={statusFilter === 'overdue'}
        onClick={(e) => {
          pulseElement(e.currentTarget, 'subtle');
          onStatusFilterChange(statusFilter === 'overdue' ? 'all' : 'overdue');
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onStatusFilterChange(statusFilter === 'overdue' ? 'all' : 'overdue');
          }
        }}
        className={`card-hover-fx bg-(--surface-card) border rounded-2xl p-3.5 sm:p-4.5 min-h-29 flex flex-col justify-between group cursor-pointer shadow-2xs ${
          statusFilter === 'overdue'
            ? 'border-rose-500 ring-2 ring-rose-500/20'
            : metrics.overdueCount > 0
              ? 'border-rose-500/35'
              : 'border-(--border-hairline)'
        }`}
        title="Filtrar apenas faturas vencidas e ainda não pagas"
      >
        <div>
          <div className="flex items-center justify-between gap-1.5 mb-1.5">
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 truncate">Atrasadas</p>
            <span
              className={`text-[10.5px] font-semibold font-mono-numbers shrink-0 px-1.5 py-0.5 rounded-md ${
                metrics.overdueCount > 0
                  ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                  : 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400'
              }`}
            >
              {metrics.overdueCount > 0 ? `${metrics.overdueCount} venc.` : 'Em dia'}
            </span>
          </div>
          <p
            className={`text-base sm:text-xl font-semibold font-mono-numbers tracking-tight truncate ${
              metrics.overdueCount > 0
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-emerald-600 dark:text-emerald-400'
            }`}
          >
            {formatCurrency(animatedOverdue)}
          </p>
        </div>
        <div className="mt-2.5 pt-2 border-t border-(--border-hairline) space-y-1.5">
          <div className="w-full h-1.5 bg-zinc-100 dark:bg-white/8 rounded-full overflow-hidden">
            <div
              data-anime-progress
              className={`h-full rounded-full transition-all duration-500 ${
                metrics.overdueCount > 0 ? 'bg-rose-500' : 'bg-emerald-500'
              }`}
              style={{
                width: `${metrics.overdueCount > 0 ? Math.min(100, Math.max(8, metrics.overduePercentage)) : 100}%`,
              }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
            <span className="truncate">
              {metrics.overdueCount > 0
                ? `${metrics.overduePercentage.toFixed(0)}% do período`
                : 'Nenhuma atrasada'}
            </span>
            <span
              className={`font-medium shrink-0 ml-1 ${
                statusFilter === 'overdue'
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-zinc-600 dark:text-zinc-300'
              }`}
            >
              {statusFilter === 'overdue' ? 'Ativo' : 'Filtrar'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export interface IncomeSummaryMetricsData {
  dueTotal: number;
  dueCount: number;
  upcomingTotal: number;
  upcomingCount: number;
  expectedTotal: number;
  totalCount: number;
  fixedCount: number;
  fixedTotal: number;
  duePercentage: number;
  upcomingPercentage: number;
}

interface IncomeSummaryMetricsProps {
  metrics: IncomeSummaryMetricsData;
  statusFilter: 'all' | 'due' | 'upcoming';
  onStatusFilterChange: (status: 'all' | 'due' | 'upcoming') => void;
  isFixedFilterActive?: boolean;
  onToggleFixedFilter?: () => void;
}

export function IncomeSummaryMetrics({
  metrics,
  statusFilter,
  onStatusFilterChange,
  isFixedFilterActive = false,
  onToggleFixedFilter,
}: IncomeSummaryMetricsProps) {
  const gridRef = useRef<HTMLDivElement>(null);
  const fixedPercentage =
    metrics.expectedTotal > 0 ? (metrics.fixedTotal / metrics.expectedTotal) * 100 : 0;

  const animatedDue = useAnimatedNumber(metrics.dueTotal);
  const animatedUpcoming = useAnimatedNumber(metrics.upcomingTotal);
  const animatedFixed = useAnimatedNumber(metrics.fixedTotal);
  const animatedExpected = useAnimatedNumber(metrics.expectedTotal);

  useStaggerReveal(gridRef, '[data-anime-income-metric]', [], {
    delayStep: 75,
    duration: 580,
    translateY: 16,
    blurPx: 8,
  });
  useProgressBarsReveal(gridRef, [metrics.duePercentage, metrics.upcomingPercentage, fixedPercentage]);

  return (
    <div ref={gridRef} className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5 print:hidden">
      {/* Card 1: Receitas Recebidas / Vencidas */}
      <div
        data-anime-income-metric
        role="button"
        tabIndex={0}
        aria-pressed={statusFilter === 'due'}
        onClick={(e) => {
          pulseElement(e.currentTarget, 'subtle');
          onStatusFilterChange(statusFilter === 'due' ? 'all' : 'due');
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onStatusFilterChange(statusFilter === 'due' ? 'all' : 'due');
          }
        }}
        className={`card-hover-fx bg-(--surface-card) border rounded-2xl p-3.5 sm:p-4.5 min-h-29 flex flex-col justify-between group cursor-pointer shadow-2xs ${
          statusFilter === 'due'
            ? 'border-emerald-500 ring-2 ring-emerald-500/15'
            : 'border-(--border-hairline)'
        }`}
        title="Filtrar apenas receitas já vencidas / recebidas"
      >
        <div>
          <div className="flex items-center justify-between gap-1.5 mb-1.5">
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 truncate">Recebidas</p>
            <span className="text-[10.5px] font-medium text-emerald-700 dark:text-emerald-400 font-mono-numbers shrink-0">
              {metrics.dueCount} ({metrics.duePercentage.toFixed(0)}%)
            </span>
          </div>
          <p className="text-base sm:text-xl font-semibold text-emerald-600 dark:text-emerald-400 font-mono-numbers tracking-tight truncate">
            +{formatCurrency(animatedDue)}
          </p>
        </div>
        <div className="mt-2.5 pt-2 border-t border-(--border-hairline) space-y-1.5">
          <div className="w-full h-1.5 bg-zinc-100 dark:bg-white/8 rounded-full overflow-hidden">
            <div
              data-anime-progress
              className="h-full bg-emerald-500 rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, metrics.duePercentage)}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
            <span className="truncate">No saldo</span>
            <span
              className={`font-medium shrink-0 ml-1 ${
                statusFilter === 'due'
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-zinc-600 dark:text-zinc-300'
              }`}
            >
              {statusFilter === 'due' ? 'Ativo' : 'Filtrar'}
            </span>
          </div>
        </div>
      </div>

      {/* Card 2: Receitas A Vencer */}
      <div
        data-anime-income-metric
        role="button"
        tabIndex={0}
        aria-pressed={statusFilter === 'upcoming'}
        onClick={(e) => {
          pulseElement(e.currentTarget, 'subtle');
          onStatusFilterChange(statusFilter === 'upcoming' ? 'all' : 'upcoming');
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onStatusFilterChange(statusFilter === 'upcoming' ? 'all' : 'upcoming');
          }
        }}
        className={`card-hover-fx bg-(--surface-card) border rounded-2xl p-3.5 sm:p-4.5 min-h-29 flex flex-col justify-between group cursor-pointer shadow-2xs ${
          statusFilter === 'upcoming'
            ? 'border-sky-500 ring-2 ring-sky-500/15'
            : 'border-(--border-hairline)'
        }`}
        title="Filtrar apenas receitas futuras que ainda vão vencer"
      >
        <div>
          <div className="flex items-center justify-between gap-1.5 mb-1.5">
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 truncate">A vencer</p>
            <span className="text-[10.5px] font-medium text-sky-700 dark:text-sky-400 font-mono-numbers shrink-0">
              {metrics.upcomingCount} ({metrics.upcomingPercentage.toFixed(0)}%)
            </span>
          </div>
          <p className="text-base sm:text-xl font-semibold text-sky-600 dark:text-sky-400 font-mono-numbers tracking-tight truncate">
            +{formatCurrency(animatedUpcoming)}
          </p>
        </div>
        <div className="mt-2.5 pt-2 border-t border-(--border-hairline) space-y-1.5">
          <div className="w-full h-1.5 bg-zinc-100 dark:bg-white/8 rounded-full overflow-hidden">
            <div
              data-anime-progress
              className="h-full bg-sky-500 rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, metrics.upcomingPercentage)}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
            <span className="truncate">Agendadas</span>
            <span
              className={`font-medium shrink-0 ml-1 ${
                statusFilter === 'upcoming'
                  ? 'text-sky-600 dark:text-sky-400'
                  : 'text-zinc-600 dark:text-zinc-300'
              }`}
            >
              {statusFilter === 'upcoming' ? 'Ativo' : 'Filtrar'}
            </span>
          </div>
        </div>
      </div>

      {/* Card 3: Recorrentes / Fixas */}
      <div
        data-anime-income-metric
        role="button"
        tabIndex={0}
        aria-pressed={isFixedFilterActive}
        onClick={(e) => {
          pulseElement(e.currentTarget, 'subtle');
          onToggleFixedFilter?.();
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onToggleFixedFilter?.();
          }
        }}
        className={`card-hover-fx bg-(--surface-card) border rounded-2xl p-3.5 sm:p-4.5 min-h-29 flex flex-col justify-between group cursor-pointer shadow-2xs ${
          isFixedFilterActive
            ? 'border-violet-500 ring-2 ring-violet-500/15'
            : 'border-(--border-hairline)'
        }`}
        title="Filtrar apenas receitas recorrentes/fixas"
      >
        <div>
          <div className="flex items-center justify-between gap-1.5 mb-1.5">
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 truncate">Recorrentes</p>
            <span className="text-[10.5px] font-medium text-violet-700 dark:text-violet-400 font-mono-numbers shrink-0">
              {metrics.fixedCount} fixa{metrics.fixedCount === 1 ? '' : 's'}
            </span>
          </div>
          <p className="text-base sm:text-xl font-semibold text-violet-600 dark:text-violet-400 font-mono-numbers tracking-tight truncate">
            +{formatCurrency(animatedFixed)}
          </p>
        </div>
        <div className="mt-2.5 pt-2 border-t border-(--border-hairline) space-y-1.5">
          <div className="w-full h-1.5 bg-zinc-100 dark:bg-white/8 rounded-full overflow-hidden">
            <div
              data-anime-progress
              className="h-full bg-violet-500 rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, fixedPercentage)}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
            <span className="truncate">{fixedPercentage.toFixed(0)}% da renda</span>
            <span
              className={`font-medium shrink-0 ml-1 ${
                isFixedFilterActive
                  ? 'text-violet-600 dark:text-violet-400'
                  : 'text-zinc-600 dark:text-zinc-300'
              }`}
            >
              {isFixedFilterActive ? 'Ativo' : 'Filtrar'}
            </span>
          </div>
        </div>
      </div>

      {/* Card 4: Total Previsto no Período */}
      <div
        data-anime-income-metric
        role="button"
        tabIndex={0}
        aria-pressed={statusFilter === 'all' && !isFixedFilterActive}
        onClick={(e) => {
          pulseElement(e.currentTarget, 'subtle');
          onStatusFilterChange('all');
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onStatusFilterChange('all');
          }
        }}
        className={`card-hover-fx bg-(--surface-card) border rounded-2xl p-3.5 sm:p-4.5 min-h-29 flex flex-col justify-between group cursor-pointer shadow-2xs ${
          statusFilter === 'all' && !isFixedFilterActive
            ? 'border-indigo-500 ring-2 ring-indigo-500/15'
            : 'border-(--border-hairline)'
        }`}
        title="Exibir todas as receitas do período"
      >
        <div>
          <div className="flex items-center justify-between gap-1.5 mb-1.5">
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 truncate">
              Total previsto
            </p>
            <span className="text-[10.5px] font-medium text-zinc-400 dark:text-zinc-500 font-mono-numbers shrink-0">
              {metrics.totalCount}
            </span>
          </div>
          <p className="text-base sm:text-xl font-semibold text-zinc-900 dark:text-zinc-100 font-mono-numbers tracking-tight truncate">
            +{formatCurrency(animatedExpected)}
          </p>
        </div>
        <div className="mt-2.5 pt-2 border-t border-(--border-hairline) flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
          <span className="truncate">
            {metrics.totalCount} entrada{metrics.totalCount !== 1 ? 's' : ''}
          </span>
          <span
            className={`font-medium shrink-0 ml-1 ${
              statusFilter === 'all' && !isFixedFilterActive
                ? 'text-indigo-600 dark:text-indigo-400'
                : 'text-zinc-600 dark:text-zinc-300'
            }`}
          >
            {statusFilter === 'all' && !isFixedFilterActive ? 'Todas' : 'Mostrar todas'}
          </span>
        </div>
      </div>
    </div>
  );
}
