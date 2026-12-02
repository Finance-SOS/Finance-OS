import React from 'react';
import { Folder, Layers, Repeat } from 'lucide-react';
import { formatCurrency } from '../../lib/utils';
import { formatShortDateBR, RecurrenceFrequency } from './transactionFormHelpers';

interface FormPreviewCardProps {
  isIncome: boolean;
  isPaid: boolean;
  description: string;
  date: string;
  selectedCategory: { label: string; color: string };
  selectedAccount?: { label: string };
  group?: string;
  installmentValue: number;
  totalPurchaseValue: number;
  isInstallment: boolean;
  isFixed: boolean;
  recurrence: RecurrenceFrequency;
  instCountNum: number;
  currentInstNum: number;
}

export function FormPreviewCard({
  isIncome,
  isPaid,
  description,
  date,
  selectedCategory,
  selectedAccount,
  group,
  installmentValue,
  totalPurchaseValue,
  isInstallment,
  isFixed,
  recurrence,
  instCountNum,
  currentInstNum,
}: FormPreviewCardProps) {
  const shortDate = formatShortDateBR(date);

  return (
    <div className="px-4 py-2.5 sm:px-5 bg-zinc-900 dark:bg-[#0b0d11] border-t border-zinc-800 dark:border-[#242730] text-white flex items-center justify-between gap-3 shrink-0">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0 ring-2 ring-white/15"
            style={{ backgroundColor: selectedCategory.color }}
          />
          <p className="font-semibold text-xs sm:text-sm text-white truncate">
            {description.trim() || (isIncome ? 'Nova receita' : 'Nova fatura')}
          </p>
          <span
            className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md shrink-0 ${
              isPaid
                ? 'bg-emerald-500/20 text-emerald-300'
                : 'bg-amber-500/20 text-amber-300'
            }`}
          >
            {isPaid ? (isIncome ? 'Recebido' : 'Pago') : isIncome ? 'A receber' : 'Pendente'}
          </span>
        </div>

        <div className="flex items-center gap-2 mt-1 text-[11px] text-zinc-400 flex-wrap">
          <span className="font-medium text-zinc-300">{selectedCategory.label}</span>
          {shortDate && <span>• {shortDate}</span>}
          {selectedAccount && <span className="truncate max-w-[110px]">• {selectedAccount.label}</span>}
          {group && (
            <span className="inline-flex items-center gap-1 text-indigo-300">
              <Folder className="w-3 h-3" /> {group}
            </span>
          )}
          {isInstallment && !isIncome && instCountNum > 1 && (
            <span className="inline-flex items-center gap-1 text-indigo-300">
              <Layers className="w-3 h-3" /> {currentInstNum}/{instCountNum}
            </span>
          )}
          {isFixed && (
            <span className="inline-flex items-center gap-1 text-purple-300 capitalize">
              <Repeat className="w-3 h-3" /> {recurrence}
            </span>
          )}
        </div>
      </div>

      <div className="text-right shrink-0">
        <p
          className={`text-sm sm:text-base font-bold font-mono-numbers ${
            isIncome ? 'text-emerald-400' : 'text-rose-400'
          }`}
        >
          {isIncome ? '+' : '-'}
          {formatCurrency(installmentValue)}
        </p>
        {isInstallment && !isIncome && instCountNum > 1 && (
          <p className="text-[10px] text-zinc-400 font-mono-numbers">
            Total {formatCurrency(totalPurchaseValue)}
          </p>
        )}
      </div>
    </div>
  );
}
