import { Calendar, CalendarClock, FolderPlus, CheckCircle2, Clock, Trash2, X, Tag, Wallet } from 'lucide-react';
import { CustomCategory, CustomAccount } from '../../lib/settings';
import { CustomSelect } from '../ui/CustomSelect';
import { DAY_OPTIONS } from './tableHelpers';

interface ExpenseBulkActionsBarProps {
  selectedCount: number;
  customCats?: CustomCategory[];
  customAccs?: CustomAccount[];
  onBulkDueDayChange: (day: number) => void;
  onBulkPostpone?: () => void;
  onBulkCategoryChange?: (category: string) => void;
  onBulkAccountChange?: (account: string) => void;
  onOpenFolderModal: () => void;
  onBulkMarkPaid: () => void;
  onBulkMarkPending: () => void;
  onBulkDelete: () => void;
  onClearSelection: () => void;
}

export function ExpenseBulkActionsBar({
  selectedCount,
  customCats = [],
  customAccs = [],
  onBulkDueDayChange,
  onBulkPostpone,
  onBulkCategoryChange,
  onBulkAccountChange,
  onOpenFolderModal,
  onBulkMarkPaid,
  onBulkMarkPending,
  onBulkDelete,
  onClearSelection,
}: ExpenseBulkActionsBarProps) {
  if (selectedCount === 0) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5 p-3 bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/80 dark:border-indigo-800/40 rounded-xl animate-in fade-in duration-150">
      <div className="flex items-center gap-2">
        <span className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-xs font-bold font-mono-numbers shadow-xs">
          {selectedCount}
        </span>
        <span className="text-xs font-semibold text-indigo-950 dark:text-indigo-200">
          fatura(s) selecionada(s)
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
        {/* Ajustar Dia de Vencimento em Massa */}
        <CustomSelect
          value=""
          placeholder="Dia..."
          icon={<Calendar className="w-3.5 h-3.5 text-indigo-500" />}
          variant="indigo"
          size="sm"
          className="shrink-0 w-32"
          menuMinWidth={145}
          title="Escolher um dia de vencimento para todas as faturas selecionadas"
          onChange={(val) => {
            const chosenDay = Number(val);
            if (!chosenDay) return;
            onBulkDueDayChange(chosenDay);
          }}
          options={DAY_OPTIONS}
        />

        {/* Alterar Categoria em Massa */}
        {onBulkCategoryChange && customCats.length > 0 && (
          <CustomSelect
            value=""
            placeholder="Categoria..."
            icon={<Tag className="w-3.5 h-3.5 text-indigo-500" />}
            variant="indigo"
            size="sm"
            className="shrink-0 w-38"
            menuMinWidth={185}
            title="Alterar a categoria de todas as faturas selecionadas"
            onChange={(val) => {
              if (!val) return;
              onBulkCategoryChange(val);
            }}
            options={customCats.map((cat) => ({
              value: cat.id,
              label: cat.label,
              dotColor: cat.color,
            }))}
          />
        )}

        {/* Alterar Conta em Massa */}
        {onBulkAccountChange && customAccs.length > 0 && (
          <CustomSelect
            value=""
            placeholder="Conta..."
            icon={<Wallet className="w-3.5 h-3.5 text-indigo-500" />}
            variant="indigo"
            size="sm"
            className="shrink-0 w-36"
            menuMinWidth={185}
            title="Alterar a conta ou cartão de todas as faturas selecionadas"
            onChange={(val) => {
              if (!val) return;
              onBulkAccountChange(val === '__clear__' ? '' : val);
            }}
            options={[
              { value: '__clear__', label: 'Sem conta', dotColor: '#94a3b8' },
              ...customAccs.map((acc) => ({
                value: acc.id,
                label: acc.label,
                dotColor: acc.color,
              })),
            ]}
          />
        )}

        {onBulkPostpone && (
          <button
            type="button"
            onClick={onBulkPostpone}
            className="flex items-center gap-1.5 px-3 py-1.5 min-h-8.5 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs font-semibold shadow-xs transition-all cursor-pointer whitespace-nowrap"
            title="Adiar faturas pendentes selecionadas para o próximo mês"
          >
            <CalendarClock className="w-3.5 h-3.5 shrink-0" /> Adiar (+1 mês)
          </button>
        )}

        {/* Agrupar em Pasta Button */}
        <button
          type="button"
          onClick={onOpenFolderModal}
          className="flex items-center gap-1.5 px-3 py-1.5 min-h-8.5 bg-violet-600 hover:bg-violet-500 text-white rounded-xl text-xs font-semibold shadow-xs transition-all cursor-pointer whitespace-nowrap"
          title="Agrupar faturas selecionadas em uma pasta ou grupo"
        >
          <FolderPlus className="w-3.5 h-3.5 shrink-0" /> Pasta
        </button>

        <button
          type="button"
          onClick={onBulkMarkPaid}
          className="flex items-center gap-1.5 px-3 py-1.5 min-h-8.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold shadow-xs transition-all cursor-pointer whitespace-nowrap"
          title="Marcar todas as faturas selecionadas como pagas"
        >
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> Pagar
        </button>
        <button
          type="button"
          onClick={onBulkMarkPending}
          className="flex items-center gap-1.5 px-3 py-1.5 min-h-8.5 bg-amber-500 hover:bg-amber-400 text-white rounded-xl text-xs font-semibold shadow-xs transition-all cursor-pointer whitespace-nowrap"
          title="Desmarcar pagamento e tornar faturas pendentes"
        >
          <Clock className="w-3.5 h-3.5 shrink-0" /> Pendente
        </button>
        <button
          type="button"
          onClick={onBulkDelete}
          className="flex items-center gap-1.5 px-3 py-1.5 min-h-8.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-semibold shadow-xs transition-all cursor-pointer whitespace-nowrap"
        >
          <Trash2 className="w-3.5 h-3.5 shrink-0" /> Excluir
        </button>
        <button
          type="button"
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
  customCats?: CustomCategory[];
  customAccs?: CustomAccount[];
  onBulkDueDayChange?: (day: number) => void;
  onBulkCategoryChange?: (category: string) => void;
  onBulkAccountChange?: (account: string) => void;
  onBulkMarkReceived: () => void;
  onBulkMarkPending: () => void;
  onOpenFolderModal: () => void;
  onBulkDelete: () => void;
  onClearSelection: () => void;
}

