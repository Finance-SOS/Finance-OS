import React from 'react';
import {
  Search,
  X,
  SlidersHorizontal,
  Download,
  Filter,
  ArrowUpDown,
  Folder,
  Printer,
  RotateCcw,
  Plus,
  Upload,
  Wallet,
  Layers,
  Tag,
} from 'lucide-react';
import { Transaction } from '../../types';
import {
  CustomCategory,
  CustomAccount,
  getCategoryLabel,
  getAccountLabel,
} from '../../lib/settings';
import {
  SortConfig,
  TransactionKindFilter,
  TableGroupBy,
} from '../../hooks/useTransactionTableState';
import { CustomSelect } from '../ui/CustomSelect';

interface TableFilterBarProps {
  variant: 'expense' | 'income';
  searchTerm: string;
  onSearchTermChange: (val: string) => void;
  categoryFilter: string;
  onCategoryFilterChange: (val: string) => void;
  statusFilter: string;
  onStatusFilterChange: (val: string) => void;
  folderFilter: string;
  onFolderFilterChange: (val: string) => void;
  accountFilter?: string;
  onAccountFilterChange?: (val: string) => void;
  kindFilter?: TransactionKindFilter;
  onKindFilterChange?: (val: TransactionKindFilter) => void;
  groupBy?: TableGroupBy;
  onGroupByChange?: (val: TableGroupBy) => void;
  sortConfig: SortConfig | null;
  onSortConfigChange: (config: SortConfig) => void;
  showMobileFilters: boolean;
  onToggleMobileFilters: () => void;
  customCats: CustomCategory[];
  customAccs?: CustomAccount[];
  existingGroups: string[];
  hasActiveFilters: boolean;
  onClearAllFilters: () => void;
  onExportCsv: () => void;
  onPrint: () => void;
  onImportStatement?: () => void;
  onOpenNewIncome?: () => void;
  bulkActions?: React.ReactNode;
}

const KIND_LABELS: Record<TransactionKindFilter, string> = {
  all: 'Todos',
  fixed: 'Fixas',
  installment: 'Parceladas',
  single: 'À vista',
};

