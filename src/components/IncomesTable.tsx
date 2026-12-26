import { Fragment, useState, useMemo, useCallback, useEffect } from 'react';
import { Check, Upload, ChevronDown, ChevronRight, Folder, Wallet } from 'lucide-react';
import { Transaction } from '../types';
import { formatCurrency, getCurrencySymbol, getLocalISODate } from '../lib/utils';
import { isIncomeDue, getTransactionKey, setDayInDateString } from '../lib/dateUtils';
import { useSettings } from '../lib/settings';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { useTransactionTableState } from '../hooks/useTransactionTableState';
import { exportIncomesToCsv } from '../lib/tableExport';
import { TablePagination } from './tables/TablePagination';
import { DeleteConfirmModal } from './tables/DeleteConfirmModal';
import { FolderAssignModal } from './tables/FolderAssignModal';
import { ImportStatementModal } from './tables/ImportStatementModal';
import { IncomeSummaryMetrics, IncomeSummaryMetricsData } from './tables/TableSummaryMetrics';
import { TableFilterBar } from './tables/TableFilterBar';
import { IncomeBulkActionsBar } from './tables/TableBulkActionsBar';
import { IncomeDesktopRow } from './tables/IncomeDesktopRow';
import { IncomeMobileCard } from './tables/IncomeMobileCard';
import { buildTransactionGroups } from './tables/tableGrouping';
import {
  TablePrintHeader,
  IncomeEmptyState,
  IncomeTableHead,
  IncomeMobileFooterCard,
} from './tables/TableChrome';

interface IncomesTableProps {
  incomes: Transaction[];
  allTransactions?: Transaction[];
  onUpdate: (tx: Transaction) => void;
  onDelete: (id: string) => void;
  onDuplicate: (tx: Transaction) => void;
  onBulkDelete?: (ids: string[]) => void;
  onBulkUpdate?: (ids: string[], updates: Partial<Transaction>) => void;
  onBulkChangeDueDay?: (ids: string[], targetDay: number) => void;
  onBulkImport?: (transactions: Transaction[]) => Promise<boolean | void> | boolean | void;
  onOpenNewIncome?: () => void;
}

type IncomeStatusFilter = 'all' | 'due' | 'upcoming';

