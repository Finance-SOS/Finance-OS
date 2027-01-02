import { useEffect, useState } from 'react';
import {
  Calendar,
  CalendarClock,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ArrowRight,
  X,
  Wand2,
} from 'lucide-react';
import type { SavingsGoal } from '../../types';
import {
  addMonthsToLocalDate,
  formatDurationLabel,
  formatGoalDateShort,
  formatGoalMonthYear,
  toLocalIsoDate,
  type SavingsFinancialContext,
  type SavingsGoalForecast,
  type SmartPaceScenario,
} from '../../lib/savingsGoals';
import { formatCurrency } from '../../lib/utils';

interface SavingsGoalForecastCardProps {
  goal: SavingsGoal;
  forecast: SavingsGoalForecast;
  financialContext: SavingsFinancialContext;
  onUpdateTargetDate: (goal: SavingsGoal, targetDate: string) => Promise<void>;
  onSelectSuggestedBlock: (blockIndex: number) => void;
}

const STATUS_META: Record<
  SavingsGoalForecast['status'],
  { label: string; className: string }
> = {
  completed: {
    label: 'Meta concluída',
    className:
      'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  },
  on_track: {
    label: 'No ritmo',
    className:
      'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  },
  tight: {
    label: 'Prazo apertado',
    className:
      'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
  },
  unrealistic: {
    label: 'Acima da folga atual',
    className:
      'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30',
  },
  overdue: {
    label: 'Prazo vencido',
    className:
      'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30',
  },
  no_deadline: {
    label: 'Sem prazo definido',
    className:
      'bg-zinc-100 dark:bg-[#1c2028] text-zinc-600 dark:text-zinc-300 border-zinc-200/80 dark:border-[#2c303b]',
  },
};

const PACE_SOURCE_LABELS: Record<SavingsGoalForecast['paceSource'], string> = {
  deposit_history: 'Pelo seu ritmo real',
  monthly_surplus: 'Pela sua folga mensal',
  heuristic: 'Ritmo sugerido (1 dep./sem)',
};

export function SavingsGoalForecastCard({
  goal,
  forecast,
  financialContext,
  onUpdateTargetDate,
  onSelectSuggestedBlock,
}: SavingsGoalForecastCardProps) {
  const [isEditingDate, setIsEditingDate] = useState(false);
  const [draftDate, setDraftDate] = useState(forecast.targetDate || '');
  const [selectedScenarioId, setSelectedScenarioId] =
    useState<SmartPaceScenario['id']>('balanced');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setDraftDate(forecast.targetDate || '');
    setIsEditingDate(false);
    setSelectedScenarioId('balanced');
  }, [goal.id, forecast.targetDate]);

  if (forecast.status === 'completed') {
    return null;
  }

  const statusMeta = STATUS_META[forecast.status];
  const minDateIso = toLocalIsoDate(new Date());
  const selectedScenario =
    forecast.scenarios.find((s) => s.id === selectedScenarioId) ||
    forecast.scenarios[1] ||
    forecast.scenarios[0];

  const handleSaveDate = async (nextDate: string) => {
    setIsSaving(true);
    try {
      await onUpdateTargetDate(goal, nextDate);
      setIsEditingDate(false);
    } finally {
      setIsSaving(false);
    }
  };

  const applyQuickOffset = (months: number) => {
    const nextIso = addMonthsToLocalDate(new Date(), months);
    setDraftDate(nextIso);
  };

  const StatusIcon =
    forecast.status === 'on_track'
      ? CheckCircle2
      : forecast.status === 'tight' ||
          forecast.status === 'unrealistic' ||
          forecast.status === 'overdue'
        ? AlertTriangle
        : Clock;

  return (
    <div className="bg-(--surface-card) border border-(--border-hairline) rounded-2xl p-4 sm:p-5 shadow-2xs space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border"
            style={{
              backgroundColor: `${goal.color}18`,
              borderColor: `${goal.color}35`,
              color: goal.color,
            }}
          >
            <CalendarClock className="w-4.5 h-4.5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Previsão &amp; Prazo Inteligente
              </h3>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-semibold ${statusMeta.className}`}
              >
                <StatusIcon className="w-3 h-3 shrink-0" />
                <span>{statusMeta.label}</span>
              </span>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              {forecast.insightMessage}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setDraftDate(forecast.targetDate || forecast.suggestedTargetDate);
            setIsEditingDate((v) => !v);
          }}
          className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-100 dark:bg-[#1c2028] hover:bg-zinc-200 dark:hover:bg-[#262a35] text-zinc-700 dark:text-zinc-200 text-xs font-semibold transition-colors cursor-pointer shrink-0"
        >
          <Calendar className="w-3.5 h-3.5" />
          <span>{forecast.targetDate ? 'Alterar prazo' : 'Definir prazo'}</span>
        </button>
      </div>

      {/* Inline Deadline Editor */}
      {isEditingDate && (
        <div className="rounded-2xl p-3.5 sm:p-4 bg-(--surface-subtle) border border-(--border-hairline) space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-end gap-2.5">
            <div className="flex-1 min-w-0">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1">
                Quando deseja alcançar esta meta?
              </label>
              <input
                type="date"
                min={minDateIso}
                value={draftDate}
                onChange={(e) => setDraftDate(e.target.value)}
                className="w-full rounded-xl bg-(--surface-card) border border-zinc-200 dark:border-[#2f333e] px-3 py-2 text-xs font-semibold text-zinc-900 dark:text-white outline-none focus:border-indigo-500 font-mono-numbers"
              />
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {[
                { label: '+3m', months: 3 },
                { label: '+6m', months: 6 },
                { label: '+1 ano', months: 12 },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => applyQuickOffset(preset.months)}
                  className="px-2.5 py-2 rounded-xl bg-(--surface-card) border border-(--border-hairline) hover:border-indigo-400 text-[11px] font-semibold text-zinc-700 dark:text-zinc-200 transition-colors cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setDraftDate(forecast.suggestedTargetDate)}
                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-accent-500/12 hover:bg-accent-500/20 border border-accent-500/30 text-[11px] font-semibold text-accent-700 dark:text-accent-300 transition-colors cursor-pointer"
                title="Preencher com a data sugerida pelo seu orçamento"
              >
                <Sparkles className="w-3 h-3" />
                <span>Sugerida</span>
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 flex-wrap pt-1">
            {forecast.targetDate ? (
              <button
                type="button"
                disabled={isSaving}
                onClick={() => handleSaveDate('')}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-zinc-500 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Remover prazo</span>
              </button>
            ) : (
              <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Defina uma data alvo ou use a sugestão inteligente.
              </span>
            )}

            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={() => setIsEditingDate(false)}
                className="px-3 py-1.5 rounded-xl bg-zinc-200/70 dark:bg-[#232732] text-zinc-700 dark:text-zinc-300 text-xs font-semibold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={isSaving || !draftDate}
                onClick={() => handleSaveDate(draftDate)}
                className="px-3.5 py-1.5 rounded-xl text-white text-xs font-semibold shadow-xs disabled:opacity-50 cursor-pointer"
                style={{ backgroundColor: goal.color || '#10b981' }}
              >
                {isSaving ? 'Salvando...' : 'Salvar prazo'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main 2-column Summary: Previsão Atual vs Meta de Prazo */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* Column 1: Previsão estimada */}
        <div className="rounded-2xl p-3.5 sm:p-4 bg-(--surface-subtle) border border-(--border-hairline) flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Previsão de alcance
            </span>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-(--surface-card) border border-(--border-hairline) text-zinc-600 dark:text-zinc-300">
              {PACE_SOURCE_LABELS[forecast.paceSource]}
            </span>
          </div>

          <div>
            <div className="flex items-baseline gap-2 flex-wrap">
              <span className="text-lg sm:text-xl font-bold text-zinc-900 dark:text-white tracking-tight">
                {formatGoalMonthYear(forecast.estimatedCompletionDate)}
              </span>
              <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                ({formatDurationLabel(forecast.estimatedMonthsToComplete)})
              </span>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 font-mono-numbers">
              Ritmo estimado:{' '}
              <strong className="text-zinc-800 dark:text-zinc-200">
                {formatCurrency(forecast.estimatedMonthlyPace)}/mês
              </strong>
              {forecast.estimatedCompletionDate && (
                <> · {formatGoalDateShort(forecast.estimatedCompletionDate)}</>
              )}
            </p>
          </div>
        </div>

        {/* Column 2: Prazo desejado / Esforço necessário */}
        <div className="rounded-2xl p-3.5 sm:p-4 bg-(--surface-subtle) border border-(--border-hairline) flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              {forecast.targetDate ? 'Seu prazo desejado' : 'Aporte sugerido'}
            </span>
            {forecast.targetDate && forecast.daysUntilTarget !== null && (
              <span className="text-[10px] font-semibold font-mono-numbers text-zinc-500 dark:text-zinc-400">
                {forecast.daysUntilTarget > 0
                  ? `em ${forecast.daysUntilTarget} dia(s)`
                  : `venceu há ${Math.abs(forecast.daysUntilTarget)} dia(s)`}
              </span>
            )}
          </div>

          {forecast.targetDate ? (
            <div>
              <div className="flex items-baseline gap-2 flex-wrap">
                <span className="text-lg sm:text-xl font-bold text-zinc-900 dark:text-white tracking-tight">
                  {formatGoalDateShort(forecast.targetDate)}
                </span>
                {forecast.requiredPerMonth !== null && (
                  <span
                    className="text-xs font-bold font-mono-numbers"
                    style={{ color: goal.color || '#10b981' }}
                  >
                    {formatCurrency(forecast.requiredPerMonth)}/mês
                  </span>
                )}
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 font-mono-numbers">
                {forecast.deadlineMonthlyBlocks.length > 0 &&
                forecast.deadlineMonthlyBlocksTotal !== null ? (
                  <>
                    Sugestão em blocos:{' '}
                    <strong className="text-zinc-800 dark:text-zinc-200">
                      {forecast.deadlineMonthlyBlocks.length === 1
                        ? '1 bloco/mês'
                        : `${forecast.deadlineMonthlyBlocks.length} blocos/mês`}
                    </strong>{' '}
                    ({formatCurrency(forecast.deadlineMonthlyBlocksTotal)})
                  </>
                ) : (
                  <>
                    {forecast.requiredPerWeek !== null && (
                      <>
                        ~
                        <strong className="text-zinc-800 dark:text-zinc-200">
                          {formatCurrency(forecast.requiredPerWeek)}/sem
                        </strong>
                      </>
                    )}
                    {forecast.requiredBlocksPerMonth !== null && (
                      <> · ~{forecast.requiredBlocksPerMonth} bloco(s)/mês</>
                    )}
                  </>
                )}
              </p>
            </div>
          ) : (
            <div>
              <div className="flex items-baseline gap-2 flex-wrap">
                <span
                  className="text-lg sm:text-xl font-bold font-mono-numbers tracking-tight"
                  style={{ color: goal.color || '#10b981' }}
                >
                  {formatCurrency(forecast.recommendedMonthlyContribution)}/mês
                </span>
                <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                  até {formatGoalMonthYear(forecast.suggestedTargetDate)}
                </span>
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                Defina uma data acima ou aplique um dos ritmos inteligentes abaixo.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Smart Suggestions Section: 3 Scenarios + 1-click Apply + Next Suggested Block */}
      {forecast.scenarios.length > 0 && (
        <div className="rounded-2xl p-3.5 sm:p-4 bg-gradient-to-br from-accent-500/[0.08] via-transparent to-accent-400/[0.05] border border-accent-500/22 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <Sparkles className="w-4 h-4 text-accent-600 dark:text-accent-400 shrink-0" />
              <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                Sugestão Inteligente de Ritmo
              </span>
              {forecast.smartSource === 'surplus' && (
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-accent-500/15 text-accent-700 dark:text-accent-300 font-mono-numbers">
                  Folga média: {formatCurrency(financialContext.monthlySurplus)}/mês
                </span>
              )}
            </div>

            {selectedScenario && (
              <button
                type="button"
                disabled={isSaving || forecast.targetDate === selectedScenario.estimatedDate}
                onClick={() => handleSaveDate(selectedScenario.estimatedDate)}
                className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-accent-600 hover:bg-accent-700 disabled:opacity-50 text-white text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>
                  {forecast.targetDate === selectedScenario.estimatedDate
                    ? 'Prazo já aplicado'
                    : `Aplicar prazo (${formatGoalMonthYear(selectedScenario.estimatedDate)})`}
                </span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {forecast.scenarios.map((sc) => {
              const isSelected = selectedScenario?.id === sc.id;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setSelectedScenarioId(sc.id)}
                  className={`text-left rounded-xl p-3 border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-(--surface-card) border-accent-500 ring-1 ring-accent-500/35 shadow-xs'
                      : 'bg-(--surface-card)/75 border-(--border-hairline) hover:border-accent-400/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                      {sc.label}
                    </span>
                    {sc.badge ? (
                      <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-accent-500/15 text-accent-700 dark:text-accent-300">
                        {sc.badge}
                      </span>
                    ) : sc.surplusPercent !== null ? (
                      <span className="text-[10px] font-semibold font-mono-numbers text-zinc-400">
                        {sc.surplusPercent}% da folga
                      </span>
                    ) : null}
                  </div>
                  <div className="mt-1.5 flex items-baseline justify-between gap-1.5">
                    <div className="text-sm font-bold font-mono-numbers text-accent-600 dark:text-accent-400">
                      {formatCurrency(sc.monthlyAmount)}
                      <span className="text-[10px] font-semibold text-zinc-500 dark:text-zinc-400">
                        /mês
                      </span>
                    </div>
                    <span className="text-[10px] font-semibold text-zinc-500 dark:text-zinc-400">
                      {sc.blocksPerMonth === 1 ? '1 bloco/mês' : `${sc.blocksPerMonth} blocos/mês`}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[11px] font-medium text-zinc-500 dark:text-zinc-400 flex items-center justify-between gap-1">
                    <span>{formatGoalMonthYear(sc.estimatedDate)}</span>
                    <span>{formatDurationLabel(sc.estimatedMonths)}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {selectedScenario && selectedScenario.suggestedBlocks.length > 0 && (
            <div className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-1.5 flex-wrap text-zinc-600 dark:text-zinc-300">
                <span>
                  Sugestão deste mês (<strong>{selectedScenario.label}</strong>):
                </span>
                {selectedScenario.suggestedBlocks.slice(0, 4).map((b) => (
                  <button
                    key={b.index}
                    type="button"
                    onClick={() => onSelectSuggestedBlock(b.index)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-(--surface-card) border border-accent-500/30 hover:border-accent-500 text-[11px] font-bold font-mono-numbers text-zinc-900 dark:text-white transition-colors cursor-pointer"
                    title={`Destacar Bloco #${b.index} na tabela`}
                  >
                    <span>#{b.index}</span>
                    <span className="text-accent-600 dark:text-accent-400">
                      {formatCurrency(b.amount)}
                    </span>
                  </button>
                ))}
                {selectedScenario.suggestedBlocks.length > 4 && (
                  <span className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                    +{selectedScenario.suggestedBlocks.length - 4} bloco(s)
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() =>
                  onSelectSuggestedBlock(selectedScenario.suggestedBlocks[0].index)
                }
                className="self-start sm:self-auto inline-flex items-center gap-1 text-xs font-semibold text-accent-700 dark:text-accent-300 hover:underline cursor-pointer shrink-0"
              >
                <span>Ir para bloco #{selectedScenario.suggestedBlocks[0].index}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
