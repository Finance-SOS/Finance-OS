import { useRef } from 'react';
import { motion } from 'motion/react';
import { PiggyBank, Trophy, Target, Layers, TrendingUp } from 'lucide-react';
import { SavingsGoal } from '../../types';
import type { getGoalStats } from '../../lib/savingsGoals';
import { formatCurrency } from '../../lib/utils';
import { useAnimatedNumber, useStaggerReveal } from '../../hooks/useAnime';

export type SavingsGoalStats = ReturnType<typeof getGoalStats>;

export interface GlobalSavingsStats {
  totalSaved: number;
  totalTarget: number;
  completedGoals: number;
  count: number;
}

interface SavingsSummaryKPIsProps {
  activeGoal: SavingsGoal | null;
  activeStats: SavingsGoalStats | null;
  globalStats: GlobalSavingsStats;
}

export function SavingsSummaryKPIs({
  activeGoal,
  activeStats,
  globalStats,
}: SavingsSummaryKPIsProps) {
  const gridRef = useRef<HTMLDivElement>(null);
  const animatedSaved = useAnimatedNumber(
    activeStats ? activeStats.savedAmount : globalStats.totalSaved
  );
  const animatedRemaining = useAnimatedNumber(activeStats ? activeStats.remainingAmount : 0);
  const animatedSavedBlocks = useAnimatedNumber(activeStats ? activeStats.savedBlocks : 0, {
    decimals: 0,
  });
  const animatedPct = useAnimatedNumber(activeStats ? activeStats.percentage : 0, {
    decimals: 1,
  });

  useStaggerReveal(gridRef, '[data-anime-savings-kpi]', [activeGoal?.id], {
    delayStep: 55,
    duration: 460,
    translateY: 14,
  });

  return (
    <div ref={gridRef} className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
      {/* Card 1: Guardado na Meta Ativa */}
      <div
        data-anime-savings-kpi
        className="card-hover-fx bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl p-3.5 sm:p-5 shadow-2xs flex flex-col justify-between min-w-0"
      >
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-[11px] sm:text-xs font-medium text-zinc-500 dark:text-zinc-400 truncate">
            {activeGoal ? 'Guardado' : 'Total guardado'}
          </span>
          <PiggyBank className="w-4 h-4 text-zinc-400 shrink-0" />
        </div>
        <div className="mt-2">
          <div className="text-base sm:text-2xl font-semibold text-emerald-600 dark:text-emerald-400 tracking-tight font-mono-numbers truncate">
            {formatCurrency(animatedSaved)}
          </div>
          <p className="text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400 mt-1 truncate">
            {globalStats.count > 1
              ? `${globalStats.count} metas: ${formatCurrency(globalStats.totalSaved)}`
              : 'Toque nos blocos p/ marcar'}
          </p>
        </div>
      </div>

      {/* Card 2: Falta Guardar */}
      <div
        data-anime-savings-kpi
        className="card-hover-fx bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl p-3.5 sm:p-5 shadow-2xs flex flex-col justify-between min-w-0"
      >
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-[11px] sm:text-xs font-medium text-zinc-500 dark:text-zinc-400 truncate">
            Falta concluir
          </span>
          <Target className="w-4 h-4 text-zinc-400 shrink-0" />
        </div>
        <div className="mt-2">
          <div className="text-base sm:text-2xl font-semibold text-zinc-900 dark:text-zinc-100 tracking-tight font-mono-numbers truncate">
            {formatCurrency(animatedRemaining)}
          </div>
          <p className="text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400 mt-1 truncate">
            {activeStats
              ? `Meta: ${formatCurrency(activeStats.targetAmount)}`
              : 'Escolha uma tabela'}
          </p>
        </div>
      </div>

      {/* Card 3: Blocos Concluídos */}
      <div
        data-anime-savings-kpi
        className="card-hover-fx bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl p-3.5 sm:p-5 shadow-2xs flex flex-col justify-between min-w-0"
      >
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-[11px] sm:text-xs font-medium text-zinc-500 dark:text-zinc-400 truncate">
            Blocos
          </span>
          <Layers className="w-4 h-4 text-zinc-400 shrink-0" />
        </div>
        <div className="mt-2">
          <div className="text-base sm:text-2xl font-semibold text-zinc-900 dark:text-zinc-100 tracking-tight font-mono-numbers truncate">
            {activeStats
              ? `${Math.round(animatedSavedBlocks)} / ${activeStats.totalBlocks}`
              : '0 / 0'}
          </div>
          <p className="text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400 mt-1 truncate">
            {activeStats
              ? activeStats.remainingBlocks === 0
                ? 'Concluídos!'
                : `Faltam ${activeStats.remainingBlocks}`
              : 'Sem tabela'}
          </p>
        </div>
      </div>

      {/* Card 4: Progresso % */}
      <div
        data-anime-savings-kpi
        className={`card-hover-fx rounded-2xl p-3.5 sm:p-5 border shadow-2xs flex flex-col justify-between min-w-0 ${
          activeStats?.isCompleted
            ? 'bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/50'
            : 'bg-white dark:bg-[#13151a] border-zinc-200 dark:border-[#242730]'
        }`}
      >
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-[11px] sm:text-xs font-medium text-zinc-500 dark:text-zinc-400 truncate">
            Progresso
          </span>
          {activeStats?.isCompleted ? (
            <Trophy className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          ) : (
            <TrendingUp className="w-4 h-4 text-zinc-400 shrink-0" />
          )}
        </div>
        <div className="mt-2">
          <div className="flex items-baseline justify-between gap-1.5">
            <span className="text-base sm:text-2xl font-semibold text-zinc-900 dark:text-zinc-100 tracking-tight font-mono-numbers">
              {activeStats ? `${animatedPct.toFixed(1)}%` : '0.0%'}
            </span>
            {activeStats?.isCompleted && (
              <span className="text-[10px] sm:text-[11px] font-medium px-1.5 sm:px-2 py-0.5 rounded-md bg-emerald-600 text-white shrink-0">
                100%
              </span>
            )}
          </div>
          <div className="w-full h-1.5 rounded-full bg-zinc-100 dark:bg-[#22252e] mt-2 overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${activeStats ? activeStats.percentage : 0}%` }}
              transition={{ duration: 0.4, ease: 'easeOut' }}
              className="h-full rounded-full"
              style={{ backgroundColor: activeGoal?.color || '#10b981' }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