export function TableFilterBar({
  variant,
  searchTerm,
  onSearchTermChange,
  categoryFilter,
  onCategoryFilterChange,
  statusFilter,
  onStatusFilterChange,
  folderFilter,
  onFolderFilterChange,
  accountFilter = '',
  onAccountFilterChange,
  kindFilter = 'all',
  onKindFilterChange,
  groupBy = 'none',
  onGroupByChange,
  sortConfig,
  onSortConfigChange,
  showMobileFilters,
  onToggleMobileFilters,
  customCats,
  customAccs = [],
  existingGroups,
  hasActiveFilters,
  onClearAllFilters,
  onExportCsv,
  onPrint,
  onImportStatement,
  onOpenNewIncome,
  bulkActions,
}: TableFilterBarProps) {
  const isIncome = variant === 'income';
  const hasFilterBadges = Boolean(
    categoryFilter ||
      statusFilter !== 'all' ||
      folderFilter ||
      accountFilter ||
      kindFilter !== 'all'
  );

  const statusChipLabel = isIncome
    ? statusFilter === 'due'
      ? 'Recebidas'
      : 'A Vencer'
    : statusFilter === 'paid'
      ? 'Pagas'
      : statusFilter === 'overdue'
        ? 'Atrasadas'
        : 'Pendentes';

  return (
    <div className="bg-(--surface-card) border border-(--border-hairline) rounded-2xl p-3 sm:p-4 flex flex-col gap-2.5 sm:gap-3 print:hidden shadow-xs">
      <div className="flex flex-col lg:flex-row gap-2.5 sm:gap-3 justify-between items-stretch lg:items-center">
        {/* Top Search Row on Mobile + Inline Filters on Desktop */}
        <div className="flex flex-col sm:flex-row flex-wrap gap-2 flex-1">
          <div className="flex items-center gap-2 flex-1 sm:max-w-72">
            <div className="relative flex-1 min-w-0">
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-zinc-400 dark:text-zinc-500 pointer-events-none" />
              <input
                type="text"
                placeholder={
                  isIncome
                    ? 'Buscar receita, conta, valor...'
                    : 'Buscar fatura, conta, valor...'
                }
                className={`w-full bg-(--surface-subtle) border border-(--border-hairline) rounded-xl pl-9 pr-8 py-2 text-xs font-bold text-zinc-800 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 outline-none transition-all shadow-xs ${
                  isIncome
                    ? 'focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 dark:focus:border-emerald-500'
                    : 'focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 dark:focus:border-indigo-500'
                }`}
                value={searchTerm}
                onChange={(e) => onSearchTermChange(e.target.value)}
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => onSearchTermChange('')}
                  className="absolute right-2.5 top-2.5 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 p-0.5 cursor-pointer"
                  title="Limpar busca"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Mobile Filter Toggle Button */}
            <button
              type="button"
              onClick={onToggleMobileFilters}
              className={`sm:hidden flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer shrink-0 ${
                showMobileFilters || hasFilterBadges
                  ? isIncome
                    ? 'bg-emerald-600 text-white border-emerald-500 shadow-xs'
                    : 'bg-indigo-600 text-white border-indigo-500 shadow-xs'
                  : 'bg-(--surface-subtle) border-(--border-hairline) text-zinc-700 dark:text-zinc-200'
              }`}
              aria-label="Filtros e ordenação"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Filtros</span>
            </button>

            {/* Compact Mobile Import Statement */}
            {onImportStatement && (
              <button
                type="button"
                onClick={onImportStatement}
                className="sm:hidden p-2 rounded-xl bg-indigo-600/10 dark:bg-indigo-500/15 border border-indigo-600/25 dark:border-indigo-400/25 text-indigo-700 dark:text-indigo-300 cursor-pointer shrink-0"
                title="Importar extrato CSV ou OFX"
              >
                <Upload className="w-4 h-4" />
              </button>
            )}

            {/* Compact Mobile CSV Export */}
            <button
              type="button"
              onClick={onExportCsv}
              className="sm:hidden p-2 rounded-xl bg-(--surface-subtle) border border-(--border-hairline) text-zinc-700 dark:text-zinc-200 cursor-pointer shrink-0"
              title="Exportar CSV"
            >
              <Download className="w-4 h-4" />
            </button>
          </div>

          {/* Filter Selects: Collapsible on Mobile, Always Visible on sm+ */}
          <div
            className={`${
              showMobileFilters ? 'grid grid-cols-2 gap-2' : 'hidden'
            } sm:flex sm:flex-wrap sm:items-center sm:gap-2`}
          >
            <div className="col-span-2 sm:col-span-1 sm:w-46">
              <CustomSelect
                value={categoryFilter}
                onChange={(val) => onCategoryFilterChange(val)}
                icon={
                  <Filter
                    className={`w-3.5 h-3.5 ${isIncome ? 'text-emerald-500' : 'text-indigo-500'}`}
                  />
                }
                size="sm"
                className="w-full"
                menuMinWidth={205}
                options={[
                  { value: '', label: 'Todas as categorias', dotColor: '#94a3b8' },
                  ...customCats.map((cat) => ({
                    value: cat.id,
                    label: cat.label,
                    dotColor: cat.color,
                  })),
                ]}
              />
            </div>

            <div className="sm:w-40">
              <CustomSelect
                value={statusFilter}
                onChange={(val) => onStatusFilterChange(val)}
                size="sm"
                className="w-full"
                menuMinWidth={185}
                options={
                  isIncome
                    ? [
                        { value: 'all', label: 'Status: Todos', dotColor: '#94a3b8' },
                        { value: 'due', label: 'Status: Recebidas', dotColor: '#10b981' },
                        { value: 'upcoming', label: 'Status: A Vencer', dotColor: '#0ea5e9' },
                      ]
                    : [
                        { value: 'all', label: 'Status: Todos', dotColor: '#94a3b8' },
                        { value: 'paid', label: 'Status: Pagas', dotColor: '#10b981' },
                        { value: 'pending', label: 'Status: Pendentes', dotColor: '#f59e0b' },
                        { value: 'overdue', label: 'Status: Atrasadas', dotColor: '#f43f5e' },
                      ]
                }
              />
            </div>

            {/* Account Filter */}
            {onAccountFilterChange && customAccs.length > 0 && (
              <div className="sm:w-42">
                <CustomSelect
                  value={accountFilter}
                  onChange={(val) => onAccountFilterChange(val)}
                  icon={<Wallet className="w-3.5 h-3.5 text-indigo-500" />}
                  size="sm"
                  className="w-full"
                  menuMinWidth={195}
                  options={[
                    { value: '', label: 'Todas as contas', dotColor: '#94a3b8' },
                    { value: '__none__', label: 'Sem conta', dotColor: '#64748b' },
                    ...customAccs.map((acc) => ({
                      value: acc.id,
                      label: acc.label,
                      dotColor: acc.color,
                    })),
                  ]}
                />
              </div>
            )}

            {/* Kind Filter (Expenses: Fixa / Parcelada / À vista) */}
            {!isIncome && onKindFilterChange && (
              <div className="sm:w-36">
                <CustomSelect
                  value={kindFilter}
                  onChange={(val) => onKindFilterChange(val as TransactionKindFilter)}
                  icon={<Tag className="w-3.5 h-3.5 text-indigo-500" />}
                  size="sm"
                  className="w-full"
                  menuMinWidth={165}
                  options={[
                    { value: 'all', label: 'Tipo: Todos', dotColor: '#94a3b8' },
                    { value: 'fixed', label: 'Fixas', dotColor: '#a855f7' },
                    { value: 'installment', label: 'Parceladas', dotColor: '#3b82f6' },
                    { value: 'single', label: 'À vista', dotColor: '#10b981' },
                  ]}
                />
              </div>
            )}

            {/* Mobile Sort Control (since table headers are hidden on mobile) */}
            <div className="md:hidden sm:w-44">
              <CustomSelect
                value={sortConfig ? `${sortConfig.key}:${sortConfig.direction}` : 'date:desc'}
                onChange={(val) => {
                  const [key, direction] = val.split(':') as [keyof Transaction, 'asc' | 'desc'];
                  onSortConfigChange({ key, direction });
                }}
                icon={<ArrowUpDown className="w-3.5 h-3.5 text-zinc-400" />}
                size="sm"
                className="w-full"
                menuMinWidth={185}
                options={[
                  { value: 'date:desc', label: 'Data (recentes)' },
                  { value: 'date:asc', label: 'Data (antigas)' },
                  { value: 'amount:desc', label: 'Maior valor' },
                  { value: 'amount:asc', label: 'Menor valor' },
                  { value: 'description:asc', label: 'Nome (A-Z)' },
                ]}
              />
            </div>

            {existingGroups.length > 0 && (
              <div className="col-span-2 sm:col-span-1 sm:w-42">
                <CustomSelect
                  value={folderFilter}
                  onChange={(val) => onFolderFilterChange(val)}
                  icon={<Folder className="w-3.5 h-3.5 text-violet-500" />}
                  size="sm"
                  className="w-full"
                  menuMinWidth={195}
                  options={[
                    { value: '', label: 'Todas as pastas', dotColor: '#94a3b8' },
                    { value: '__none__', label: 'Sem pasta', dotColor: '#64748b' },
                    ...existingGroups.map((grp) => ({
                      value: grp,
                      label: grp,
                      dotColor: '#8b5cf6',
                    })),
                  ]}
                />
              </div>
            )}

            {/* Group By Selector */}
            {onGroupByChange && (
              <div className="col-span-2 sm:col-span-1 sm:w-38">
                <CustomSelect
                  value={groupBy}
                  onChange={(val) => onGroupByChange(val as TableGroupBy)}
                  icon={<Layers className="w-3.5 h-3.5 text-indigo-500" />}
                  size="sm"
                  className="w-full"
                  menuMinWidth={170}
                  title="Alternar entre lista normal e visualização agrupada"
                  options={[
                    { value: 'none', label: 'Visão: Lista' },
                    { value: 'account', label: 'Agrupar: Conta' },
                    { value: 'folder', label: 'Agrupar: Pasta' },
                  ]}
                />
              </div>
            )}
          </div>
        </div>

        {/* Action Tools & Export (Tablet/Desktop) */}
        {isIncome ? (
          <div className="hidden sm:flex items-center gap-2 justify-end shrink-0">
            {onOpenNewIncome && (
              <button
                type="button"
                onClick={onOpenNewIncome}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-all cursor-pointer shadow-xs whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>Nova receita</span>
              </button>
            )}
            {onImportStatement && (
              <button
                type="button"
                onClick={onImportStatement}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600/10 dark:bg-indigo-500/15 border border-indigo-600/25 dark:border-indigo-400/25 hover:bg-indigo-600/20 dark:hover:bg-indigo-500/25 text-indigo-700 dark:text-indigo-300 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap"
                title="Importar extrato bancário ou fatura (CSV / OFX)"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Importar</span>
              </button>
            )}
            <button
              type="button"
              onClick={onExportCsv}
              className="p-2 rounded-xl bg-(--surface-subtle) border border-(--border-hairline) text-zinc-600 dark:text-zinc-300 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer"
              title="Exportar CSV"
            >
              <Download className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onPrint}
              className="p-2 rounded-xl bg-(--surface-subtle) border border-(--border-hairline) text-zinc-600 dark:text-zinc-300 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer"
              title="Imprimir"
            >
              <Printer className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="hidden sm:flex items-center gap-2 flex-wrap justify-end shrink-0">
            {onImportStatement && (
              <button
                type="button"
                onClick={onImportStatement}
                className="flex items-center justify-center gap-1.5 px-3.5 py-2 bg-indigo-600/10 dark:bg-indigo-500/15 border border-indigo-600/25 dark:border-indigo-400/25 hover:bg-indigo-600/20 dark:hover:bg-indigo-500/25 text-indigo-700 dark:text-indigo-300 rounded-xl text-xs font-semibold cursor-pointer shadow-xs transition-all"
                title="Importar extrato bancário ou fatura (CSV / OFX)"
              >
                <Upload className="w-3.5 h-3.5" /> Importar
              </button>
            )}
            <button
              type="button"
              onClick={onExportCsv}
              className="flex items-center justify-center gap-1.5 px-3.5 py-2 bg-(--surface-subtle) border border-(--border-hairline) hover:bg-(--surface-elevated) text-zinc-700 dark:text-zinc-200 rounded-xl text-xs font-semibold cursor-pointer shadow-xs transition-all"
              title="Exportar dados filtrados para arquivo CSV"
            >
              <Download className="w-3.5 h-3.5" /> CSV
            </button>
            <button
              type="button"
              onClick={onPrint}
              className="flex items-center justify-center gap-1.5 px-3.5 py-2 bg-(--surface-subtle) border border-(--border-hairline) hover:bg-(--surface-elevated) text-zinc-700 dark:text-zinc-200 rounded-xl text-xs font-semibold cursor-pointer shadow-xs transition-all"
              title="Imprimir ou salvar como PDF"
            >
              <Printer className="w-3.5 h-3.5" /> PDF
            </button>
          </div>
        )}
      </div>

      {/* Active Filters Bar (Both Expenses & Incomes) */}
      {hasActiveFilters && (
        <div className="flex items-center flex-wrap gap-2 pt-2.5 border-t border-(--border-hairline) text-xs">
          <span className="text-zinc-400 dark:text-zinc-500 font-bold text-[11px] uppercase tracking-wider">
            Filtros:
          </span>
          {searchTerm.trim() && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 font-bold border border-indigo-500/20 text-xs">
              Busca: "{searchTerm}"
              <button
                type="button"
                onClick={() => onSearchTermChange('')}
                className="hover:text-rose-500 cursor-pointer p-0.5"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}
          {categoryFilter && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 font-bold border border-indigo-500/20 text-xs">
              Categoria: {getCategoryLabel(categoryFilter)}
              <button
                type="button"
                onClick={() => onCategoryFilterChange('')}
                className="hover:text-rose-500 cursor-pointer p-0.5"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}
          {statusFilter !== 'all' && (
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-bold border text-xs ${
                statusFilter === 'overdue'
                  ? 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25'
                  : 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/20'
              }`}
            >
              Status: {statusChipLabel}
              <button
                type="button"
                onClick={() => onStatusFilterChange('all')}
                className="hover:text-rose-500 cursor-pointer p-0.5"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}
          {accountFilter && onAccountFilterChange && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-sky-500/10 text-sky-700 dark:text-sky-300 font-bold border border-sky-500/20 text-xs">
              Conta: {accountFilter === '__none__' ? 'Sem conta' : getAccountLabel(accountFilter)}
              <button
                type="button"
                onClick={() => onAccountFilterChange('')}
                className="hover:text-rose-500 cursor-pointer p-0.5"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}
          {kindFilter !== 'all' && onKindFilterChange && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-purple-500/10 text-purple-700 dark:text-purple-300 font-bold border border-purple-500/20 text-xs">
              Tipo: {KIND_LABELS[kindFilter]}
              <button
                type="button"
                onClick={() => onKindFilterChange('all')}
                className="hover:text-rose-500 cursor-pointer p-0.5"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}
          {folderFilter && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-violet-500/10 text-violet-700 dark:text-violet-300 font-bold border border-violet-500/20 text-xs">
              Pasta: {folderFilter === '__none__' ? 'Sem pasta' : folderFilter}
              <button
                type="button"
                onClick={() => onFolderFilterChange('')}
                className="hover:text-rose-500 cursor-pointer p-0.5"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}
          <button
            type="button"
            onClick={onClearAllFilters}
            className="inline-flex items-center gap-1 text-[11px] text-zinc-500 dark:text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 font-bold cursor-pointer ml-auto transition-colors"
          >
            <RotateCcw className="w-3 h-3" /> Limpar filtros
          </button>
        </div>
      )}

      {bulkActions}
    </div>
  );
}
