import React, { useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  CalendarRange,
  Sparkles,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Repeat,
  ArrowUpRight,
} from 'lucide-react';
import { Transaction } from '../../types';
import {
  buildInstallmentsTimeline,
  MonthlyCommitmentPoint,
} from '../../lib/installmentsTimeline';
import { formatCurrency, formatCompactCurrency } from '../../lib/utils';
import {
  useSettings,
  getCategoryColor,
  getCategoryLabel,
  resolveCategoryKey,
} from '../../lib/settings';

interface InstallmentsTimelineCardProps {
  allExpenses: Transaction[];
  selectedYear: number;
  selectedMonth: number;
  onNavigateToTransactions?: (filters?: {
    status?: string;
    category?: string;
    folder?: string;
  }) => void;
}

interface TimelineTooltipProps {
  active?: boolean;
  payload?: Array<{
    payload?: MonthlyCommitmentPoint;
  }>;
}

const TimelineTooltip: React.FC<TimelineTooltipProps> = ({ active, payload }) => {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload;
  if (!point) return null;

  const visibleEndings = point.endingDescriptions.slice(0, 4);
  const extraEndings = Math.max(0, point.endingDescriptions.length - visibleEndings.length);

  return (
    <div className="bg-(--tooltip-bg) text-white px-3.5 py-3 rounded-2xl shadow-xl border border-(--tooltip-border) text-xs min-w-56 max-w-72 z-50">
      <div className="flex items-center justify-between gap-3 mb-2">
        <p className="font-semibold text-white/70 uppercase tracking-wider text-[10px]">
          {point.fullLabel}
        </p>
        <span className="font-bold font-mono-numbers text-white text-xs">
          {formatCurrency(point.totalCommitted)}
        </span>
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-2 text-white/90 font-medium">
            <span className="w-2 h-2 rounded-full bg-indigo-500 shrink-0" />
            Parcelas
          </span>
          <span className="font-semibold font-mono-numbers text-white">
            {formatCurrency(point.installmentsTotal)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-2 text-white/90 font-medium">
            <span className="w-2 h-2 rounded-full bg-[#a78bfa] shrink-0" />
            Fixas
          </span>
          <span className="font-semibold font-mono-numbers text-white">
            {formatCurrency(point.fixedTotal)}
          </span>
        </div>
      </div>

      {point.endingCount > 0 && (
        <div className="mt-2.5 pt-2.5 border-t border-white/15">
          <div className="flex items-center justify-between gap-2 text-emerald-300 font-semibold text-[11px] mb-1">
            <span className="flex items-center gap-1">
              <Sparkles className="w-3 h-3 shrink-0" />
              Encerra neste mês
            </span>
            <span className="font-mono-numbers">
              +{formatCurrency(point.endingAmount)}/mês
            </span>
          </div>
          <p className="text-[10px] text-white/65 mb-1">
            Alívio liberado no mês seguinte:
          </p>
          <ul className="space-y-0.5 text-[11px] text-white/90">
            {visibleEndings.map((desc, idx) => (
              <li key={`${desc}-${idx}`} className="truncate flex items-center gap-1.5">
                <span className="w-1 h-1 rounded-full bg-emerald-400 shrink-0" />
                <span className="truncate">{desc}</span>
              </li>
            ))}
            {extraEndings > 0 && (
              <li className="text-[10px] text-emerald-300/80 pl-2.5">
                +{extraEndings} outro{extraEndings > 1 ? 's' : ''}
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
};

export const InstallmentsTimelineCard: React.FC<InstallmentsTimelineCardProps> = ({
  allExpenses,
  selectedYear,
  selectedMonth,
  onNavigateToTransactions,
}) => {
  const [horizonMonths, setHorizonMonths] = useState<6 | 12>(12);
  const [showAllInstallments, setShowAllInstallments] = useState(false);
  const { categories: customCats } = useSettings();

  const report = useMemo(
    () => buildInstallmentsTimeline(allExpenses, selectedYear, selectedMonth, horizonMonths),
    [allExpenses, selectedYear, selectedMonth, horizonMonths]
  );

  const horizonReliefSummary = useMemo(() => {
    let freedAmount = 0;
    let endingCount = 0;
    for (const point of report.points) {
      freedAmount += point.endingAmount;
      endingCount += point.endingCount;
    }
    return {
      freedAmount: Number(freedAmount.toFixed(2)),
      endingCount,
    };
  }, [report.points]);

  if (!report.hasAnyActiveInstallments && !report.hasAnyFixedExpenses) {
    return null;
  }

  const visibleInstallments = showAllInstallments
    ? report.activeInstallments
    : report.activeInstallments.slice(0, 5);
  const hasMoreInstallments = report.activeInstallments.length > 5;

  const hasBothSeries = report.hasAnyActiveInstallments && report.hasAnyFixedExpenses;

  return (
    <section
      aria-label="Mapa de Parcelamentos e Alívio Mensal"
      className="velora-card p-5 sm:p-6 flex flex-col gap-5"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-2.5 min-w-0">
          <span className="w-9 h-9 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shrink-0">
            <CalendarRange className="w-4.5 h-4.5" />
          </span>
          <div className="min-w-0">
            <h3 className="text-[14px] sm:text-[15px] font-semibold text-zinc-900 dark:text-zinc-50 leading-tight truncate">
              Mapa de Parcelamentos &amp; Alívio Mensal
            </h3>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
              Compromissos futuros (parcelas + fixas) e previsão de folga no orçamento
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          {report.nextReliefMonth && (
            <div
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200/70 dark:border-emerald-500/25 text-emerald-700 dark:text-emerald-300 text-[11px] font-semibold"
              title={`Encerram em ${report.nextReliefMonth.fullLabel}: ${report.nextReliefMonth.endingDescriptions.join(', ')}`}
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                Próximo alívio:{' '}
                <span className="font-mono-numbers">
                  +{formatCurrency(report.nextReliefMonth.freedAmount)}/mês
                </span>{' '}
                após {report.nextReliefMonth.monthShortYear}
              </span>
            </div>
          )}

          {/* 6m / 12m Horizon Toggle */}
          <div
            role="group"
            aria-label="Horizonte da projeção"
            className="inline-flex items-center p-1 rounded-xl bg-(--surface-subtle) border border-(--border-hairline) shrink-0"
          >
            {([6, 12] as const).map((monthsOption) => {
              const isActive = horizonMonths === monthsOption;
              return (
                <button
                  key={monthsOption}
                  type="button"
                  onClick={() => setHorizonMonths(monthsOption)}
                  aria-pressed={isActive}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-(--surface-card) text-indigo-600 dark:text-indigo-300 shadow-2xs'
                      : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
                  }`}
                >
                  {monthsOption} meses
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Compact Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div className="rounded-2xl bg-indigo-50/90 dark:bg-indigo-500/12 px-3.5 py-3">
          <div className="flex items-center justify-between gap-1 text-indigo-700 dark:text-indigo-300">
            <span className="text-[11px] font-medium truncate">Comprometido no mês</span>
            <CreditCard className="w-3.5 h-3.5 shrink-0 opacity-80" />
          </div>
          <p className="text-base sm:text-lg font-semibold font-mono-numbers text-zinc-900 dark:text-white mt-1 leading-tight">
            {formatCurrency(report.currentMonthTotalCommitted)}
          </p>
          <p className="text-[10.5px] text-zinc-600 dark:text-zinc-400 mt-1 font-mono-numbers truncate">
            Parcelas {formatCurrency(report.currentMonthInstallmentsTotal)} · Fixas{' '}
            {formatCurrency(report.currentMonthFixedTotal)}
          </p>
        </div>

        <div className="rounded-2xl bg-[#f1edfe] dark:bg-violet-500/12 px-3.5 py-3">
          <div className="flex items-center justify-between gap-1 text-violet-700 dark:text-violet-300">
            <span className="text-[11px] font-medium truncate">Saldo devedor parcelado</span>
            <Repeat className="w-3.5 h-3.5 shrink-0 opacity-80" />
          </div>
          <p className="text-base sm:text-lg font-semibold font-mono-numbers text-zinc-900 dark:text-white mt-1 leading-tight">
            {formatCurrency(report.totalRemainingDebt)}
          </p>
          <p className="text-[10.5px] text-zinc-600 dark:text-zinc-400 mt-1 truncate">
            {report.activeInstallments.length === 0
              ? 'Nenhum parcelamento em aberto'
              : report.activeInstallments.length === 1
                ? '1 parcelamento ativo'
                : `${report.activeInstallments.length} parcelamentos ativos`}
          </p>
        </div>

        <div className="rounded-2xl bg-emerald-50/90 dark:bg-emerald-500/12 px-3.5 py-3">
          <div className="flex items-center justify-between gap-1 text-emerald-700 dark:text-emerald-300">
            <span className="text-[11px] font-medium truncate">
              Alívio em {horizonMonths} meses
            </span>
            <Sparkles className="w-3.5 h-3.5 shrink-0 opacity-80" />
          </div>
          <p className="text-base sm:text-lg font-semibold font-mono-numbers text-zinc-900 dark:text-white mt-1 leading-tight">
            {horizonReliefSummary.freedAmount > 0
              ? `+${formatCurrency(horizonReliefSummary.freedAmount)}/mês`
              : formatCurrency(0)}
          </p>
          <p className="text-[10.5px] text-zinc-600 dark:text-zinc-400 mt-1 truncate">
            {horizonReliefSummary.endingCount === 0
              ? 'Nenhum término neste horizonte'
              : horizonReliefSummary.endingCount === 1
                ? '1 compra quitada no período'
                : `${horizonReliefSummary.endingCount} compras quitadas no período`}
          </p>
        </div>
      </div>

      {/* Main Content: Stacked Bar Chart + Active Installments List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left (7 cols): Stacked Commitments Chart */}
        <div className="lg:col-span-7 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <div className="flex items-center gap-4 text-[11px] font-medium text-zinc-600 dark:text-zinc-400">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-indigo-500" />
                Parcelas
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#a78bfa]" />
                Fixas
              </span>
            </div>
            <span className="text-[10.5px] text-zinc-400 dark:text-zinc-500">
              Passe o mouse para ver encerramentos
            </span>
          </div>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={report.points}
                margin={{ top: 10, right: 6, left: -16, bottom: 0 }}
                barCategoryGap={horizonMonths === 6 ? '28%' : '20%'}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="var(--chart-grid)"
                />
                <XAxis
                  dataKey="monthLabel"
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
                <Tooltip
                  cursor={{ fill: 'color-mix(in srgb, var(--accent-500) 8%, transparent)' }}
                  content={<TimelineTooltip />}
                />
                <Bar
                  dataKey="installmentsTotal"
                  name="Parcelas"
                  stackId="commitments"
                  fill="var(--accent-500)"
                  radius={hasBothSeries ? [0, 0, 4, 4] : [6, 6, 4, 4]}
                  maxBarSize={horizonMonths === 6 ? 38 : 26}
                />
                <Bar
                  dataKey="fixedTotal"
                  name="Fixas"
                  stackId="commitments"
                  fill="#a78bfa"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={horizonMonths === 6 ? 38 : 26}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Relief Milestones Strip */}
          {report.points.some((p) => p.endingCount > 0) && (
            <div className="mt-3 pt-3 border-t border-zinc-100 dark:border-white/8 flex flex-wrap items-center gap-1.5">
              <span className="text-[10.5px] font-medium text-zinc-500 dark:text-zinc-400 mr-1">
                Marcos de alívio:
              </span>
              {report.points
                .filter((p) => p.endingCount > 0)
                .slice(0, 4)
                .map((p) => (
                  <span
                    key={p.monthKey}
                    title={`${p.fullLabel}: ${p.endingDescriptions.join(', ')}`}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-medium bg-emerald-50 dark:bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-500/20"
                  >
                    <span>{p.monthLabel}</span>
                    <span className="font-mono-numbers font-semibold">
                      +{formatCompactCurrency(p.endingAmount)}
                    </span>
                  </span>
                ))}
            </div>
          )}
        </div>

        {/* Right (5 cols): Compact Active Installments List */}
        <div className="lg:col-span-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <h4 className="text-xs font-semibold text-zinc-800 dark:text-zinc-100">
              Parcelamentos ativos
              {report.activeInstallments.length > 0 && (
                <span className="ml-1.5 px-1.5 py-0.5 rounded-full text-[10px] font-mono-numbers bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300">
                  {report.activeInstallments.length}
                </span>
              )}
            </h4>
            {report.activeInstallments.length > 0 && (
              <span className="text-[10.5px] text-zinc-500 dark:text-zinc-400">
                Mais próximos do fim
              </span>
            )}
          </div>

          {visibleInstallments.length > 0 ? (
            <div className="space-y-2">
              {visibleInstallments.map((item) => {
                const canonicalCat = resolveCategoryKey(item.category, customCats);
                const foundCat = customCats.find((c) => c.id === canonicalCat);
                const catLabel = foundCat ? foundCat.label : getCategoryLabel(canonicalCat);
                const catColor = foundCat ? foundCat.color : getCategoryColor(canonicalCat);
                const isFinalMonth = item.currentInstallment >= item.totalInstallments;

                return (
                  <div
                    key={item.id}
                    role={onNavigateToTransactions ? 'button' : undefined}
                    tabIndex={onNavigateToTransactions ? 0 : undefined}
                    onClick={() => onNavigateToTransactions?.({ category: item.category })}
                    onKeyDown={(e) => {
                      if (!onNavigateToTransactions) return;
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onNavigateToTransactions({ category: item.category });
                      }
                    }}
                    title={
                      onNavigateToTransactions
                        ? `Ver faturas de ${catLabel} (${item.endMonthLong})`
                        : `Vai até ${item.endMonthLong}`
                    }
                    className={`group p-3 rounded-2xl bg-(--surface-subtle) border border-transparent hover:border-indigo-500/25 hover:bg-(--surface-elevated) transition-all ${
                      onNavigateToTransactions ? 'cursor-pointer' : ''
                    }`}
                  >
                    {/* Top Row: Category dot + Description + End Badge */}
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: catColor }}
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate flex items-center gap-1">
                            <span className="truncate">{item.description}</span>
                            {onNavigateToTransactions && (
                              <ArrowUpRight className="w-3 h-3 text-zinc-400 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                            )}
                          </p>
                          <p className="text-[10.5px] text-zinc-500 dark:text-zinc-400 truncate">
                            {catLabel} ·{' '}
                            <span className="font-mono-numbers">
                              {formatCurrency(item.installmentAmount)}/mês
                            </span>
                          </p>
                        </div>
                      </div>

                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0 whitespace-nowrap ${
                          isFinalMonth
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                            : 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300'
                        }`}
                      >
                        {isFinalMonth
                          ? `Última · ${item.endMonthShort}`
                          : `Vai até ${item.endMonthShort}`}
                      </span>
                    </div>

                    {/* Progress Row */}
                    <div className="flex items-center gap-2.5">
                      <span className="text-[10.5px] font-semibold font-mono-numbers text-zinc-600 dark:text-zinc-300 shrink-0 w-10">
                        {item.currentInstallment}/{item.totalInstallments}
                      </span>

                      <div className="flex-1 h-1.5 rounded-full bg-zinc-200/80 dark:bg-white/10 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            isFinalMonth ? 'bg-emerald-500' : 'bg-indigo-500 dark:bg-indigo-400'
                          }`}
                          style={{ width: `${item.progressPercent}%` }}
                        />
                      </div>

                      <span className="text-[11px] font-semibold font-mono-numbers text-zinc-900 dark:text-zinc-100 shrink-0">
                        {item.remainingAmount > 0
                          ? formatCurrency(item.remainingAmount)
                          : 'Quitada'}
                      </span>
                    </div>
                  </div>
                );
              })}

              {hasMoreInstallments && (
                <button
                  type="button"
                  onClick={() => setShowAllInstallments((prev) => !prev)}
                  className="w-full py-2 rounded-xl text-xs font-semibold text-indigo-600 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-950/70 inline-flex items-center justify-center gap-1 transition-colors cursor-pointer"
                >
                  {showAllInstallments ? (
                    <>
                      Mostrar menos <ChevronUp className="w-3.5 h-3.5" />
                    </>
                  ) : (
                    <>
                      Ver todos ({report.activeInstallments.length}){' '}
                      <ChevronDown className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              )}
            </div>
          ) : (
            <div className="rounded-2xl bg-(--surface-subtle) p-4 text-center">
              <p className="text-xs font-medium text-zinc-600 dark:text-zinc-300">
                Nenhum parcelamento ativo no momento
              </p>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1">
                O gráfico ao lado projeta suas despesas fixas recorrentes para os próximos{' '}
                {horizonMonths} meses.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
