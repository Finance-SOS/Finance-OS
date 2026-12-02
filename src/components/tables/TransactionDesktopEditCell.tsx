import { Check, X, CheckCircle2, Clock, CreditCard, Minus, Plus } from 'lucide-react';
import { Transaction } from '../../types';
import { setDayInDateString, getDayFromDateString } from '../../lib/dateUtils';
import { CustomCategory, CustomAccount } from '../../lib/settings';
import { CustomSelect } from '../ui/CustomSelect';
import { DAY_OPTIONS } from './tableHelpers';
import { useExpenseInlineEdit } from './inlineEditHelpers';

interface TransactionDesktopEditCellProps {
  tx: Transaction;
  customCats: CustomCategory[];
  customAccs: CustomAccount[];
  existingGroups: string[];
  currencySymbol: string;
  onSave: (payload: Transaction) => void;
  onCancel: () => void;
}

export function TransactionDesktopEditCell({
  tx,
  customCats,
  customAccs,
  existingGroups,
  currencySymbol,
  onSave,
  onCancel,
}: TransactionDesktopEditCellProps) {
  const {
    editDate,
    setEditDate,
    editDescription,
    setEditDescription,
    editCategory,
    setEditCategory,
    editAmount,
    setEditAmount,
    editTotalAmount,
    setEditTotalAmount,
    editCurrentInst,
    setEditCurrentInst,
    editTotalInst,
    setEditTotalInst,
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
  } = useExpenseInlineEdit(tx, customCats);

  const handleSave = () => {
    const payload = buildPayload();
    if (payload) onSave(payload);
  };

  return (
    <td
      colSpan={9}
      className="p-5 md:p-6 bg-indigo-50/40 dark:bg-indigo-950/20 backdrop-blur-xl relative print:hidden border-y-2 border-indigo-500/30"
    >
      {/* Indicator line */}
      <div className="hidden md:block absolute left-0 top-0 bottom-0 w-1.5 bg-indigo-500"></div>

      {editError && (
        <div
          role="alert"
          className="mb-4 px-3.5 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/50 text-xs font-semibold text-rose-700 dark:text-rose-300"
        >
          {editError}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 w-full">
        <div className="flex flex-col gap-1.5 w-full">
          <span className="font-semibold text-[10px] uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
            Vencimento (Dia / Data)
          </span>
          <div className="flex items-center gap-1.5">
            <CustomSelect
              value={getDayFromDateString(editDate)}
              onChange={(val) => setEditDate((prev) => setDayInDateString(prev, Number(val)))}
              variant="indigo"
              size="sm"
              className="shrink-0 w-24"
              triggerClassName="h-10 rounded-xl"
              menuMinWidth={135}
              title="Escolher o dia de vencimento (1 a 31)"
              options={DAY_OPTIONS}
            />
            <input
              type="date"
              className="flex-1 min-w-0 h-10 bg-white dark:bg-[#181b21] border border-zinc-300 dark:border-[#2f333e] rounded-xl px-2.5 py-2 text-xs font-bold outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 shadow-xs"
              value={editDate}
              onChange={(e) => setEditDate(e.target.value)}
            />
          </div>
        </div>
        <div className="flex flex-col gap-1.5 w-full">
          <span className="font-semibold text-[10px] uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
            Descrição
          </span>
          <input
            type="text"
            className="w-full h-10 bg-white dark:bg-[#181b21] border border-zinc-300 dark:border-[#2f333e] rounded-xl px-3 py-2 text-xs font-bold outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 shadow-xs"
            value={editDescription}
            onChange={(e) => setEditDescription(e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1.5 w-full">
          <span className="font-semibold text-[10px] uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
            Categoria
          </span>
          <CustomSelect
            value={editCategory}
            onChange={(val) => setEditCategory(val)}
            size="sm"
            className="w-full"
            triggerClassName="h-10 rounded-xl"
            options={customCats.map((cat) => ({
              value: cat.id,
              label: cat.label,
              dotColor: cat.color,
            }))}
          />
        </div>
        <div className="flex flex-col gap-1.5 w-full">
          <span className="font-semibold text-[10px] uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
            Status
          </span>
          <div className="flex items-center gap-1 bg-white dark:bg-[#181b21] border border-zinc-300 dark:border-[#2f333e] p-1 rounded-xl h-10.5 shadow-xs">
            <button
              type="button"
              onClick={() => setEditIsPaid(true)}
              className={`flex-1 h-full rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                editIsPaid
                  ? 'bg-emerald-500 text-white shadow-xs'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Pago
            </button>
            <button
              type="button"
              onClick={() => setEditIsPaid(false)}
              className={`flex-1 h-full rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                !editIsPaid
                  ? 'bg-amber-500 text-white shadow-xs'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              Pendente
            </button>
          </div>
        </div>
        <div className="flex flex-col gap-1.5 w-full">
          <span className="font-semibold text-[10px] uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
            Método de Pgto
          </span>
          <CustomSelect
            value={editAccount}
            onChange={(val) => setEditAccount(val)}
            icon={<CreditCard className="w-3.5 h-3.5 text-indigo-500" />}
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
        <div className="flex flex-col gap-1.5 w-full">
          <span className="font-semibold text-[10px] uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
            Anotação / Link
          </span>
          <input
            type="text"
            className="w-full bg-white dark:bg-[#181b21] border border-zinc-300 dark:border-[#2f333e] rounded-xl px-3 py-2 text-xs font-bold outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 shadow-xs"
            value={editAttachment}
            onChange={(e) => setEditAttachment(e.target.value)}
            placeholder="Opcional"
          />
        </div>
        <div className="flex flex-col gap-1.5 w-full">
          <span className="font-semibold text-[10px] uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
            Pasta / Grupo
          </span>
          <input
            type="text"
            className="w-full bg-white dark:bg-[#181b21] border border-zinc-300 dark:border-[#2f333e] rounded-xl px-3 py-2 text-xs font-bold outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 shadow-xs"
            value={editGroup}
            onChange={(e) => setEditGroup(e.target.value)}
            placeholder="Ex: Viagem, Reforma (Opcional)"
            list="existing-groups-datalist"
          />
          <datalist id="existing-groups-datalist">
            {existingGroups.map((g) => (
              <option key={g} value={g} />
            ))}
          </datalist>
        </div>
        <div className="flex flex-col gap-1.5 w-full">
          <span className="font-semibold text-[10px] uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
            Parcelas
          </span>
          <div className="flex items-center justify-between gap-1 bg-zinc-100 dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-xl px-2 py-1 shadow-xs w-full h-10.5">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  setEditCurrentInst(Math.max(1, (parseInt(editCurrentInst) || 1) - 1).toString())
                }
                className="w-7 h-7 flex items-center justify-center rounded-lg bg-white dark:bg-[#1c2028] border border-zinc-200 dark:border-[#2f333e] text-zinc-600 dark:text-zinc-300 hover:text-indigo-600 transition-colors cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <input
                type="number"
                className="w-8 bg-transparent text-center text-sm font-semibold text-zinc-900 dark:text-white outline-none"
                value={editCurrentInst}
                onChange={(e) => setEditCurrentInst(e.target.value)}
                min="1"
                max={editTotalInst}
              />
              <button
                type="button"
                onClick={() =>
                  setEditCurrentInst(
                    Math.min(
                      parseInt(editTotalInst) || 2,
                      (parseInt(editCurrentInst) || 1) + 1
                    ).toString()
                  )
                }
                className="w-7 h-7 flex items-center justify-center rounded-lg bg-white dark:bg-[#1c2028] border border-zinc-200 dark:border-[#2f333e] text-zinc-600 dark:text-zinc-300 hover:text-indigo-600 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
            <span className="text-zinc-400 dark:text-zinc-500 font-bold text-xs px-1">de</span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  const newVal = Math.max(1, (parseInt(editTotalInst) || 1) - 1).toString();
                  setEditTotalInst(newVal);
                  if ((parseInt(editCurrentInst) || 1) > parseInt(newVal)) {
                    setEditCurrentInst(newVal);
                  }
                  const amt = parseFloat(editAmount);
                  if (!isNaN(amt)) setEditTotalAmount((amt * parseInt(newVal)).toFixed(2));
                }}
                className="w-7 h-7 flex items-center justify-center rounded-lg bg-white dark:bg-[#1c2028] border border-zinc-200 dark:border-[#2f333e] text-zinc-600 dark:text-zinc-300 hover:text-indigo-600 transition-colors cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <input
                type="number"
                className="w-8 bg-transparent text-center text-sm font-semibold text-zinc-900 dark:text-white outline-none"
                value={editTotalInst}
                onChange={(e) => {
                  const val = e.target.value;
                  setEditTotalInst(val);
                  const inst = parseInt(val) || 1;
                  if (parseInt(editCurrentInst) > inst) {
                    setEditCurrentInst(inst.toString());
                  }
                  const amt = parseFloat(editAmount);
                  if (!isNaN(amt)) setEditTotalAmount((amt * inst).toFixed(2));
                }}
                min="1"
              />
              <button
                type="button"
                onClick={() => {
                  const newVal = ((parseInt(editTotalInst) || 1) + 1).toString();
                  setEditTotalInst(newVal);
                  const amt = parseFloat(editAmount);
                  if (!isNaN(amt)) setEditTotalAmount((amt * parseInt(newVal)).toFixed(2));
                }}
                className="w-7 h-7 flex items-center justify-center rounded-lg bg-white dark:bg-[#1c2028] border border-zinc-200 dark:border-[#2f333e] text-zinc-600 dark:text-zinc-300 hover:text-indigo-600 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-1.5 w-full">
          <span className="font-semibold text-[10px] uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
            Valor Parcela
          </span>
          <div className="relative">
            <span className="absolute left-3 top-2.5 text-zinc-400 dark:text-zinc-500 font-semibold text-sm pointer-events-none">
              {currencySymbol}
            </span>
            <input
              type="number"
              step="0.01"
              className="w-full bg-white dark:bg-[#181b21] border border-zinc-300 dark:border-[#2f333e] rounded-xl pl-9 pr-3 py-2 text-sm font-semibold text-indigo-600 dark:text-indigo-400 outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 shadow-xs"
              value={editAmount}
              onChange={(e) => {
                const val = e.target.value;
                setEditAmount(val);
                const amt = parseFloat(val);
                const inst = parseInt(editTotalInst) || 1;
                if (!isNaN(amt)) {
                  setEditTotalAmount((amt * inst).toFixed(2));
                }
              }}
            />
          </div>
        </div>
        <div className="flex flex-col gap-1.5 w-full">
          <span className="font-semibold text-[10px] uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
            Valor Total
          </span>
          <div className="relative">
            <span className="absolute left-3 top-2.5 text-zinc-400 dark:text-zinc-500 font-semibold text-sm pointer-events-none">
              {currencySymbol}
            </span>
            <input
              type="number"
              step="0.01"
              className="w-full bg-white dark:bg-[#181b21] border border-zinc-300 dark:border-[#2f333e] rounded-xl pl-9 pr-3 py-2 text-sm font-semibold text-indigo-600 dark:text-indigo-400 outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 shadow-xs"
              value={editTotalAmount}
              onChange={(e) => {
                const val = e.target.value;
                setEditTotalAmount(val);
                const total = parseFloat(val);
                const inst = parseInt(editTotalInst) || 1;
                if (!isNaN(total)) {
                  setEditAmount((total / inst).toFixed(2));
                }
              }}
            />
          </div>
        </div>
        <div className="flex flex-col sm:flex-row gap-4 w-full sm:col-span-2 lg:col-span-3 xl:col-span-4 mt-2 justify-between items-center border-t border-zinc-200/50 dark:border-white/10 pt-4">
          <label className="flex w-full sm:w-auto items-center gap-3 cursor-pointer bg-white dark:bg-[#1c2028] border border-zinc-200 dark:border-[#2f333e] px-4 py-2.5 rounded-xl shadow-xs">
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
              className="w-4 h-4 text-purple-600 rounded border-zinc-300 focus:ring-purple-500"
            />
            <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
              Transformar em Fixo / Recorrente
            </span>
          </label>
          <div className="flex gap-2.5 w-full sm:w-auto justify-end">
            <button
              onClick={onCancel}
              className="flex-1 sm:flex-none flex justify-center items-center px-4 py-2 rounded-xl bg-white dark:bg-[#1c2028] border border-zinc-200 dark:border-[#2f333e] text-zinc-700 dark:text-zinc-300 font-bold text-xs cursor-pointer shadow-xs hover:bg-zinc-50 dark:hover:bg-[#262a35]"
              title="Cancelar"
            >
              <X className="w-4 h-4 mr-1.5" /> <span>Cancelar</span>
            </button>
            <button
              onClick={handleSave}
              className="flex-1 sm:flex-none flex justify-center items-center px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs shadow-md cursor-pointer"
              title="Salvar"
            >
              <Check className="w-4 h-4 mr-1.5" /> <span>Salvar Alterações</span>
            </button>
          </div>
        </div>
      </div>
    </td>
  );
}
