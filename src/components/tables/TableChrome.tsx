import { Check, Search, Receipt, RotateCcw, Plus, TrendingUp, Wallet } from 'lucide-react';
import { Transaction } from '../../types';
import { formatCurrency } from '../../lib/utils';
import { SortConfig } from '../../hooks/useTransactionTableState';
import { SortIcon } from './tableHelpers';

export function TablePrintHeader({ title }: { title: string }) {
  return (
    <div className="hidden print:flex flex-col items-center justify-center border-b-2 border-zinc-900 pb-4 mb-6">
      <h1 className="text-2xl font-bold uppercase tracking-widest text-zinc-900">{title}</h1>
      <p className="text-sm font-medium text-zinc-600 mt-1">
        Gerado em: {new Date().toLocaleDateString('pt-BR')} às{' '}
        {new Date().toLocaleTimeString('pt-BR')}
      </p>
    </div>
  );
}

export function ExpenseEmptyState({ onOpenNewExpense }: { onOpenNewExpense?: () => void }) {
  return (
    <div className="bg-(--surface-card) border border-dashed border-(--border-strong) rounded-2xl p-10 sm:p-12 text-center transition-colors flex flex-col items-center justify-center min-h-80 mt-4">
      <div className="w-14 h-14 bg-indigo-500/12 rounded-2xl flex items-center justify-center mb-5 border border-indigo-500/20">
        <Receipt className="w-7 h-7 text-indigo-600 dark:text-indigo-400 stroke-[1.8]" />
      </div>
      <h3 className="text-zinc-900 dark:text-zinc-100 text-xl font-bold tracking-tight mb-2">
        Nenhuma fatura cadastrada
      </h3>
      <p className="text-zinc-500 dark:text-zinc-400 text-xs sm:text-sm max-w-md mx-auto font-medium leading-relaxed mb-6">
        Cadastre suas contas fixas, parcelas ou despesas avulsas — ou importe um extrato CSV/OFX para começar.
      </p>
      {onOpenNewExpense && (
        <button
          type="button"
          onClick={onOpenNewExpense}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>Cadastrar primeira fatura</span>
        </button>
      )}
    </div>
  );
}

export function IncomeEmptyState({ onOpenNewIncome }: { onOpenNewIncome?: () => void }) {
  return (
    <div className="bg-(--surface-card) border border-dashed border-(--border-strong) rounded-2xl p-10 sm:p-12 text-center transition-colors flex flex-col items-center justify-center min-h-80 mt-4">
      <div className="w-14 h-14 bg-emerald-500/12 rounded-2xl flex items-center justify-center mb-5 border border-emerald-500/20">
        <TrendingUp className="w-7 h-7 text-emerald-600 dark:text-emerald-400 stroke-[1.8]" />
      </div>
      <h3 className="text-zinc-900 dark:text-zinc-100 text-xl font-bold tracking-tight mb-2">
        Nenhuma receita neste período
      </h3>
      <p className="text-zinc-500 dark:text-zinc-400 text-xs sm:text-sm max-w-md mx-auto font-medium leading-relaxed mb-6">
        Cadastre seus salários, rendimentos, freelas ou entradas recorrentes. Receitas agendadas só
        entram na soma quando vencerem na data definida.
      </p>
      {onOpenNewIncome && (
        <button
          type="button"
          onClick={onOpenNewIncome}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>Cadastrar primeira receita</span>
        </button>
      )}
    </div>
  );
}

