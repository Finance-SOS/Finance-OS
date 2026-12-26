import type { MouseEvent } from 'react';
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
  Repeat,
} from 'lucide-react';
import { Transaction } from '../../types';
import { formatCurrency } from '../../lib/utils';
import { setDayInDateString, getDayFromDateString, isIncomeDue } from '../../lib/dateUtils';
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
import { useIncomeInlineEdit } from './inlineEditHelpers';

interface IncomeDesktopEditCellProps {
  tx: Transaction;
  customCats: CustomCategory[];
  customAccs: CustomAccount[];
  existingGroups: string[];
  currencySymbol: string;
  onSave: (payload: Transaction) => void;
  onCancel: () => void;
}

function IncomeDesktopEditCell({
  tx,
  customCats,
  customAccs,
  existingGroups,
  currencySymbol,
  onSave,
  onCancel,
}: IncomeDesktopEditCellProps) {
  const {
    editDate,
    setEditDate,
    editDescription,
    setEditDescription,
    editCategory,
    setEditCategory,
    editAmount,
    setEditAmount,
    editIsFixed,
    setEditIsFixed,
    editAccount,
    setEditAccount,
    editAttachment,
    setEditAttachment,
    editGroup,
    setEditGroup,
    editIsPaid,
    setEditIsPaid,
    editError,
    buildPayload,
  } = useIncomeInlineEdit(tx, customCats);

  const handleSave = () => {
    const payload = buildPayload();
    if (payload) onSave(payload);
  };

  return (
    <td
      colSpan={8}
      data-inline-editing="true"
      className="p-4 bg-emerald-50/40 dark:bg-emerald-950/15 table-cell"
    >
      {editError && (
        <div
          role="alert"
          className="mb-3 px-3.5 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/50 text-xs font-semibold text-rose-700 dark:text-rose-300"
        >
          {editError}
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
            Data
          </label>
          <input
            type="date"
            value={editDate}
            onChange={(e) => setEditDate(e.target.value)}
            className="w-full bg-(--surface-card) border border-(--border-hairline) rounded-xl px-3 py-2 text-xs font-bold text-zinc-800 dark:text-white outline-none focus:border-emerald-500"
          />
        </div>
        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
            Descrição
          </label>
          <input
            type="text"
            autoCapitalize="sentences"
            autoCorrect="on"
            spellCheck
            value={editDescription}
            onChange={(e) => setEditDescription(e.target.value)}
            className="w-full bg-(--surface-card) border border-(--border-hairline) rounded-xl px-3 py-2 text-xs font-bold text-zinc-800 dark:text-white outline-none focus:border-emerald-500"
          />
        </div>
        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
            Valor ({currencySymbol})
          </label>
          <input
            type="number"
            step="0.01"
            value={editAmount}
            onChange={(e) => setEditAmount(e.target.value)}
            className="w-full bg-(--surface-card) border border-(--border-hairline) rounded-xl px-3 py-2 text-xs font-bold text-zinc-800 dark:text-white outline-none focus:border-emerald-500"
          />
        </div>
        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
            Categoria
          </label>
          <CustomSelect
            value={editCategory}
            onChange={(val) => setEditCategory(val)}
            size="sm"
            className="w-full"
            options={customCats.map((cat) => ({
              value: cat.id,
              label: cat.label,
              dotColor: cat.color,
            }))}
          />
        </div>
        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
            Conta / Destino
          </label>
          <CustomSelect
            value={editAccount}
            onChange={(val) => setEditAccount(val)}
            size="sm"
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
        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
            Pasta
          </label>
          <FolderInlineSelect
            value={editGroup}
            onChange={setEditGroup}
            existingGroups={existingGroups}
            accent="emerald"
            triggerClassName="h-9.5 rounded-xl"
          />
        </div>
        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
            Anotação / Link
          </label>
          <input
            type="text"
            value={editAttachment}
            onChange={(e) => setEditAttachment(e.target.value)}
            placeholder="Opcional"
            className="w-full bg-(--surface-card) border border-(--border-hairline) rounded-xl px-3 py-2 text-xs font-bold text-zinc-800 dark:text-white outline-none focus:border-emerald-500"
          />
        </div>
        <div className="flex items-end gap-3">
          <label className="flex items-center gap-2 cursor-pointer py-2 text-xs font-bold text-zinc-700 dark:text-zinc-300">
            <input
              type="checkbox"
              checked={editIsFixed}
              onChange={(e) => setEditIsFixed(e.target.checked)}
              className="w-4 h-4 rounded text-emerald-600"
            />
            <span>Recorrente</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer py-2 text-xs font-bold text-zinc-700 dark:text-zinc-300">
            <input
              type="checkbox"
              checked={editIsPaid}
              onChange={(e) => setEditIsPaid(e.target.checked)}
              className="w-4 h-4 rounded text-emerald-600"
            />
            <span>Recebido</span>
          </label>
        </div>
        <div className="sm:col-span-2 lg:col-span-4 flex items-center justify-end gap-2 pt-2 border-t border-zinc-200/60 dark:border-white/10">
          <button
            type="button"
            onClick={onCancel}
            className="px-3.5 py-2 rounded-xl bg-(--surface-card) border border-(--border-hairline) text-xs font-bold text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-xs cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Salvar</span>
          </button>
        </div>
      </div>
    </td>
  );
}

interface IncomeDesktopRowProps {
  tx: Transaction;
  txKey: string;
  isEditing: boolean;
  isSelected: boolean;
  isQuickDueDayOpen: boolean;
  customCats: CustomCategory[];
  customAccs: CustomAccount[];
  existingGroups: string[];
  currencySymbol: string;
  onToggleSelect: () => void;
  onOpenQuickDueDay: () => void;
  onCloseQuickDueDay: () => void;
  onStartEdit: () => void;
  onCancelEdit: () => void;
  onSaveEdit: (payload: Transaction) => void;
  onUpdate: (tx: Transaction) => void;
  onDuplicate: (tx: Transaction) => void;
  onRequestDelete: (tx: Transaction) => void;
  onToggleFolderFilter: (group: string) => void;
}

export function IncomeDesktopRow({
  tx,
  txKey,
  isEditing,
  isSelected,
  isQuickDueDayOpen,
  customCats,
  customAccs,
  existingGroups,
  currencySymbol,
  onToggleSelect,
  onOpenQuickDueDay,
  onCloseQuickDueDay,
  onStartEdit,
  onCancelEdit,
  onSaveEdit,
  onUpdate,
  onDuplicate,
  onRequestDelete,
  onToggleFolderFilter,
}: IncomeDesktopRowProps) {
  const due = isIncomeDue(tx);

  const handleRowDoubleClick = (e: MouseEvent<HTMLTableRowElement>) => {
    if (isEditing) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('button, input, a, label, select')) return;
    onStartEdit();
  };

  return (
    <tr
      onDoubleClick={handleRowDoubleClick}
      className={`group table-row transition-colors ${
        isSelected
          ? 'bg-emerald-500/8 dark:bg-emerald-500/12'
          : 'hover:bg-(--surface-subtle)/75'
      }`}
    >
      {isEditing ? (
        <IncomeDesktopEditCell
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
          {/* Checkbox */}
          <td className="table-cell px-4 py-3.5 print:hidden text-center w-11">
            <div className="flex items-center justify-center">
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  className="sr-only peer"
                  checked={isSelected}
                  onChange={onToggleSelect}
                  aria-label={`Selecionar receita ${tx.description}`}
                />
                <div className="w-4 h-4 bg-(--surface-card) border border-(--border-strong) rounded-md peer-checked:bg-emerald-600 peer-checked:border-emerald-600 flex items-center justify-center transition-colors">
                  {isSelected && <Check className="w-2.5 h-2.5 text-white stroke-3" />}
                </div>
              </label>
            </div>
          </td>

          {/* Data + Quick Day Picker */}
          <td className="px-4 py-3.5 table-cell whitespace-nowrap">
            <div className="inline-flex items-center gap-1.5">
              {isQuickDueDayOpen ? (
                <CustomSelect
                  value={getDayFromDateString(tx.date)}
                  autoOpen
                  onClose={onCloseQuickDueDay}
                  onChange={(val) => {
                    const newDate = setDayInDateString(tx.date, Number(val));
                    onUpdate({ ...tx, date: newDate });
                    onCloseQuickDueDay();
                  }}
                  size="xs"
                  variant="indigo"
                  menuMinWidth={110}
                  options={DAY_OPTIONS}
                />
              ) : (
                <button
                  type="button"
                  onClick={onOpenQuickDueDay}
                  className="group/date inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-(--surface-subtle) border border-(--border-hairline) hover:border-emerald-500/40 text-xs font-medium font-mono-numbers text-zinc-700 dark:text-zinc-200 hover:text-emerald-600 dark:hover:text-emerald-300 transition-colors cursor-pointer"
                  title="Clique para alterar o dia de recebimento"
                >
                  <Calendar className="w-3 h-3 text-zinc-400 group-hover/date:text-emerald-500 transition-colors shrink-0" />
                  <span>{formatFullDate(tx.date)}</span>
                </button>
              )}
            </div>
          </td>

          {/* Descrição */}
          <td className="px-4 py-3.5 table-cell">
            <div className="flex flex-col items-start gap-1">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="font-semibold text-[13.5px] text-zinc-900 dark:text-zinc-100 tracking-tight leading-snug">
                  {tx.description}
                </span>
                {tx.isFixed && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-(--surface-subtle) text-zinc-600 dark:text-zinc-300 border border-(--border-hairline)">
                    <Repeat className="w-2.5 h-2.5 text-emerald-500 dark:text-emerald-400" />
                    <span>Fixa</span>
                  </span>
                )}
                {tx.group && (
                  <button
                    type="button"
                    onClick={() => onToggleFolderFilter(tx.group!)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-(--surface-subtle) text-zinc-600 dark:text-zinc-300 border border-(--border-hairline) hover:border-emerald-500/40 transition-colors cursor-pointer"
                    title={`Filtrar pela pasta "${tx.group}"`}
                  >
                    <Folder className="w-2.5 h-2.5 text-amber-500 dark:text-amber-400" />
                    <span>{tx.group}</span>
                  </button>
                )}
                {tx.attachment && (
                  <AttachmentBadge attachment={tx.attachment} variant="income-desktop" txId={tx.id} txType="income" />
                )}
              </div>
            </div>
          </td>

          {/* Categoria */}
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

          {/* Conta */}
          <td className="px-4 py-3.5 table-cell whitespace-nowrap">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-300">
              <CreditCard className="w-3.5 h-3.5 text-zinc-400" />
              <span>{tx.account ? getAccountLabel(tx.account) : '—'}</span>
            </span>
          </td>

          {/* Valor */}
          <td className="px-4 py-3.5 table-cell text-right whitespace-nowrap">
            <span
              className={`font-semibold font-mono-numbers text-[13.5px] ${
                due
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-sky-600 dark:text-sky-400'
              }`}
            >
              +{formatCurrency(tx.amount)}
            </span>
          </td>

          {/* Status */}
          <td className="px-4 py-3.5 table-cell text-center whitespace-nowrap">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onUpdate({ ...tx, isPaid: !tx.isPaid });
              }}
              title={
                tx.isPaid
                  ? 'Clique para desmarcar (tornar a receber)'
                  : 'Clique para marcar como recebido'
              }
              className="group/status inline-flex items-center justify-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium bg-(--surface-subtle) hover:bg-(--surface-elevated) text-zinc-700 dark:text-zinc-200 border border-(--border-hairline) hover:border-(--border-strong) transition-all cursor-pointer select-none shadow-2xs active:scale-95"
            >
              {!due ? (
                <>
                  <span className="w-1.5 h-1.5 rounded-full bg-sky-500 dark:bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.8)] group-hover/status:hidden" />
                  <CheckCircle2 className="w-3 h-3 hidden group-hover/status:inline-block text-emerald-500 dark:text-emerald-400" />
                  <span className="group-hover/status:hidden">A Vencer</span>
                  <span className="hidden group-hover/status:inline">Receber</span>
                </>
              ) : tx.isPaid ? (
                <>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.85)] group-hover/status:hidden" />
                  <Clock className="w-3 h-3 hidden group-hover/status:inline-block text-amber-500 dark:text-amber-400" />
                  <span className="group-hover/status:hidden">Recebido</span>
                  <span className="hidden group-hover/status:inline">Desmarcar</span>
                </>
              ) : (
                <>
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 dark:bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.75)] group-hover/status:hidden" />
                  <CheckCircle2 className="w-3 h-3 hidden group-hover/status:inline-block text-emerald-500 dark:text-emerald-400" />
                  <span className="group-hover/status:hidden">A Receber</span>
                  <span className="hidden group-hover/status:inline">Receber</span>
                </>
              )}
            </button>
          </td>

          {/* Ações */}
          <td className="px-4 py-3.5 table-cell print:hidden whitespace-nowrap">
            <div className="flex justify-end items-center gap-0.5 opacity-65 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
              <button
                type="button"
                onClick={() => onUpdate({ ...tx, isPaid: !tx.isPaid })}
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  tx.isPaid
                    ? 'text-amber-600 dark:text-amber-400 hover:bg-amber-500/12'
                    : 'text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/12'
                }`}
                title={tx.isPaid ? 'Desmarcar como recebido' : 'Marcar como recebido'}
              >
                {tx.isPaid ? <Clock className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={onStartEdit}
                className="p-1.5 rounded-lg text-zinc-500 dark:text-zinc-400 hover:text-indigo-600 hover:bg-indigo-500/12 transition-colors cursor-pointer"
                title="Editar receita"
              >
                <Pencil className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onDuplicate(tx)}
                className="p-1.5 rounded-lg text-zinc-500 dark:text-zinc-400 hover:text-emerald-600 hover:bg-emerald-500/12 transition-colors cursor-pointer"
                title="Duplicar receita"
              >
                <Copy className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onRequestDelete(tx)}
                className="p-1.5 rounded-lg text-zinc-500 dark:text-zinc-400 hover:text-rose-600 hover:bg-rose-500/12 transition-colors cursor-pointer"
                title="Excluir receita"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </td>
        </>
      )}
    </tr>
  );
}
