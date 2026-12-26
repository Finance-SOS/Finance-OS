import { Fragment, useState, useMemo, useCallback, useEffect } from 'react';
import { Check, Upload, ChevronDown, ChevronRight, Folder, Wallet } from 'lucide-react';
import { Transaction } from '../types';
import { formatCurrency, getCurrencySymbol, getLocalISODate } from '../lib/utils';
import {
  setDayInDateString,
  getTransactionKey,
  getInstallmentPayoffSummary,
  parsePostponedRecurrence,
} from '../lib/dateUtils';
import type { PayoffInstallmentOptions } from '../hooks/useTransactions';
import { useSettings } from '../lib/settings';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { useTransactionTableState } from '../hooks/useTransactionTableState';
import { exportExpensesToCsv } from '../lib/tableExport';
import { TablePagination } from './tables/TablePagination';
import { DeleteConfirmModal } from './tables/DeleteConfirmModal';
import { FolderAssignModal } from './tables/FolderAssignModal';
import { PayoffDebtModal } from './tables/PayoffDebtModal';
import { ImportStatementModal } from './tables/ImportStatementModal';
import { ExpenseSummaryMetrics, ExpenseSummaryMetricsData } from './tables/TableSummaryMetrics';
import { TableFilterBar } from './tables/TableFilterBar';
import { ExpenseBulkActionsBar } from './tables/TableBulkActionsBar';
import { TransactionDesktopRow } from './tables/TransactionDesktopRow';
import { TransactionMobileCard } from './tables/TransactionMobileCard';
import { buildTransactionGroups } from './tables/tableGrouping';
import {
  TablePrintHeader,
  ExpenseEmptyState,
  ExpenseTableHead,
  ExpenseFilteredEmpty,
  ExpenseMobileFooterCard,
} from './tables/TableChrome';

interface TransactionsTableProps {
  transactions: Transaction[];
  allExpenses?: Transaction[];
  onUpdate: (tx: Transaction) => void;
  onPostpone?: (tx: Transaction) => Promise<boolean> | void;
  onBulkPostpone?: (ids: string[]) => Promise<void> | void;
  onDelete: (id: string) => void;
  onDuplicate: (tx: Transaction) => void;
  onBulkDelete?: (ids: string[]) => void;
  onBulkUpdate?: (ids: string[], updates: Partial<Transaction>) => void;
  onBulkChangeDueDay?: (ids: string[], targetDay: number) => void;
  onBulkImport?: (transactions: Transaction[]) => Promise<boolean | void> | boolean | void;
  onPayoffDebt?: (tx: Transaction, options: PayoffInstallmentOptions) => Promise<boolean>;
  onOpenNewExpense?: () => void;
  initialFilter?: { status?: string; category?: string; folder?: string };
}

