import React from 'react';
import { Calendar, CheckCircle2, Clock, CreditCard, Info, Sparkles } from 'lucide-react';
import { CustomAccount, CustomCategory } from '../../lib/settings';
import { getLocalISODate } from '../../lib/utils';
import { getDayFromDateString, setDayInDateString } from '../../lib/dateUtils';
import { CustomSelect } from '../ui/CustomSelect';
import {
  DAY_OPTIONS,
  EXPENSE_AMOUNT_PRESETS,
  INCOME_AMOUNT_PRESETS,
  QUICK_DUE_DAYS,
} from './transactionFormHelpers';

interface TransactionBasicFieldsProps {
  isIncome: boolean;
  isInstallment: boolean;
  currencySymbol: string;
  totalAmount: string;
  onTotalAmountChange: (value: string) => void;
  onQuickAdd: (addValue: number) => void;
  description: string;
  onDescriptionChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  autoDetected: boolean;
  userSelectedCategory: boolean;
  category: string;
  onCategoryChange: (value: string) => void;
  selectedCatColor: string;
  customCats: CustomCategory[];
  account: string;
  onAccountChange: (value: string) => void;
  customAccs: CustomAccount[];
  date: string;
  onDateChange: (newDate: string) => void;
  onSetQuickDate: (target: 'today' | 'yesterday') => void;
  isPaid: boolean;
  onIsPaidChange: (paid: boolean) => void;
}