export function ExpenseTableHead({
  allVisibleSelected,
  onSelectAll,
  sortConfig,
  onRequestSort,
}: {
  allVisibleSelected: boolean;
  onSelectAll: () => void;
  sortConfig: SortConfig | null;
  onRequestSort: (key: keyof Transaction) => void;
}) {
  return (
    <thead className="bg-(--surface-subtle)/90 border-b border-(--border-hairline) print:bg-transparent print:border-b-2 print:border-zinc-900 print:text-zinc-900 backdrop-blur-md sticky top-0 z-20">
      <tr>
        <th className="px-4 py-3 font-semibold text-[10.5px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400 select-none w-11 print:hidden text-center">
          <label className="relative inline-flex items-center cursor-pointer justify-center">
            <input
              type="checkbox"
              className="sr-only peer"
              checked={allVisibleSelected}
              onChange={onSelectAll}
              aria-label="Selecionar todas as faturas"
            />
            <div className="w-4 h-4 bg-(--surface-card) border border-(--border-strong) rounded-md peer-checked:bg-indigo-600 peer-checked:border-indigo-600 flex items-center justify-center transition-colors">
              {allVisibleSelected && <Check className="w-2.5 h-2.5 text-white stroke-3" />}
            </div>
          </label>
        </th>
        <th
          className="px-4 py-3 font-semibold text-[10.5px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400 cursor-pointer group hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors select-none"
          onClick={() => onRequestSort('date')}
        >
          <div className="flex items-center gap-1">
            Data <SortIcon columnKey="date" sortConfig={sortConfig} />
          </div>
        </th>
        <th
          className="px-4 py-3 font-semibold text-[10.5px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400 cursor-pointer group hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors select-none"
          onClick={() => onRequestSort('description')}
        >
          <div className="flex items-center gap-1">
            Descrição <SortIcon columnKey="description" sortConfig={sortConfig} />
          </div>
        </th>
        <th
          className="px-4 py-3 font-semibold text-[10.5px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400 cursor-pointer group hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors select-none"
          onClick={() => onRequestSort('category')}
        >
          <div className="flex items-center gap-1">
            Categoria <SortIcon columnKey="category" sortConfig={sortConfig} />
          </div>
        </th>
        <th
          className="px-4 py-3 font-semibold text-[10.5px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400 text-center cursor-pointer group hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors select-none"
          onClick={() => onRequestSort('currentInstallment')}
        >
          <div className="flex items-center justify-center gap-1">
            Parcela <SortIcon columnKey="currentInstallment" sortConfig={sortConfig} />
          </div>
        </th>
        <th
          className="px-4 py-3 font-semibold text-[10.5px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400 text-right cursor-pointer group hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors select-none"
          onClick={() => onRequestSort('amount')}
        >
          <div className="flex items-center justify-end gap-1">
            Valor Parcela <SortIcon columnKey="amount" sortConfig={sortConfig} />
          </div>
        </th>
        <th
          className="px-4 py-3 font-semibold text-[10.5px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400 text-right cursor-pointer group hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors select-none"
          onClick={() => onRequestSort('totalAmount')}
        >
          <div className="flex items-center justify-end gap-1">
            Valor Total <SortIcon columnKey="totalAmount" sortConfig={sortConfig} />
          </div>
        </th>
        <th
          className="px-4 py-3 font-semibold text-[10.5px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400 text-center select-none cursor-pointer group hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
          onClick={() => onRequestSort('isPaid')}
        >
          <div className="flex items-center justify-center gap-1">
            Status <SortIcon columnKey="isPaid" sortConfig={sortConfig} />
          </div>
        </th>
        <th className="px-4 py-3 font-semibold text-[10.5px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400 text-right select-none print:hidden">
          Ações
        </th>
      </tr>
    </thead>
  );
}

export function IncomeTableHead({
  allVisibleSelected,
  onSelectAll,
  sortConfig,
  onRequestSort,
}: {
  allVisibleSelected: boolean;
  onSelectAll: () => void;
  sortConfig: SortConfig | null;
  onRequestSort: (key: keyof Transaction) => void;
}) {
  return (
    <thead className="bg-(--surface-subtle)/90 border-b border-(--border-hairline) backdrop-blur-md sticky top-0 z-20">
      <tr>
        <th className="px-4 py-3 w-11 print:hidden text-center select-none">
          <label className="relative inline-flex items-center cursor-pointer justify-center">
            <input
              type="checkbox"
              className="sr-only peer"
              checked={allVisibleSelected}
              onChange={onSelectAll}
              aria-label="Selecionar todas as receitas"
            />
            <div className="w-4 h-4 bg-(--surface-card) border border-(--border-strong) rounded-md peer-checked:bg-emerald-600 peer-checked:border-emerald-600 flex items-center justify-center transition-colors">
              {allVisibleSelected && <Check className="w-2.5 h-2.5 text-white stroke-3" />}
            </div>
          </label>
        </th>
        <th
          className="px-4 py-3 font-semibold text-[10.5px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400 select-none cursor-pointer group hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
          onClick={() => onRequestSort('date')}
        >
          <div className="flex items-center gap-1">
            Data <SortIcon columnKey="date" sortConfig={sortConfig} accent="emerald" />
          </div>
        </th>
        <th
          className="px-4 py-3 font-semibold text-[10.5px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400 select-none cursor-pointer group hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
          onClick={() => onRequestSort('description')}
        >
          <div className="flex items-center gap-1">
            Descrição <SortIcon columnKey="description" sortConfig={sortConfig} accent="emerald" />
          </div>
        </th>
        <th
          className="px-4 py-3 font-semibold text-[10.5px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400 select-none cursor-pointer group hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
          onClick={() => onRequestSort('category')}
        >
          <div className="flex items-center gap-1">
            Categoria <SortIcon columnKey="category" sortConfig={sortConfig} accent="emerald" />
          </div>
        </th>
        <th className="px-4 py-3 font-semibold text-[10.5px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400 select-none">
          Conta / Destino
        </th>
        <th
          className="px-4 py-3 font-semibold text-[10.5px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400 text-right select-none cursor-pointer group hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
          onClick={() => onRequestSort('amount')}
        >
          <div className="flex items-center justify-end gap-1">
            Valor <SortIcon columnKey="amount" sortConfig={sortConfig} accent="emerald" />
          </div>
        </th>
        <th
          className="px-4 py-3 font-semibold text-[10.5px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400 text-center select-none cursor-pointer group hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
          onClick={() => onRequestSort('isPaid')}
        >
          <div className="flex items-center justify-center gap-1">
            Status <SortIcon columnKey="isPaid" sortConfig={sortConfig} accent="emerald" />
          </div>
        </th>
        <th className="px-4 py-3 font-semibold text-[10.5px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400 text-right print:hidden">
          Ações
        </th>
      </tr>
    </thead>
  );
}

