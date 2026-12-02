import React from 'react';
import { motion } from 'motion/react';
import { Layers, Minus, Plus, Repeat } from 'lucide-react';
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
  installmentDateSample: string;
}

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
  installmentDateSample,
}: RecurrenceAndInstallmentSectionProps) {
  return (
    <div className="bg-zinc-50 dark:bg-[#181b21] border border-zinc-200 dark:border-[#242730] p-4 rounded-2xl space-y-4 transition-all">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Installment Checkbox (Only for expenses) */}
        {!isIncome && (
          <label className="flex items-center gap-2.5 cursor-pointer group">
            <input
              type="checkbox"
              checked={isInstallment}
              onChange={(e) => {
                onIsInstallmentChange(e.target.checked);
                if (e.target.checked) onIsFixedChange(false);
              }}
              className="w-4 h-4 text-indigo-600 rounded border-zinc-300 focus:ring-indigo-500"
            />
            <div className="flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-indigo-500" />
              <span className="text-xs font-bold text-zinc-700 dark:text-zinc-200 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                Compra Parcelada
              </span>
            </div>
          </label>
        )}

        {/* Recurring Checkbox */}
        <label className="flex items-center gap-2.5 cursor-pointer group">
          <input
            type="checkbox"
            checked={isFixed}
            onChange={(e) => {
              onIsFixedChange(e.target.checked);
              if (e.target.checked) onIsInstallmentChange(false);
            }}
            className="w-4 h-4 text-purple-600 rounded border-zinc-300 focus:ring-purple-500"
          />
          <div className="flex items-center gap-1.5">
            <Repeat className="w-4 h-4 text-purple-500" />
            <span className="text-xs font-bold text-zinc-700 dark:text-zinc-200 group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">
              {isIncome ? 'Receita Recorrente / Salário Fixo' : 'Fatura Recorrente / Fixa'}
            </span>
          </div>
        </label>
      </div>

      {/* Installment Detailed Controls */}
      {isInstallment && !isIncome && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="pt-3 border-t border-zinc-200/60 dark:border-white/10 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Presets */}
            <div className="flex items-center gap-1 flex-wrap">
              <span className="text-[11px] font-semibold text-zinc-400 dark:text-zinc-500 mr-1">
                Rápido:
              </span>
              {INSTALLMENT_PRESETS.map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => {
                    onTotalInstallmentsChange(num.toString());
                    if (parseInt(currentInstallment) > num) {
                      onCurrentInstallmentChange(num.toString());
                    }
                  }}
                  className={`text-[11px] font-semibold px-2.5 py-1 rounded-xl transition-all cursor-pointer ${
                    instCountNum === num
                      ? 'bg-indigo-600 text-white shadow-md'
                      : 'bg-white dark:bg-[#1c2028] border border-zinc-200 dark:border-[#2f333e] text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-[#262a35]'
                  }`}
                >
                  {num}x
                </button>
              ))}
            </div>

            {/* Steppers */}
            <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
              <div className="flex items-center gap-1 bg-zinc-100 dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-xl p-1 shadow-xs">
                <span className="text-[10px] font-semibold uppercase px-2 text-zinc-400">Parcela:</span>
                <button
                  type="button"
                  onClick={() => onCurrentInstallmentChange(Math.max(1, currentInstNum - 1).toString())}
                  className="w-7 h-7 flex items-center justify-center rounded-lg bg-white dark:bg-[#1c2028] border border-zinc-200 dark:border-[#2f333e] text-zinc-600 dark:text-zinc-300 hover:text-indigo-600 transition-colors cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-8 text-center text-xs font-semibold text-zinc-800 dark:text-white">
                  {currentInstNum}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onCurrentInstallmentChange(Math.min(instCountNum, currentInstNum + 1).toString())
                  }
                  className="w-7 h-7 flex items-center justify-center rounded-lg bg-white dark:bg-[#1c2028] border border-zinc-200 dark:border-[#2f333e] text-zinc-600 dark:text-zinc-300 hover:text-indigo-600 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex items-center gap-1 bg-zinc-100 dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-xl p-1 shadow-xs">
                <span className="text-[10px] font-semibold uppercase px-2 text-zinc-400">Total:</span>
                <button
                  type="button"
                  onClick={() => {
                    const newVal = Math.max(2, instCountNum - 1).toString();
                    onTotalInstallmentsChange(newVal);
                    if (currentInstNum > parseInt(newVal)) onCurrentInstallmentChange(newVal);
                  }}
                  className="w-7 h-7 flex items-center justify-center rounded-lg bg-white dark:bg-[#1c2028] border border-zinc-200 dark:border-[#2f333e] text-zinc-600 dark:text-zinc-300 hover:text-indigo-600 transition-colors cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-8 text-center text-xs font-semibold text-zinc-800 dark:text-white">
                  {instCountNum}x
                </span>
                <button
                  type="button"
                  onClick={() => onTotalInstallmentsChange((instCountNum + 1).toString())}
                  className="w-7 h-7 flex items-center justify-center rounded-lg bg-white dark:bg-[#1c2028] border border-zinc-200 dark:border-[#2f333e] text-zinc-600 dark:text-zinc-300 hover:text-indigo-600 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Calculation summary banner */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 bg-white dark:bg-[#172033] border border-zinc-200 dark:border-[#2f333e] p-3 rounded-2xl text-xs shadow-xs">
            <div>
              <span className="font-semibold text-zinc-600 dark:text-zinc-300">
                Valor de cada parcela:{' '}
              </span>
              <strong className="text-indigo-600 dark:text-indigo-400 font-mono-numbers text-sm font-bold">
                {formatCurrency(installmentValue)}
              </strong>
            </div>
            <span className="text-[11px] text-zinc-500 dark:text-zinc-400 font-bold">
              {installmentDateSample}
            </span>
          </div>
        </motion.div>
      )}

      {/* Recurring Controls */}
      {isFixed && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="pt-3 border-t border-zinc-200/60 dark:border-white/10 flex flex-wrap items-center gap-2 sm:gap-3"
        >
          <label className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-widest">
            Frequência:
          </label>
          <div className="flex gap-2">
            {RECURRENCE_OPTIONS.map((freq) => (
              <button
                key={freq}
                type="button"
                onClick={() => onRecurrenceChange(freq)}
                className={`text-xs font-semibold px-3.5 py-1.5 rounded-xl capitalize transition-all cursor-pointer ${
                  recurrence === freq
                    ? 'bg-purple-600 text-white shadow-md'
                    : 'bg-white dark:bg-[#1c2028] border border-zinc-200 dark:border-[#2f333e] text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-[#262a35]'
                }`}
              >
                {freq}
              </button>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
}
