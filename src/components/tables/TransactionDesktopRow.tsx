import type { MouseEvent } from "react";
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
  Repeat,
} from "lucide-react";
import { Transaction } from "../../types";
import { formatCurrency, getLocalISODate } from "../../lib/utils";
import {
  setDayInDateString,
  getDayFromDateString,
  InstallmentPayoffSummary,
  parsePostponedRecurrence,
  formatMonthShortYear,
  shiftDateByMonths,
} from "../../lib/dateUtils";
import {
  CustomCategory,
  CustomAccount,
  getCategoryLabel,
  getAccountLabel,
} from "../../lib/settings";
import { getCategoryIcon, formatFullDate } from "../../lib/categoryIcons";
import { CustomSelect } from "../ui/CustomSelect";
import { DAY_OPTIONS, AttachmentBadge } from "./tableHelpers";
import { TransactionDesktopEditCell } from "./TransactionDesktopEditCell";
import {
  InvoiceEndMonthTooltip,
  useInvoiceEndMonthHover,
} from "../ui/InvoiceEndMonthTooltip";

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
  } = useInvoiceEndMonthHover(tx, isEditing || isQuickDueDayOpen, rowPayoff);
  const postponedInfo = parsePostponedRecurrence(tx.recurrence);
  const nextMonthLabel = formatMonthShortYear(shiftDateByMonths(tx.date, 1));

  const overdueDays = (() => {
    if (tx.isPaid || tx.type === "income" || !tx.date) return 0;
    const todayIso = getLocalISODate();
    const cleanDate = tx.date.split("T")[0];
    if (cleanDate >= todayIso) return 0;
    const [ty, tm, td] = todayIso.split("-").map(Number);
    const [dy, dm, dd] = cleanDate.split("-").map(Number);
    if (!dy || !dm || !dd) return 0;
    const diffMs = Date.UTC(ty, tm - 1, td) - Date.UTC(dy, dm - 1, dd);
    return Math.max(1, Math.round(diffMs / 86_400_000));
  })();

  const handleRowDoubleClick = (e: MouseEvent<HTMLTableRowElement>) => {
    if (isEditing) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest("button, input, a, label, select")) return;
    onStartEdit();
  };

  return (
    <>
      <tr
        onDoubleClick={handleRowDoubleClick}
        {...hoverProps}
        className={`group table-row transition-colors print:border-b print:border-zinc-300 print:bg-transparent print:text-zinc-900 ${
          isSelected
            ? "bg-indigo-500/8 dark:bg-indigo-500/12"
            : overdueDays > 0
              ? "shadow-[inset_3px_0_0_0_rgba(244,63,94,0.65)] bg-rose-500/3 hover:bg-rose-500/6"
              : "bg-transparent hover:bg-(--surface-subtle)/75"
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
            <td className="px-4 py-3.5 table-cell print:hidden text-center w-11">
              <div className="flex items-center justify-center">
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    className="sr-only peer"
                    checked={isSelected}
                    onChange={onToggleSelect}
                    aria-label={`Selecionar fatura ${tx.description}`}
                  />
                  <div className="w-4 h-4 bg-(--surface-card) border border-(--border-strong) rounded-md peer-checked:bg-indigo-600 peer-checked:border-indigo-600 flex items-center justify-center transition-colors">
                    {isSelected && (
                      <Check className="w-2.5 h-2.5 text-white stroke-3" />
                    )}
                  </div>
                </label>
              </div>
            </td>

            {/* Data / Vencimento Column */}
            <td className="px-4 py-3.5 table-cell text-zinc-600 dark:text-zinc-400 whitespace-nowrap relative">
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
                  className="group/date inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-(--surface-subtle) border border-(--border-hairline) hover:border-indigo-500/40 text-left font-medium font-mono-numbers text-xs text-zinc-700 dark:text-zinc-200 hover:text-indigo-600 dark:hover:text-indigo-300 transition-colors cursor-pointer"
                  title="Clique para escolher o dia de vencimento (1 a 31)"
                >
                  <Calendar className="w-3 h-3 text-zinc-400 group-hover/date:text-indigo-500 transition-colors shrink-0" />
                  <span>{formatFullDate(tx.date)}</span>
                </button>
              )}
            </td>

            {/* Descrição Column */}
            <td className="px-4 py-3.5 table-cell">
              <div className="flex flex-col items-start gap-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-semibold text-[13.5px] text-zinc-900 dark:text-zinc-100 tracking-tight leading-snug">
                    {tx.description}
                  </span>
                  {tx.isFixed && (
                    <span
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-(--surface-subtle) text-zinc-600 dark:text-zinc-300 border border-(--border-hairline)"
                      title="Despesa Fixa Recorrente"
                    >
                      <Repeat className="w-2.5 h-2.5 text-indigo-500 dark:text-indigo-400" />
                      <span>Fixa</span>
                    </span>
                  )}
                  {postponedInfo && (
                    <span
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-(--surface-subtle) text-zinc-600 dark:text-zinc-300 border border-(--border-hairline)"
                      title={`Fatura originalmente de ${formatMonthShortYear(postponedInfo.originMonth)}, adiada para este mês`}
                    >
                      <CalendarClock className="w-2.5 h-2.5 text-sky-500 dark:text-sky-400 shrink-0" />
                      <span>
                        De {formatMonthShortYear(postponedInfo.originMonth)}
                      </span>
                    </span>
                  )}
                  {tx.group && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleFolderFilter(tx.group || "");
                      }}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium border transition-colors cursor-pointer ${
                        folderFilter === tx.group
                          ? "bg-indigo-600 text-white border-indigo-600"
                          : "bg-(--surface-subtle) text-zinc-600 dark:text-zinc-300 border-(--border-hairline) hover:border-indigo-500/40"
                      }`}
                      title={`Filtrar pela pasta: ${tx.group}`}
                    >
                      <Folder
                        className={`w-2.5 h-2.5 ${folderFilter === tx.group ? "text-white" : "text-amber-500 dark:text-amber-400"}`}
                      />
                      <span>{tx.group}</span>
                    </button>
                  )}
                </div>
                {(tx.account || tx.attachment) && (
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
                    {tx.account && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                        <CreditCard className="w-3 h-3 text-zinc-400" />
                        {getAccountLabel(tx.account)}
                      </span>
                    )}
                    {tx.attachment && (
                      <AttachmentBadge
                        attachment={tx.attachment}
                        variant="expense-desktop"
                        txId={tx.id}
                        txType="expense"
                      />
                    )}
                  </div>
                )}
              </div>
            </td>

            {/* Categoria Column */}
            <td className="px-4 py-3.5 table-cell whitespace-nowrap">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-(--surface-subtle) border border-(--border-hairline) flex items-center justify-center shrink-0">
                  {getCategoryIcon(tx.category, customCats)}
                </div>
                <span className="font-medium text-xs text-zinc-700 dark:text-zinc-200 capitalize">
                  {getCategoryLabel(tx.category)}
                </span>
              </div>
            </td>

            {/* Parcela Column */}
            <td className="px-4 py-3.5 table-cell text-center whitespace-nowrap">
              {tx.totalInstallments && tx.totalInstallments > 1 ? (
                <span
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-(--surface-subtle) text-zinc-700 dark:text-zinc-200 font-semibold text-[11px] border border-(--border-hairline) font-mono-numbers"
                  title={
                    endMonthInfo
                      ? `${endMonthInfo.headline} (${endMonthInfo.detail})`
                      : undefined
                  }
                >
                  {tx.currentInstallment || 1}/{tx.totalInstallments}
                </span>
              ) : (
                <span
                  className="text-zinc-400 dark:text-zinc-500 text-xs font-medium"
                  title={endMonthInfo?.headline}
                >
                  À vista
                </span>
              )}
            </td>

            {/* Valor Parcela Column */}
            <td className="px-4 py-3.5 table-cell text-right whitespace-nowrap">
              <span
                className={`font-semibold font-mono-numbers text-[13.5px] ${
                  tx.type === "income"
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-zinc-900 dark:text-zinc-100"
                }`}
              >
                {tx.type === "income" ? "+" : ""}
                {formatCurrency(tx.amount)}
              </span>
            </td>

            {/* Valor Total Column */}
            <td className="px-4 py-3.5 table-cell text-right whitespace-nowrap">
              <div className="flex flex-col items-end leading-tight">
                <span
                  className={`font-medium font-mono-numbers text-xs ${
                    tx.type === "income"
                      ? "text-emerald-500 dark:text-emerald-400/80"
                      : "text-zinc-500 dark:text-zinc-400"
                  }`}
                >
                  {tx.type === "income" ? "+" : ""}
                  {formatCurrency(tx.totalAmount || tx.amount)}
                </span>
                {remainingInfo &&
                  (remainingInfo.remainingAmount > 0 ? (
                    rowPayoff ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onRequestPayoff(tx);
                        }}
                        className="mt-0.5 text-[10.5px] font-medium font-mono-numbers text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
                        title={`Restam ${remainingInfo.unpaidCount} de ${remainingInfo.totalInstallments} parcelas (${formatCurrency(remainingInfo.remainingAmount)}) — clique para ver detalhes ou quitar`}
                      >
                        Falta {formatCurrency(remainingInfo.remainingAmount)}
                      </button>
                    ) : (
                      <span
                        className="mt-0.5 text-[10.5px] font-medium font-mono-numbers text-amber-600 dark:text-amber-400"
                        title={`Restam ${remainingInfo.unpaidCount} de ${remainingInfo.totalInstallments} parcelas (${formatCurrency(remainingInfo.remainingAmount)})`}
                      >
                        Falta {formatCurrency(remainingInfo.remainingAmount)}
                      </span>
                    )
                  ) : (
                    <span className="mt-0.5 text-[10.5px] font-medium text-emerald-600 dark:text-emerald-400">
                      Quitada
                    </span>
                  ))}
              </div>
            </td>

            {/* Status Dedicated Column */}
            <td className="px-4 py-3.5 table-cell text-center whitespace-nowrap">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onUpdate({ ...tx, isPaid: !tx.isPaid });
                }}
                title={
                  tx.isPaid
                    ? "Clique para desmarcar como pago (tornar pendente)"
                    : "Clique para marcar como pago"
                }
                className={`group/status inline-flex items-center justify-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium bg-(--surface-subtle) hover:bg-(--surface-elevated) text-zinc-700 dark:text-zinc-200 border transition-all cursor-pointer select-none shadow-2xs active:scale-95 ${
                  overdueDays > 0 && !tx.isPaid
                    ? "border-rose-500/30 hover:border-emerald-500/40"
                    : "border-(--border-hairline) hover:border-(--border-strong)"
                }`}
              >
                {tx.isPaid ? (
                  <>
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.85)] group-hover/status:hidden" />
                    <Clock className="w-3 h-3 hidden group-hover/status:inline-block text-amber-500 dark:text-amber-400" />
                    <span className="group-hover/status:hidden">Pago</span>
                    <span className="hidden group-hover/status:inline">
                      Desmarcar
                    </span>
                  </>
                ) : overdueDays > 0 ? (
                  <>
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500 dark:bg-rose-400 shadow-[0_0_8px_rgba(244,63,94,0.85)] group-hover/status:hidden" />
                    <CheckCircle2 className="w-3 h-3 hidden group-hover/status:inline-block text-emerald-500 dark:text-emerald-400" />
                    <span className="group-hover/status:hidden">
                      Atrasada {overdueDays}d
                    </span>
                    <span className="hidden group-hover/status:inline">
                      Pagar
                    </span>
                  </>
                ) : (
                  <>
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 dark:bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.75)] group-hover/status:hidden" />
                    <CheckCircle2 className="w-3 h-3 hidden group-hover/status:inline-block text-emerald-500 dark:text-emerald-400" />
                    <span className="group-hover/status:hidden">Pendente</span>
                    <span className="hidden group-hover/status:inline">
                      Pagar
                    </span>
                  </>
                )}
              </button>
            </td>

            {/* Ações Column */}
            <td className="px-4 py-3.5 table-cell print:hidden whitespace-nowrap">
              <div className="flex justify-end items-center gap-0.5 opacity-65 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                <button
                  type="button"
                  onClick={() => onUpdate({ ...tx, isPaid: !tx.isPaid })}
                  className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                    tx.isPaid
                      ? "text-amber-600 dark:text-amber-400 hover:bg-amber-500/12"
                      : "text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/12"
                  }`}
                  title={
                    tx.type === "income"
                      ? tx.isPaid
                        ? "Desmarcar como recebido"
                        : "Marcar como recebido"
                      : tx.isPaid
                        ? "Desmarcar como pago (tornar pendente)"
                        : "Marcar como pago"
                  }
                >
                  {tx.isPaid ? (
                    <Clock className="w-4 h-4" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4" />
                  )}
                </button>
                {!tx.isPaid && !tx.isFixed && onPostpone && (
                  <button
                    type="button"
                    onClick={() => onPostpone(tx)}
                    className="p-1.5 rounded-lg text-sky-600 dark:text-sky-400 hover:bg-sky-500/12 transition-colors cursor-pointer"
                    title={`Adiar para ${nextMonthLabel} (próximo mês)`}
                    aria-label={`Adiar fatura para ${nextMonthLabel}`}
                  >
                    <CalendarClock className="w-4 h-4" />
                  </button>
                )}
                {rowPayoff && (
                  <button
                    type="button"
                    onClick={() => onRequestPayoff(tx)}
                    className="p-1.5 rounded-lg text-indigo-600 dark:text-indigo-300 hover:bg-indigo-500/12 transition-colors cursor-pointer"
                    title={`Quitar dívida parcelada (${rowPayoff.unpaidCount} ${rowPayoff.unpaidCount === 1 ? "parcela restante" : "parcelas restantes"} · ${formatCurrency(rowPayoff.remainingAmount)})`}
                    aria-label="Quitar dívida parcelada"
                  >
                    <BadgeCheck className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={onStartEdit}
                  className="p-1.5 rounded-lg text-zinc-500 dark:text-zinc-400 hover:text-indigo-600 hover:bg-indigo-500/12 transition-colors cursor-pointer"
                  title="Editar"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onDuplicate(tx)}
                  className="p-1.5 rounded-lg text-zinc-500 dark:text-zinc-400 hover:text-emerald-600 hover:bg-emerald-500/12 transition-colors cursor-pointer"
                  title="Duplicar"
                >
                  <Copy className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onRequestDelete(tx)}
                  className="p-1.5 rounded-lg text-zinc-500 dark:text-zinc-400 hover:text-rose-600 hover:bg-rose-500/12 transition-colors cursor-pointer"
                  title="Excluir"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </td>
          </>
        )}
      </tr>
      <InvoiceEndMonthTooltip
        info={endMonthInfo}
        remainingInfo={remainingInfo}
        anchor={endMonthAnchor}
      />
    </>
  );
}
