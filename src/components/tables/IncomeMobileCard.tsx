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

interface IncomeMobileEditFormProps {
  tx: Transaction;
  customCats: CustomCategory[];
  customAccs: CustomAccount[];
  currencySymbol: string;
  onSave: (payload: Transaction) => void;
  onCancel: () => void;
}

function IncomeMobileEditForm({
  tx,
  customCats,
  customAccs,
  currencySymbol,
  onSave,
  onCancel,
}: IncomeMobileEditFormProps) {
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
    <div className="p-4 space-y-3 bg-emerald-50/30 dark:bg-emerald-950/15">
      {editError && (
        <div
          role="alert"
          className="px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/50 text-xs font-semibold text-rose-700 dark:text-rose-300"
        >
          {editError}
        </div>
      )}
      <div>
        <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
          Descrição
        </label>
        <input
          type="text"
          value={editDescription}
          onChange={(e) => setEditDescription(e.target.value)}
          className="w-full h-10 bg-white dark:bg-[#181b21] border border-zinc-300 dark:border-[#2f333e] rounded-xl px-3 text-xs font-bold text-zinc-800 dark:text-white outline-none focus:border-emerald-500"
        />
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
            Valor ({currencySymbol})
          </label>
          <input
            type="number"
            step="0.01"
            value={editAmount}
            onChange={(e) => setEditAmount(e.target.value)}
            className="w-full h-10 bg-white dark:bg-[#181b21] border border-zinc-300 dark:border-[#2f333e] rounded-xl px-3 text-xs font-bold text-emerald-600 dark:text-emerald-400 outline-none focus:border-emerald-500"
          />
        </div>
        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
            Data
          </label>
          <input
            type="date"
            value={editDate}
            onChange={(e) => setEditDate(e.target.value)}
            className="w-full h-10 bg-white dark:bg-[#181b21] border border-zinc-300 dark:border-[#2f333e] rounded-xl px-2.5 text-xs font-bold text-zinc-800 dark:text-white outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
            Categoria
          </label>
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
        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
            Conta
          </label>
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
        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
            Pasta
          </label>
          <input
            type="text"
            value={editGroup}
            onChange={(e) => setEditGroup(e.target.value)}
            placeholder="Opcional"
            className="w-full h-9.5 bg-white dark:bg-[#181b21] border border-zinc-300 dark:border-[#2f333e] rounded-xl px-3 text-xs font-bold text-zinc-800 dark:text-white outline-none focus:border-emerald-500"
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
            className="w-full h-9.5 bg-white dark:bg-[#181b21] border border-zinc-300 dark:border-[#2f333e] rounded-xl px-3 text-xs font-bold text-zinc-800 dark:text-white outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      <div className="flex items-center justify-between pt-2 border-t border-zinc-200/60 dark:border-white/10 gap-2 flex-wrap">
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-1.5 cursor-pointer text-xs font-bold text-zinc-700 dark:text-zinc-300">
            <input
              type="checkbox"
              checked={editIsFixed}
              onChange={(e) => setEditIsFixed(e.target.checked)}
              className="w-4 h-4 rounded text-emerald-600"
            />
            <span>Fixa</span>
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer text-xs font-bold text-zinc-700 dark:text-zinc-300">
            <input
              type="checkbox"
              checked={editIsPaid}
              onChange={(e) => setEditIsPaid(e.target.checked)}
              className="w-4 h-4 rounded text-emerald-600"
            />
            <span>Recebido</span>
          </label>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-3 py-1.5 rounded-xl bg-white dark:bg-[#1c2028] border border-zinc-200 dark:border-[#2f333e] text-xs font-bold text-zinc-600 dark:text-zinc-300 cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-4 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
          >
            Salvar
          </button>
        </div>
      </div>
    </div>
  );
}

