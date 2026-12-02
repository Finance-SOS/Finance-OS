import React from 'react';
import { motion } from 'motion/react';
import { CircleDot, Layers, Minus, Plus, Repeat } from 'lucide-react';
import { formatCurrency } from '../../lib/utils';
import {
  INSTALLMENT_PRESETS,
  RECURRENCE_OPTIONS,
  RecurrenceFrequency,
} from './transactionFormHelpers';

interface RecurrenceAndInstallmentSectionProps {
  isIncome: boolean;
  isInstallment: boolean;
  onIsInstallmentChange: (checked: boolean) => void;
  isFixed: boolean;
  onIsFixedChange: (checked: boolean) => void;
  recurrence: RecurrenceFrequency;
  onRecurrenceChange: (freq: RecurrenceFrequency) => void;
  onTotalInstallmentsChange: (value: string) => void;
  currentInstallment: string;
  onCurrentInstallmentChange: (value: string) => void;
  instCountNum: number;
  currentInstNum: number;
  installmentValue: number;
  totalPurchaseValue: number;
  installmentDateSample: string;
}

type PaymentMode = 'single' | 'installment' | 'recurring';

export function RecurrenceAndInstallmentSection({
  isIncome,
  isInstallment,
  onIsInstallmentChange,
  isFixed,
  onIsFixedChange,
  recurrence,
  onRecurrenceChange,
  onTotalInstallmentsChange,
  currentInstallment,
  onCurrentInstallmentChange,
  instCountNum,
  currentInstNum,
  installmentValue,
  totalPurchaseValue,
  installmentDateSample,
}: RecurrenceAndInstallmentSectionProps) {
  const activeMode: PaymentMode =
    isInstallment && !isIncome ? 'installment' : isFixed ? 'recurring' : 'single';

  const selectMode = (mode: PaymentMode) => {
    if (mode === 'single') {
      onIsInstallmentChange(false);
      onIsFixedChange(false);
    } else if (mode === 'installment') {
      onIsInstallmentChange(true);
      onIsFixedChange(false);
    } else {
      onIsInstallmentChange(false);
      onIsFixedChange(true);
    }
  };

  return (
    <div className="bg-zinc-50/90 dark:bg-[#181b21] border border-zinc-200/90 dark:border-[#242730] p-3.5 rounded-2xl space-y-3 transition-all">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <span className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
          {isIncome ? 'Frequência da receita' : 'Forma de cobrança'}
        </span>

        {/* 3-way (expense) or 2-way (income) segmented mode selector */}
        <div
          className={`grid gap-1 bg-zinc-200/60 dark:bg-[#101318] p-1 rounded-xl border border-zinc-200/80 dark:border-[#242730] ${
            isIncome ? 'grid-cols-2' : 'grid-cols-3'
          }`}
        >
          <button
            type="button"
            onClick={() => selectMode('single')}
            className={`flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
              activeMode === 'single'
                ? 'bg-white dark:bg-[#232833] text-zinc-900 dark:text-white shadow-xs'
                : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
            }`}
          >
            <CircleDot className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
            <span>{isIncome ? 'Única' : 'À vista'}</span>
          </button>

          {!isIncome && (
            <button
              type="button"
              onClick={() => selectMode('installment')}
              className={`flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                activeMode === 'installment'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
              }`}
            >
              <Layers className="w-3.5 h-3.5 shrink-0" />
              <span>Parcelada</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => selectMode('recurring')}
            className={`flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
              activeMode === 'recurring'
                ? 'bg-purple-600 text-white shadow-xs'
                : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
            }`}
          >
            <Repeat className="w-3.5 h-3.5 shrink-0" />
            <span>Recorrente</span>
          </button>
        </div>
      </div>

      {/* Installment Detailed Controls */}
      {activeMode === 'installment' && (
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.16 }}
          className="pt-3 border-t border-zinc-200/70 dark:border-white/10 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            {/* Presets */}
            <div className="flex items-center gap-1 flex-wrap">
              {INSTALLMENT_PRESETS.map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => {
                    onTotalInstallmentsChange(num.toString());
                    if (parseInt(currentInstallment, 10) > num) {
                      onCurrentInstallmentChange(num.toString());
                    }
                  }}
                  className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                    instCountNum === num
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-white dark:bg-[#1c2028] border border-zinc-200 dark:border-[#2f333e] text-zinc-700 dark:text-zinc-300 hover:border-indigo-400'
                  }`}
                >
                  {num}x
                </button>
              ))}
            </div>

            {/* Steppers */}
            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex items-center gap-1 bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#2a2e38] rounded-xl p-1">
                <span className="text-[10px] font-semibold uppercase px-1.5 text-zinc-400">
                  Atual
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onCurrentInstallmentChange(Math.max(1, currentInstNum - 1).toString())
                  }
                  className="w-6 h-6 flex items-center justify-center rounded-lg bg-zinc-100 dark:bg-[#1c2028] text-zinc-600 dark:text-zinc-300 hover:text-indigo-600 transition-colors cursor-pointer"
                  aria-label="Diminuir parcela atual"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <span className="w-6 text-center text-xs font-bold text-zinc-800 dark:text-white font-mono-numbers">
                  {currentInstNum}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onCurrentInstallmentChange(
                      Math.min(instCountNum, currentInstNum + 1).toString(),
                    )
                  }
                  className="w-6 h-6 flex items-center justify-center rounded-lg bg-zinc-100 dark:bg-[#1c2028] text-zinc-600 dark:text-zinc-300 hover:text-indigo-600 transition-colors cursor-pointer"
                  aria-label="Aumentar parcela atual"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>

              <div className="flex items-center gap-1 bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#2a2e38] rounded-xl p-1">
                <span className="text-[10px] font-semibold uppercase px-1.5 text-zinc-400">
                  Total
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const newVal = Math.max(2, instCountNum - 1).toString();
                    onTotalInstallmentsChange(newVal);
                    if (currentInstNum > parseInt(newVal, 10)) onCurrentInstallmentChange(newVal);
                  }}
                  className="w-6 h-6 flex items-center justify-center rounded-lg bg-zinc-100 dark:bg-[#1c2028] text-zinc-600 dark:text-zinc-300 hover:text-indigo-600 transition-colors cursor-pointer"
                  aria-label="Diminuir total de parcelas"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <span className="w-8 text-center text-xs font-bold text-zinc-800 dark:text-white font-mono-numbers">
                  {instCountNum}x
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onTotalInstallmentsChange(Math.min(240, instCountNum + 1).toString())
                  }
                  className="w-6 h-6 flex items-center justify-center rounded-lg bg-zinc-100 dark:bg-[#1c2028] text-zinc-600 dark:text-zinc-300 hover:text-indigo-600 transition-colors cursor-pointer"
                  aria-label="Aumentar total de parcelas"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>

          {/* Calculation summary */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 bg-white dark:bg-[#131822] border border-indigo-500/20 px-3 py-2.5 rounded-xl text-xs">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-bold text-indigo-600 dark:text-indigo-400 font-mono-numbers">
                {instCountNum}x de {formatCurrency(installmentValue)}
              </span>
              <span className="text-zinc-400">•</span>
              <span className="text-zinc-500 dark:text-zinc-400">
                Total:{' '}
                <strong className="text-zinc-800 dark:text-zinc-200 font-mono-numbers">
                  {formatCurrency(totalPurchaseValue)}
                </strong>
              </span>
            </div>
            <span className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
              {installmentDateSample}
            </span>
          </div>
        </motion.div>
      )}

      {/* Recurring Controls */}
      {activeMode === 'recurring' && (
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.16 }}
          className="pt-3 border-t border-zinc-200/70 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
        >
          <div className="flex gap-1.5">
            {RECURRENCE_OPTIONS.map((freq) => (
              <button
                key={freq}
                type="button"
                onClick={() => onRecurrenceChange(freq)}
                className={`text-xs font-semibold px-3 py-1.5 rounded-lg capitalize transition-all cursor-pointer ${
                  recurrence === freq
                    ? 'bg-purple-600 text-white shadow-xs'
                    : 'bg-white dark:bg-[#1c2028] border border-zinc-200 dark:border-[#2f333e] text-zinc-700 dark:text-zinc-300 hover:border-purple-400'
                }`}
              >
                {freq}
              </button>
            ))}
          </div>
          <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
            Projetado automaticamente nos próximos períodos
          </span>
        </motion.div>
      )}
    </div>
  );
}
