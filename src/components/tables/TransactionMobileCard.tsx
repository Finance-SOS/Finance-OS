import {
  Check,
  Pencil,
  Trash2,
  Copy,
  CreditCard,
  Folder,
  Calendar,
  CalendarClock,
  BadgeCheck,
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
import { FolderInlineSelect } from './FolderInlineSelect';
import { DAY_OPTIONS, AttachmentBadge } from './tableHelpers';
import { useExpenseInlineEdit } from './inlineEditHelpers';
import {
  InvoiceEndMonthTooltip,
  useInvoiceEndMonthHover,
} from '../ui/InvoiceEndMonthTooltip';

interface TransactionMobileEditFormProps {
  tx: Transaction;
  customCats: CustomCategory[];
  customAccs: CustomAccount[];
  existingGroups: string[];
  onSave: (payload: Transaction) => void;
  onCancel: () => void;
}

function TransactionMobileEditForm({
  tx,
  customCats,
  customAccs,
  existingGroups,
  onSave,
  onCancel,
}: TransactionMobileEditFormProps) {
  const {
    editDate,
    setEditDate,
    editDescription,
    setEditDescription,
    editCategory,
    setEditCategory,
    editAmount,
    setEditAmount,
    setEditTotalAmount,
    setEditCurrentInst,
    editTotalInst,
    setEditTotalInst,
    editIsFixed,
    setEditIsFixed,
    editAccount,
    setEditAccount,
    editGroup,
    setEditGroup,
    editIsPaid,
    setEditIsPaid,
    editError,
    buildPayload,
  } = useExpenseInlineEdit(tx, customCats);

  const handleSave = () => {
    const payload = buildPayload();
    if (payload) onSave(payload);
  };

  return (
    <div
      data-inline-editing="true"
      className="p-4 space-y-3 bg-indigo-50/30 dark:bg-indigo-950/15"
    >
      {editError && (
        <div
          role="alert"
          className="px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/50 text-xs font-semibold text-rose-700 dark:text-rose-300"
        >
          {editError}
        </div>
      )}
      <div className="flex flex-col gap-1">
        <span className="font-semibold text-[10px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          Descrição
        </span>
        <input
          type="text"
          autoCapitalize="sentences"
          autoCorrect="on"
          spellCheck
          className="w-full h-10 bg-(--surface-card) border border-(--border-hairline) rounded-xl px-3 text-xs font-bold outline-none focus:border-indigo-600"
          value={editDescription}
          onChange={(e) => setEditDescription(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div className="flex flex-col gap-1">
          <span className="font-semibold text-[10px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Valor Parcela
          </span>
          <input
            type="number"
            step="0.01"
            className="w-full h-10 bg-(--surface-card) border border-(--border-hairline) rounded-xl px-3 text-xs font-semibold text-indigo-600 dark:text-indigo-400 outline-none focus:border-indigo-600"
            value={editAmount}
            onChange={(e) => {
              const val = e.target.value;
              setEditAmount(val);
              const amt = parseFloat(val);
              const inst = parseInt(editTotalInst) || 1;
              if (!isNaN(amt)) setEditTotalAmount((amt * inst).toFixed(2));
            }}
          />
        </div>

        <div className="flex flex-col gap-1">
          <span className="font-semibold text-[10px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Vencimento
          </span>
          <input
            type="date"
            className="w-full h-10 bg-(--surface-card) border border-(--border-hairline) rounded-xl px-2.5 text-xs font-bold outline-none focus:border-indigo-600"
            value={editDate}
            onChange={(e) => setEditDate(e.target.value)}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div className="flex flex-col gap-1">
          <span className="font-semibold text-[10px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Categoria
          </span>
          <CustomSelect
            value={editCategory}
            onChange={(val) => setEditCategory(val)}
            size="sm"
            className="w-full"
            triggerClassName="h-9.5 rounded-xl"
            options={customCats.map((cat) => ({
              value: cat.id,
              label: cat.label,
              dotColor: cat.color,
            }))}
          />
        </div>

        <div className="flex flex-col gap-1">
          <span className="font-semibold text-[10px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Conta
          </span>
          <CustomSelect
            value={editAccount}
            onChange={(val) => setEditAccount(val)}
            size="sm"
            className="w-full"
            triggerClassName="h-9.5 rounded-xl"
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

      <div className="grid grid-cols-2 gap-2.5">
        <div className="flex flex-col gap-1">
          <span className="font-semibold text-[10px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Pasta
          </span>
          <FolderInlineSelect
            value={editGroup}
            onChange={setEditGroup}
            existingGroups={existingGroups}
            accent="indigo"
            triggerClassName="h-9.5 rounded-xl"
          />
        </div>

        <div className="flex flex-col gap-1">
          <span className="font-semibold text-[10px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Status
          </span>
          <div className="flex bg-(--surface-card) border border-(--border-hairline) p-0.5 rounded-xl h-9.5">
            <button
              type="button"
              onClick={() => setEditIsPaid(true)}
              className={`flex-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                editIsPaid ? 'bg-emerald-500 text-white' : 'text-zinc-500'
              }`}
            >
              Pago
            </button>
            <button
              type="button"
              onClick={() => setEditIsPaid(false)}
              className={`flex-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                !editIsPaid ? 'bg-amber-500 text-white' : 'text-zinc-500'
              }`}
            >
              Pendente
            </button>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between pt-2 border-t border-zinc-200/60 dark:border-white/10 gap-2">
        <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-zinc-700 dark:text-zinc-300">
          <input
            type="checkbox"
            checked={editIsFixed}
            onChange={(e) => {
              setEditIsFixed(e.target.checked);
              if (e.target.checked) {
                setEditTotalInst('1');
                setEditCurrentInst('1');
                setEditTotalAmount(editAmount);
              }
            }}
            className="w-4 h-4 rounded text-purple-600"
          />
          <span>Fixo mensal</span>
        </label>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-3 py-1.5 rounded-xl bg-(--surface-card) border border-(--border-hairline) text-xs font-bold text-zinc-600 dark:text-zinc-300 cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-4 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
          >
            Salvar
          </button>
        </div>
      </div>
    </div>
  );
}

interface TransactionMobileCardProps {
  tx: Transaction;
  txKey: string;
  isEditing: boolean;
  isSelected: boolean;
  isQuickDueDayOpen: boolean;
  folderFilter: string;
  customCats: CustomCategory[];
  customAccs: CustomAccount[];
  existingGroups: string[];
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

export function TransactionMobileCard({
  tx,
  txKey,
  isEditing,
  isSelected,
  isQuickDueDayOpen,
  folderFilter,
  customCats,
  customAccs,
  existingGroups,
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
}: TransactionMobileCardProps) {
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

  return (
    <>
    <div
      {...hoverProps}
      className={`rounded-2xl border transition-all overflow-hidden ${
        isSelected
          ? 'bg-indigo-50/70 dark:bg-indigo-950/25 border-indigo-400 dark:border-indigo-500/50'
          : overdueDays > 0
            ? 'bg-(--surface-card) border-rose-500/40'
            : 'bg-(--surface-card) border-(--border-hairline)'
      } ${
        overdueDays > 0
          ? 'border-l-4 border-l-rose-500'
          : tx.isFixed
            ? 'border-l-4 border-l-purple-500'
            : tx.totalInstallments && tx.totalInstallments > 1
              ? 'border-l-4 border-l-blue-500'
              : ''
      }`}
    >
      {isEditing ? (
        <TransactionMobileEditForm
          key={txKey}
          tx={tx}
          customCats={customCats}
          customAccs={customAccs}
          existingGroups={existingGroups}
          onSave={onSaveEdit}
          onCancel={onCancelEdit}
        />
      ) : (
        <div className="p-3.5">
          {/* Row 1: Checkbox + Category Icon + Title/Meta + Amount */}
          <div className="flex items-start gap-2.5">
            <label className="pt-1 inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                className="sr-only peer"
                checked={isSelected}
                onChange={onToggleSelect}
                aria-label={`Selecionar fatura ${tx.description}`}
              />
              <div className="w-4 h-4 bg-(--surface-card) border border-(--border-strong) rounded-md peer-checked:bg-indigo-600 peer-checked:border-indigo-600 flex items-center justify-center transition-colors">
                {isSelected && <Check className="w-2.5 h-2.5 text-white stroke-3" />}
              </div>
            </label>

            <div className="w-9 h-9 rounded-xl bg-(--surface-subtle) border border-(--border-hairline) flex items-center justify-center shrink-0">
              {getCategoryIcon(tx.category, customCats)}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <h4 className="font-bold text-[13px] text-zinc-900 dark:text-zinc-100 leading-snug truncate">
                  {tx.description}
                </h4>
                <span className="font-bold font-mono-numbers text-sm text-zinc-900 dark:text-zinc-100 shrink-0">
                  {formatCurrency(tx.amount)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 mt-0.5">
                <div className="flex items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400 min-w-0 flex-wrap">
                  <span className="font-medium truncate max-w-26 capitalize">
                    {getCategoryLabel(tx.category)}
                  </span>
                  <span>•</span>
                  {isQuickDueDayOpen ? (
                    <CustomSelect
                      autoOpen
                      value={getDayFromDateString(tx.date)}
                      onChange={(val) => {
                        onUpdate({
                          ...tx,
                          date: setDayInDateString(tx.date, Number(val)),
                        });
                        onCloseQuickDueDay();
                      }}
                      onClose={onCloseQuickDueDay}
                      variant="indigo"
                      size="xs"
                      menuMinWidth={125}
                      options={DAY_OPTIONS}
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={onOpenQuickDueDay}
                      className="inline-flex items-center gap-1 font-semibold font-mono-numbers text-zinc-600 dark:text-zinc-300 hover:text-indigo-600 cursor-pointer"
                    >
                      <Calendar className="w-3 h-3 text-zinc-400 shrink-0" />
                      <span>{formatFullDate(tx.date)}</span>
                    </button>
                  )}
                </div>

                {tx.totalInstallments && tx.totalInstallments > 1 ? (
                  <span
                    className="text-[10px] font-bold text-blue-600 dark:text-blue-400 font-mono-numbers shrink-0"
                    title={endMonthInfo ? `${endMonthInfo.headline} (${endMonthInfo.detail})` : undefined}
                  >
                    {tx.currentInstallment || 1}/{tx.totalInstallments}
                    {endMonthInfo?.endMonthShort ? ` · até ${endMonthInfo.endMonthShort}` : ''}
                  </span>
                ) : tx.isFixed ? (
                  <span className="text-[10px] font-bold text-purple-600 dark:text-purple-400 shrink-0">
                    Fixo
                  </span>
                ) : null}
              </div>
            </div>
          </div>

          {/* Installment Remaining Balance Strip (Mobile) */}
          {remainingInfo && (
            <div className="mt-2 ml-7 px-2.5 py-1.5 rounded-xl bg-(--surface-subtle) border border-(--border-hairline) space-y-1">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="text-zinc-500 dark:text-zinc-400 font-medium">
                  {remainingInfo.remainingAmount > 0 ? 'Falta pagar' : 'Parcelamento'}
                </span>
                {remainingInfo.remainingAmount > 0 ? (
                  <span className="font-mono-numbers font-bold text-amber-600 dark:text-amber-400">
                    {formatCurrency(remainingInfo.remainingAmount)}{' '}
                    <span className="text-[10px] font-medium text-zinc-500 dark:text-zinc-400">
                      ({remainingInfo.unpaidCount}x)
                    </span>
                  </span>
                ) : (
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                    Quitada (100%)
                  </span>
                )}
              </div>
              <div className="w-full h-1 rounded-full bg-zinc-200/80 dark:bg-white/10 overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    remainingInfo.remainingAmount === 0 ? 'bg-emerald-500' : 'bg-blue-500'
                  }`}
                  style={{ width: `${remainingInfo.progressPercent}%` }}
                />
              </div>
              <div className="flex items-center justify-between gap-2 text-[10px] font-mono-numbers text-zinc-500 dark:text-zinc-400">
                <span>Pago: {formatCurrency(remainingInfo.paidAmount)}</span>
                <span>Total: {formatCurrency(remainingInfo.totalAmount)}</span>
              </div>
            </div>
          )}

          {/* Optional Tags Row (Account, Folder, Postponed, Attachment) */}
          {(tx.account || tx.group || tx.attachment || postponedInfo) && (
            <div className="flex flex-wrap items-center gap-1.5 mt-2 pl-7">
              {postponedInfo && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-(--surface-subtle) text-zinc-600 dark:text-zinc-300 border border-(--border-hairline) text-[10px] font-medium">
                  <CalendarClock className="w-2.5 h-2.5 text-sky-500 dark:text-sky-400" />
                  <span>De {formatMonthShortYear(postponedInfo.originMonth)}</span>
                </span>
              )}
              {tx.account && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-(--surface-subtle) border border-(--border-hairline) text-[10px] font-medium text-zinc-600 dark:text-zinc-300">
                  <CreditCard className="w-2.5 h-2.5 text-zinc-400" />
                  {getAccountLabel(tx.account)}
                </span>
              )}
              {tx.group && (
                <button
                  type="button"
                  onClick={() => onToggleFolderFilter(tx.group || '')}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium border cursor-pointer transition-colors ${
                    folderFilter === tx.group
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-(--surface-subtle) text-zinc-600 dark:text-zinc-300 border-(--border-hairline)'
                  }`}
                >
                  <Folder className={`w-2.5 h-2.5 ${folderFilter === tx.group ? 'text-white' : 'text-amber-500 dark:text-amber-400'}`} />
                  <span>{tx.group}</span>
                </button>
              )}
              {tx.attachment && (
                <AttachmentBadge attachment={tx.attachment} variant="mobile" txId={tx.id} txType="expense" />
              )}
            </div>
          )}

          {/* Bottom Action Bar: 1-Tap Status Pill + Compact Icon Actions */}
          <div className="mt-2.5 pt-2 border-t border-(--border-hairline) flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => onUpdate({ ...tx, isPaid: !tx.isPaid })}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium bg-(--surface-subtle) text-zinc-700 dark:text-zinc-200 border active:scale-95 transition-all cursor-pointer shadow-2xs ${
                  overdueDays > 0 && !tx.isPaid
                    ? 'border-rose-500/30'
                    : 'border-(--border-hairline)'
                }`}
              >
                {tx.isPaid ? (
                  <>
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.85)]" />
                    <span>Pago</span>
                  </>
                ) : overdueDays > 0 ? (
                  <>
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500 dark:bg-rose-400 shadow-[0_0_8px_rgba(244,63,94,0.85)]" />
                    <span>Atrasada {overdueDays}d • Pagar</span>
                  </>
                ) : (
                  <>
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 dark:bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.75)]" />
                    <span>Pendente • Pagar</span>
                  </>
                )}
              </button>
              {!tx.isPaid && !tx.isFixed && onPostpone && (
                <button
                  type="button"
                  onClick={() => onPostpone(tx)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium border border-(--border-hairline) bg-(--surface-subtle) text-zinc-700 dark:text-zinc-200 active:scale-95 transition-all cursor-pointer"
                  title={`Adiar para ${nextMonthLabel}`}
                >
                  <CalendarClock className="w-3.5 h-3.5 text-sky-500 dark:text-sky-400" />
                  <span>Adiar</span>
                </button>
              )}
              {rowPayoff && (
                <button
                  type="button"
                  onClick={() => onRequestPayoff(tx)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium border border-(--border-hairline) bg-(--surface-subtle) text-zinc-700 dark:text-zinc-200 active:scale-95 transition-all cursor-pointer"
                  title={`Quitar dívida (${rowPayoff.unpaidCount} parcelas restantes)`}
                >
                  <BadgeCheck className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400" />
                  <span>Quitar</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={onStartEdit}
                className="p-2 rounded-lg text-zinc-500 dark:text-zinc-400 hover:text-indigo-600 active:bg-indigo-500/15 cursor-pointer"
                title="Editar"
                aria-label="Editar fatura"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onDuplicate(tx)}
                className="p-2 rounded-lg text-zinc-500 dark:text-zinc-400 hover:text-emerald-600 active:bg-emerald-500/15 cursor-pointer"
                title="Duplicar"
                aria-label="Duplicar fatura"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onRequestDelete(tx)}
                className="p-2 rounded-lg text-zinc-500 dark:text-zinc-400 hover:text-rose-600 active:bg-rose-500/15 cursor-pointer"
                title="Excluir"
                aria-label="Excluir fatura"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
    <InvoiceEndMonthTooltip
      info={endMonthInfo}
      remainingInfo={remainingInfo}
      anchor={endMonthAnchor}
    />
    </>
  );
}