export function ExpenseFilteredEmpty({
  mode,
  onClearAllFilters,
}: {
  mode: 'mobile' | 'desktop';
  onClearAllFilters: () => void;
}) {
  if (mode === 'mobile') {
    return (
      <div className="bg-(--surface-card) border border-(--border-hairline) rounded-2xl py-12 px-5 text-center">
        <div className="w-12 h-12 rounded-2xl bg-zinc-100 dark:bg-zinc-800/80 flex items-center justify-center text-zinc-400 dark:text-zinc-500 mx-auto mb-3 border border-zinc-200 dark:border-[#2f333e]">
          <Search className="w-5 h-5 stroke-2" />
        </div>
        <h4 className="text-sm font-semibold text-zinc-800 dark:text-zinc-200 mb-1">
          Nenhuma fatura encontrada
        </h4>
        <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-4 font-medium">
          Nenhum lançamento corresponde aos filtros ativos.
        </p>
        <button
          onClick={onClearAllFilters}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold shadow-xs cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Limpar Filtros
        </button>
      </div>
    );
  }

  return (
    <tr>
      <td colSpan={9} className="py-14 px-6 text-center">
        <div className="flex flex-col items-center justify-center max-w-sm mx-auto">
          <div className="w-14 h-14 rounded-2xl bg-zinc-100 dark:bg-zinc-800/80 flex items-center justify-center text-zinc-400 dark:text-zinc-500 mb-3 border border-zinc-200 dark:border-[#2f333e]">
            <Search className="w-6 h-6 stroke-2" />
          </div>
          <h4 className="text-sm font-semibold text-zinc-800 dark:text-zinc-200 mb-1">
            Nenhuma fatura encontrada
          </h4>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-4 font-medium leading-relaxed">
            Nenhum lançamento corresponde à busca ou filtros ativos.
          </p>
          <button
            onClick={onClearAllFilters}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold shadow-xs cursor-pointer transition-all"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Limpar Filtros e Busca
          </button>
        </div>
      </td>
    </tr>
  );
}

export function ExpenseMobileFooterCard({
  hasSelection,
  selectedCount,
  displayTotalInstallment,
  displayTotalFull,
}: {
  hasSelection: boolean;
  selectedCount: number;
  displayTotalInstallment: number;
  displayTotalFull: number;
}) {
  return (
    <div className="bg-(--surface-card) border border-(--border-hairline) rounded-2xl p-5 mt-2 flex flex-col gap-3 shadow-xs">
      <h4 className="font-semibold text-xs uppercase tracking-widest text-zinc-400 dark:text-zinc-400 mb-1">
        {hasSelection ? `${selectedCount} SELECIONADA(S)` : 'RESUMO DE FATURAS'}
      </h4>
      <div className="flex justify-between items-center">
        <span className="font-bold text-zinc-700 dark:text-zinc-300 text-sm">
          Total Faturas (Parcela):
        </span>
        <span className="font-bold text-indigo-600 dark:text-indigo-400 text-lg font-mono-numbers">
          {formatCurrency(displayTotalInstallment)}
        </span>
      </div>
      <div className="flex justify-between items-center">
        <span className="font-semibold text-zinc-500 dark:text-zinc-400 text-sm">
          Total Faturas (Integral):
        </span>
        <span className="font-semibold text-zinc-900 dark:text-zinc-200 font-mono-numbers">
          {formatCurrency(displayTotalFull)}
        </span>
      </div>
    </div>
  );
}

export function IncomeMobileFooterCard({
  hasSelection,
  selectedCount,
  displayDueTotal,
  displayUpcomingTotal,
}: {
  hasSelection: boolean;
  selectedCount: number;
  displayDueTotal: number;
  displayUpcomingTotal: number;
}) {
  return (
    <div className="bg-(--surface-card) border border-(--border-hairline) rounded-2xl p-5 mt-2 flex flex-col gap-3 shadow-xs">
      <h4 className="font-semibold text-xs uppercase tracking-widest text-zinc-400 dark:text-zinc-400 flex items-center gap-1.5">
        <Wallet className="w-3.5 h-3.5 text-emerald-500" />
        <span>{hasSelection ? `${selectedCount} SELECIONADA(S)` : 'RESUMO DE RECEITAS'}</span>
      </h4>
      <div className="flex justify-between items-center">
        <span className="font-bold text-emerald-700 dark:text-emerald-400 text-sm">
          Recebidas / Vencidas:
        </span>
        <span className="font-bold text-emerald-600 dark:text-emerald-400 text-lg font-mono-numbers">
          +{formatCurrency(displayDueTotal)}
        </span>
      </div>
      {displayUpcomingTotal > 0 && (
        <div className="flex justify-between items-center pt-2 border-t border-zinc-100 dark:border-white/5">
          <span className="font-semibold text-sky-600 dark:text-sky-400 text-sm">A Vencer:</span>
          <span className="font-semibold text-sky-600 dark:text-sky-400 font-mono-numbers">
            +{formatCurrency(displayUpcomingTotal)}
          </span>
        </div>
      )}
    </div>
  );
}