export function TransactionBasicFields({
  isIncome,
  isInstallment,
  currencySymbol,
  totalAmount,
  onTotalAmountChange,
  onQuickAdd,
  description,
  onDescriptionChange,
  autoDetected,
  userSelectedCategory,
  category,
  onCategoryChange,
  selectedCatColor,
  customCats,
  account,
  onAccountChange,
  customAccs,
  date,
  onDateChange,
  onSetQuickDate,
  isPaid,
  onIsPaidChange,
}: TransactionBasicFieldsProps) {
  const amountPresets = isIncome ? INCOME_AMOUNT_PRESETS : EXPENSE_AMOUNT_PRESETS;
  const todayIso = getLocalISODate();

  return (
    <>
      {/* Amount Section */}
      <div className="bg-zinc-50 dark:bg-[#181b21] border border-zinc-200 dark:border-[#242730] p-3.5 sm:p-4 rounded-2xl space-y-2.5 sm:space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <label className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-widest flex items-center gap-1.5">
            {isIncome ? 'Valor da Entrada' : `Valor Total ${isInstallment ? '(Compra Completa)' : ''}`}
          </label>

          {/* Quick Add Presets */}
          <div className="flex items-center gap-1 flex-wrap">
            {amountPresets.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => onQuickAdd(preset)}
                className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-white dark:bg-[#1c2028] border border-zinc-200 dark:border-[#2f333e] text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-[#262a35] transition-all cursor-pointer shadow-xs"
                title={`Adicionar +${currencySymbol} ${preset}`}
              >
                +{preset}
              </button>
            ))}
            {totalAmount && (
              <button
                type="button"
                onClick={() => onTotalAmountChange('')}
                className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-500/30 transition-colors cursor-pointer"
              >
                Limpar
              </button>
            )}
          </div>
        </div>

        <div className="relative flex items-center">
          <span
            className={`absolute left-4 font-semibold text-xl sm:text-2xl pointer-events-none ${
              isIncome ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {currencySymbol}
          </span>
          <input
            required
            type="number"
            step="0.01"
            min="0.01"
            value={totalAmount}
            onChange={(e) => onTotalAmountChange(e.target.value)}
            className={`w-full bg-white dark:bg-[#181b21] border border-zinc-300 dark:border-[#2f333e] rounded-2xl pl-12 pr-4 py-3.5 text-2xl sm:text-3xl font-semibold font-mono-numbers transition-all outline-none shadow-xs ${
              isIncome
                ? 'text-emerald-600 dark:text-emerald-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20'
                : 'text-rose-600 dark:text-rose-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20'
            }`}
            placeholder="0,00"
          />
        </div>
      </div>

      {/* Description & Category */}
      <div className="space-y-4">
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-widest">
              {isIncome ? 'Descrição da Receita' : 'Descrição da Fatura'}
            </label>
            {autoDetected && !userSelectedCategory && (
              <span className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-300 bg-indigo-500/20 border border-indigo-500/30 px-2.5 py-0.5 rounded-full flex items-center gap-1 animate-pulse backdrop-blur-md">
                <Sparkles className="w-3 h-3" /> Categoria Sugerida
              </span>
            )}
          </div>
          <input
            required
            value={description}
            onChange={onDescriptionChange}
            className="w-full bg-white dark:bg-[#181b21] border border-zinc-300 dark:border-[#2f333e] rounded-2xl px-4 py-3 text-xs sm:text-sm font-bold text-zinc-900 dark:text-white transition-all outline-none placeholder:text-zinc-400 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 dark:focus:border-indigo-500 shadow-xs"
            placeholder={
              isIncome ? 'Ex: Salário Mensal, Freelance, Dividendos...' : 'Ex: Supermercado, Aluguel, Uber...'
            }
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Category Dropdown with Color Pill */}
          <div>
            <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-widest mb-1.5">
              Categoria
            </label>
            <CustomSelect
              value={category}
              onChange={onCategoryChange}
              dotColor={selectedCatColor}
              size="lg"
              className="w-full"
              options={customCats.map((cat) => ({
                value: cat.id,
                label: cat.label,
                dotColor: cat.color,
              }))}
            />
          </div>

          {/* Payment Account/Method */}
          <div>
            <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-widest mb-1.5">
              Método / Conta
            </label>
            <CustomSelect
              value={account}
              onChange={onAccountChange}
              icon={<CreditCard className="w-4 h-4 text-indigo-500" />}
              size="lg"
              className="w-full"
              options={[
                { value: '', label: 'Não informado', dotColor: '#94a3b8' },
                ...customAccs.map((acc) => ({
                  value: acc.id,
                  label: acc.label,
                  dotColor: acc.color,
                })),
              ]}
            />
          </div>
        </div>
      </div>

      {/* Date & Payment Status */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-widest flex items-center gap-1.5 mb-1.5">
            <Calendar className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
            <span>{isIncome ? 'Data do Recebimento' : 'Vencimento da Fatura'}</span>
          </label>
          <div className="flex items-center gap-2">
            <CustomSelect
              value={getDayFromDateString(date)}
              onChange={(val) => {
                const newDate = setDayInDateString(date || getLocalISODate(), Number(val));
                onDateChange(newDate);
              }}
              variant="indigo"
              size="lg"
              className="shrink-0 w-25"
              menuMinWidth={140}
              title="Escolher o dia de vencimento (1 a 31)"
              options={DAY_OPTIONS}
            />
            <input
              required
              type="date"
              value={date}
              onChange={(e) => onDateChange(e.target.value)}
              className="flex-1 min-w-0 h-10.5 bg-white dark:bg-[#181b21] border border-zinc-300 dark:border-[#2f333e] rounded-2xl px-3 py-2 text-xs font-bold text-zinc-800 dark:text-zinc-100 transition-all outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 dark:focus:border-indigo-500 cursor-pointer shadow-xs"
            />
          </div>
        </div>

        {/* Status Toggle (Pago vs Pendente / Recebido vs A Receber) */}
        <div>
          <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-widest mb-1.5">
            {isIncome ? 'Status da Entrada' : 'Status de Pagamento'}
          </label>
          <div className="flex bg-zinc-100 dark:bg-[#181b21] border border-zinc-200 dark:border-[#242730] p-1 rounded-2xl shadow-xs h-10.5">
            <button
              type="button"
              onClick={() => onIsPaidChange(true)}
              className={`flex-1 h-full px-2 text-xs font-semibold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                isPaid
                  ? 'bg-emerald-500 text-white shadow-md'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
              title={isIncome ? 'Entrada já creditada e somada no balanço' : 'Fatura paga'}
            >
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>{isIncome ? 'Recebido' : 'Pago'}</span>
            </button>
            <button
              type="button"
              onClick={() => onIsPaidChange(false)}
              className={`flex-1 h-full px-2 text-xs font-semibold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                !isPaid
                  ? 'bg-amber-500 text-white shadow-md'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
              title={isIncome ? 'Entrada prevista, só somará no vencimento' : 'Fatura pendente'}
            >
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span>{isIncome ? 'A Receber' : 'Pendente'}</span>
            </button>
          </div>
        </div>

        {/* Quick Due Date Buttons Bar */}
        <div className="sm:col-span-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-zinc-50/90 dark:bg-[#181b21]/90 border border-zinc-200/80 dark:border-[#242730] rounded-2xl px-3.5 py-2.5">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 flex items-center gap-1.5 shrink-0">
            <Calendar className="w-3 h-3 text-indigo-500 shrink-0" />
            <span>{isIncome ? 'Dia Rápido:' : 'Dia de Vencimento:'}</span>
          </span>
          <div className="grid grid-cols-3 sm:flex sm:items-center gap-1.5 w-full sm:w-auto">
            {QUICK_DUE_DAYS.map((d) => {
              const isSelectedDay = getDayFromDateString(date) === d;
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => onDateChange(setDayInDateString(date || getLocalISODate(), d))}
                  className={`text-[11px] font-semibold px-2.5 py-1 rounded-xl border transition-all cursor-pointer whitespace-nowrap text-center ${
                    isSelectedDay
                      ? 'bg-indigo-600 text-white border-indigo-500 shadow-xs'
                      : 'bg-white dark:bg-zinc-800/90 border-zinc-200/90 dark:border-[#2f333e] text-zinc-600 dark:text-zinc-300 hover:border-indigo-400 dark:hover:border-indigo-500/50 hover:text-indigo-600 dark:hover:text-indigo-400'
                  }`}
                  title={`Definir vencimento para o dia ${d}`}
                >
                  Dia {String(d).padStart(2, '0')}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => onSetQuickDate('today')}
              className={`text-[11px] font-semibold px-2.5 py-1 rounded-xl border transition-all cursor-pointer whitespace-nowrap text-center ${
                date === todayIso
                  ? 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border-indigo-500/40'
                  : 'bg-indigo-50/70 dark:bg-indigo-950/30 border-indigo-200/80 dark:border-indigo-800/50 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100/80 dark:hover:bg-indigo-900/40'
              }`}
              title="Definir para a data de hoje"
            >
              Hoje
            </button>
          </div>
        </div>

        {/* Aviso Informativo para Receitas Futuras */}
        {isIncome && date > todayIso && !isPaid && (
          <div className="sm:col-span-2 p-3 rounded-2xl bg-teal-500/10 border border-teal-500/25 flex items-start gap-2.5 text-teal-800 dark:text-teal-300 animate-in fade-in duration-200">
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-teal-600 dark:text-teal-400" />
            <p className="text-xs font-bold leading-relaxed">
              Esta receita está agendada para <strong>{date.split('-').reverse().join('/')}</strong>. Como o
              status é <em>"A Receber"</em>, ela{' '}
              <strong>só será somada ao total de receitas quando vencer nessa data</strong> (ou quando você
              marcá-la como <em>"Recebido"</em>).
            </p>
          </div>
        )}
      </div>
    </>
  );
}
