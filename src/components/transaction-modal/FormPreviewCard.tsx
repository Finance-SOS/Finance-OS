import React from 'react';
import { Receipt } from 'lucide-react';
import { formatCurrency } from '../../lib/utils';

interface FormPreviewCardProps {
  isIncome: boolean;
  isPaid: boolean;
  description: string;
  selectedCategory: { label: string; color: string };
  selectedAccount?: { label: string };
  installmentValue: number;
  isInstallment: boolean;
  instCountNum: number;
  currentInstNum: number;
  amountNum: number;
}

export function FormPreviewCard({
  isIncome,
  isPaid,
  description,
  selectedCategory,
  selectedAccount,
  installmentValue,
  isInstallment,
  instCountNum,
  currentInstNum,
  amountNum,
}: FormPreviewCardProps) {
  return (
    <div className="bg-zinc-900 dark:bg-[#0f1115] border border-zinc-800 dark:border-[#242730] text-white p-4 rounded-xl space-y-2">
      <div className="flex items-center justify-between text-[11px] text-zinc-400 uppercase tracking-wider font-semibold border-b border-white/10 pb-2">
        <span className="flex items-center gap-1.5 text-zinc-300">
          <Receipt className="w-3.5 h-3.5 text-indigo-400" /> Prévia do lançamento
        </span>
        <span className={isPaid ? 'text-emerald-400' : 'text-amber-400'}>
          {isPaid ? (isIncome ? 'Recebido' : 'Pago') : isIncome ? 'A receber' : 'Pendente'}
        </span>
      </div>

      <div className="flex items-center justify-between gap-2 pt-1">
        <div className="min-w-0">
          <p className="font-semibold text-sm text-white truncate max-w-44 sm:max-w-60">
            {description.trim() || (isIncome ? 'Descrição da receita' : 'Descrição da fatura')}
          </p>
          <div className="flex items-center gap-2 mt-1 flex-wrap">
            <span
              className="text-[10px] font-semibold px-2 py-0.5 rounded-md text-white"
              style={{ backgroundColor: selectedCategory.color }}
            >
              {selectedCategory.label}
            </span>
            {selectedAccount && (
              <span className="text-[11px] text-zinc-400 font-medium truncate">
                via {selectedAccount.label}
              </span>
            )}
          </div>
        </div>

        <div className="text-right shrink-0">
          <p
            className={`text-base sm:text-lg font-semibold font-mono-numbers ${
              isIncome ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {isIncome ? '+' : '-'}
            {formatCurrency(installmentValue)}
          </p>
          {isInstallment && !isIncome && instCountNum > 1 && (
            <p className="text-[10px] text-zinc-400 font-medium">
              {currentInstNum}/{instCountNum} ({formatCurrency(amountNum)})
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