export function IncomesTable({
  incomes,
  allTransactions,
  onUpdate,
  onDelete,
  onDuplicate,
  onBulkDelete,
  onBulkUpdate,
  onBulkChangeDueDay,
  onBulkImport,
  onOpenNewIncome,
}: IncomesTableProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [quickDueDayTxId, setQuickDueDayTxId] = useState<string | null>(null);

  useEffect(() => {
    if (!editingId && !quickDueDayTxId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setEditingId(null);
        setQuickDueDayTxId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [editingId, quickDueDayTxId]);
  const [deleteTx, setDeleteTx] = useState<Transaction | null>(null);
  const [bulkDeleteIds, setBulkDeleteIds] = useState<string[] | null>(null);
  const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);
  const [groupInput, setGroupInput] = useState('');
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  const { categories: customCats, accounts: customAccs } = useSettings();
  const isDesktop = useMediaQuery('(min-width: 768px)');
  const isPrint = useMediaQuery('print');
  const renderDesktopTable = isDesktop || isPrint;
  const currencySymbol = getCurrencySymbol();
  const todayIso = getLocalISODate();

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
    accountFilter,
    setAccountFilter,
    kindFilter,
    setKindFilter,
    groupBy,
    setGroupBy,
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
    customAccs,
    initialStatus: 'all',
    matchesStatus,
  });

  const groupedBuckets = useMemo(
    () => buildTransactionGroups(sortedIncomes, groupBy, 'income', customAccs, todayIso),
    [sortedIncomes, groupBy, customAccs, todayIso]
  );

  const toggleGroupCollapsed = (groupKey: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [groupKey]: !prev[groupKey] }));
  };

  const knownTransactions = useMemo(() => {
    const byId = new Map<string, Transaction>();
    (allTransactions || []).forEach((tx) => byId.set(tx.id, tx));
    incomes.forEach((tx) => byId.set(tx.id, tx));
    return Array.from(byId.values());
  }, [allTransactions, incomes]);

  const handleImportTransactions = useCallback(
    async (items: Transaction[]) => {
      if (items.length === 0) return;
      if (onBulkImport) {
        await onBulkImport(items);
      } else {
        for (const item of items) {
          onDuplicate(item);
        }
      }
    },
    [onBulkImport, onDuplicate]
  );

  // Summary metrics calculated across matching search/category/account/folder filters
  const summaryMetrics = useMemo<IncomeSummaryMetricsData>(() => {
    let dueTotal = 0;
    let dueCount = 0;
    let upcomingTotal = 0;
    let upcomingCount = 0;
    let fixedCount = 0;
    let fixedTotal = 0;

    for (const tx of baseFilteredItems) {
      const amt = tx.amount || 0;
      if (tx.isFixed) {
        fixedCount++;
        fixedTotal += amt;
      }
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
      fixedTotal,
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

  const handleBulkDueDayChange = (chosenDay: number) => {
    if (onBulkChangeDueDay) {
      onBulkChangeDueDay(selectedKeys, chosenDay);
    } else {
      selectedIncomes.forEach((t) => {
        onUpdate({ ...t, date: setDayInDateString(t.date, chosenDay) });
      });
    }
    clearSelection();
  };

  const handleToggleFolderFilter = (group: string) => {
    setFolderFilter(folderFilter === group ? '' : group);
  };

  const renderDesktopIncomeRow = (tx: Transaction) => {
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
        existingGroups={existingGroups}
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
  };

  const renderMobileIncomeCard = (tx: Transaction) => {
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
        existingGroups={existingGroups}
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
  };

  if (incomes.length === 0) {
    return (
      <div className="flex flex-col gap-3">
        <IncomeEmptyState onOpenNewIncome={onOpenNewIncome} />
        <div className="flex justify-center print:hidden">
          <button
            type="button"
            onClick={() => setIsImportModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600/10 dark:bg-indigo-500/15 border border-indigo-600/25 dark:border-indigo-400/25 hover:bg-indigo-600/20 dark:hover:bg-indigo-500/25 text-indigo-700 dark:text-indigo-300 text-xs font-bold transition-all cursor-pointer shadow-xs"
          >
            <Upload className="w-4 h-4" />
            <span>Importar extrato bancário (CSV / OFX)</span>
          </button>
        </div>

        <ImportStatementModal
          isOpen={isImportModalOpen}
          onClose={() => setIsImportModalOpen(false)}
          existingTransactions={knownTransactions}
          existingGroups={existingGroups}
          onImport={handleImportTransactions}
        />
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col gap-4 print:block print:bg-white print:text-black">
      <TablePrintHeader title="Relatório de Receitas" />

      <IncomeSummaryMetrics
        metrics={summaryMetrics}
        statusFilter={statusFilter}
        onStatusFilterChange={(next) => {
          setStatusFilter(next);
          if (next === 'all') setKindFilter('all');
        }}
        isFixedFilterActive={kindFilter === 'fixed'}
        onToggleFixedFilter={() => setKindFilter((prev) => (prev === 'fixed' ? 'all' : 'fixed'))}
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
        accountFilter={accountFilter}
        onAccountFilterChange={setAccountFilter}
        kindFilter={kindFilter}
        onKindFilterChange={setKindFilter}
        groupBy={groupBy}
        onGroupByChange={setGroupBy}
        sortConfig={sortConfig}
        onSortConfigChange={setSortConfig}
        showMobileFilters={showMobileFilters}
        onToggleMobileFilters={() => setShowMobileFilters((prev) => !prev)}
        customCats={customCats}
        customAccs={customAccs}
        existingGroups={existingGroups}
        hasActiveFilters={hasActiveFilters}
        onClearAllFilters={clearAllFilters}
        onExportCsv={() => exportIncomesToCsv(sortedIncomes)}
        onPrint={() => window.print()}
        onImportStatement={() => setIsImportModalOpen(true)}
        onOpenNewIncome={onOpenNewIncome}
        bulkActions={
          <IncomeBulkActionsBar
            selectedCount={selectedIncomes.length}
            customCats={customCats}
            customAccs={customAccs}
            onBulkDueDayChange={handleBulkDueDayChange}
            onBulkCategoryChange={(category) => {
              onBulkUpdate?.(selectedKeys, { category });
              clearSelection();
            }}
            onBulkAccountChange={(account) => {
              onBulkUpdate?.(selectedKeys, { account });
              clearSelection();
            }}
            onBulkMarkReceived={() => {
              onBulkUpdate?.(selectedKeys, { isPaid: true });
              clearSelection();
            }}
            onBulkMarkPending={() => {
              onBulkUpdate?.(selectedKeys, { isPaid: false });
              clearSelection();
            }}
            onOpenFolderModal={() => {
              setGroupInput('');
              setIsGroupModalOpen(true);
            }}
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
            <div className="bg-(--surface-card) border border-(--border-hairline) rounded-2xl py-12 px-5 text-center">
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
          ) : groupBy !== 'none' ? (
            <div className="flex flex-col gap-3">
              {groupedBuckets.map((bucket) => {
                const isCollapsed = Boolean(collapsedGroups[bucket.key]);
                return (
                  <div key={bucket.key} className="flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => toggleGroupCollapsed(bucket.key)}
                      className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-(--surface-card) border border-(--border-hairline) text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {isCollapsed ? (
                          <ChevronRight className="w-4 h-4 text-zinc-400 shrink-0" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-zinc-400 shrink-0" />
                        )}
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: bucket.dotColor || '#10b981' }}
                        />
                        <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate">
                          {bucket.label}
                        </span>
                        <span className="text-[10.5px] font-mono text-zinc-500 dark:text-zinc-400 shrink-0">
                          ({bucket.items.length})
                        </span>
                      </div>
                      <span className="text-xs font-bold font-mono-numbers text-emerald-600 dark:text-emerald-400 shrink-0">
                        +{formatCurrency(bucket.totalAmount)}
                      </span>
                    </button>
                    {!isCollapsed && (
                      <div className="flex flex-col gap-2 pl-2">
                        {bucket.items.map(renderMobileIncomeCard)}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            paginatedIncomes.map(renderMobileIncomeCard)
          )}
        </div>
      )}

      {/* Main Desktop Table (md+ & print) */}
      {renderDesktopTable && (
        <div className="bg-(--surface-card) border border-(--border-hairline) rounded-2xl overflow-hidden shadow-xs print:border-none print:shadow-none">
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
                ) : groupBy !== 'none' ? (
                  groupedBuckets.map((bucket) => {
                    const isCollapsed = Boolean(collapsedGroups[bucket.key]);
                    return (
                      <Fragment key={bucket.key}>
                        <tr
                          onClick={() => toggleGroupCollapsed(bucket.key)}
                          className="bg-(--surface-subtle) hover:bg-(--surface-elevated) cursor-pointer select-none transition-colors"
                        >
                          <td colSpan={8} className="px-5 py-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                {isCollapsed ? (
                                  <ChevronRight className="w-4 h-4 text-zinc-400 shrink-0" />
                                ) : (
                                  <ChevronDown className="w-4 h-4 text-zinc-400 shrink-0" />
                                )}
                                {groupBy === 'folder' ? (
                                  <Folder className="w-3.5 h-3.5 text-violet-500 shrink-0" />
                                ) : (
                                  <Wallet
                                    className="w-3.5 h-3.5 shrink-0"
                                    style={{ color: bucket.dotColor || '#10b981' }}
                                  />
                                )}
                                <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate">
                                  {bucket.label}
                                </span>
                                <span className="px-2 py-0.5 rounded-full text-[10.5px] font-semibold font-mono-numbers bg-black/5 dark:bg-white/8 text-zinc-600 dark:text-zinc-300">
                                  {bucket.items.length} {bucket.items.length === 1 ? 'receita' : 'receitas'}
                                </span>
                              </div>
                              <div className="flex items-center gap-3 text-[11.5px] font-mono-numbers">
                                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                                  Recebido: +{formatCurrency(bucket.settledAmount)}
                                </span>
                                {bucket.pendingAmount > 0 && (
                                  <span className="text-sky-600 dark:text-sky-400 font-semibold">
                                    A vencer: +{formatCurrency(bucket.pendingAmount)}
                                  </span>
                                )}
                                <span className="text-zinc-900 dark:text-white font-bold">
                                  Total: +{formatCurrency(bucket.totalAmount)}
                                </span>
                              </div>
                            </div>
                          </td>
                        </tr>
                        {!isCollapsed && bucket.items.map(renderDesktopIncomeRow)}
                      </Fragment>
                    );
                  })
                ) : (
                  paginatedIncomes.map(renderDesktopIncomeRow)
                )}
              </tbody>

              <tfoot className="bg-(--surface-subtle)/85 border-t border-(--border-hairline) print:bg-transparent print:border-t-2 print:border-zinc-900">
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-3.5 font-semibold text-zinc-500 dark:text-zinc-400 text-right uppercase tracking-wider text-[11px]"
                  >
                    {hasSelection
                      ? `Receitas vencidas (${selectedIncomes.length} selecionadas)`
                      : 'Total Receitas Recebidas / Vencidas'}
                  </td>
                  <td className="px-4 py-3.5 text-right font-bold text-emerald-600 dark:text-emerald-400 text-sm font-mono-numbers whitespace-nowrap">
                    +{formatCurrency(displayDueTotal)}
                  </td>
                  <td colSpan={2}></td>
                </tr>
                {displayUpcomingTotal > 0 && (
                  <tr className="border-t border-(--border-hairline)">
                    <td
                      colSpan={5}
                      className="px-4 py-2.5 font-medium text-zinc-500 dark:text-zinc-400 text-right uppercase tracking-wider text-[10.5px]"
                    >
                      Receitas A Vencer (não somadas ainda)
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold text-sky-600 dark:text-sky-400 text-xs font-mono-numbers whitespace-nowrap">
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

      {groupBy === 'none' && (
        <TablePagination
          totalItems={sortedIncomes.length}
          pageSize={pageSize}
          currentPage={currentPage}
          totalPages={totalPages}
          onPageSizeChange={setPageSize}
          onPageChange={setCurrentPage}
        />
      )}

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

      <ImportStatementModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        existingTransactions={knownTransactions}
        existingGroups={existingGroups}
        onImport={handleImportTransactions}
      />
    </div>
  );
}
