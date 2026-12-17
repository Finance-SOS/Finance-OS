import React, { useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import {
  Check,
  CheckCircle2,
  Trash2,
  Edit2,
  RotateCcw,
  Dices,
  Trophy,
  ArrowUpDown,
} from 'lucide-react';
import { SavingsBlock, SavingsGoal } from '../../types';
import type { SavingsGoalStats } from './SavingsSummaryKPIs';
import { formatCurrency } from '../../lib/utils';
import { useStaggerReveal } from '../../hooks/useAnime';
import { celebrateBurst, pulseElement } from '../../lib/animeEffects';

export type BlockFilter = 'all' | 'pending' | 'saved';
export type BlockSort = 'index' | 'asc' | 'desc';

interface SavingsGoalBoardProps {
  goal: SavingsGoal;
  stats: SavingsGoalStats | null;
  displayedBlocks: SavingsBlock[];
  blockFilter: BlockFilter;
  onBlockFilterChange: (filter: BlockFilter) => void;
  blockSort: BlockSort;
  onBlockSortChange: (sort: BlockSort) => void;
  highlightedBlockIndex: number | null;
  blockButtonRefs: React.MutableRefObject<Record<number, HTMLButtonElement | null>>;
  confirmResetId: string | null;
  onSetConfirmResetId: (id: string | null) => void;
  confirmDeleteId: string | null;
  onSetConfirmDeleteId: (id: string | null) => void;
  onPickRandomBlock: () => void;
  onEditGoal: (goal: SavingsGoal) => void;
  onResetGoal: (goal: SavingsGoal) => void;
  onDeleteGoal: (goal: SavingsGoal) => void;
  onToggleBlock: (goal: SavingsGoal, blockIndex: number) => void;
}

export function SavingsGoalBoard({
  goal,
  stats,
  displayedBlocks,
  blockFilter,
  onBlockFilterChange,
  blockSort,
  onBlockSortChange,
  highlightedBlockIndex,
  blockButtonRefs,
  confirmResetId,
  onSetConfirmResetId,
  confirmDeleteId,
  onSetConfirmDeleteId,
  onPickRandomBlock,
  onEditGoal,
  onResetGoal,
  onDeleteGoal,
  onToggleBlock,
}: SavingsGoalBoardProps) {
  const blocksGridRef = useRef<HTMLDivElement>(null);

  useStaggerReveal(blocksGridRef, '[data-anime-savings-block]', [goal.id, blockFilter, blockSort], {
    delayStep: 18,
    maxDelay: 320,
    duration: 380,
    translateY: 10,
    scaleFrom: 0.94,
  });

  useEffect(() => {
    if (highlightedBlockIndex === null) return;
    const el = blockButtonRefs.current[highlightedBlockIndex];
    if (el) {
      pulseElement(el, 'attention');
    }
  }, [highlightedBlockIndex, blockButtonRefs]);

  return (
    <div className="bg-white dark:bg-[#13151a] border border-zinc-200/80 dark:border-[#242730] rounded-2xl p-5 sm:p-6 shadow-xs space-y-5">
      {/* Goal Header & Management Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-zinc-100 dark:border-[#242730]">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span
              className="w-3.5 h-3.5 rounded-full shrink-0 shadow-xs"
              style={{ backgroundColor: goal.color }}
            />
            <h3 className="text-lg sm:text-xl font-bold text-zinc-900 dark:text-white tracking-tight">
              {goal.title}
            </h3>
            {stats?.isCompleted && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                <Trophy className="w-3 h-3" /> Meta Batida!
              </span>
            )}
          </div>
          {goal.description && (
            <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
              {goal.description}
            </p>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onPickRandomBlock}
            disabled={stats?.remainingBlocks === 0}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 disabled:opacity-40 text-amber-700 dark:text-amber-300 border border-amber-500/25 text-xs font-semibold transition-all cursor-pointer"
            title="Sortear aleatoriamente um bloco pendente para guardar hoje"
          >
            <Dices className="w-3.5 h-3.5" />
            <span>Sortear Próximo</span>
          </button>

          <button
            type="button"
            onClick={() => onEditGoal(goal)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-100 dark:bg-[#1c2028] hover:bg-zinc-200 dark:hover:bg-[#262a35] text-zinc-700 dark:text-zinc-200 text-xs font-semibold transition-all cursor-pointer"
            title="Editar nome, descrição ou cor"
          >
            <Edit2 className="w-3.5 h-3.5" />
            <span>Editar</span>
          </button>

          {confirmResetId === goal.id ? (
            <div className="flex items-center gap-1.5 bg-amber-500/10 border border-amber-500/30 rounded-xl px-2.5 py-1">
              <span className="text-[11px] font-bold text-amber-700 dark:text-amber-300">Zerar?</span>
              <button
                type="button"
                onClick={() => onResetGoal(goal)}
                className="px-2 py-1 rounded-lg bg-amber-600 text-white text-[11px] font-semibold cursor-pointer"
              >
                Sim
              </button>
              <button
                type="button"
                onClick={() => onSetConfirmResetId(null)}
                className="px-2 py-1 rounded-lg text-zinc-500 text-[11px] font-bold cursor-pointer"
              >
                Não
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                onSetConfirmResetId(goal.id);
                onSetConfirmDeleteId(null);
              }}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-100 dark:bg-[#1c2028] hover:bg-amber-500/15 hover:text-amber-700 dark:hover:text-amber-300 text-zinc-600 dark:text-zinc-300 text-xs font-semibold transition-all cursor-pointer"
              title="Desmarcar todos os blocos desta tabela"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Reiniciar</span>
            </button>
          )}

          {confirmDeleteId === goal.id ? (
            <div className="flex items-center gap-1.5 bg-rose-500/10 border border-rose-500/30 rounded-xl px-2.5 py-1">
              <span className="text-[11px] font-bold text-rose-700 dark:text-rose-300">Excluir?</span>
              <button
                type="button"
                onClick={() => onDeleteGoal(goal)}
                className="px-2 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-semibold cursor-pointer"
              >
                Sim
              </button>
              <button
                type="button"
                onClick={() => onSetConfirmDeleteId(null)}
                className="px-2 py-1 rounded-lg text-zinc-500 text-[11px] font-bold cursor-pointer"
              >
                Não
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                onSetConfirmDeleteId(goal.id);
                onSetConfirmResetId(null);
              }}
              className="p-2 rounded-xl bg-zinc-100 dark:bg-[#1c2028] hover:bg-rose-500/15 text-zinc-500 hover:text-rose-600 dark:hover:text-rose-400 transition-all cursor-pointer"
              title="Excluir tabela"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Filter & Sort Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => onBlockFilterChange('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              blockFilter === 'all'
                ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 shadow-xs'
                : 'bg-zinc-100 dark:bg-zinc-800/80 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-[#262a35]'
            }`}
          >
            Todos ({stats?.totalBlocks || 0})
          </button>
          <button
            type="button"
            onClick={() => onBlockFilterChange('pending')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              blockFilter === 'pending'
                ? 'bg-amber-500 text-white shadow-xs'
                : 'bg-zinc-100 dark:bg-zinc-800/80 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-[#262a35]'
            }`}
          >
            Faltam ({stats?.remainingBlocks || 0})
          </button>
          <button
            type="button"
            onClick={() => onBlockFilterChange('saved')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              blockFilter === 'saved'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-zinc-100 dark:bg-zinc-800/80 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-[#262a35]'
            }`}
          >
            Guardados ({stats?.savedBlocks || 0})
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <ArrowUpDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
          <div className="flex items-center bg-zinc-100 dark:bg-[#13151a] border border-zinc-200/80 dark:border-[#242730] rounded-xl p-0.5">
            {[
              { id: 'index' as BlockSort, label: 'Ordem' },
              { id: 'asc' as BlockSort, label: 'Menor' },
              { id: 'desc' as BlockSort, label: 'Maior' },
            ].map(opt => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onBlockSortChange(opt.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                  blockSort === opt.id
                    ? 'bg-white dark:bg-[#1c2028] text-indigo-600 dark:text-white shadow-2xs'
                    : 'text-zinc-500 dark:text-zinc-400'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* INTERACTIVE BLOCKS TABLE GRID */}
      {displayedBlocks.length === 0 ? (
        <div className="py-12 text-center space-y-2 rounded-2xl bg-zinc-50/70 dark:bg-[#181b21] border border-dashed border-zinc-200 dark:border-[#242730]">
          <CheckCircle2 className="w-9 h-9 mx-auto text-emerald-500" />
          <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
            {blockFilter === 'pending'
              ? 'Nenhum bloco pendente! Você completou todos os depósitos.'
              : 'Nenhum bloco guardado ainda. Clique nos blocos em "Todos" para começar!'}
          </p>
        </div>
      ) : (
        <div ref={blocksGridRef} className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-7 lg:grid-cols-10 gap-2.5">
          {displayedBlocks.map(block => {
            const isHighlighted = highlightedBlockIndex === block.index;
            const savedDateStr = block.savedAt
              ? new Date(block.savedAt).toLocaleDateString('pt-BR', {
                  day: '2-digit',
                  month: '2-digit',
                  year: '2-digit',
                })
              : null;

            return (
              <motion.button
                key={block.index}
                data-anime-savings-block
                ref={el => {
                  blockButtonRefs.current[block.index] = el;
                }}
                type="button"
                whileTap={{ scale: 0.93 }}
                onClick={(e) => {
                  pulseElement(e.currentTarget, 'pop');
                  if (!block.saved) {
                    celebrateBurst(e.currentTarget, goal.color || '#10b981', 12);
                  }
                  onToggleBlock(goal, block.index);
                }}
                title={
                  block.saved
                    ? `Guardado${savedDateStr ? ` em ${savedDateStr}` : ''} — Clique para desmarcar`
                    : `Bloco #${block.index}: Clique para marcar ${formatCurrency(block.amount)} como guardado`
                }
                className={`relative group rounded-2xl p-2.5 sm:p-3 border text-left transition-all cursor-pointer select-none flex flex-col justify-between min-h-18 sm:min-h-20 ${
                  block.saved
                    ? 'text-white shadow-md border-transparent'
                    : isHighlighted
                    ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-500 ring-2 ring-amber-400/60 shadow-lg animate-pulse'
                    : 'bg-zinc-50/90 dark:bg-[#181b21] border-zinc-200/90 dark:border-[#242730] hover:border-indigo-400/70 dark:hover:border-indigo-500/60 hover:bg-white dark:hover:bg-[#1f232c]/80 hover:-translate-y-0.5 hover:shadow-sm'
                }`}
                style={
                  block.saved
                    ? {
                        backgroundColor: goal.color,
                        boxShadow: `0 6px 16px -6px ${goal.color}80`,
                      }
                    : undefined
                }
              >
                <div className="flex items-center justify-between gap-1 w-full">
                  <span
                    className={`text-[10px] font-semibold font-mono-numbers ${
                      block.saved ? 'text-white/80' : 'text-zinc-400 dark:text-zinc-500'
                    }`}
                  >
                    #{block.index}
                  </span>
                  {block.saved ? (
                    <span className="w-4 h-4 rounded-full bg-white/25 flex items-center justify-center">
                      <Check className="w-2.5 h-2.5 stroke-3 text-white" />
                    </span>
                  ) : (
                    <span className="w-3.5 h-3.5 rounded-full border border-zinc-300 dark:border-[#2f333e] group-hover:border-indigo-400 transition-colors" />
                  )}
                </div>

                <div className="mt-1.5">
                  <div
                    className={`text-xs sm:text-[13px] font-semibold font-mono-numbers tracking-tight leading-tight truncate ${
                      block.saved ? 'text-white' : 'text-zinc-900 dark:text-zinc-100'
                    }`}
                  >
                    {formatCurrency(block.amount)}
                  </div>
                  {block.saved && savedDateStr && (
                    <div className="text-[9px] font-bold text-white/80 mt-0.5 truncate">
                      {savedDateStr}
                    </div>
                  )}
                </div>
              </motion.button>
            );
          })}
        </div>
      )}

      {/* Legend Footer */}
      <div className="pt-3 border-t border-zinc-100 dark:border-[#242730] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] font-bold text-zinc-500 dark:text-zinc-400">
        <div className="flex items-center gap-4 flex-wrap">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-zinc-200 dark:bg-[#1c2028] border border-zinc-300 dark:border-[#2f333e]" />
            A guardar
          </span>
          <span className="flex items-center gap-1.5">
            <span
              className="w-3 h-3 rounded"
              style={{ backgroundColor: goal.color }}
            />
            Guardado (clique novamente para desfazer)
          </span>
        </div>
        <span className="font-mono-numbers text-zinc-600 dark:text-zinc-300">
          {formatCurrency(stats?.savedAmount || 0)} / {formatCurrency(stats?.targetAmount || 0)}
        </span>
      </div>
    </div>
  );
}
