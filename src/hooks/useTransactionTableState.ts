import { useState, useMemo, useEffect, useCallback } from 'react';
import { Transaction } from '../types';
import { getTransactionKey } from '../lib/dateUtils';
import { getStoredFolders } from '../lib/folders';
import {
  CustomCategory,
  CustomAccount,
  resolveCategoryKey,
  getCategoryLabel,
  getAccountLabel,
} from '../lib/settings';

export interface SortConfig {
  key: keyof Transaction;
  direction: 'asc' | 'desc';
}

export type TransactionKindFilter = 'all' | 'fixed' | 'installment' | 'single';
export type TableGroupBy = 'none' | 'folder' | 'account';

export interface ExternalTableFilter<TStatus extends string = string> {
  status?: TStatus;
  category?: string;
  folder?: string;
  account?: string;
  kind?: TransactionKindFilter;
}

export interface UseTransactionTableStateOptions<TStatus extends string = string> {
  items: Transaction[];
  customCats: CustomCategory[];
  customAccs?: CustomAccount[];
  initialStatus?: TStatus;
  externalFilter?: ExternalTableFilter<TStatus>;
  matchesStatus: (tx: Transaction, statusFilter: TStatus) => boolean;
  defaultPageSize?: number;
}

function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function matchesTransactionKind(
  tx: Transaction,
  kindFilter: TransactionKindFilter
): boolean {
  if (kindFilter === 'all') return true;
  if (kindFilter === 'fixed') return Boolean(tx.isFixed);
  if (kindFilter === 'installment') {
    return !tx.isFixed && Boolean(tx.totalInstallments && tx.totalInstallments > 1);
  }
  return !tx.isFixed && (!tx.totalInstallments || tx.totalInstallments <= 1);
}

export function matchesTransactionSearch(
  tx: Transaction,
  rawQuery: string,
  customCats: CustomCategory[],
  customAccs: CustomAccount[] = []
): boolean {
  const normalized = normalizeSearchText(rawQuery || '');
  if (!normalized) return true;

  const tokens = normalized.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return true;

  const catObj = customCats.find(
    (c) => c.id === tx.category || c.id === resolveCategoryKey(tx.category, customCats)
  );
  const categoryLabel = catObj?.label || getCategoryLabel(tx.category || 'outros');

  const accObj = tx.account ? customAccs.find((a) => a.id === tx.account) : undefined;
  const accountLabel = tx.account ? accObj?.label || getAccountLabel(tx.account) : '';

  const amountVal = Number.isFinite(tx.amount) ? Math.abs(tx.amount) : 0;
  const totalVal =
    tx.totalAmount && Number.isFinite(tx.totalAmount) ? Math.abs(tx.totalAmount) : amountVal;

  const amountStrings = [
    amountVal.toFixed(2),
    amountVal.toFixed(2).replace('.', ','),
    String(Math.round(amountVal)),
    totalVal !== amountVal ? totalVal.toFixed(2) : '',
    totalVal !== amountVal ? totalVal.toFixed(2).replace('.', ',') : '',
  ];

  const haystack = normalizeSearchText(
    [
      tx.description || '',
      tx.attachment || '',
      tx.group || '',
      tx.category || '',
      categoryLabel,
      tx.account || '',
      accountLabel,
      ...amountStrings,
    ].join(' ')
  );

  return tokens.every((token) => haystack.includes(token));
}

