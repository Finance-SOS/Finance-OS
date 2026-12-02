import { useState, useMemo, useCallback } from 'react';
import { Check } from 'lucide-react';
import { Transaction } from '../types';
import { formatCurrency, getCurrencySymbol } from '../lib/utils';
import { isIncomeDue, getTransactionKey } from '../lib/dateUtils';
import { useSettings } from '../lib/settings';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { useTransactionTableState } from '../hooks/useTransactionTableState';
import { exportIncomesToCsv } from '../lib/tableExport';
import { TablePagination } from './tables/TablePagination';
import { DeleteConfirmModal } from './tables/DeleteConfirmModal';
import { FolderAssignModal } from './tables/FolderAssignModal';
import { IncomeSummaryMetrics, IncomeSummaryMetricsData } from './tables/TableSummaryMetrics';
import { TableFilterBar } from './tables/TableFilterBar';
import { IncomeBulkActionsBar } from './tables/TableBulkActionsBar';
import { IncomeDesktopRow } from './tables/IncomeDesktopRow';
import { IncomeMobileCard } from './tables/IncomeMobileCard';
import {
  TablePrintHeader,
  IncomeEmptyState,
  IncomeTableHead,
  IncomeMobileFooterCard,
} from './tables/TableChrome';

interface IncomesTableProps {
  incomes: Transaction[];
  onUpdate: (tx: Transaction) => void;
  onDelete: (id: string) => void;
  onDuplicate: (tx: Transaction) => void;
  onBulkDelete?: (ids: string[]) => void;
  onBulkUpdate?: (ids: string[], updates: Partial<Transaction>) => void;
  onOpenNewIncome?: () => void;
}

type IncomeStatusFilter = 'all' | 'due' | 'upcoming';

