import React, { useEffect, useRef } from 'react';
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
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Atalho "/" foca a busca da tabela ativa; "Esc" limpa busca quando focado
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
      const input = searchInputRef.current;
      // Só captura se esta barra estiver visível no DOM (abas keep-alive ocultas têm offsetParent === null)
      if (!input || input.offsetParent === null) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      e.preventDefault();
      input.focus();
      input.select();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const advancedFilterCount =
    (categoryFilter ? 1 : 0) +
    (accountFilter ? 1 : 0) +
    (!isIncome && kindFilter !== 'all' ? 1 : 0) +
    (folderFilter ? 1 : 0) +
    (groupBy !== 'none' ? 1 : 0);

  const statusPills = isIncome
    ? [
        { id: 'all', label: 'Todas', dot: null },
        { id: 'due', label: 'Recebidas', dot: 'bg-emerald-500' },
        { id: 'upcoming', label: 'A Vencer', dot: 'bg-sky-500' },
      ]
    : [
        { id: 'all', label: 'Todas', dot: null },
        { id: 'pending', label: 'Pendentes', dot: 'bg-amber-500' },
        { id: 'overdue', label: 'Atrasadas', dot: 'bg-rose-500' },
        { id: 'paid', label: 'Pagas', dot: 'bg-emerald-500' },
      ];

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
    <div className="bg-(--surface-card) border border-(--border-hairline) rounded-2xl p-3 sm:p-3.5 flex flex-col gap-2.5 print:hidden shadow-2xs">
      {/* Linha Principal: Busca + Pills de Status + Botão Filtros Avançados + Ações */}
      <div className="flex flex-col lg:flex-row gap-2.5 justify-between items-stretch lg:items-center">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
          {/* Busca com atalho "/" */}
          <div className="flex items-center gap-2 flex-1 sm:flex-initial sm:w-64 min-w-44">
            <div className="relative flex-1 min-w-0">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-400 dark:text-zinc-500 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                placeholder={
                  isIncome
                    ? 'Buscar receita, conta, valor...'
                    : 'Buscar fatura, conta, valor...'
                }
                onKeyDown={(e) => {
                  if (e.key === 'Escape' && searchTerm) {
                    e.stopPropagation();
                    onSearchTermChange('');
                  }
                }}
                className={`w-full bg-(--surface-subtle) border border-(--border-hairline) rounded-xl pl-8.5 pr-8 py-2 text-xs font-medium text-zinc-800 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 outline-none transition-colors ${
                  isIncome
                    ? 'focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500'
                    : 'focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500'
                }`}
                value={searchTerm}
                onChange={(e) => onSearchTermChange(e.target.value)}
              />
              {searchTerm ? (
                <button
                  type="button"
                  onClick={() => onSearchTermChange('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 p-0.5 cursor-pointer"
                  title="Limpar busca (Esc)"
                  aria-label="Limpar busca"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              ) : (
                <kbd className="hidden sm:inline-flex items-center justify-center absolute right-2 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded-md bg-(--surface-card) border border-(--border-hairline) text-[10px] font-mono text-zinc-400 pointer-events-none">
                  /
                </kbd>
              )}
            </div>

            {/* Ações compactas mobile */}
            {onImportStatement && (
              <button
                type="button"
                onClick={onImportStatement}
                className="sm:hidden p-2 rounded-xl bg-(--surface-subtle) border border-(--border-hairline) text-indigo-600 dark:text-indigo-300 cursor-pointer shrink-0"
                title="Importar extrato CSV ou OFX"
              >
                <Upload className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onExportCsv}
              className="sm:hidden p-2 rounded-xl bg-(--surface-subtle) border border-(--border-hairline) text-zinc-700 dark:text-zinc-200 cursor-pointer shrink-0"
              title="Exportar CSV"
            >
              <Download className="w-4 h-4" />
            </button>
          </div>

          {/* 1-Click Status Pills */}
          <div
            role="group"
            aria-label="Filtrar por status"
            className="inline-flex items-center gap-1 p-1 rounded-xl bg-(--surface-subtle) border border-(--border-hairline) overflow-x-auto no-scrollbar max-w-full"
          >
            {statusPills.map((pill) => {
              const isActive = statusFilter === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => onStatusFilterChange(pill.id)}
                  aria-pressed={isActive}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11.5px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    isActive
                      ? isIncome
                        ? 'bg-emerald-600 text-white shadow-2xs'
                        : 'bg-indigo-600 text-white shadow-2xs'
                      : 'text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white'
                  }`}
                >
                  {pill.dot && (
                    <span
                      className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                        isActive ? 'bg-white' : pill.dot
                      }`}
                    />
                  )}
                  <span>{pill.label}</span>
                </button>
              );
            })}
          </div>

          {/* Botão Filtros Avançados (Desktop & Mobile) */}
          <button
            type="button"
            onClick={onToggleMobileFilters}
            aria-expanded={showMobileFilters}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-medium transition-colors cursor-pointer shrink-0 ${
              showMobileFilters || advancedFilterCount > 0
                ? isIncome
                  ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/35'
                  : 'bg-indigo-500/12 text-indigo-700 dark:text-indigo-300 border-indigo-500/35'
                : 'bg-(--surface-subtle) border-(--border-hairline) text-zinc-700 dark:text-zinc-200 hover:border-(--border-strong)'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filtros</span>
            {advancedFilterCount > 0 && (
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono-numbers font-semibold ${
                  isIncome
                    ? 'bg-emerald-600 text-white'
                    : 'bg-indigo-600 text-white'
                }`}
              >
                {advancedFilterCount}
              </span>
            )}
          </button>
        </div>

        {/* Action Tools & Export (Tablet/Desktop) */}
        {isIncome ? (
          <div className="hidden sm:flex items-center gap-1.5 justify-end shrink-0">
            {onOpenNewIncome && (
              <button
                type="button"
                onClick={onOpenNewIncome}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors cursor-pointer shadow-xs whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>Nova receita</span>
              </button>
            )}
            {onImportStatement && (
              <button
                type="button"
                onClick={onImportStatement}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-(--surface-subtle) border border-(--border-hairline) hover:border-indigo-500/40 text-zinc-700 dark:text-zinc-200 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                title="Importar extrato bancário ou fatura (CSV / OFX)"
              >
                <Upload className="w-3.5 h-3.5 text-indigo-500" />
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
          <div className="hidden sm:flex items-center gap-1.5 justify-end shrink-0">
            {onImportStatement && (
              <button
                type="button"
                onClick={onImportStatement}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-(--surface-subtle) border border-(--border-hairline) hover:border-indigo-500/40 text-zinc-700 dark:text-zinc-200 rounded-xl text-xs font-medium cursor-pointer transition-colors"
                title="Importar extrato bancário ou fatura (CSV / OFX)"
              >
                <Upload className="w-3.5 h-3.5 text-indigo-500" /> Importar
              </button>
            )}
            <button
              type="button"
              onClick={onExportCsv}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-(--surface-subtle) border border-(--border-hairline) hover:border-(--border-strong) text-zinc-700 dark:text-zinc-200 rounded-xl text-xs font-medium cursor-pointer transition-colors"
              title="Exportar dados filtrados para arquivo CSV"
            >
              <Download className="w-3.5 h-3.5" /> CSV
            </button>
            <button
              type="button"
              onClick={onPrint}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-(--surface-subtle) border border-(--border-hairline) hover:border-(--border-strong) text-zinc-700 dark:text-zinc-200 rounded-xl text-xs font-medium cursor-pointer transition-colors"
              title="Imprimir ou salvar como PDF"
            >
              <Printer className="w-3.5 h-3.5" /> PDF
            </button>
          </div>
        )}
      </div>

      {/* Gaveta de Filtros Avançados (expansível no Desktop e Mobile) */}
      {showMobileFilters && (
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap sm:items-center gap-2 pt-2.5 border-t border-(--border-hairline)">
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

          {onAccountFilterChange && customAccs.length > 0 && (
            <div className="sm:w-44">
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

          {!isIncome && onKindFilterChange && (
            <div className="sm:w-38">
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

          {existingGroups.length > 0 && (
            <div className="sm:w-44">
              <CustomSelect
                value={folderFilter}
                onChange={(val) => onFolderFilterChange(val)}
                icon={<Folder className="w-3.5 h-3.5 text-amber-500" />}
                size="sm"
                className="w-full"
                menuMinWidth={195}
                options={[
                  { value: '', label: 'Todas as pastas', dotColor: '#94a3b8' },
                  { value: '__none__', label: 'Sem pasta', dotColor: '#64748b' },
                  ...existingGroups.map((grp) => ({
                    value: grp,
                    label: grp,
                    dotColor: '#f59e0b',
                  })),
                ]}
              />
            </div>
          )}

          {onGroupByChange && (
            <div className="sm:w-40">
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

          {/* Mobile Sort Control */}
          <div className="md:hidden col-span-2 sm:col-span-1 sm:w-44">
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
        </div>
      )}

      {/* Active Filters Bar */}
      {hasActiveFilters && (
        <div className="flex items-center flex-wrap gap-1.5 pt-2 border-t border-(--border-hairline) text-xs">
          <span className="text-zinc-400 dark:text-zinc-500 font-semibold text-[10.5px] uppercase tracking-wider mr-1">
            Ativos:
          </span>
          {searchTerm.trim() && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-(--surface-subtle) text-zinc-700 dark:text-zinc-200 font-medium border border-(--border-hairline) text-[11px]">
              Busca: &ldquo;{searchTerm}&rdquo;
              <button
                type="button"
                onClick={() => onSearchTermChange('')}
                className="text-zinc-400 hover:text-rose-500 cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}
          {categoryFilter && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-(--surface-subtle) text-zinc-700 dark:text-zinc-200 font-medium border border-(--border-hairline) text-[11px]">
              Categoria: {getCategoryLabel(categoryFilter)}
              <button
                type="button"
                onClick={() => onCategoryFilterChange('')}
                className="text-zinc-400 hover:text-rose-500 cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}
          {statusFilter !== 'all' && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-(--surface-subtle) text-zinc-700 dark:text-zinc-200 font-medium border border-(--border-hairline) text-[11px]">
              Status: {statusChipLabel}
              <button
                type="button"
                onClick={() => onStatusFilterChange('all')}
                className="text-zinc-400 hover:text-rose-500 cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}
          {accountFilter && onAccountFilterChange && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-(--surface-subtle) text-zinc-700 dark:text-zinc-200 font-medium border border-(--border-hairline) text-[11px]">
              Conta: {accountFilter === '__none__' ? 'Sem conta' : getAccountLabel(accountFilter)}
              <button
                type="button"
                onClick={() => onAccountFilterChange('')}
                className="text-zinc-400 hover:text-rose-500 cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}
          {kindFilter !== 'all' && onKindFilterChange && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-(--surface-subtle) text-zinc-700 dark:text-zinc-200 font-medium border border-(--border-hairline) text-[11px]">
              Tipo: {KIND_LABELS[kindFilter]}
              <button
                type="button"
                onClick={() => onKindFilterChange('all')}
                className="text-zinc-400 hover:text-rose-500 cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}
          {folderFilter && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-(--surface-subtle) text-zinc-700 dark:text-zinc-200 font-medium border border-(--border-hairline) text-[11px]">
              Pasta: {folderFilter === '__none__' ? 'Sem pasta' : folderFilter}
              <button
                type="button"
                onClick={() => onFolderFilterChange('')}
                className="text-zinc-400 hover:text-rose-500 cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}
          <button
            type="button"
            onClick={onClearAllFilters}
            className="inline-flex items-center gap-1 text-[11px] text-zinc-500 dark:text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 font-medium cursor-pointer ml-auto transition-colors"
          >
            <RotateCcw className="w-3 h-3" /> Limpar tudo
          </button>
        </div>
      )}

      {bulkActions}
    </div>
  );
}