export function compareTransactions(
  a: Transaction,
  b: Transaction,
  sortConfig: SortConfig | null
): number {
  if (sortConfig === null) {
    const aFixed = Boolean(a.isFixed);
    const bFixed = Boolean(b.isFixed);
    if (aFixed && !bFixed) return -1;
    if (!aFixed && bFixed) return 1;
    if (a.date < b.date) return 1;
    if (a.date > b.date) return -1;
    return 0;
  }

  let aValue: unknown = a[sortConfig.key];
  let bValue: unknown = b[sortConfig.key];

  if (aValue == null) aValue = '';
  if (bValue == null) bValue = '';

  let cmp = 0;
  if (typeof aValue === 'boolean' && typeof bValue === 'boolean') {
    cmp = aValue === bValue ? 0 : aValue ? -1 : 1;
  } else if (typeof aValue === 'number' && typeof bValue === 'number') {
    cmp = aValue - bValue;
  } else if (typeof aValue === 'string' && typeof bValue === 'string') {
    const aLower = aValue.toLowerCase();
    const bLower = bValue.toLowerCase();
    cmp = aLower < bLower ? -1 : aLower > bLower ? 1 : 0;
  } else {
    const aStr = String(aValue);
    const bStr = String(bValue);
    cmp = aStr < bStr ? -1 : aStr > bStr ? 1 : 0;
  }

  if (cmp !== 0) {
    return sortConfig.direction === 'asc' ? cmp : -cmp;
  }

  if (a.date < b.date) return 1;
  if (a.date > b.date) return -1;
  return 0;
}

