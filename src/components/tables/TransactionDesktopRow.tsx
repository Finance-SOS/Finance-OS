import type { MouseEvent } from 'react';
import { motion } from 'motion/react';
import {
  Check,
  Pencil,
  Trash2,
  Copy,
  CheckCircle2,
  Clock,
  CreditCard,
  Folder,
  Calendar,
  CalendarClock,
  BadgeCheck,
  AlertTriangle,
} from 'lucide-react';
import { Transaction } from '../../types';
import { formatCurrency, getLocalISODate } from '../../lib/utils';
import {
  setDayInDateString,
  getDayFromDateString,
  InstallmentPayoffSummary,
  parsePostponedRecurrence,
  formatMonthShortYear,
  shiftDateByMonths,
} from '../../lib/dateUtils';
import {
  CustomCategory,
  CustomAccount,
  getCategoryLabel,
  getAccountLabel,
} from '../../lib/settings';
import { getCategoryIcon, formatFullDate } from '../../lib/categoryIcons';
import { CustomSelect } from '../ui/CustomSelect';
import { DAY_OPTIONS, AttachmentBadge } from './tableHelpers';
import { TransactionDesktopEditCell } from './TransactionDesktopEditCell';
import {
  InvoiceEndMonthTooltip,
  useInvoiceEndMonthHover,
} from '../ui/InvoiceEndMonthTooltip';

interface TransactionDesktopRowProps {
  tx: Transaction;
  txKey: string;
  isEditing: boolean;
  isSelected: boolean;
  isQuickDueDayOpen: boolean;
  folderFilter: string;
  customCats: CustomCategory[];
  customAccs: CustomAccount[];
  existingGroups: string[];
  currencySymbol: string;
  rowPayoff: InstallmentPayoffSummary | null;
  onToggleSelect: () => void;
  onOpenQuickDueDay: () => void;
  onCloseQuickDueDay: () => void;
  onStartEdit: () => void;
  onCancelEdit: () => void;
  onSaveEdit: (payload: Transaction) => void;
  onUpdate: (tx: Transaction) => void;
  onPostpone?: (tx: Transaction) => void;
  onDuplicate: (tx: Transaction) => void;
  onRequestDelete: (tx: Transaction) => void;
  onRequestPayoff: (tx: Transaction) => void;
  onToggleFolderFilter: (group: string) => void;
}

