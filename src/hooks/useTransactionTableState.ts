import { useState, useMemo, useEffect, useCallback } from 'react';
import { Transaction } from '../types';
import { getTransactionKey } from '../lib/dateUtils';
import { CustomCategory, resolveCategoryKey } from '../lib/settings';

export interface SortConfig {
  key: keyof Transaction;
  direction: 'asc' | 'desc';
}

export interface ExternalTableFilter<TStatus extends string = string> {
  status?: TStatus;
  category?: string;
  folder?: string;
}

export interface UseTransactionTableStateOptions<TStatus extends string = string> {
  items: Transaction[];
  customCats: CustomCategory[];
  initialStatus?: TStatus;
  externalFilter?: ExternalTableFilter<TStatus>;
  matchesStatus: (tx: Transaction, statusFilter: TStatus) => boolean;
  defaultPageSize?: number;
}

export function useTransactionTableState<TStatus extends string = string>({
  items,
  customCats,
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
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [pageSize, setPageSize] = useState<number>(defaultPageSize);
  const [currentPage, setCurrentPage] = useState<number>(1);

  useEffect(() => {
    if (externalFilter) {
      if (externalFilter.category !== undefined) setCategoryFilter(externalFilter.category);
      if (externalFilter.status !== undefined) setStatusFilter(externalFilter.status);
      if (externalFilter.folder !== undefined) setFolderFilter(externalFilter.folder);
    }
  }, [externalFilter]);

  const existingGroups = useMemo(() => {
    const set = new Set<string>();
    items.forEach((t) => {
      if (t.group && t.group.trim()) {
        set.add(t.group.trim());
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [items]);

  const baseFilteredItems = useMemo(() => {
    const normalizedSearch = (searchTerm || '').toLowerCase();
    return items.filter((tx) => {
      const matchesSearch =
        (tx.description || '').toLowerCase().includes(normalizedSearch) ||
        (tx.attachment || '').toLowerCase().includes(normalizedSearch) ||
        (tx.group || '').toLowerCase().includes(normalizedSearch);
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
      return matchesSearch && matchesCategory && matchesFolder;
    });
  }, [items, searchTerm, categoryFilter, folderFilter, customCats]);

  const sortedItems = useMemo(() => {
    const filterableItems = baseFilteredItems.filter((tx) => matchesStatus(tx, statusFilter));
    const sortableItems = [...filterableItems];

    sortableItems.sort((a, b) => {
      const aFixed = Boolean(a.isFixed);
      const bFixed = Boolean(b.isFixed);

      if (aFixed && !bFixed) return -1;
      if (!aFixed && bFixed) return 1;

      if (sortConfig !== null) {
        let aValue: unknown = a[sortConfig.key];
        let bValue: unknown = b[sortConfig.key];

        if (aValue == null) aValue = '';
        if (bValue == null) bValue = '';

        if (typeof aValue === 'boolean' && typeof bValue === 'boolean') {
          return sortConfig.direction === 'asc'
            ? aValue === bValue
              ? 0
              : aValue
                ? -1
                : 1
            : aValue === bValue
              ? 0
              : aValue
                ? 1
                : -1;
        }

        if (typeof aValue === 'number' && typeof bValue === 'number') {
          return sortConfig.direction === 'asc' ? aValue - bValue : bValue - aValue;
        }

        if (typeof aValue === 'string' && typeof bValue === 'string') {
          const aLower = aValue.toLowerCase();
          const bLower = bValue.toLowerCase();
          if (aLower < bLower) return sortConfig.direction === 'asc' ? -1 : 1;
          if (aLower > bLower) return sortConfig.direction === 'asc' ? 1 : -1;
          return 0;
        }

        const aStr = String(aValue);
        const bStr = String(bValue);
        if (aStr < bStr) return sortConfig.direction === 'asc' ? -1 : 1;
        if (aStr > bStr) return sortConfig.direction === 'asc' ? 1 : -1;
      } else {
        if (a.date < b.date) return 1;
        if (a.date > b.date) return -1;
      }
      return 0;
    });

    return sortableItems;
  }, [baseFilteredItems, statusFilter, sortConfig, matchesStatus]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, categoryFilter, statusFilter, folderFilter, sortConfig]);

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
    if (pageSize <= 0) return sortedItems;
    const start = (currentPage - 1) * pageSize;
    return sortedItems.slice(start, start + pageSize);
  }, [sortedItems, currentPage, pageSize]);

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
    searchTerm.trim() || categoryFilter || statusFilter !== 'all' || folderFilter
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
