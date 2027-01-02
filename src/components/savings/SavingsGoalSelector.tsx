import { Plus, LayoutGrid, Calendar } from 'lucide-react';
import { SavingsGoal } from '../../types';
import { formatGoalMonthYear, getGoalStats } from '../../lib/savingsGoals';
import { formatCurrency } from '../../lib/utils';

interface SavingsGoalSelectorProps {
  goals: SavingsGoal[];
  activeGoalId: string | null;
  onSelectGoal: (goalId: string) => void;
  onOpenTemplates: () => void;
  onOpenCreateCustom: () => void;
}

export function SavingsGoalSelector({
  goals,
  activeGoalId,
  onSelectGoal,
  onOpenTemplates,
  onOpenCreateCustom,
}: SavingsGoalSelectorProps) {
  return (
    <div className="bg-(--surface-card) border border-(--border-hairline) rounded-2xl p-4 sm:p-5 shadow-2xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Suas tabelas de economia
          </h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            {goals.length > 0
              ? `${goals.length} tabela(s) salva(s) • Toque em um bloco para marcar o depósito`
              : 'Escolha uma pré-tabela pronta ou crie a sua'}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={onOpenTemplates}
            className="flex items-center justify-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-xl bg-zinc-100 hover:bg-zinc-200/80 dark:bg-[#1c1f27] dark:hover:bg-[#242832] text-zinc-800 dark:text-zinc-200 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
          >
            <LayoutGrid className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
            <span>Pré-tabelas</span>
          </button>

          <button
            type="button"
            onClick={onOpenCreateCustom}
            className="flex items-center justify-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" />
            <span>Nova tabela</span>
          </button>
        </div>
      </div>

      {/* Saved Goals Switcher Pills */}
      {goals.length > 0 && (
        <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1">
          {goals.map(goal => {
            const st = getGoalStats(goal);
            const isSelected = activeGoalId === goal.id;
            return (
              <button
                key={goal.id}
                type="button"
                onClick={() => onSelectGoal(goal.id)}
                className={`shrink-0 min-w-52 max-w-68 text-left p-3 rounded-2xl border transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-zinc-50 dark:bg-zinc-800/90 border-2 shadow-sm'
                    : 'bg-zinc-50/50 dark:bg-[#181b21] border-(--border-hairline) hover:border-zinc-300 dark:hover:border-zinc-700'
                }`}
                style={isSelected ? { borderColor: goal.color } : undefined}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: goal.color }}
                    />
                    <span className="text-xs font-semibold text-zinc-900 dark:text-white truncate">
                      {goal.title}
                    </span>
                  </div>
                  <span
                    className="text-[10px] font-bold font-mono-numbers px-1.5 py-0.5 rounded-md shrink-0"
                    style={{
                      backgroundColor: `${goal.color}20`,
                      color: goal.color,
                    }}
                  >
                    {st.percentage.toFixed(0)}%
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] font-bold text-zinc-500 dark:text-zinc-400 font-mono-numbers mb-1.5 gap-2">
                  <span>{formatCurrency(st.savedAmount)}</span>
                  <span className="truncate">
                    {goal.targetDate && !st.isCompleted ? (
                      <span className="inline-flex items-center gap-0.5 capitalize">
                        <Calendar className="w-2.5 h-2.5 inline shrink-0" />
                        {formatGoalMonthYear(goal.targetDate)}
                      </span>
                    ) : (
                      `de ${formatCurrency(st.targetAmount)}`
                    )}
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-zinc-200/80 dark:bg-zinc-700/70 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${st.percentage}%`,
                      backgroundColor: goal.color,
                    }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
