import React from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  History,
  Info,
  Sparkles,
  X,
} from 'lucide-react';
import { CustomAccount, CustomCategory } from '../../lib/settings';
import { getLocalISODate } from '../../lib/utils';
import { getDayFromDateString, setDayInDateString } from '../../lib/dateUtils';
import { CustomSelect } from '../ui/CustomSelect';
import {
  DAY_OPTIONS,
  EXPENSE_AMOUNT_PRESETS,
  INCOME_AMOUNT_PRESETS,
  InstallmentAmountMode,
  QUICK_DUE_DAYS,
  RecentDescriptionSuggestion,
} from './transactionFormHelpers';

interface TransactionBasicFieldsProps {
  isIncome: boolean;
  isInstallment: boolean;
  installmentAmountMode: InstallmentAmountMode;
  onInstallmentAmountModeChange: (mode: InstallmentAmountMode) => void;
  currencySymbol: string;
  totalAmount: string;
  onTotalAmountChange: (value: string) => void;
  onQuickAdd: (addValue: number) => void;
  amountInputRef: React.RefObject<HTMLInputElement | null>;
  description: string;
  onDescriptionChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  descriptionInputRef: React.RefObject<HTMLInputElement | null>;
  recentSuggestions: RecentDescriptionSuggestion[];
  onApplySuggestion: (suggestion: RecentDescriptionSuggestion) => void;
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
  onSetQuickDate: (target: 'today' | 'yesterday' | 'tomorrow') => void;
  isPaid: boolean;
  onIsPaidChange: (paid: boolean) => void;
}