export function TransactionsTable({
  transactions,
  allExpenses,
  onUpdate,
  onPostpone,
  onBulkPostpone,
  onDelete,
  onDuplicate,
  onBulkDelete,
  onBulkUpdate,
  onBulkChangeDueDay,
  onBulkImport,
  onPayoffDebt,
  onOpenNewExpense,
  initialFilter,
}: TransactionsTableProps) {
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
  const [payoffTx, setPayoffTx] = useState<Transaction | null>(null);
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

  // Garante que apenas faturas/despesas apareçam nesta tela (receitas ficam na tela dedicada de Receitas)
  const expenseTransactions = useMemo(
    () => transactions.filter((t) => t.type !== 'income'),
    [transactions]
  );

  const matchesStatus = useCallback(
    (tx: Transaction, status: string) => {
      if (status === 'all') return true;
      if (status === 'paid') return Boolean(tx.isPaid);
      if (status === 'overdue') {
        return !tx.isPaid && Boolean(tx.date) && tx.date.split('T')[0] < todayIso;
      }
      return !tx.isPaid;
    },
    [todayIso]
  );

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
    sortedItems: sortedTransactions,
    paginatedItems: paginatedTransactions,
    pageSize,
    setPageSize,
    currentPage,
    setCurrentPage,
    totalPages,
    selectedIds,
    selectedItems: selectedTransactions,
    selectedKeys,
    hasSelection,
    allVisibleSelected,
    targetRows,
    hasActiveFilters,
    handleToggleSelection,
    handleSelectAll,
    clearSelection,
    clearAllFilters,
  } = useTransactionTableState<string>({
    items: expenseTransactions,
    customCats,
    customAccs,
    initialStatus: 'all',
    externalFilter: initialFilter,
    matchesStatus,
  });

  const groupedBuckets = useMemo(
    () => buildTransactionGroups(sortedTransactions, groupBy, 'expense', customAccs, todayIso),
    [sortedTransactions, groupBy, customAccs, todayIso]
  );

  const toggleGroupCollapsed = (groupKey: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [groupKey]: !prev[groupKey] }));
  };

  const payoffSourceExpenses = allExpenses || expenseTransactions;

  const knownTransactions = useMemo(() => {
    const byId = new Map<string, Transaction>();
    (allExpenses || []).forEach((tx) => byId.set(tx.id, tx));
    transactions.forEach((tx) => byId.set(tx.id, tx));
    return Array.from(byId.values());
  }, [allExpenses, transactions]);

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

  const payoffSummary = useMemo(
    () => (payoffTx ? getInstallmentPayoffSummary(payoffTx, payoffSourceExpenses) : null),
    [payoffTx, payoffSourceExpenses]
  );

  const getSeriesKey = (tx: Transaction) => {
    const postponed = parsePostponedRecurrence(tx.recurrence);
    return postponed
      ? postponed.parentId || tx.id.split('__')[0]
      : tx.recurrence && !['mensal', 'semanal', 'anual', 'quitado'].includes(tx.recurrence)
        ? tx.recurrence
        : tx.id.split('__')[0];
  };

  // Pré-computa resumos de quitação por série 1x (elimina O(N × M) dentro do .map() em cada render)
  const rowPayoffBySeries = useMemo(() => {
    const map = new Map<string, ReturnType<typeof getInstallmentPayoffSummary>>();
    for (const tx of targetRows) {
      if (
        tx.isFixed ||
        !tx.totalInstallments ||
        tx.totalInstallments <= 1 ||
        tx.recurrence === 'quitado'
      ) {
        continue;
      }
      const seriesKey = getSeriesKey(tx);
      if (map.has(seriesKey)) continue;
      const info = getInstallmentPayoffSummary(tx, payoffSourceExpenses);
      map.set(seriesKey, info && info.unpaidCount > 0 ? info : null);
    }
    return map;
  }, [targetRows, payoffSourceExpenses]);

  const getRowPayoffInfo = (tx: Transaction) => {
    if (
      !onPayoffDebt ||
      tx.isFixed ||
      !tx.totalInstallments ||
      tx.totalInstallments <= 1 ||
      tx.recurrence === 'quitado'
    ) {
      return null;
    }
    return rowPayoffBySeries.get(getSeriesKey(tx)) ?? null;
  };

  const displayRemainingInstallmentDebt = useMemo(() => {
    let total = 0;
    const seenSeries = new Set<string>();
    for (const tx of targetRows) {
      if (
        tx.isFixed ||
        !tx.totalInstallments ||
        tx.totalInstallments <= 1 ||
        tx.recurrence === 'quitado'
      ) {
        continue;
      }
      const seriesKey = getSeriesKey(tx);
      if (seenSeries.has(seriesKey)) continue;
      seenSeries.add(seriesKey);
      const summary = rowPayoffBySeries.get(seriesKey);
      if (summary && summary.remainingAmount > 0) {
        total += summary.remainingAmount;
      }
    }
    return Number(total.toFixed(2));
  }, [targetRows, rowPayoffBySeries]);

  // Base metrics calculated across matching search/category/account/kind/folder filters
  const summaryMetrics = useMemo<ExpenseSummaryMetricsData>(() => {
    let total = 0;
    let paid = 0;
    let pending = 0;
    let overdue = 0;
    let paidCount = 0;
    let pendingCount = 0;
    let overdueCount = 0;

    for (let i = 0; i < baseFilteredItems.length; i++) {
      const tx = baseFilteredItems[i];
      const amt = tx.amount || 0;
      total += amt;
      if (tx.isPaid) {
        paid += amt;
        paidCount++;
      } else {
        pending += amt;
        pendingCount++;
        if (tx.date && tx.date.split('T')[0] < todayIso) {
          overdue += amt;
          overdueCount++;
        }
      }
    }

    const totalCount = paidCount + pendingCount;
    return {
      total,
      paid,
      pending,
      overdue,
      totalCount,
      paidCount,
      pendingCount,
      overdueCount,
      paidPercentage: total > 0 ? (paid / total) * 100 : 0,
      pendingPercentage: total > 0 ? (pending / total) * 100 : 0,
      overduePercentage: total > 0 ? (overdue / total) * 100 : 0,
    };
  }, [baseFilteredItems, todayIso]);

  const singleBulkDescription = useMemo(() => {
    if (!bulkDeleteIds || bulkDeleteIds.length !== 1) return '';
    const targetKey = bulkDeleteIds[0];
    return sortedTransactions.find((tx) => getTransactionKey(tx) === targetKey)?.description || '';
  }, [bulkDeleteIds, sortedTransactions]);

  const displayTotalInstallment = targetRows.reduce((acc, tx) => acc + tx.amount, 0);
  const displayTotalFull = targetRows.reduce((acc, tx) => acc + (tx.totalAmount || tx.amount), 0);

  const handleSaveEdit = (payload: Transaction) => {
    onUpdate(payload);
    setEditingId(null);
  };

  const handleBulkDueDayChange = (chosenDay: number) => {
    if (onBulkChangeDueDay) {
      onBulkChangeDueDay(selectedKeys, chosenDay);
    } else {
      selectedTransactions.forEach((t) => {
        onUpdate({ ...t, date: setDayInDateString(t.date, chosenDay) });
      });
    }
    clearSelection();
  };

  const handleToggleFolderFilter = (group: string) => {
    setFolderFilter(group === folderFilter ? '' : group);
  };

  const renderDesktopExpenseRow = (tx: Transaction) => {
    const txKey = getTransactionKey(tx);
    return (
      <TransactionDesktopRow
        key={txKey}
        tx={tx}
        txKey={txKey}
        isEditing={editingId === txKey}
        isSelected={selectedIds.has(txKey)}
        isQuickDueDayOpen={quickDueDayTxId === txKey}
        folderFilter={folderFilter}
        customCats={customCats}
        customAccs={customAccs}
        existingGroups={existingGroups}
        currencySymbol={currencySymbol}
        rowPayoff={getRowPayoffInfo(tx)}
        onToggleSelect={() => handleToggleSelection(txKey)}
        onOpenQuickDueDay={() => setQuickDueDayTxId(txKey)}
        onCloseQuickDueDay={() => setQuickDueDayTxId(null)}
        onStartEdit={() => setEditingId(txKey)}
        onCancelEdit={() => setEditingId(null)}
        onSaveEdit={handleSaveEdit}
        onUpdate={onUpdate}
        onPostpone={onPostpone}
        onDuplicate={onDuplicate}
        onRequestDelete={setDeleteTx}
        onRequestPayoff={setPayoffTx}
        onToggleFolderFilter={handleToggleFolderFilter}
      />
    );
  };

  const renderMobileExpenseCard = (tx: Transaction) => {
    const txKey = getTransactionKey(tx);
    return (
      <TransactionMobileCard
        key={txKey}
        tx={tx}
        txKey={txKey}
        isEditing={editingId === txKey}
        isSelected={selectedIds.has(txKey)}
        isQuickDueDayOpen={quickDueDayTxId === txKey}
        folderFilter={folderFilter}
        customCats={customCats}
        customAccs={customAccs}
        existingGroups={existingGroups}
        rowPayoff={getRowPayoffInfo(tx)}
        onToggleSelect={() => handleToggleSelection(txKey)}
        onOpenQuickDueDay={() => setQuickDueDayTxId(txKey)}
        onCloseQuickDueDay={() => setQuickDueDayTxId(null)}
        onStartEdit={() => setEditingId(txKey)}
        onCancelEdit={() => setEditingId(null)}
        onSaveEdit={handleSaveEdit}
        onUpdate={onUpdate}
        onPostpone={onPostpone}
        onDuplicate={onDuplicate}
        onRequestDelete={setDeleteTx}
        onRequestPayoff={setPayoffTx}
        onToggleFolderFilter={handleToggleFolderFilter}
      />
    );
  };

  if (expenseTransactions.length === 0) {
    return (
      <div className="flex flex-col gap-3">
        <ExpenseEmptyState onOpenNewExpense={onOpenNewExpense} />
        <div className="flex justify-center print:hidden">
          <button
            type="button"
            onClick={() => setIsImportModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600/10 dark:bg-indigo-500/15 border border-indigo-600/25 dark:border-indigo-400/25 hover:bg-indigo-600/20 dark:hover:bg-indigo-500/25 text-indigo-700 dark:text-indigo-300 text-xs font-bold transition-all cursor-pointer shadow-xs"
          >
            <Upload className="w-4 h-4" />
            <span>Importar extrato ou fatura (CSV / OFX)</span>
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
      <TablePrintHeader title="Relatório de Finanças" />

      <ExpenseSummaryMetrics
        metrics={summaryMetrics}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
      />

      <TableFilterBar
        variant="expense"
        searchTerm={searchTerm}
        onSearchTermChange={setSearchTerm}
        categoryFilter={categoryFilter}
        onCategoryFilterChange={setCategoryFilter}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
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
        onExportCsv={() => exportExpensesToCsv(sortedTransactions)}
        onPrint={() => window.print()}
        onImportStatement={() => setIsImportModalOpen(true)}
        bulkActions={
          <ExpenseBulkActionsBar
            selectedCount={selectedTransactions.length}
            customCats={customCats}
            customAccs={customAccs}
            onBulkDueDayChange={handleBulkDueDayChange}
            onBulkPostpone={
              onBulkPostpone && selectedTransactions.some((t) => !t.isPaid && !t.isFixed)
                ? () => {
                    void onBulkPostpone(selectedKeys);
                    clearSelection();
                  }
                : undefined
            }
            onBulkCategoryChange={(category) => {
              onBulkUpdate?.(selectedKeys, { category });
              clearSelection();
            }}
            onBulkAccountChange={(account) => {
              onBulkUpdate?.(selectedKeys, { account });
              clearSelection();
            }}
            onOpenFolderModal={() => {
              setGroupInput('');
              setIsGroupModalOpen(true);
            }}
            onBulkMarkPaid={() => {
              onBulkUpdate?.(selectedKeys, { isPaid: true });
              clearSelection();
            }}
            onBulkMarkPending={() => {
              onBulkUpdate?.(selectedKeys, { isPaid: false });
              clearSelection();
            }}
            onBulkDelete={() => setBulkDeleteIds(selectedKeys)}
            onClearSelection={clearSelection}
          />
        }
      />

      {/* MOBILE COMPACT CARD LIST (< md) */}
      {!renderDesktopTable && (
        <div className="print:hidden flex flex-col gap-2.5">
          {sortedTransactions.length > 0 && (
            <div className="flex items-center justify-between px-1 py-0.5 text-xs">
              <label className="inline-flex items-center gap-2 cursor-pointer select-none text-zinc-600 dark:text-zinc-400 font-semibold">
                <input
                  type="checkbox"
                  className="sr-only peer"
                  checked={allVisibleSelected}
                  onChange={handleSelectAll}
                />
                <div className="w-4.5 h-4.5 bg-white dark:bg-zinc-900 border-2 border-zinc-300 dark:border-zinc-700 rounded-md peer-checked:bg-indigo-600 peer-checked:border-indigo-600 flex items-center justify-center transition-colors">
                  {allVisibleSelected && <Check className="w-3 h-3 text-white stroke-3" />}
                </div>
                <span>Selecionar todas ({sortedTransactions.length})</span>
              </label>
              <span className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 font-mono-numbers">
                {formatCurrency(displayTotalInstallment)}
              </span>
            </div>
          )}

          {sortedTransactions.length === 0 ? (
            <ExpenseFilteredEmpty mode="mobile" onClearAllFilters={clearAllFilters} />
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
                          style={{ backgroundColor: bucket.dotColor || 'var(--accent-500)' }}
                        />
                        <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate">
                          {bucket.label}
                        </span>
                        <span className="text-[10.5px] font-mono text-zinc-500 dark:text-zinc-400 shrink-0">
                          ({bucket.items.length})
                        </span>
                        {bucket.overdueCount > 0 && (
                          <span className="px-1.5 py-0.5 rounded-md bg-rose-500/15 text-rose-600 dark:text-rose-400 text-[10px] font-semibold shrink-0">
                            {bucket.overdueCount} atras.
                          </span>
                        )}
                      </div>
                      <span className="text-xs font-bold font-mono-numbers text-zinc-900 dark:text-zinc-100 shrink-0">
                        {formatCurrency(bucket.totalAmount)}
                      </span>
                    </button>
                    {!isCollapsed && (
                      <div className="flex flex-col gap-2 pl-2">
                        {bucket.items.map(renderMobileExpenseCard)}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            paginatedTransactions.map(renderMobileExpenseCard)
          )}
        </div>
      )}

      {/* Main Desktop Table Container (md+ & print) */}
      {renderDesktopTable && (
        <div className="w-full bg-(--surface-card) border border-(--border-hairline) rounded-2xl shadow-xs overflow-hidden print:shadow-none print:border-none print:rounded-none">
          <div className="w-full overflow-x-auto print:overflow-visible">
            <table className="w-full text-left text-sm md:text-base border-collapse">
              <ExpenseTableHead
                allVisibleSelected={allVisibleSelected}
                onSelectAll={handleSelectAll}
                sortConfig={sortConfig}
                onRequestSort={requestSort}
              />

              <tbody className="block md:table-row-group text-sm md:text-sm lg:text-base divide-y divide-zinc-100 dark:divide-white/5">
                {sortedTransactions.length === 0 ? (
                  <ExpenseFilteredEmpty mode="desktop" onClearAllFilters={clearAllFilters} />
                ) : groupBy !== 'none' ? (
                  groupedBuckets.map((bucket) => {
                    const isCollapsed = Boolean(collapsedGroups[bucket.key]);
                    return (
                      <Fragment key={bucket.key}>
                        <tr
                          onClick={() => toggleGroupCollapsed(bucket.key)}
                          className="bg-(--surface-subtle) hover:bg-(--surface-elevated) cursor-pointer select-none transition-colors"
                        >
                          <td colSpan={9} className="px-5 py-2.5">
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
                                    style={{ color: bucket.dotColor || 'var(--accent-500)' }}
                                  />
                                )}
                                <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate">
                                  {bucket.label}
                                </span>
                                <span className="px-2 py-0.5 rounded-full text-[10.5px] font-semibold font-mono-numbers bg-black/5 dark:bg-white/8 text-zinc-600 dark:text-zinc-300">
                                  {bucket.items.length} {bucket.items.length === 1 ? 'fatura' : 'faturas'}
                                </span>
                                {bucket.overdueCount > 0 && (
                                  <span className="px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-rose-500/15 text-rose-600 dark:text-rose-400">
                                    {bucket.overdueCount} atrasada{bucket.overdueCount > 1 ? 's' : ''}
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-3 text-[11.5px] font-mono-numbers">
                                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                                  Pago: {formatCurrency(bucket.settledAmount)}
                                </span>
                                <span className="text-amber-600 dark:text-amber-400 font-semibold">
                                  Aberto: {formatCurrency(bucket.pendingAmount)}
                                </span>
                                <span className="text-zinc-900 dark:text-white font-bold">
                                  Total: {formatCurrency(bucket.totalAmount)}
                                </span>
                              </div>
                            </div>
                          </td>
                        </tr>
                        {!isCollapsed && bucket.items.map(renderDesktopExpenseRow)}
                      </Fragment>
                    );
                  })
                ) : (
                  paginatedTransactions.map(renderDesktopExpenseRow)
                )}
              </tbody>

              <tfoot className="bg-(--surface-subtle)/85 border-t border-(--border-hairline) print:bg-transparent print:border-t-2 print:border-zinc-900">
                <tr className="print:text-zinc-900">
                  <td
                    colSpan={5}
                    className="px-4 py-3.5 font-semibold text-zinc-500 dark:text-zinc-400 text-right uppercase tracking-wider text-[11px]"
                  >
                    {hasSelection
                      ? `Faturas (${selectedTransactions.length} selecionadas)`
                      : 'Total Faturas (Despesas)'}
                  </td>
                  <td className="px-4 py-3.5 text-right font-bold text-indigo-600 dark:text-indigo-400 text-sm font-mono-numbers whitespace-nowrap">
                    {formatCurrency(displayTotalInstallment)}
                  </td>
                  <td className="px-4 py-3.5 text-right font-bold text-zinc-900 dark:text-white text-sm font-mono-numbers whitespace-nowrap">
                    <div>{formatCurrency(displayTotalFull)}</div>
                    {displayRemainingInstallmentDebt > 0 && (
                      <div className="text-[10.5px] font-medium text-amber-600 dark:text-amber-400 whitespace-nowrap">
                        Falta: {formatCurrency(displayRemainingInstallmentDebt)}
                      </div>
                    )}
                  </td>
                  <td colSpan={2}></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {groupBy === 'none' && (
        <TablePagination
          totalItems={sortedTransactions.length}
          pageSize={pageSize}
          currentPage={currentPage}
          totalPages={totalPages}
          onPageSizeChange={setPageSize}
          onPageChange={setCurrentPage}
        />
      )}

      {!renderDesktopTable && (
        <ExpenseMobileFooterCard
          hasSelection={hasSelection}
          selectedCount={selectedTransactions.length}
          displayTotalInstallment={displayTotalInstallment}
          displayTotalFull={displayTotalFull}
        />
      )}

      <DeleteConfirmModal
        isOpen={Boolean(deleteTx) || Boolean(bulkDeleteIds && bulkDeleteIds.length > 0)}
        entityLabel="fatura"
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
        entityPluralLabel="fatura"
        selectedCount={selectedTransactions.length}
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

      <PayoffDebtModal
        summary={payoffSummary}
        onClose={() => setPayoffTx(null)}
        onConfirm={(opts) =>
          payoffTx && onPayoffDebt ? onPayoffDebt(payoffTx, opts) : Promise.resolve(false)
        }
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
