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
import { DAY_OPTIONS, AttachmentBadge } from './tableHelpers';
import { useIncomeInlineEdit } from './inlineEditHelpers';

interface IncomeDesktopEditCellProps {
  tx: Transaction;
  customCats: CustomCategory[];
  customAccs: CustomAccount[];
  currencySymbol: string;
  onSave: (payload: Transaction) => void;
  onCancel: () => void;
}

function IncomeDesktopEditCell({
  tx,
  customCats,
  customAccs,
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
    <td colSpan={8} className="p-4 bg-emerald-50/40 dark:bg-emerald-950/15 table-cell">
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
            className="w-full bg-white dark:bg-[#181b21] border border-zinc-300 dark:border-[#2f333e] rounded-xl px-3 py-2 text-xs font-bold text-zinc-800 dark:text-white outline-none focus:border-emerald-500"
          />
        </div>
        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
            Descrição
          </label>
          <input
            type="text"
            value={editDescription}
            onChange={(e) => setEditDescription(e.target.value)}
            className="w-full bg-white dark:bg-[#181b21] border border-zinc-300 dark:border-[#2f333e] rounded-xl px-3 py-2 text-xs font-bold text-zinc-800 dark:text-white outline-none focus:border-emerald-500"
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
            className="w-full bg-white dark:bg-[#181b21] border border-zinc-300 dark:border-[#2f333e] rounded-xl px-3 py-2 text-xs font-bold text-zinc-800 dark:text-white outline-none focus:border-emerald-500"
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
          <input
            type="text"
            value={editGroup}
            onChange={(e) => setEditGroup(e.target.value)}
            placeholder="Ex: Salário, Freelas..."
            className="w-full bg-white dark:bg-[#181b21] border border-zinc-300 dark:border-[#2f333e] rounded-xl px-3 py-2 text-xs font-bold text-zinc-800 dark:text-white outline-none focus:border-emerald-500"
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
            className="w-full bg-white dark:bg-[#181b21] border border-zinc-300 dark:border-[#2f333e] rounded-xl px-3 py-2 text-xs font-bold text-zinc-800 dark:text-white outline-none focus:border-emerald-500"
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
            className="px-3.5 py-2 rounded-xl bg-white dark:bg-[#1c2028] border border-zinc-200 dark:border-[#2f333e] text-xs font-bold text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 cursor-pointer"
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
      className={`table-row transition-colors ${
        isSelected
          ? 'bg-emerald-50/70 dark:bg-emerald-950/25'
          : 'hover:bg-zinc-50/80 dark:hover:bg-white/[0.03]'
      }`}
    >
      {isEditing ? (
        <IncomeDesktopEditCell
          key={txKey}
          tx={tx}
          customCats={customCats}
          customAccs={customAccs}
          currencySymbol={currencySymbol}
          onSave={onSaveEdit}
          onCancel={onCancelEdit}
        />
      ) : (
        <>
          {/* Checkbox */}
          <td className="table-cell px-4 py-4 print:hidden text-center w-12">
            <div className="flex items-center justify-center">
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  className="sr-only peer"
                  checked={isSelected}
                  onChange={onToggleSelect}
                  aria-label={`Selecionar receita ${tx.description}`}
                />
                <div className="w-4.5 h-4.5 bg-white/80 dark:bg-zinc-900 border-2 border-zinc-300 dark:border-zinc-700 rounded-md peer-checked:bg-emerald-600 peer-checked:border-emerald-600 flex items-center justify-center transition-colors shadow-xs">
                  {isSelected && <Check className="w-3 h-3 text-white stroke-3" />}
                </div>
              </label>
            </div>
          </td>

          {/* Data + Quick Day Picker */}
          <td className="px-4 py-4 table-cell whitespace-nowrap">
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
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-100/80 dark:bg-zinc-800/80 hover:bg-emerald-500/15 hover:text-emerald-700 dark:hover:text-emerald-300 text-xs font-bold font-mono-numbers text-zinc-700 dark:text-zinc-200 transition-colors cursor-pointer"
                  title="Clique para alterar o dia de recebimento"
                >
                  <Calendar className="w-3 h-3 text-emerald-500" />
                  <span>{formatFullDate(tx.date)}</span>
                </button>
              )}
            </div>
          </td>

          {/* Descrição */}
          <td className="px-4 py-3.5 md:px-4 md:py-4 flex justify-between items-center md:table-cell border-b md:border-none border-zinc-100 dark:border-zinc-800/50">
            <span className="md:hidden font-bold uppercase text-[10px] text-zinc-400">Descrição</span>
            <div className="flex flex-col items-end md:items-start gap-1">
              <div className="flex items-center gap-2 flex-wrap justify-end md:justify-start">
                <span className="font-bold text-sm text-zinc-900 dark:text-zinc-100">
                  {tx.description}
                </span>
                {tx.isFixed && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase bg-purple-500/15 text-purple-700 dark:text-purple-300 border border-purple-500/25">
                    <Repeat className="w-2.5 h-2.5" />
                    Fixa
                  </span>
                )}
                {tx.group && (
                  <button
                    type="button"
                    onClick={() => onToggleFolderFilter(tx.group!)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-violet-500/10 text-violet-700 dark:text-violet-300 border border-violet-500/25 hover:bg-violet-500/20 transition-colors cursor-pointer"
                    title={`Filtrar pela pasta "${tx.group}"`}
                  >
                    <Folder className="w-2.5 h-2.5" />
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
          <td className="px-4 py-3.5 md:px-4 md:py-4 flex justify-between items-center md:table-cell border-b md:border-none border-zinc-100 dark:border-zinc-800/50 whitespace-nowrap">
            <span className="md:hidden font-bold uppercase text-[10px] text-zinc-400">Categoria</span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-zinc-100/80 dark:bg-zinc-800/70 text-xs font-bold text-zinc-700 dark:text-zinc-200 border border-zinc-200/70 dark:border-[#2f333e]">
              {getCategoryIcon(tx.category, customCats)}
              <span>{getCategoryLabel(tx.category)}</span>
            </span>
          </td>

          {/* Conta */}
          <td className="px-4 py-3.5 md:px-4 md:py-4 flex justify-between items-center md:table-cell border-b md:border-none border-zinc-100 dark:border-zinc-800/50 whitespace-nowrap">
            <span className="md:hidden font-bold uppercase text-[10px] text-zinc-400">Conta</span>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-600 dark:text-zinc-300">
              <CreditCard className="w-3.5 h-3.5 text-zinc-400" />
              <span>{tx.account ? getAccountLabel(tx.account) : '—'}</span>
            </span>
          </td>

          {/* Valor */}
          <td className="px-4 py-3.5 md:px-4 md:py-4 flex justify-between items-center md:table-cell border-b md:border-none border-zinc-100 dark:border-zinc-800/50 whitespace-nowrap">
            <span className="md:hidden font-bold uppercase text-[10px] text-zinc-400">Valor</span>
            <span
              className={`font-semibold font-mono-numbers text-sm ${
                due
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-sky-600 dark:text-sky-400'
              }`}
            >
              +{formatCurrency(tx.amount)}
            </span>
          </td>

          {/* Status */}
          <td className="px-4 py-3.5 md:px-4 md:py-4 flex justify-between items-center md:table-cell border-b md:border-none border-zinc-100 dark:border-zinc-800/50 md:text-center whitespace-nowrap">
            <span className="md:hidden font-bold uppercase text-[10px] text-zinc-400">Status</span>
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
              className={`group/status inline-flex items-center justify-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wider border backdrop-blur-md transition-all cursor-pointer select-none shadow-xs hover:scale-105 active:scale-95 ${
                !due
                  ? 'text-sky-700 bg-sky-500/15 dark:text-sky-300 dark:bg-sky-500/20 border-sky-500/30 hover:bg-emerald-500/20 hover:text-emerald-800 dark:hover:text-emerald-200 hover:border-emerald-500/40'
                  : tx.isPaid
                    ? 'text-emerald-700 bg-emerald-500/15 dark:text-emerald-300 dark:bg-emerald-500/20 border-emerald-500/30 hover:bg-amber-500/20 hover:text-amber-800 dark:hover:text-amber-200 hover:border-amber-500/40'
                    : 'text-amber-700 bg-amber-500/15 dark:text-amber-300 dark:bg-amber-500/20 border-amber-500/30 hover:bg-emerald-500/20 hover:text-emerald-800 dark:hover:text-emerald-200 hover:border-emerald-500/40'
              }`}
            >
              {!due ? (
                <>
                  <Clock className="w-3.5 h-3.5 group-hover/status:hidden text-sky-600 dark:text-sky-400" />
                  <CheckCircle2 className="w-3.5 h-3.5 hidden group-hover/status:inline-block text-emerald-600 dark:text-emerald-400" />
                  <span className="group-hover/status:hidden">A Vencer</span>
                  <span className="hidden group-hover/status:inline">Receber</span>
                </>
              ) : tx.isPaid ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 group-hover/status:hidden text-emerald-600 dark:text-emerald-400" />
                  <Clock className="w-3.5 h-3.5 hidden group-hover/status:inline-block text-amber-600 dark:text-amber-400" />
                  <span className="group-hover/status:hidden">Recebido</span>
                  <span className="hidden group-hover/status:inline">Desmarcar</span>
                </>
              ) : (
                <>
                  <Clock className="w-3.5 h-3.5 group-hover/status:hidden text-amber-600 dark:text-amber-400" />
                  <CheckCircle2 className="w-3.5 h-3.5 hidden group-hover/status:inline-block text-emerald-600 dark:text-emerald-400" />
                  <span className="group-hover/status:hidden">A Receber</span>
                  <span className="hidden group-hover/status:inline">Receber</span>
                </>
              )}
            </button>
          </td>

          {/* Ações */}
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
                title={tx.isPaid ? 'Desmarcar como recebido' : 'Marcar como recebido'}
              >
                {tx.isPaid ? <Clock className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
                <span className="md:hidden text-xs font-bold ml-1.5">
                  {tx.isPaid ? 'Desmarcar' : 'Receber'}
                </span>
              </button>
              <button
                type="button"
                onClick={onStartEdit}
                className="p-2 rounded-xl text-zinc-500 dark:text-zinc-400 hover:text-indigo-600 hover:bg-indigo-500/15 transition-all cursor-pointer"
                title="Editar receita"
              >
                <Pencil className="w-4 h-4" />
                <span className="md:hidden text-xs font-bold ml-1.5">Editar</span>
              </button>
              <button
                type="button"
                onClick={() => onDuplicate(tx)}
                className="p-2 rounded-xl text-zinc-500 dark:text-zinc-400 hover:text-emerald-600 hover:bg-emerald-500/15 transition-all cursor-pointer"
                title="Duplicar receita"
              >
                <Copy className="w-4 h-4" />
                <span className="md:hidden text-xs font-bold ml-1.5">Duplicar</span>
              </button>
              <button
                type="button"
                onClick={() => onRequestDelete(tx)}
                className="p-2 rounded-xl text-zinc-500 dark:text-zinc-400 hover:text-rose-600 hover:bg-rose-500/15 transition-all cursor-pointer"
                title="Excluir receita"
              >
                <Trash2 className="w-4 h-4" />
                <span className="md:hidden text-xs font-bold ml-1.5">Excluir</span>
              </button>
            </div>
          </td>
        </>
      )}
    </tr>
  );
}