export function IncomeBulkActionsBar({
  selectedCount,
  customCats = [],
  customAccs = [],
  onBulkDueDayChange,
  onBulkCategoryChange,
  onBulkAccountChange,
  onBulkMarkReceived,
  onBulkMarkPending,
  onOpenFolderModal,
  onBulkDelete,
  onClearSelection,
}: IncomeBulkActionsBarProps) {
  if (selectedCount === 0) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5 p-3 bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/40 rounded-xl animate-in fade-in duration-150">
      <div className="flex items-center gap-2">
        <span className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold font-mono-numbers shadow-xs">
          {selectedCount}
        </span>
        <span className="text-xs font-semibold text-emerald-950 dark:text-emerald-200">
          receita(s) selecionada(s)
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
        {onBulkDueDayChange && (
          <CustomSelect
            value=""
            placeholder="Dia..."
            icon={<Calendar className="w-3.5 h-3.5 text-emerald-500" />}
            size="sm"
            className="shrink-0 w-32"
            menuMinWidth={145}
            title="Alterar dia de recebimento das receitas selecionadas"
            onChange={(val) => {
              const chosenDay = Number(val);
              if (!chosenDay) return;
              onBulkDueDayChange(chosenDay);
            }}
            options={DAY_OPTIONS}
          />
        )}

        {onBulkCategoryChange && customCats.length > 0 && (
          <CustomSelect
            value=""
            placeholder="Categoria..."
            icon={<Tag className="w-3.5 h-3.5 text-emerald-500" />}
            size="sm"
            className="shrink-0 w-38"
            menuMinWidth={185}
            title="Alterar a categoria das receitas selecionadas"
            onChange={(val) => {
              if (!val) return;
              onBulkCategoryChange(val);
            }}
            options={customCats.map((cat) => ({
              value: cat.id,
              label: cat.label,
              dotColor: cat.color,
            }))}
          />
        )}

        {onBulkAccountChange && customAccs.length > 0 && (
          <CustomSelect
            value=""
            placeholder="Conta..."
            icon={<Wallet className="w-3.5 h-3.5 text-emerald-500" />}
            size="sm"
            className="shrink-0 w-36"
            menuMinWidth={185}
            title="Alterar a conta de destino das receitas selecionadas"
            onChange={(val) => {
              if (!val) return;
              onBulkAccountChange(val === '__clear__' ? '' : val);
            }}
            options={[
              { value: '__clear__', label: 'Sem conta', dotColor: '#94a3b8' },
              ...customAccs.map((acc) => ({
                value: acc.id,
                label: acc.label,
                dotColor: acc.color,
              })),
            ]}
          />
        )}

        <button
          type="button"
          onClick={onBulkMarkReceived}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-8.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-xs transition-all cursor-pointer whitespace-nowrap"
        >
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>Recebido</span>
        </button>
        <button
          type="button"
          onClick={onBulkMarkPending}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-8.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-white text-xs font-semibold shadow-xs transition-all cursor-pointer whitespace-nowrap"
        >
          <Clock className="w-3.5 h-3.5 shrink-0" />
          <span>A Receber</span>
        </button>
        <button
          type="button"
          onClick={onOpenFolderModal}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-8.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold shadow-xs transition-all cursor-pointer whitespace-nowrap"
        >
          <FolderPlus className="w-3.5 h-3.5 shrink-0" />
          <span>Pasta</span>
        </button>
        <button
          type="button"
          onClick={onBulkDelete}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-8.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold shadow-xs transition-all cursor-pointer whitespace-nowrap"
        >
          <Trash2 className="w-3.5 h-3.5 shrink-0" />
          <span>Excluir</span>
        </button>
        <button
          type="button"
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