interface IncomeMobileCardProps {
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

export function IncomeMobileCard({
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
}: IncomeMobileCardProps) {
  const due = isIncomeDue(tx);

  return (
    <div
      className={`rounded-2xl border transition-all overflow-hidden ${
        isSelected
          ? 'bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-400 dark:border-emerald-500/50'
          : 'bg-white dark:bg-[#13151a] border-zinc-200 dark:border-[#242730]'
      } ${tx.isFixed ? 'border-l-4 border-l-purple-500' : ''}`}
    >
      {isEditing ? (
        <IncomeMobileEditForm
          key={txKey}
          tx={tx}
          customCats={customCats}
          customAccs={customAccs}
          currencySymbol={currencySymbol}
          onSave={onSaveEdit}
          onCancel={onCancelEdit}
        />
      ) : (
        <div className="p-3.5">
          <div className="flex items-start gap-2.5">
            <label className="pt-1 inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                className="sr-only peer"
                checked={isSelected}
                onChange={onToggleSelect}
              />
              <div className="w-4.5 h-4.5 bg-white dark:bg-zinc-900 border-2 border-zinc-300 dark:border-zinc-700 rounded-md peer-checked:bg-emerald-600 peer-checked:border-emerald-600 flex items-center justify-center transition-colors">
                {isSelected && <Check className="w-3 h-3 text-white stroke-3" />}
              </div>
            </label>

            <div className="w-9 h-9 rounded-xl bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200/80 dark:border-[#2f333e] flex items-center justify-center shrink-0">
              {getCategoryIcon(tx.category, customCats)}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <h4 className="font-bold text-[13px] text-zinc-900 dark:text-zinc-100 leading-snug truncate">
                  {tx.description}
                </h4>
                <span
                  className={`font-semibold font-mono-numbers text-sm shrink-0 ${
                    due
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-sky-600 dark:text-sky-400'
                  }`}
                >
                  +{formatCurrency(tx.amount)}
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
                      menuMinWidth={115}
                      options={DAY_OPTIONS}
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={onOpenQuickDueDay}
                      className="inline-flex items-center gap-1 font-semibold font-mono-numbers text-zinc-600 dark:text-zinc-300 hover:text-emerald-600 cursor-pointer"
                    >
                      <Calendar className="w-3 h-3 text-emerald-500 shrink-0" />
                      <span>{formatFullDate(tx.date)}</span>
                    </button>
                  )}
                </div>

                {tx.isFixed && (
                  <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-purple-600 dark:text-purple-400 shrink-0">
                    <Repeat className="w-2.5 h-2.5" /> Fixa
                  </span>
                )}
              </div>
            </div>
          </div>

          {(tx.account || tx.group || tx.attachment) && (
            <div className="flex flex-wrap items-center gap-1.5 mt-2 pl-7">
              {tx.account && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800/80 text-[10px] font-semibold text-zinc-600 dark:text-zinc-300">
                  <CreditCard className="w-2.5 h-2.5 text-zinc-400" />
                  {getAccountLabel(tx.account)}
                </span>
              )}
              {tx.group && (
                <button
                  type="button"
                  onClick={() => onToggleFolderFilter(tx.group!)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-violet-500/10 text-violet-700 dark:text-violet-300 border border-violet-500/25 cursor-pointer"
                >
                  <Folder className="w-2.5 h-2.5" />
                  <span>{tx.group}</span>
                </button>
              )}
              {tx.attachment && (
                <AttachmentBadge attachment={tx.attachment} variant="mobile" txId={tx.id} txType="income" />
              )}
            </div>
          )}

          <div className="mt-2.5 pt-2 border-t border-zinc-100 dark:border-[#20232b] flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onUpdate({ ...tx, isPaid: !tx.isPaid })}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border active:scale-95 transition-all cursor-pointer ${
                !due
                  ? 'text-sky-700 bg-sky-500/12 dark:text-sky-300 dark:bg-sky-500/20 border-sky-500/25'
                  : tx.isPaid
                    ? 'text-emerald-700 bg-emerald-500/12 dark:text-emerald-300 dark:bg-emerald-500/20 border-emerald-500/25'
                    : 'text-amber-700 bg-amber-500/12 dark:text-amber-300 dark:bg-amber-500/20 border-amber-500/25'
              }`}
            >
              {!due ? (
                <>
                  <Clock className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                  <span>A Vencer</span>
                </>
              ) : tx.isPaid ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Recebido</span>
                </>
              ) : (
                <>
                  <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                  <span>A Receber • Confirmar</span>
                </>
              )}
            </button>

            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={onStartEdit}
                className="p-2 rounded-lg text-zinc-500 dark:text-zinc-400 hover:text-indigo-600 active:bg-indigo-500/15 cursor-pointer"
                title="Editar receita"
                aria-label="Editar receita"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onDuplicate(tx)}
                className="p-2 rounded-lg text-zinc-500 dark:text-zinc-400 hover:text-emerald-600 active:bg-emerald-500/15 cursor-pointer"
                title="Duplicar receita"
                aria-label="Duplicar receita"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onRequestDelete(tx)}
                className="p-2 rounded-lg text-zinc-500 dark:text-zinc-400 hover:text-rose-600 active:bg-rose-500/15 cursor-pointer"
                title="Excluir receita"
                aria-label="Excluir receita"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
