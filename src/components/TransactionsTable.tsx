import { useState, useMemo, useCallback } from 'react';
import { AnimatePresence } from 'motion/react';
import { Check, Upload } from 'lucide-react';
import { Transaction } from '../types';
import { formatCurrency, getCurrencySymbol } from '../lib/utils';
import {
  setDayInDateString,
  getTransactionKey,
  getInstallmentPayoffSummary,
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
  onDelete: (id: string) => void;
  onDuplicate: (tx: Transaction) => void;
  onBulkDelete?: (ids: string[]) => void;
  onBulkUpdate?: (ids: string[], updates: Partial<Transaction>) => void;
  onBulkChangeDueDay?: (ids: string[], targetDay: number) => void;
  onBulkImport?: (transactions: Transaction[]) => Promise<boolean | void> | boolean | void;
  onPayoffDebt?: (tx: Transaction, options: PayoffInstallmentOptions) => Promise<boolean>;
  initialFilter?: { status?: string; category?: string; folder?: string };
}

export function TransactionsTable({
  transactions,
  allExpenses,
  onUpdate,
  onDelete,
  onDuplicate,
  onBulkDelete,
  onBulkUpdate,
  onBulkChangeDueDay,
  onBulkImport,
  onPayoffDebt,
  initialFilter,
}: TransactionsTableProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [quickDueDayTxId, setQuickDueDayTxId] = useState<string | null>(null);
  const [deleteTx, setDeleteTx] = useState<Transaction | null>(null);
  const [bulkDeleteIds, setBulkDeleteIds] = useState<string[] | null>(null);
  const [payoffTx, setPayoffTx] = useState<Transaction | null>(null);
  const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);
  const [groupInput, setGroupInput] = useState('');
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);

  const { categories: customCats, accounts: customAccs } = useSettings();
  const isDesktop = useMediaQuery('(min-width: 768px)');
  const isPrint = useMediaQuery('print');
  const renderDesktopTable = isDesktop || isPrint;
  const currencySymbol = getCurrencySymbol();

  // Garante que apenas faturas/despesas apareçam nesta tela (receitas ficam na tela dedicada de Receitas)
  const expenseTransactions = useMemo(
    () => transactions.filter((t) => t.type !== 'income'),
    [transactions]
  );

  const matchesStatus = useCallback(
    (tx: Transaction, status: string) =>
      status === 'all' ? true : status === 'paid' ? Boolean(tx.isPaid) : !tx.isPaid,
    []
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
    initialStatus: 'all',
    externalFilter: initialFilter,
    matchesStatus,
  });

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

  // Pré-computa resumos de quitação por série 1x (elimina O(N × M) dentro do .map() em cada render)
  const rowPayoffBySeries = useMemo(() => {
    const map = new Map<string, ReturnType<typeof getInstallmentPayoffSummary>>();
    if (!onPayoffDebt) return map;
    for (const tx of paginatedTransactions) {
      if (
        tx.isFixed ||
        !tx.totalInstallments ||
        tx.totalInstallments <= 1 ||
        tx.recurrence === 'quitado'
      ) {
        continue;
      }
      const seriesKey =
        tx.recurrence && !['mensal', 'semanal', 'anual', 'quitado'].includes(tx.recurrence)
          ? tx.recurrence
          : tx.id.split('__')[0];
      if (map.has(seriesKey)) continue;
      const info = getInstallmentPayoffSummary(tx, payoffSourceExpenses);
      map.set(seriesKey, info && info.unpaidCount > 0 ? info : null);
    }
    return map;
  }, [onPayoffDebt, paginatedTransactions, payoffSourceExpenses]);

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
    const seriesKey =
      tx.recurrence && !['mensal', 'semanal', 'anual', 'quitado'].includes(tx.recurrence)
        ? tx.recurrence
        : tx.id.split('__')[0];
    return rowPayoffBySeries.get(seriesKey) ?? null;
  };

  // Base metrics calculated across matching search/category/folder filters (apenas faturas/despesas)
  const summaryMetrics = useMemo<ExpenseSummaryMetricsData>(() => {
    let total = 0;
    let paid = 0;
    let pending = 0;
    let paidCount = 0;
    let pendingCount = 0;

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
      }
    }

    const totalCount = paidCount + pendingCount;
    return {
      total,
      paid,
      pending,
      totalCount,
      paidCount,
      pendingCount,
      paidPercentage: total > 0 ? (paid / total) * 100 : 0,
      pendingPercentage: total > 0 ? (pending / total) * 100 : 0,
    };
  }, [baseFilteredItems]);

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

  if (expenseTransactions.length === 0) {
    return (
      <div className="flex flex-col gap-3">
        <ExpenseEmptyState />
        <div className="flex justify-center print:hidden">
          <button
            type="button"
            onClick={() => setIsImportModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#156773]/10 dark:bg-teal-500/15 border border-[#156773]/25 dark:border-teal-400/25 hover:bg-[#156773]/20 dark:hover:bg-teal-500/25 text-[#125560] dark:text-teal-300 text-xs font-bold transition-all cursor-pointer shadow-xs"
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
        sortConfig={sortConfig}
        onSortConfigChange={setSortConfig}
        showMobileFilters={showMobileFilters}
        onToggleMobileFilters={() => setShowMobileFilters((prev) => !prev)}
        customCats={customCats}
        existingGroups={existingGroups}
        hasActiveFilters={hasActiveFilters}
        onClearAllFilters={clearAllFilters}
        onExportCsv={() => exportExpensesToCsv(sortedTransactions)}
        onPrint={() => window.print()}
        onImportStatement={() => setIsImportModalOpen(true)}
        bulkActions={
          <ExpenseBulkActionsBar
            selectedCount={selectedTransactions.length}
            onBulkDueDayChange={handleBulkDueDayChange}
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
          ) : (
            paginatedTransactions.map((tx) => {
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
                  rowPayoff={getRowPayoffInfo(tx)}
                  onToggleSelect={() => handleToggleSelection(txKey)}
                  onOpenQuickDueDay={() => setQuickDueDayTxId(txKey)}
                  onCloseQuickDueDay={() => setQuickDueDayTxId(null)}
                  onStartEdit={() => setEditingId(txKey)}
                  onCancelEdit={() => setEditingId(null)}
                  onSaveEdit={handleSaveEdit}
                  onUpdate={onUpdate}
                  onDuplicate={onDuplicate}
                  onRequestDelete={setDeleteTx}
                  onRequestPayoff={setPayoffTx}
                  onToggleFolderFilter={handleToggleFolderFilter}
                />
              );
            })
          )}
        </div>
      )}

      {/* Main Desktop Table Container (md+ & print) */}
      {renderDesktopTable && (
        <div className="w-full bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl shadow-xs overflow-hidden print:shadow-none print:border-none print:rounded-none">
          <div className="w-full overflow-x-auto print:overflow-visible">
            <table className="w-full text-left text-sm md:text-base border-collapse">
              <ExpenseTableHead
                allVisibleSelected={allVisibleSelected}
                onSelectAll={handleSelectAll}
                sortConfig={sortConfig}
                onRequestSort={requestSort}
              />

              <tbody className="block md:table-row-group text-sm md:text-sm lg:text-base divide-y divide-zinc-100 dark:divide-white/5">
                <AnimatePresence initial={false}>
                  {sortedTransactions.length === 0 ? (
                    <ExpenseFilteredEmpty mode="desktop" onClearAllFilters={clearAllFilters} />
                  ) : (
                    paginatedTransactions.map((tx) => {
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
                          onDuplicate={onDuplicate}
                          onRequestDelete={setDeleteTx}
                          onRequestPayoff={setPayoffTx}
                          onToggleFolderFilter={handleToggleFolderFilter}
                        />
                      );
                    })
                  )}
                </AnimatePresence>
              </tbody>

              <tfoot className="bg-zinc-100/90 dark:bg-[#181b21]/90 border-t border-zinc-200/80 dark:border-white/10 print:bg-transparent print:border-t-2 print:border-zinc-900">
                <tr className="print:text-zinc-900">
                  <td
                    colSpan={5}
                    className="px-6 py-3.5 font-semibold text-zinc-600 dark:text-zinc-300 text-right uppercase tracking-wider text-xs"
                  >
                    {hasSelection
                      ? `Faturas (${selectedTransactions.length} selecionadas):`
                      : 'Total Faturas (Despesas):'}
                  </td>
                  <td className="px-4 py-3.5 font-bold text-indigo-600 dark:text-indigo-400 text-sm font-mono-numbers">
                    {formatCurrency(displayTotalInstallment)}
                  </td>
                  <td className="px-4 py-3.5 font-bold text-zinc-900 dark:text-white text-sm font-mono-numbers">
                    {formatCurrency(displayTotalFull)}
                  </td>
                  <td colSpan={2}></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      <TablePagination
        totalItems={sortedTransactions.length}
        pageSize={pageSize}
        currentPage={currentPage}
        totalPages={totalPages}
        onPageSizeChange={setPageSize}
        onPageChange={setCurrentPage}
      />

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
