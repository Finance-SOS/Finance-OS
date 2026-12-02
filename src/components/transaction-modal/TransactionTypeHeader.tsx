import React from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, TrendingDown, TrendingUp, X } from 'lucide-react';
import { TransactionType } from '../../types';

interface TransactionTypeHeaderProps {
  isIncome: boolean;
  savedInSession: number;
  onTypeSelect: (type: TransactionType) => void;
  onClose: () => void;
}

export function TransactionTypeHeader({
  isIncome,
  savedInSession,
  onTypeSelect,
  onClose,
}: TransactionTypeHeaderProps) {
  return (
    <div
      className={`relative px-4 pt-4 pb-3.5 sm:px-6 sm:pt-5 sm:pb-4 border-b border-zinc-200/80 dark:border-[#242730] transition-colors shrink-0 overflow-hidden ${
        isIncome
          ? 'bg-gradient-to-br from-emerald-500/[0.08] via-zinc-50/90 to-white dark:from-emerald-500/[0.10] dark:via-[#161a20] dark:to-[#13151a]'
          : 'bg-gradient-to-br from-indigo-500/[0.08] via-zinc-50/90 to-white dark:from-indigo-500/[0.12] dark:via-[#161a20] dark:to-[#13151a]'
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center border shrink-0 shadow-xs transition-colors ${
              isIncome
                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/25'
                : 'bg-rose-500/12 text-rose-600 dark:text-rose-400 border-rose-500/25'
            }`}
          >
            {isIncome ? <TrendingUp className="w-5 h-5" /> : <TrendingDown className="w-5 h-5" />}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2
                id="new-transaction-modal-title"
                className="text-base sm:text-lg font-bold tracking-tight text-zinc-900 dark:text-zinc-100"
              >
                {isIncome ? 'Nova receita' : 'Nova fatura'}
              </h2>
              {savedInSession > 0 && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
                  <CheckCircle2 className="w-3 h-3" />
                  +{savedInSession} {savedInSession === 1 ? 'salvo' : 'salvos'}
                </span>
              )}
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
              {isIncome
                ? 'Salários, rendimentos ou entradas no caixa'
                : 'Despesa avulsa, parcelada ou conta recorrente'}
            </p>
          </div>
        </div>

        <button
          onClick={onClose}
          type="button"
          className="w-8 h-8 rounded-xl bg-white/90 dark:bg-[#1c2028] border border-zinc-200 dark:border-[#2f333e] text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white flex items-center justify-center transition-all cursor-pointer shadow-xs shrink-0"
          title="Fechar (ESC)"
          aria-label="Fechar modal"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Animated Type Switcher */}
      <div className="mt-3.5 grid grid-cols-2 gap-1 bg-zinc-200/60 dark:bg-[#0f1115]/90 p-1 rounded-xl border border-zinc-200/80 dark:border-[#242730]">
        <button
          type="button"
          onClick={() => onTypeSelect('expense')}
          className={`relative flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            !isIncome
              ? 'text-white'
              : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
          }`}
        >
          {!isIncome && (
            <motion.span
              layoutId="tx-type-switcher-pill"
              transition={{ type: 'spring', stiffness: 450, damping: 32 }}
              className="absolute inset-0 rounded-lg bg-rose-500 shadow-sm"
            />
          )}
          <TrendingDown className="w-3.5 h-3.5 relative z-10" />
          <span className="relative z-10">Despesa / Fatura</span>
        </button>

        <button
          type="button"
          onClick={() => onTypeSelect('income')}
          className={`relative flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            isIncome
              ? 'text-white'
              : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
          }`}
        >
          {isIncome && (
            <motion.span
              layoutId="tx-type-switcher-pill"
              transition={{ type: 'spring', stiffness: 450, damping: 32 }}
              className="absolute inset-0 rounded-lg bg-emerald-600 shadow-sm"
            />
          )}
          <TrendingUp className="w-3.5 h-3.5 relative z-10" />
          <span className="relative z-10">Receita / Entrada</span>
        </button>
      </div>
    </div>
  );
}