export function IncomesTable({
  incomes,
  onUpdate,
  onDelete,
  onDuplicate,
  onBulkDelete,
  onBulkUpdate,
  onOpenNewIncome,
}: IncomesTableProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [quickDueDayTxId, setQuickDueDayTxId] = useState<string | null>(null);
  const [deleteTx, setDeleteTx] = useState<Transaction | null>(null);
  const [bulkDeleteIds, setBulkDeleteIds] = useState<string[] | null>(null);
  const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);
  const [groupInput, setGroupInput] = useState('');

  const { categories: customCats, accounts: customAccs } = useSettings();
  const isDesktop = useMediaQuery('(min-width: 768px)');
  const isPrint = useMediaQuery('print');
  const renderDesktopTable = isDesktop || isPrint;
  const currencySymbol = getCurrencySymbol();

  const matchesStatus = useCallback((tx: Transaction, status: IncomeStatusFilter) => {
    const due = isIncomeDue(tx);
    return status === 'all' ? true : status === 'due' ? due : !due;
  }, []);

  const {
    sortConfig,
    setSortConfig,
    requestSort,
    searchTerm,
    setSearchTerm,
    categoryFilter,
    setCategoryFilter,
    statusFilter,
    setStatusFilter,
    folderFilter,
    setFolderFilter,
    showMobileFilters,
    setShowMobileFilters,
    existingGroups,
    baseFilteredItems,
    sortedItems: sortedIncomes,
    paginatedItems: paginatedIncomes,
    pageSize,
    setPageSize,
    currentPage,
    setCurrentPage,
    totalPages,
    selectedIds,
    selectedItems: selectedIncomes,
    selectedKeys,
    hasSelection,
    allVisibleSelected,
    targetRows,
    hasActiveFilters,
    handleToggleSelection,
    handleSelectAll,
    clearSelection,
    clearAllFilters,
  } = useTransactionTableState<IncomeStatusFilter>({
    items: incomes,
    customCats,
    initialStatus: 'all',
    matchesStatus,
  });

  // Summary metrics calculated across matching search/category/folder filters
  const summaryMetrics = useMemo<IncomeSummaryMetricsData>(() => {
    let dueTotal = 0;
    let dueCount = 0;
    let upcomingTotal = 0;
    let upcomingCount = 0;
    let fixedCount = 0;

    for (const tx of baseFilteredItems) {
      const amt = tx.amount || 0;
      if (tx.isFixed) fixedCount++;
      if (isIncomeDue(tx)) {
        dueTotal += amt;
        dueCount++;
      } else {
        upcomingTotal += amt;
        upcomingCount++;
      }
    }

    const expectedTotal = dueTotal + upcomingTotal;
    const totalCount = baseFilteredItems.length;
    return {
      dueTotal,
      dueCount,
      upcomingTotal,
      upcomingCount,
      expectedTotal,
      totalCount,
      fixedCount,
      duePercentage: expectedTotal > 0 ? (dueTotal / expectedTotal) * 100 : 0,
      upcomingPercentage: expectedTotal > 0 ? (upcomingTotal / expectedTotal) * 100 : 0,
    };
  }, [baseFilteredItems]);

  const singleBulkDescription = useMemo(() => {
    if (!bulkDeleteIds || bulkDeleteIds.length !== 1) return '';
    const targetKey = bulkDeleteIds[0];
    return sortedIncomes.find((tx) => getTransactionKey(tx) === targetKey)?.description || '';
  }, [bulkDeleteIds, sortedIncomes]);

  const displayDueTotal = targetRows
    .filter((tx) => isIncomeDue(tx))
    .reduce((acc, tx) => acc + (tx.amount || 0), 0);

  const displayUpcomingTotal = targetRows
    .filter((tx) => !isIncomeDue(tx))
    .reduce((acc, tx) => acc + (tx.amount || 0), 0);

  const handleSaveEdit = (payload: Transaction) => {
    onUpdate(payload);
    setEditingId(null);
  };

  const handleToggleFolderFilter = (group: string) => {
    setFolderFilter(folderFilter === group ? '' : group);
  };

  if (incomes.length === 0) {
    return <IncomeEmptyState onOpenNewIncome={onOpenNewIncome} />;
  }

  return (
    <div className="w-full flex flex-col gap-4 print:block print:bg-white print:text-black">
      <TablePrintHeader title="Relatório de Receitas" />

      <IncomeSummaryMetrics
        metrics={summaryMetrics}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
      />

      <TableFilterBar
        variant="income"
        searchTerm={searchTerm}
        onSearchTermChange={setSearchTerm}
        categoryFilter={categoryFilter}
        onCategoryFilterChange={setCategoryFilter}
        statusFilter={statusFilter}
        onStatusFilterChange={(val) => setStatusFilter(val as IncomeStatusFilter)}
        folderFilter={folderFilter}
        onFolderFilterChange={setFolderFilter}
        sortConfig={sortConfig}
        onSortConfigChange={setSortConfig}
        showMobileFilters={showMobileFilters}
        onToggleMobileFilters={() => setShowMobileFilters((prev) => !prev)}
        customCats={customCats}
        existingGroups={existingGroups}
        hasActiveFilters={hasActiveFilters}
        onClearAllFilters={clearAllFilters}
        onExportCsv={() => exportIncomesToCsv(sortedIncomes)}
        onPrint={() => window.print()}
        onOpenNewIncome={onOpenNewIncome}
        bulkActions={
          <IncomeBulkActionsBar
            selectedCount={selectedIncomes.length}
            onBulkMarkReceived={() => {
              onBulkUpdate?.(selectedKeys, { isPaid: true });
              clearSelection();
            }}
            onBulkMarkPending={() => {
              onBulkUpdate?.(selectedKeys, { isPaid: false });
              clearSelection();
            }}
            onOpenFolderModal={() => setIsGroupModalOpen(true)}
            onBulkDelete={() => setBulkDeleteIds(selectedKeys)}
            onClearSelection={clearSelection}
          />
        }
      />

      {/* MOBILE COMPACT CARD LIST (< md) */}
      {!renderDesktopTable && (
        <div className="print:hidden flex flex-col gap-2.5">
          {sortedIncomes.length > 0 && (
            <div className="flex items-center justify-between px-1 py-0.5 text-xs">
              <label className="inline-flex items-center gap-2 cursor-pointer select-none text-zinc-600 dark:text-zinc-400 font-semibold">
                <input
                  type="checkbox"
                  className="sr-only peer"
                  checked={allVisibleSelected}
                  onChange={handleSelectAll}
                />
                <div className="w-4.5 h-4.5 bg-white dark:bg-zinc-900 border-2 border-zinc-300 dark:border-zinc-700 rounded-md peer-checked:bg-emerald-600 peer-checked:border-emerald-600 flex items-center justify-center transition-colors">
                  {allVisibleSelected && <Check className="w-3 h-3 text-white stroke-3" />}
                </div>
                <span>Selecionar todas ({sortedIncomes.length})</span>
              </label>
              <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 font-mono-numbers">
                +{formatCurrency(displayDueTotal)}
              </span>
            </div>
          )}

          {paginatedIncomes.length === 0 ? (
            <div className="bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl py-12 px-5 text-center">
              <p className="text-sm font-bold text-zinc-500 dark:text-zinc-400">
                Nenhuma receita encontrada com os filtros atuais.
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="mt-3 px-4 py-2 rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-xs font-semibold cursor-pointer"
                >
                  Limpar filtros
                </button>
              )}
            </div>
          ) : (
            paginatedIncomes.map((tx) => {
              const txKey = getTransactionKey(tx);
              return (
                <IncomeMobileCard
                  key={txKey}
                  tx={tx}
                  txKey={txKey}
                  isEditing={editingId === txKey}
                  isSelected={selectedIds.has(txKey)}
                  isQuickDueDayOpen={quickDueDayTxId === txKey}
                  customCats={customCats}
                  customAccs={customAccs}
                  currencySymbol={currencySymbol}
                  onToggleSelect={() => handleToggleSelection(txKey)}
                  onOpenQuickDueDay={() => setQuickDueDayTxId(txKey)}
                  onCloseQuickDueDay={() => setQuickDueDayTxId(null)}
                  onStartEdit={() => setEditingId(txKey)}
                  onCancelEdit={() => setEditingId(null)}
                  onSaveEdit={handleSaveEdit}
                  onUpdate={onUpdate}
                  onDuplicate={onDuplicate}
                  onRequestDelete={setDeleteTx}
                  onToggleFolderFilter={handleToggleFolderFilter}
                />
              );
            })
          )}
        </div>
      )}

      {/* Main Desktop Table (md+ & print) */}
      {renderDesktopTable && (
        <div className="bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl overflow-hidden shadow-xs print:border-none print:shadow-none">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <IncomeTableHead
                allVisibleSelected={allVisibleSelected}
                onSelectAll={handleSelectAll}
                sortConfig={sortConfig}
                onRequestSort={requestSort}
              />

              <tbody className="divide-y divide-zinc-100 dark:divide-white/5 table-row-group">
                {paginatedIncomes.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-6 py-12 text-center">
                      <p className="text-sm font-bold text-zinc-500 dark:text-zinc-400">
                        Nenhuma receita encontrada com os filtros atuais.
                      </p>
                      {hasActiveFilters && (
                        <button
                          type="button"
                          onClick={clearAllFilters}
                          className="mt-3 px-4 py-2 rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-xs font-semibold cursor-pointer hover:bg-emerald-500/25 transition-colors"
                        >
                          Limpar filtros
                        </button>
                      )}
                    </td>
                  </tr>
                ) : (
                  paginatedIncomes.map((tx) => {
                    const txKey = getTransactionKey(tx);
                    return (
                      <IncomeDesktopRow
                        key={txKey}
                        tx={tx}
                        txKey={txKey}
                        isEditing={editingId === txKey}
                        isSelected={selectedIds.has(txKey)}
                        isQuickDueDayOpen={quickDueDayTxId === txKey}
                        customCats={customCats}
                        customAccs={customAccs}
                        currencySymbol={currencySymbol}
                        onToggleSelect={() => handleToggleSelection(txKey)}
                        onOpenQuickDueDay={() => setQuickDueDayTxId(txKey)}
                        onCloseQuickDueDay={() => setQuickDueDayTxId(null)}
                        onStartEdit={() => setEditingId(txKey)}
                        onCancelEdit={() => setEditingId(null)}
                        onSaveEdit={handleSaveEdit}
                        onUpdate={onUpdate}
                        onDuplicate={onDuplicate}
                        onRequestDelete={setDeleteTx}
                        onToggleFolderFilter={handleToggleFolderFilter}
                      />
                    );
                  })
                )}
              </tbody>

              <tfoot className="bg-zinc-100/90 dark:bg-[#181b21]/90 border-t border-zinc-200/80 dark:border-white/10 print:bg-transparent print:border-t-2 print:border-zinc-900">
                <tr className="bg-emerald-500/5">
                  <td
                    colSpan={5}
                    className="px-6 py-3.5 font-semibold text-emerald-700 dark:text-emerald-400 text-right uppercase tracking-wider text-xs"
                  >
                    {hasSelection
                      ? `Receitas vencidas (${selectedIncomes.length} selecionadas):`
                      : 'Total Receitas Vencidas / Recebidas:'}
                  </td>
                  <td className="px-4 py-3.5 font-bold text-emerald-600 dark:text-emerald-400 text-sm font-mono-numbers">
                    +{formatCurrency(displayDueTotal)}
                  </td>
                  <td colSpan={2}></td>
                </tr>
                {displayUpcomingTotal > 0 && (
                  <tr className="border-t border-zinc-200/60 dark:border-white/5 bg-sky-500/5">
                    <td
                      colSpan={5}
                      className="px-6 py-3 font-semibold text-sky-700 dark:text-sky-400 text-right uppercase tracking-wider text-xs"
                    >
                      Receitas A Vencer (não somadas ainda):
                    </td>
                    <td className="px-4 py-3 font-bold text-sky-600 dark:text-sky-400 text-sm font-mono-numbers">
                      +{formatCurrency(displayUpcomingTotal)}
                    </td>
                    <td colSpan={2}></td>
                  </tr>
                )}
              </tfoot>
            </table>
          </div>
        </div>
      )}

      <TablePagination
        totalItems={sortedIncomes.length}
        pageSize={pageSize}
        currentPage={currentPage}
        totalPages={totalPages}
        onPageSizeChange={setPageSize}
        onPageChange={setCurrentPage}
      />

      {!renderDesktopTable && (
        <IncomeMobileFooterCard
          hasSelection={hasSelection}
          selectedCount={selectedIncomes.length}
          displayDueTotal={displayDueTotal}
          displayUpcomingTotal={displayUpcomingTotal}
        />
      )}

      <DeleteConfirmModal
        isOpen={Boolean(deleteTx) || Boolean(bulkDeleteIds && bulkDeleteIds.length > 0)}
        entityLabel="receita"
        itemDescription={deleteTx?.description || singleBulkDescription}
        count={bulkDeleteIds ? bulkDeleteIds.length : undefined}
        onCancel={() => {
          setDeleteTx(null);
          setBulkDeleteIds(null);
        }}
        onConfirm={() => {
          if (bulkDeleteIds && bulkDeleteIds.length > 0) {
            onBulkDelete?.(bulkDeleteIds);
            clearSelection();
            setBulkDeleteIds(null);
          } else if (deleteTx) {
            onDelete(deleteTx.id);
            setDeleteTx(null);
          }
        }}
      />

      <FolderAssignModal
        isOpen={isGroupModalOpen}
        entityPluralLabel="receita"
        selectedCount={selectedIncomes.length}
        existingGroups={existingGroups}
        groupInput={groupInput}
        onGroupInputChange={setGroupInput}
        onClose={() => setIsGroupModalOpen(false)}
        onSaveFolder={(cleanGroup) => {
          onBulkUpdate?.(selectedKeys, { group: cleanGroup || '' });
          setIsGroupModalOpen(false);
          clearSelection();
          setGroupInput('');
        }}
        onClearFolder={() => {
          onBulkUpdate?.(selectedKeys, { group: '' });
          setIsGroupModalOpen(false);
          clearSelection();
          setGroupInput('');
        }}
      />
    </div>
  );
}