export function TransactionBasicFields({
  isIncome,
  isInstallment,
  installmentAmountMode,
  onInstallmentAmountModeChange,
  currencySymbol,
  totalAmount,
  onTotalAmountChange,
  onQuickAdd,
  amountInputRef,
  description,
  onDescriptionChange,
  descriptionInputRef,
  recentSuggestions,
  onApplySuggestion,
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
  const tomorrowDate = new Date();
  tomorrowDate.setDate(tomorrowDate.getDate() + 1);
  const tomorrowIso = getLocalISODate(tomorrowDate);

  const categoryColorById = React.useMemo(() => {
    const map = new Map<string, string>();
    for (const c of customCats) map.set(c.id, c.color);
    return map;
  }, [customCats]);

  const amountLabel = isIncome
    ? 'Valor da entrada'
    : isInstallment
      ? installmentAmountMode === 'installment'
        ? 'Valor de cada parcela'
        : 'Valor total da compra'
      : 'Valor da fatura';

  return (
    <>
      {/* Hero Amount Section */}
      <div className="bg-zinc-50/90 dark:bg-[#181b21] border border-zinc-200/90 dark:border-[#242730] p-3.5 sm:p-4 rounded-2xl space-y-2.5">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <label
            htmlFor="tx-amount-input"
            className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider"
          >
            {amountLabel}
          </label>

          {isInstallment && !isIncome ? (
            <div className="inline-flex items-center bg-zinc-200/70 dark:bg-[#101318] p-0.5 rounded-lg border border-zinc-200 dark:border-[#2a2e38]">
              <button
                type="button"
                onClick={() => onInstallmentAmountModeChange('total')}
                className={`px-2 py-0.5 rounded-md text-[10px] font-semibold transition-all cursor-pointer ${
                  installmentAmountMode === 'total'
                    ? 'bg-white dark:bg-[#232833] text-indigo-600 dark:text-indigo-300 shadow-xs'
                    : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
                }`}
              >
                Total
              </button>
              <button
                type="button"
                onClick={() => onInstallmentAmountModeChange('installment')}
                className={`px-2 py-0.5 rounded-md text-[10px] font-semibold transition-all cursor-pointer ${
                  installmentAmountMode === 'installment'
                    ? 'bg-white dark:bg-[#232833] text-indigo-600 dark:text-indigo-300 shadow-xs'
                    : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
                }`}
              >
                Por parcela
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1 flex-wrap">
              {amountPresets.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onQuickAdd(preset)}
                  className="text-[11px] font-semibold px-2 py-0.5 rounded-lg bg-(--surface-card) border border-(--border-hairline) text-zinc-600 dark:text-zinc-300 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-300 transition-colors cursor-pointer"
                  title={`Somar +${currencySymbol} ${preset}`}
                >
                  +{preset}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="relative flex items-center">
          <span
            className={`absolute left-3.5 font-bold text-lg sm:text-xl pointer-events-none select-none ${
              isIncome ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {currencySymbol}
          </span>
          <input
            id="tx-amount-input"
            ref={amountInputRef}
            required
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={totalAmount}
            onChange={(e) => onTotalAmountChange(e.target.value)}
            className={`w-full bg-white dark:bg-[#13151a] border border-zinc-300/90 dark:border-[#2f333e] rounded-xl pl-11 pr-10 py-3 text-2xl sm:text-3xl font-bold font-mono-numbers transition-all outline-none shadow-xs placeholder:text-zinc-300 dark:placeholder:text-zinc-700 ${
              isIncome
                ? 'text-emerald-600 dark:text-emerald-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20'
                : 'text-rose-600 dark:text-rose-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20'
            }`}
            placeholder="0,00"
          />
          {totalAmount && (
            <button
              type="button"
              onClick={() => onTotalAmountChange('')}
              className="absolute right-3 w-6 h-6 rounded-full bg-zinc-100 dark:bg-[#232730] text-zinc-400 hover:text-rose-500 flex items-center justify-center transition-colors cursor-pointer"
              title="Limpar valor"
              aria-label="Limpar valor"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Presets below input when installment toggle occupies the top row */}
        {isInstallment && !isIncome && (
          <div className="flex items-center gap-1 flex-wrap pt-0.5">
            <span className="text-[10px] font-semibold text-zinc-400 dark:text-zinc-500 mr-1">
              Somar:
            </span>
            {amountPresets.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => onQuickAdd(preset)}
                className="text-[11px] font-semibold px-2 py-0.5 rounded-lg bg-(--surface-card) border border-(--border-hairline) text-zinc-600 dark:text-zinc-300 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-300 transition-colors cursor-pointer"
              >
                +{preset}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Description & Smart Suggestions */}
      <div className="space-y-3">
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="tx-description-input"
              className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider"
            >
              {isIncome ? 'Descrição da receita' : 'Descrição da fatura'}
            </label>
            {autoDetected && !userSelectedCategory && (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-500/12 border border-indigo-500/25 px-2 py-0.5 rounded-full">
                <Sparkles className="w-3 h-3" /> Categoria automática
              </span>
            )}
          </div>
          <input
            id="tx-description-input"
            ref={descriptionInputRef}
            required
            autoCapitalize="sentences"
            autoCorrect="on"
            spellCheck
            value={description}
            onChange={onDescriptionChange}
            className="w-full bg-white dark:bg-[#181b21] border border-zinc-300/90 dark:border-[#2f333e] rounded-xl px-3.5 py-2.5 text-sm font-semibold text-zinc-900 dark:text-white transition-all outline-none placeholder:text-zinc-400 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 shadow-xs"
            placeholder={
              isIncome
                ? 'Ex: Salário Mensal, Freelance, Dividendos...'
                : 'Ex: Supermercado, Aluguel, Netflix, Farmácia...'
            }
          />

          {/* Smart Recent History Chips */}
          {recentSuggestions.length > 0 && (
            <div className="flex items-center gap-1.5 mt-2 overflow-x-auto pb-0.5 no-scrollbar">
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-zinc-400 dark:text-zinc-500 shrink-0">
                <History className="w-3 h-3" /> Recentes:
              </span>
              {recentSuggestions.map((item) => (
                <button
                  key={item.description}
                  type="button"
                  onClick={() => onApplySuggestion(item)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-100/90 dark:bg-[#1c2028] hover:bg-indigo-500/12 border border-zinc-200/80 dark:border-[#2a2e38] hover:border-indigo-500/35 text-[11px] font-medium text-zinc-700 dark:text-zinc-300 hover:text-indigo-700 dark:hover:text-indigo-300 transition-all cursor-pointer shrink-0 max-w-42.5"
                  title={`Preencher "${item.description}" com categoria e conta usadas anteriormente`}
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: categoryColorById.get(item.category) || '#6b7280' }}
                  />
                  <span className="truncate">{item.description}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Category & Account */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-1.5">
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

          <div>
            <label className="block text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-1.5">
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

      {/* Date & Status */}
      <div className="space-y-2.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider flex items-center gap-1.5 mb-1.5">
              <Calendar className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
              <span>{isIncome ? 'Data do recebimento' : 'Vencimento'}</span>
            </label>
            <div className="flex items-center gap-1.5">
              <CustomSelect
                value={getDayFromDateString(date)}
                onChange={(val) => {
                  const newDate = setDayInDateString(date || getLocalISODate(), Number(val));
                  onDateChange(newDate);
                }}
                variant="indigo"
                size="lg"
                className="shrink-0 w-24"
                menuMinWidth={136}
                title="Escolher o dia de vencimento (1 a 31)"
                options={DAY_OPTIONS}
              />
              <input
                required
                type="date"
                value={date}
                onChange={(e) => onDateChange(e.target.value)}
                className="flex-1 min-w-0 h-10.5 bg-white dark:bg-[#181b21] border border-zinc-300/90 dark:border-[#2f333e] rounded-2xl px-3 py-2 text-xs font-bold text-zinc-800 dark:text-zinc-100 transition-all outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 cursor-pointer shadow-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-1.5">
              {isIncome ? 'Status da entrada' : 'Status de pagamento'}
            </label>
            <div className="flex bg-zinc-100 dark:bg-[#181b21] border border-zinc-200 dark:border-[#242730] p-1 rounded-2xl shadow-xs h-10.5">
              <button
                type="button"
                onClick={() => onIsPaidChange(false)}
                className={`flex-1 h-full px-2 text-xs font-semibold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  !isPaid
                    ? 'bg-amber-500 text-white shadow-sm'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                }`}
                title={isIncome ? 'Entrada prevista, só somará no vencimento' : 'Fatura pendente'}
              >
                <Clock className="w-3.5 h-3.5 shrink-0" />
                <span>{isIncome ? 'A Receber' : 'Pendente'}</span>
              </button>
              <button
                type="button"
                onClick={() => onIsPaidChange(true)}
                className={`flex-1 h-full px-2 text-xs font-semibold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  isPaid
                    ? 'bg-emerald-500 text-white shadow-sm'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                }`}
                title={isIncome ? 'Entrada já creditada e somada no balanço' : 'Fatura paga'}
              >
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>{isIncome ? 'Recebido' : 'Pago'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Compact Quick Due Date Bar */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 mr-0.5">
            {isIncome ? 'Atalho:' : 'Vence:'}
          </span>
          <button
            type="button"
            onClick={() => onSetQuickDate('today')}
            className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg border transition-all cursor-pointer ${
              date === todayIso
                ? 'bg-indigo-600 text-white border-indigo-500 shadow-xs'
                : 'bg-zinc-50 dark:bg-[#181b21] border-zinc-200 dark:border-[#2a2e38] text-zinc-600 dark:text-zinc-300 hover:border-indigo-400'
            }`}
          >
            Hoje
          </button>
          <button
            type="button"
            onClick={() => onSetQuickDate('tomorrow')}
            className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg border transition-all cursor-pointer ${
              date === tomorrowIso
                ? 'bg-indigo-600 text-white border-indigo-500 shadow-xs'
                : 'bg-zinc-50 dark:bg-[#181b21] border-zinc-200 dark:border-[#2a2e38] text-zinc-600 dark:text-zinc-300 hover:border-indigo-400'
            }`}
          >
            Amanhã
          </button>
          <span className="text-zinc-300 dark:text-zinc-700 mx-0.5">·</span>
          {QUICK_DUE_DAYS.map((d) => {
            const isSelectedDay = getDayFromDateString(date) === d && date !== todayIso && date !== tomorrowIso;
            return (
              <button
                key={d}
                type="button"
                onClick={() => onDateChange(setDayInDateString(date || getLocalISODate(), d))}
                className={`text-[11px] font-semibold px-2 py-1 rounded-lg border transition-all cursor-pointer ${
                  isSelectedDay
                    ? 'bg-indigo-600 text-white border-indigo-500 shadow-xs'
                    : 'bg-white dark:bg-[#181b21] border-zinc-200/90 dark:border-[#2a2e38] text-zinc-600 dark:text-zinc-300 hover:border-indigo-400'
                }`}
                title={`Definir vencimento para o dia ${d}`}
              >
                Dia {String(d).padStart(2, '0')}
              </button>
            );
          })}
        </div>

        {/* Future Income Notice */}
        {isIncome && date > todayIso && !isPaid && (
          <div className="p-2.5 rounded-xl bg-teal-500/10 border border-teal-500/25 flex items-start gap-2 text-teal-800 dark:text-teal-300">
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-teal-600 dark:text-teal-400" />
            <p className="text-[11px] font-medium leading-relaxed">
              Agendada para <strong>{date.split('-').reverse().join('/')}</strong>: entra no saldo
              automaticamente na data de vencimento ou ao marcar como <em>Recebido</em>.
            </p>
          </div>
        )}
      </div>
    </>
  );
}
