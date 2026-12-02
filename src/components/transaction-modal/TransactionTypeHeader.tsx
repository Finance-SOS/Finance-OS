import React from 'react';
import { TrendingDown, TrendingUp, X } from 'lucide-react';
import { TransactionType } from '../../types';

interface TransactionTypeHeaderProps {
  isIncome: boolean;
  onTypeSelect: (type: TransactionType) => void;
  onClose: () => void;
}

export function TransactionTypeHeader({
  isIncome,
  onTypeSelect,
  onClose,
}: TransactionTypeHeaderProps) {
  return (
    <div className="relative px-4 py-4 sm:px-6 sm:py-5 border-b border-zinc-200 dark:border-[#242730] bg-zinc-50/70 dark:bg-[#181b21] transition-colors shrink-0">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center border ${
              isIncome
                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25'
                : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25'
            }`}
          >
            {isIncome ? <TrendingUp className="w-5 h-5" /> : <TrendingDown className="w-5 h-5" />}
          </div>
          <div>
            <h2
              id="new-transaction-modal-title"
              className="text-base sm:text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 flex items-center gap-2"
            >
              {isIncome ? 'Nova receita' : 'Nova fatura'}
            </h2>
            <p className="text-xs font-normal text-zinc-500 dark:text-zinc-400">
              {isIncome
                ? 'Registre salários, rendimentos ou entradas no caixa'
                : 'Cadastre os detalhes da sua fatura ou despesa'}
            </p>
          </div>
        </div>

        <button
          onClick={onClose}
          type="button"
          className="w-9 h-9 rounded-xl bg-white dark:bg-[#1c2028] border border-zinc-200 dark:border-[#2f333e] text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white flex items-center justify-center transition-all cursor-pointer shadow-xs"
          title="Fechar (ESC)"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Type Switcher (Despesa vs Receita) */}
      <div className="mt-4 grid grid-cols-2 gap-1.5 bg-white/80 dark:bg-[#13151a]/80 p-1 rounded-2xl border border-zinc-200/80 dark:border-[#242730]">
        <button
          type="button"
          onClick={() => onTypeSelect('expense')}
          className={`flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
            !isIncome
              ? 'bg-rose-500 text-white shadow-sm'
              : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
          }`}
        >
          <TrendingDown className="w-3.5 h-3.5" />
          <span>Despesa / Fatura</span>
        </button>
        <button
          type="button"
          onClick={() => onTypeSelect('income')}
          className={`flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
            isIncome
              ? 'bg-emerald-500 text-white shadow-sm'
              : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
          }`}
        >
          <TrendingUp className="w-3.5 h-3.5" />
          <span>Receita / Entrada</span>
        </button>
      </div>
    </div>
  );
}
