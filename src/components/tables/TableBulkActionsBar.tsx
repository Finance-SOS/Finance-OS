import { Calendar, FolderPlus, CheckCircle2, Clock, Trash2, X } from 'lucide-react';
import { CustomSelect } from '../ui/CustomSelect';
import { DAY_OPTIONS } from './tableHelpers';

interface ExpenseBulkActionsBarProps {
  selectedCount: number;
  onBulkDueDayChange: (day: number) => void;
  onOpenFolderModal: () => void;
  onBulkMarkPaid: () => void;
  onBulkMarkPending: () => void;
  onBulkDelete: () => void;
  onClearSelection: () => void;
}

export function ExpenseBulkActionsBar({
  selectedCount,
  onBulkDueDayChange,
  onOpenFolderModal,
  onBulkMarkPaid,
  onBulkMarkPending,
  onBulkDelete,
  onClearSelection,
}: ExpenseBulkActionsBarProps) {
  if (selectedCount === 0) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/80 dark:border-indigo-800/40 rounded-xl animate-in fade-in duration-150">
      <div className="flex items-center gap-2">
        <span className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-xs font-bold font-mono-numbers shadow-xs">
          {selectedCount}
        </span>
        <span className="text-xs font-semibold text-indigo-950 dark:text-indigo-200">
          fatura(s) selecionada(s)
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {/* Ajustar Dia de Vencimento em Massa */}
        <CustomSelect
          value=""
          placeholder="Vencimento (Dia)..."
          icon={<Calendar className="w-3.5 h-3.5 text-indigo-500" />}
          variant="indigo"
          size="sm"
          className="shrink-0 w-44"
          menuMinWidth={160}
          title="Escolher um dia de vencimento para todas as faturas selecionadas"
          onChange={(val) => {
            const chosenDay = Number(val);
            if (!chosenDay) return;
            onBulkDueDayChange(chosenDay);
          }}
          options={DAY_OPTIONS}
        />

        {/* Agrupar em Pasta Button */}
        <button
          type="button"
          onClick={onOpenFolderModal}
          className="flex items-center gap-1.5 px-3 py-1.5 min-h-8.5 bg-violet-600 hover:bg-violet-500 text-white rounded-xl text-xs font-semibold shadow-xs transition-all cursor-pointer whitespace-nowrap"
          title="Agrupar faturas selecionadas em uma pasta ou grupo"
        >
          <FolderPlus className="w-3.5 h-3.5 shrink-0" /> Agrupar em Pasta
        </button>

        <button
          onClick={onBulkMarkPaid}
          className="flex items-center gap-1.5 px-3 py-1.5 min-h-8.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold shadow-xs transition-all cursor-pointer whitespace-nowrap"
          title="Marcar todas as faturas selecionadas como pagas"
        >
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> Pagar Selecionados
        </button>
        <button
          onClick={onBulkMarkPending}
          className="flex items-center gap-1.5 px-3 py-1.5 min-h-8.5 bg-amber-500 hover:bg-amber-400 text-white rounded-xl text-xs font-semibold shadow-xs transition-all cursor-pointer whitespace-nowrap"
          title="Desmarcar pagamento e tornar faturas pendentes"
        >
          <Clock className="w-3.5 h-3.5 shrink-0" /> Marcar como Pendente
        </button>
        <button
          onClick={onBulkDelete}
          className="flex items-center gap-1.5 px-3 py-1.5 min-h-8.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-semibold shadow-xs transition-all cursor-pointer whitespace-nowrap"
        >
          <Trash2 className="w-3.5 h-3.5 shrink-0" /> Excluir
        </button>
        <button
          onClick={onClearSelection}
          className="p-1.5 min-h-8.5 rounded-xl text-zinc-500 hover:text-zinc-800 dark:hover:text-white cursor-pointer"
          title="Cancelar seleção"
          aria-label="Cancelar seleção"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

interface IncomeBulkActionsBarProps {
  selectedCount: number;
  onBulkMarkReceived: () => void;
  onBulkMarkPending: () => void;
  onOpenFolderModal: () => void;
  onBulkDelete: () => void;
  onClearSelection: () => void;
}

export function IncomeBulkActionsBar({
  selectedCount,
  onBulkMarkReceived,
  onBulkMarkPending,
  onOpenFolderModal,
  onBulkDelete,
  onClearSelection,
}: IncomeBulkActionsBarProps) {
  if (selectedCount === 0) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-zinc-100 dark:border-[#242730]">
      <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
        <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30">
          {selectedCount} selecionada{selectedCount !== 1 ? 's' : ''}
        </span>
        <button
          type="button"
          onClick={onClearSelection}
          className="text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 underline text-[11px] font-bold cursor-pointer"
        >
          Desmarcar todas
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onBulkMarkReceived}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 text-xs font-bold transition-all cursor-pointer"
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>Marcar Recebido</span>
        </button>
        <button
          type="button"
          onClick={onBulkMarkPending}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-xs font-bold transition-all cursor-pointer"
        >
          <Clock className="w-3.5 h-3.5" />
          <span>Marcar A Receber</span>
        </button>
        <button
          type="button"
          onClick={onOpenFolderModal}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-500/15 hover:bg-violet-500/25 text-violet-700 dark:text-violet-300 border border-violet-500/30 text-xs font-bold transition-all cursor-pointer"
        >
          <FolderPlus className="w-3.5 h-3.5" />
          <span>Pasta</span>
        </button>
        <button
          type="button"
          onClick={onBulkDelete}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-700 dark:text-rose-300 border border-rose-500/30 text-xs font-bold transition-all cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Excluir</span>
        </button>
      </div>
    </div>
  );
}