export function TransactionDesktopRow({
  tx,
  txKey,
  isEditing,
  isSelected,
  isQuickDueDayOpen,
  folderFilter,
  customCats,
  customAccs,
  existingGroups,
  currencySymbol,
  rowPayoff,
  onToggleSelect,
  onOpenQuickDueDay,
  onCloseQuickDueDay,
  onStartEdit,
  onCancelEdit,
  onSaveEdit,
  onUpdate,
  onPostpone,
  onDuplicate,
  onRequestDelete,
  onRequestPayoff,
  onToggleFolderFilter,
}: TransactionDesktopRowProps) {
  const {
    info: endMonthInfo,
    remainingInfo,
    anchor: endMonthAnchor,
    hoverProps,
  } = useInvoiceEndMonthHover(
    tx,
    isEditing || isQuickDueDayOpen,
    rowPayoff,
  );
  const postponedInfo = parsePostponedRecurrence(tx.recurrence);
  const nextMonthLabel = formatMonthShortYear(shiftDateByMonths(tx.date, 1));

  const overdueDays = (() => {
    if (tx.isPaid || tx.type === 'income' || !tx.date) return 0;
    const todayIso = getLocalISODate();
    const cleanDate = tx.date.split('T')[0];
    if (cleanDate >= todayIso) return 0;
    const [ty, tm, td] = todayIso.split('-').map(Number);
    const [dy, dm, dd] = cleanDate.split('-').map(Number);
    if (!dy || !dm || !dd) return 0;
    const diffMs = Date.UTC(ty, tm - 1, td) - Date.UTC(dy, dm - 1, dd);
    return Math.max(1, Math.round(diffMs / 86_400_000));
  })();

  const handleRowDoubleClick = (e: MouseEvent<HTMLTableRowElement>) => {
    if (isEditing) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('button, input, a, label, select')) return;
    onStartEdit();
  };

  return (
    <>
    <motion.tr
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.15 }}
      onDoubleClick={handleRowDoubleClick}
      {...hoverProps}
      className={`group table-row transition-colors print:border-b print:border-zinc-300 print:bg-transparent print:text-zinc-900 ${
        isSelected
          ? 'bg-indigo-50/60 dark:bg-indigo-950/25'
          : overdueDays > 0
            ? 'bg-rose-50/35 dark:bg-rose-950/12 hover:bg-rose-50/65 dark:hover:bg-rose-950/22'
            : 'bg-transparent hover:bg-zinc-50 dark:hover:bg-white/[0.03]'
      }`}
    >
      {isEditing ? (
        <TransactionDesktopEditCell
          key={txKey}
          tx={tx}
          customCats={customCats}
          customAccs={customAccs}
          existingGroups={existingGroups}
          currencySymbol={currencySymbol}
          onSave={onSaveEdit}
          onCancel={onCancelEdit}
        />
      ) : (
        <>
          {/* Selection Checkbox */}
          <td className="px-5 py-4 table-cell print:hidden text-center w-12">
            <div className="flex items-center justify-center">
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  className="sr-only peer"
                  checked={isSelected}
                  onChange={onToggleSelect}
                />
                <div className="w-4.5 h-4.5 bg-white/80 dark:bg-zinc-900 border-2 border-zinc-300 dark:border-zinc-700 rounded-md peer-checked:bg-indigo-600 peer-checked:border-indigo-600 flex items-center justify-center transition-colors shadow-xs">
                  {isSelected && <Check className="w-3 h-3 text-white stroke-3" />}
                </div>
              </label>
            </div>
          </td>

          {/* Data / Vencimento Column */}
          <td className="px-5 py-4 table-cell text-zinc-600 dark:text-zinc-400 whitespace-nowrap relative">
            {isQuickDueDayOpen ? (
              <div className="inline-flex items-center gap-1">
                <CustomSelect
                  autoOpen
                  value={getDayFromDateString(tx.date)}
                  onChange={(val) => {
                    const chosenDay = Number(val);
                    onUpdate({
                      ...tx,
                      date: setDayInDateString(tx.date, chosenDay),
                    });
                    onCloseQuickDueDay();
                  }}
                  onClose={onCloseQuickDueDay}
                  variant="indigo"
                  size="xs"
                  menuMinWidth={135}
                  title="Escolher dia do vencimento"
                  options={DAY_OPTIONS}
                />
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenQuickDueDay}
                className="group/date inline-flex items-center gap-1.5 px-2 py-1 -mx-2 rounded-lg hover:bg-indigo-500/10 text-left font-bold font-mono-numbers text-xs text-zinc-800 dark:text-zinc-200 hover:text-indigo-600 dark:hover:text-indigo-400 transition-all cursor-pointer"
                title="Clique para escolher o dia de vencimento (1 a 31)"
              >
                <Calendar className="w-3.5 h-3.5 text-zinc-400 group-hover/date:text-indigo-500 transition-colors shrink-0" />
                <span>{formatFullDate(tx.date)}</span>
              </button>
            )}
          </td>

          {/* Descrição Column */}
          <td className="px-4 py-3.5 md:px-5 md:py-4 flex flex-col sm:flex-row sm:justify-between sm:items-center md:table-cell border-b md:border-none border-zinc-100 dark:border-zinc-800/50">
            <span className="md:hidden font-bold uppercase text-[10px] text-zinc-400 mb-1 sm:mb-0">
              Descrição
            </span>
            <div className="flex flex-col items-end md:items-start gap-1 justify-end md:justify-start">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-right md:text-left font-semibold text-zinc-900 dark:text-white tracking-tight">
                  {tx.description}
                </span>
                {tx.isFixed && (
                  <span
                    className="flex items-center justify-center text-purple-700 bg-purple-500/15 dark:text-purple-300 dark:bg-purple-500/20 px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider border border-purple-500/30 backdrop-blur-md"
                    title="Despesa Fixa Recorrente"
                  >
                    Fixo
                  </span>
                )}
                {postponedInfo && (
                  <span
                    className="inline-flex items-center gap-1 text-sky-700 bg-sky-500/15 dark:text-sky-300 dark:bg-sky-500/20 px-2 py-0.5 rounded-full text-[10px] font-semibold tracking-wide border border-sky-500/30 backdrop-blur-md"
                    title={`Fatura originalmente de ${formatMonthShortYear(postponedInfo.originMonth)}, adiada para este mês`}
                  >
                    <CalendarClock className="w-2.5 h-2.5 shrink-0" />
                    <span>De {formatMonthShortYear(postponedInfo.originMonth)}</span>
                  </span>
                )}
                {tx.group && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleFolderFilter(tx.group || '');
                    }}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider border transition-all cursor-pointer backdrop-blur-md ${
                      folderFilter === tx.group
                        ? 'bg-amber-500 text-white border-amber-600 shadow-xs'
                        : 'text-amber-700 bg-amber-500/15 dark:text-amber-300 dark:bg-amber-500/20 border-amber-500/30 hover:bg-amber-500/25'
                    }`}
                    title={`Filtrar pela pasta: ${tx.group}`}
                  >
                    <Folder className="w-2.5 h-2.5" />
                    <span>{tx.group}</span>
                  </button>
                )}
              </div>
              {(tx.account || tx.attachment) && (
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-zinc-500 dark:text-zinc-400 font-semibold mt-0.5">
                  {tx.account && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200 dark:border-[#2f333e] text-[10px] font-bold">
                      <CreditCard className="w-3 h-3 text-zinc-400" />
                      {getAccountLabel(tx.account)}
                    </span>
                  )}
                  {tx.attachment && (
                    <AttachmentBadge attachment={tx.attachment} variant="expense-desktop" txId={tx.id} txType="expense" />
                  )}
                </div>
              )}
            </div>
          </td>

          {/* Categoria Column */}
          <td className="px-4 py-3.5 md:px-5 md:py-4 flex justify-between items-center md:table-cell border-b md:border-none border-zinc-100 dark:border-zinc-800/50 whitespace-nowrap">
            <span className="md:hidden font-bold uppercase text-[10px] text-zinc-400">Categoria</span>
            <div className="flex items-center gap-2 justify-end md:justify-start">
              <div className="p-1.5 rounded-xl bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200 dark:border-[#2f333e] shrink-0">
                {getCategoryIcon(tx.category, customCats)}
              </div>
              <span className="font-semibold text-xs text-zinc-800 dark:text-zinc-200 capitalize">
                {getCategoryLabel(tx.category)}
              </span>
            </div>
          </td>

          {/* Parcela Column */}
          <td className="px-4 py-3.5 md:px-5 md:py-4 flex justify-between items-center md:table-cell border-b md:border-none border-zinc-100 dark:border-zinc-800/50 whitespace-nowrap">
            <span className="md:hidden font-bold uppercase text-[10px] text-zinc-400">Parcela</span>
            <span className="text-right md:text-left font-semibold text-zinc-600 dark:text-zinc-400">
              {tx.totalInstallments && tx.totalInstallments > 1 ? (
                <span
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-500/15 text-blue-700 dark:text-blue-300 font-bold text-xs border border-blue-500/30 font-mono-numbers backdrop-blur-md"
                  title={endMonthInfo ? `${endMonthInfo.headline} (${endMonthInfo.detail})` : undefined}
                >
                  {tx.currentInstallment || 1} / {tx.totalInstallments}
                </span>
              ) : (
                <span
                  className="text-zinc-400 dark:text-zinc-500 text-xs font-semibold"
                  title={endMonthInfo?.headline}
                >
                  À vista
                </span>
              )}
            </span>
          </td>

          {/* Valor Parcela Column */}
          <td className="px-4 py-3.5 md:px-5 md:py-4 flex justify-between items-center md:table-cell border-b md:border-none border-zinc-100 dark:border-zinc-800/50 whitespace-nowrap">
            <span className="md:hidden font-bold uppercase text-[10px] text-zinc-400">
              Valor Parcela
            </span>
            <span
              className={`text-right md:text-left font-semibold font-mono-numbers text-sm ${
                tx.type === 'income'
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-zinc-900 dark:text-zinc-100'
              }`}
            >
              {tx.type === 'income' ? '+' : ''}
              {formatCurrency(tx.amount)}
            </span>
          </td>

          {/* Valor Total Column */}
          <td className="px-4 py-3.5 md:px-5 md:py-4 flex justify-between items-center md:table-cell border-b md:border-none border-zinc-100 dark:border-zinc-800/50 whitespace-nowrap">
            <span className="md:hidden font-bold uppercase text-[10px] text-zinc-400">
              Valor Total
            </span>
            <div className="flex flex-col items-end md:items-start leading-tight">
              <span
                className={`text-right md:text-left font-bold font-mono-numbers text-xs ${
                  tx.type === 'income'
                    ? 'text-emerald-500 dark:text-emerald-400/80'
                    : 'text-zinc-500 dark:text-zinc-400'
                }`}
              >
                {tx.type === 'income' ? '+' : ''}
                {formatCurrency(tx.totalAmount || tx.amount)}
              </span>
              {remainingInfo && (
                remainingInfo.remainingAmount > 0 ? (
                  rowPayoff ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRequestPayoff(tx);
                      }}
                      className="mt-0.5 text-[10.5px] font-semibold font-mono-numbers text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
                      title={`Restam ${remainingInfo.unpaidCount} de ${remainingInfo.totalInstallments} parcelas (${formatCurrency(remainingInfo.remainingAmount)}) — clique para ver detalhes ou quitar`}
                    >
                      Falta {formatCurrency(remainingInfo.remainingAmount)}
                    </button>
                  ) : (
                    <span
                      className="mt-0.5 text-[10.5px] font-semibold font-mono-numbers text-amber-600 dark:text-amber-400"
                      title={`Restam ${remainingInfo.unpaidCount} de ${remainingInfo.totalInstallments} parcelas (${formatCurrency(remainingInfo.remainingAmount)})`}
                    >
                      Falta {formatCurrency(remainingInfo.remainingAmount)}
                    </span>
                  )
                ) : (
                  <span className="mt-0.5 text-[10.5px] font-semibold text-emerald-600 dark:text-emerald-400">
                    Quitada (100%)
                  </span>
                )
              )}
            </div>
          </td>

          {/* Status Dedicated Column */}
          <td className="px-4 py-3.5 md:px-5 md:py-4 flex justify-between items-center md:table-cell border-b md:border-none border-zinc-100 dark:border-zinc-800/50 md:text-center whitespace-nowrap">
            <span className="md:hidden font-bold uppercase text-[10px] text-zinc-400">Status</span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onUpdate({ ...tx, isPaid: !tx.isPaid });
              }}
              title={
                tx.isPaid
                  ? 'Clique para desmarcar como pago (tornar pendente)'
                  : 'Clique para marcar como pago'
              }
              className={`group/status inline-flex items-center justify-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wider border backdrop-blur-md transition-all cursor-pointer select-none shadow-xs hover:scale-105 active:scale-95 ${
                tx.isPaid
                  ? 'text-emerald-700 bg-emerald-500/15 dark:text-emerald-300 dark:bg-emerald-500/20 border-emerald-500/30 hover:bg-amber-500/20 hover:text-amber-800 dark:hover:text-amber-200 hover:border-amber-500/40'
                  : overdueDays > 0
                    ? 'text-rose-700 bg-rose-500/15 dark:text-rose-300 dark:bg-rose-500/22 border-rose-500/35 hover:bg-emerald-500/20 hover:text-emerald-800 dark:hover:text-emerald-200 hover:border-emerald-500/40'
                    : 'text-amber-700 bg-amber-500/15 dark:text-amber-300 dark:bg-amber-500/20 border-amber-500/30 hover:bg-emerald-500/20 hover:text-emerald-800 dark:hover:text-emerald-200 hover:border-emerald-500/40'
              }`}
            >
              {tx.isPaid ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 group-hover/status:hidden text-emerald-600 dark:text-emerald-400" />
                  <Clock className="w-3.5 h-3.5 hidden group-hover/status:inline-block text-amber-600 dark:text-amber-400" />
                  <span className="group-hover/status:hidden">Pago</span>
                  <span className="hidden group-hover/status:inline">Desmarcar</span>
                </>
              ) : overdueDays > 0 ? (
                <>
                  <AlertTriangle className="w-3.5 h-3.5 group-hover/status:hidden text-rose-600 dark:text-rose-400" />
                  <CheckCircle2 className="w-3.5 h-3.5 hidden group-hover/status:inline-block text-emerald-600 dark:text-emerald-400" />
                  <span className="group-hover/status:hidden">Atrasada {overdueDays}d</span>
                  <span className="hidden group-hover/status:inline">Pagar</span>
                </>
              ) : (
                <>
                  <Clock className="w-3.5 h-3.5 group-hover/status:hidden text-amber-600 dark:text-amber-400" />
                  <CheckCircle2 className="w-3.5 h-3.5 hidden group-hover/status:inline-block text-emerald-600 dark:text-emerald-400" />
                  <span className="group-hover/status:hidden">Pendente</span>
                  <span className="hidden group-hover/status:inline">Pagar</span>
                </>
              )}
            </button>
          </td>

          {/* Ações Column */}
          <td className="px-4 py-3 md:px-5 md:py-4 flex justify-end items-center md:table-cell bg-zinc-50/40 dark:bg-zinc-800/20 md:bg-transparent md:dark:bg-transparent print:hidden whitespace-nowrap">
            <div className="flex justify-end items-center gap-1 w-full md:w-auto">
              <button
                type="button"
                onClick={() => onUpdate({ ...tx, isPaid: !tx.isPaid })}
                className={`p-2 rounded-xl transition-all cursor-pointer ${
                  tx.isPaid
                    ? 'text-amber-600 dark:text-amber-400 hover:bg-amber-500/15'
                    : 'text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/15'
                }`}
                title={
                  tx.type === 'income'
                    ? tx.isPaid
                      ? 'Desmarcar como recebido'
                      : 'Marcar como recebido'
                    : tx.isPaid
                      ? 'Desmarcar como pago (tornar pendente)'
                      : 'Marcar como pago'
                }
              >
                {tx.isPaid ? <Clock className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
                <span className="md:hidden text-xs font-bold ml-1.5">
                  {tx.isPaid ? 'Desmarcar' : tx.type === 'income' ? 'Receber' : 'Pagar'}
                </span>
              </button>
              {!tx.isPaid && !tx.isFixed && onPostpone && (
                <button
                  type="button"
                  onClick={() => onPostpone(tx)}
                  className="p-2 rounded-xl text-sky-600 dark:text-sky-400 hover:bg-sky-500/15 transition-all cursor-pointer"
                  title={`Adiar para ${nextMonthLabel} (próximo mês)`}
                  aria-label={`Adiar fatura para ${nextMonthLabel}`}
                >
                  <CalendarClock className="w-4 h-4" />
                  <span className="md:hidden text-xs font-bold ml-1.5">Adiar</span>
                </button>
              )}
              {rowPayoff && (
                <button
                  type="button"
                  onClick={() => onRequestPayoff(tx)}
                  className="p-2 rounded-xl text-indigo-600 dark:text-indigo-300 hover:bg-indigo-500/15 transition-all cursor-pointer"
                  title={`Quitar dívida parcelada (${rowPayoff.unpaidCount} ${rowPayoff.unpaidCount === 1 ? 'parcela restante' : 'parcelas restantes'} · ${formatCurrency(rowPayoff.remainingAmount)})`}
                  aria-label="Quitar dívida parcelada"
                >
                  <BadgeCheck className="w-4 h-4" />
                  <span className="md:hidden text-xs font-bold ml-1.5">Quitar dívida</span>
                </button>
              )}
              <button
                onClick={onStartEdit}
                className="p-2 rounded-xl text-zinc-500 dark:text-zinc-400 hover:text-indigo-600 hover:bg-indigo-500/15 transition-all cursor-pointer"
                title="Editar"
              >
                <Pencil className="w-4 h-4" />
                <span className="md:hidden text-xs font-bold ml-1.5">Editar</span>
              </button>
              <button
                onClick={() => onDuplicate(tx)}
                className="p-2 rounded-xl text-zinc-500 dark:text-zinc-400 hover:text-emerald-600 hover:bg-emerald-500/15 transition-all cursor-pointer"
                title="Duplicar"
              >
                <Copy className="w-4 h-4" />
                <span className="md:hidden text-xs font-bold ml-1.5">Duplicar</span>
              </button>
              <button
                onClick={() => onRequestDelete(tx)}
                className="p-2 rounded-xl text-zinc-500 dark:text-zinc-400 hover:text-rose-600 hover:bg-rose-500/15 transition-all cursor-pointer"
                title="Excluir"
              >
                <Trash2 className="w-4 h-4" />
                <span className="md:hidden text-xs font-bold ml-1.5">Excluir</span>
              </button>
            </div>
          </td>
        </>
      )}
    </motion.tr>
    <InvoiceEndMonthTooltip
      info={endMonthInfo}
      remainingInfo={remainingInfo}
      anchor={endMonthAnchor}
    />
    </>
  );
}