export function useTransactionTableState<TStatus extends string = string>({
  items,
  customCats,
  customAccs = [],
  initialStatus = 'all' as TStatus,
  externalFilter,
  matchesStatus,
  defaultPageSize = 25,
}: UseTransactionTableStateOptions<TStatus>) {
  const [sortConfig, setSortConfig] = useState<SortConfig | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState(externalFilter?.category || '');
  const [statusFilter, setStatusFilter] = useState<TStatus>(
    (externalFilter?.status as TStatus | undefined) || initialStatus
  );
  const [folderFilter, setFolderFilter] = useState(externalFilter?.folder || '');
  const [accountFilter, setAccountFilter] = useState(externalFilter?.account || '');
  const [kindFilter, setKindFilter] = useState<TransactionKindFilter>(
    externalFilter?.kind || 'all'
  );
  const [groupBy, setGroupBy] = useState<TableGroupBy>('none');
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [pageSize, setPageSize] = useState<number>(defaultPageSize);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [storedFolders, setStoredFolders] = useState<string[]>(() => getStoredFolders());

  useEffect(() => {
    const refreshFolders = () => setStoredFolders(getStoredFolders());
    window.addEventListener('folders-updated', refreshFolders);
    window.addEventListener('session-updated', refreshFolders);
    return () => {
      window.removeEventListener('folders-updated', refreshFolders);
      window.removeEventListener('session-updated', refreshFolders);
    };
  }, []);

  useEffect(() => {
    if (externalFilter) {
      if (externalFilter.category !== undefined) setCategoryFilter(externalFilter.category);
      if (externalFilter.status !== undefined) setStatusFilter(externalFilter.status);
      if (externalFilter.folder !== undefined) setFolderFilter(externalFilter.folder);
      if (externalFilter.account !== undefined) setAccountFilter(externalFilter.account);
      if (externalFilter.kind !== undefined) setKindFilter(externalFilter.kind);
    }
  }, [externalFilter]);

  const existingGroups = useMemo(() => {
    const set = new Set<string>();
    storedFolders.forEach((folder) => {
      if (folder && folder.trim()) {
        set.add(folder.trim());
      }
    });
    items.forEach((t) => {
      if (t.group && t.group.trim()) {
        set.add(t.group.trim());
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [items, storedFolders]);

  const baseFilteredItems = useMemo(() => {
    return items.filter((tx) => {
      const matchesSearch = matchesTransactionSearch(tx, searchTerm, customCats, customAccs);
      const matchesCategory =
        categoryFilter === '' ||
        tx.category === categoryFilter ||
        resolveCategoryKey(tx.category, customCats) === categoryFilter;
      const matchesFolder =
        folderFilter === ''
          ? true
          : folderFilter === '__none__'
            ? !tx.group
            : tx.group === folderFilter;
      const matchesAccount =
        accountFilter === ''
          ? true
          : accountFilter === '__none__'
            ? !tx.account
            : tx.account === accountFilter;
      const matchesKind = matchesTransactionKind(tx, kindFilter);
      return matchesSearch && matchesCategory && matchesFolder && matchesAccount && matchesKind;
    });
  }, [items, searchTerm, categoryFilter, folderFilter, accountFilter, kindFilter, customCats, customAccs]);

  const sortedItems = useMemo(() => {
    const filterableItems = baseFilteredItems.filter((tx) => matchesStatus(tx, statusFilter));
    return [...filterableItems].sort((a, b) => compareTransactions(a, b, sortConfig));
  }, [baseFilteredItems, statusFilter, sortConfig, matchesStatus]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, categoryFilter, statusFilter, folderFilter, accountFilter, kindFilter, sortConfig]);

  const totalPages = Math.max(1, Math.ceil(sortedItems.length / (pageSize > 0 ? pageSize : 1)));

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  useEffect(() => {
    const validKeys = new Set(sortedItems.map(getTransactionKey));
    setSelectedIds((prev) => {
      if (prev.size === 0) return prev;
      let changed = false;
      const next = new Set<string>();
      prev.forEach((k) => {
        if (validKeys.has(k)) next.add(k);
        else changed = true;
      });
      return changed ? next : prev;
    });
  }, [sortedItems]);

  const paginatedItems = useMemo(() => {
    if (pageSize <= 0 || groupBy !== 'none') return sortedItems;
    const start = (currentPage - 1) * pageSize;
    return sortedItems.slice(start, start + pageSize);
  }, [sortedItems, currentPage, pageSize, groupBy]);

  const selectedItems = useMemo(() => {
    return sortedItems.filter((tx) => selectedIds.has(getTransactionKey(tx)));
  }, [sortedItems, selectedIds]);

  const selectedKeys = useMemo(
    () => selectedItems.map(getTransactionKey),
    [selectedItems]
  );

  const hasSelection = selectedItems.length > 0;
  const allVisibleSelected =
    sortedItems.length > 0 && selectedItems.length === sortedItems.length;
  const targetRows = hasSelection ? selectedItems : sortedItems;

  const hasActiveFilters = Boolean(
    searchTerm.trim() ||
      categoryFilter ||
      statusFilter !== 'all' ||
      folderFilter ||
      accountFilter ||
      kindFilter !== 'all'
  );

  const requestSort = useCallback((key: keyof Transaction) => {
    setSortConfig((prev) => {
      let direction: 'asc' | 'desc' = 'asc';
      if (prev && prev.key === key && prev.direction === 'asc') {
        direction = 'desc';
      }
      return { key, direction };
    });
  }, []);

  const handleToggleSelection = useCallback((txKey: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(txKey)) {
        next.delete(txKey);
      } else {
        next.add(txKey);
      }
      return next;
    });
  }, []);

  const handleSelectAll = useCallback(() => {
    if (selectedItems.length === sortedItems.length && sortedItems.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(sortedItems.map(getTransactionKey)));
    }
  }, [selectedItems.length, sortedItems]);

  const clearSelection = useCallback(() => {
    setSelectedIds(new Set());
  }, []);

  const clearAllFilters = useCallback(() => {
    setSearchTerm('');
    setCategoryFilter('');
    setStatusFilter('all' as TStatus);
    setFolderFilter('');
    setAccountFilter('');
    setKindFilter('all');
  }, []);

  return {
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
    sortedItems,
    paginatedItems,
    pageSize,
    setPageSize,
    currentPage,
    setCurrentPage,
    totalPages,
    selectedIds,
    setSelectedIds,
    selectedItems,
    selectedKeys,
    hasSelection,
    allVisibleSelected,
    targetRows,
    hasActiveFilters,
    handleToggleSelection,
    handleSelectAll,
    clearSelection,
    clearAllFilters,
  };
}
