import { useState, useMemo, useEffect } from 'react';
import { Transaction } from '../types';
import { formatCurrency, getCurrencySymbol } from '../lib/utils';
import { isSafeRasterDataImage, getSafeExternalUrl, openSafeImagePreview, downloadCsv } from '../lib/safeLinks';
import { setDayInDateString, getDayFromDateString, isIncomeDue, getTransactionKey } from '../lib/dateUtils';
import { useSettings, getCategoryLabel, getAccountLabel, resolveCategoryKey } from '../lib/settings';
import { getCategoryIcon, formatFullDate } from '../lib/categoryIcons';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { CustomSelect } from './ui/CustomSelect';
import { TablePagination } from './tables/TablePagination';
import { DeleteConfirmModal } from './tables/DeleteConfirmModal';
import { FolderAssignModal } from './tables/FolderAssignModal';
import {
  ArrowUpDown, ArrowDown, ArrowUp, Pencil, Trash2,
  Check, X, Search, Filter, SlidersHorizontal, Download, Printer, Plus, Copy, CheckCircle2,
  Clock, TrendingUp, CreditCard, RotateCcw, Paperclip, ExternalLink,
  Folder, FolderPlus, Calendar, Repeat, Wallet
} from 'lucide-react';

const DAY_OPTIONS = Array.from({ length: 31 }, (_, i) => ({
  value: i + 1,
  label: `Dia ${String(i + 1).padStart(2, '0')}`,
}));

interface IncomesTableProps {
  incomes: Transaction[];
  onUpdate: (tx: Transaction) => void;
  onDelete: (id: string) => void;
  onDuplicate: (tx: Transaction) => void;
  onBulkDelete?: (ids: string[]) => void;
  onBulkUpdate?: (ids: string[], updates: Partial<Transaction>) => void;
  onOpenNewIncome?: () => void;
}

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
  const [sortConfig, setSortConfig] = useState<{ key: keyof Transaction; direction: 'asc' | 'desc' } | null>(null);
  const [deleteTx, setDeleteTx] = useState<Transaction | null>(null);
  const [bulkDeleteIds, setBulkDeleteIds] = useState<string[] | null>(null);

  const { categories: customCats, accounts: customAccs } = useSettings();

  // Search and Filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'due' | 'upcoming'>('all');
  const [folderFilter, setFolderFilter] = useState('');
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  // Group / Folder Modal State
  const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);
  const [groupInput, setGroupInput] = useState('');

  const existingGroups = useMemo(() => {
    const set = new Set<string>();
    incomes.forEach(t => {
      if (t.group && t.group.trim()) {
        set.add(t.group.trim());
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [incomes]);

  // Selection state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const isDesktop = useMediaQuery('(min-width: 768px)');
  const isPrint = useMediaQuery('print');
  const renderDesktopTable = isDesktop || isPrint;
  const currencySymbol = getCurrencySymbol();

  // Edited state
  const [editDate, setEditDate] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [editIsFixed, setEditIsFixed] = useState(false);
  const [editAccount, setEditAccount] = useState('');
  const [editAttachment, setEditAttachment] = useState('');
  const [editGroup, setEditGroup] = useState('');
  const [editIsPaid, setEditIsPaid] = useState(true);
  const [editError, setEditError] = useState<string | null>(null);

  const handleEditClick = (tx: Transaction) => {
    setEditingId(getTransactionKey(tx));
    setEditError(null);
    setEditDate(tx.date);
    setEditDescription(tx.description);
    setEditCategory(resolveCategoryKey(tx.category, customCats));
    setEditAmount(tx.amount.toFixed(2));
    setEditIsFixed(tx.isFixed || false);
    setEditAccount(tx.account || '');
    setEditAttachment(tx.attachment || '');
    setEditGroup(tx.group || '');
    setEditIsPaid(tx.isPaid !== false);
  };

  const handleSave = (tx: Transaction) => {
    const updatedAmount = parseFloat(editAmount.replace(',', '.'));
    if (!editDescription.trim()) {
      setEditError('Informe uma descrição válida.');
      return;
    }
    if (!editDate) {
      setEditError('Informe uma data válida.');
      return;
    }
    if (isNaN(updatedAmount) || updatedAmount <= 0) {
      setEditError('Informe um valor maior que zero.');
      return;
    }

    const roundedAmount = Number(updatedAmount.toFixed(2));
    const payload: Transaction = {
      ...tx,
      type: 'income',
      date: editDate,
      description: editDescription.trim(),
      category: editCategory,
      amount: roundedAmount,
      totalAmount: roundedAmount,
      isFixed: editIsFixed,
      account: editAccount || '',
      attachment: editAttachment.trim(),
      group: editGroup.trim(),
      isPaid: editIsPaid,
    };

    setEditError(null);
    onUpdate(payload);
    setEditingId(null);
  };

  const handleToggleSelection = (txKey: string) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(txKey)) {
      newSet.delete(txKey);
    } else {
      newSet.add(txKey);
    }
    setSelectedIds(newSet);
  };

  const sortedIncomes = useMemo(() => {
    const filterableItems = incomes.filter(tx => {
      const matchesSearch =
        (tx.description || '').toLowerCase().includes((searchTerm || '').toLowerCase()) ||
        (tx.attachment || '').toLowerCase().includes((searchTerm || '').toLowerCase()) ||
        (tx.group || '').toLowerCase().includes((searchTerm || '').toLowerCase());
      const matchesCategory =
        categoryFilter === '' ||
        tx.category === categoryFilter ||
        resolveCategoryKey(tx.category, customCats) === categoryFilter;
      const due = isIncomeDue(tx);
      const matchesStatus =
        statusFilter === 'all'
          ? true
          : statusFilter === 'due'
            ? due
            : !due;
      const matchesFolder =
        folderFilter === ''
          ? true
          : folderFilter === '__none__'
            ? !tx.group
            : tx.group === folderFilter;
      return matchesSearch && matchesCategory && matchesStatus && matchesFolder;
    });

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
            ? (aValue === bValue ? 0 : aValue ? -1 : 1)
            : (aValue === bValue ? 0 : aValue ? 1 : -1);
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
      } else {
        if (a.date < b.date) return 1;
        if (a.date > b.date) return -1;
      }
      return 0;
    });

    return sortableItems;
  }, [incomes, sortConfig, searchTerm, categoryFilter, statusFilter, folderFilter, customCats]);

  const handleSelectAll = () => {
    if (selectedIncomes.length === sortedIncomes.length && sortedIncomes.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(sortedIncomes.map(getTransactionKey)));
    }
  };

  const handleExportCSV = () => {
    if (sortedIncomes.length === 0) return;
    const headers = ['Data', 'Descrição', 'Categoria', 'Conta', 'Pasta', 'Valor', 'Status'];
    const rows = sortedIncomes.map(tx => {
      const due = isIncomeDue(tx);
      const statusText = !due ? 'A Vencer' : tx.isPaid ? 'Recebido' : 'Vencida / A Receber';
      return [
        formatFullDate(tx.date),
        tx.description,
        getCategoryLabel(tx.category),
        tx.account ? getAccountLabel(tx.account) : '-',
        tx.group || '-',
        tx.amount.toFixed(2).replace('.', ','),
        statusText,
      ];
    });
    downloadCsv(`receitas_${new Date().getTime()}.csv`, headers, rows);
  };

  const requestSort = (key: keyof Transaction) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const renderSortIcon = (columnKey: keyof Transaction) => {
    if (!sortConfig || sortConfig.key !== columnKey) {
      return <ArrowUpDown className="w-3.5 h-3.5 ml-1.5 inline-block opacity-40 group-hover:opacity-100 transition-opacity text-zinc-400" />;
    }
    return sortConfig.direction === 'asc'
      ? <ArrowUp className="w-3.5 h-3.5 ml-1.5 inline-block text-emerald-600 dark:text-emerald-400" />
      : <ArrowDown className="w-3.5 h-3.5 ml-1.5 inline-block text-emerald-600 dark:text-emerald-400" />;
  };

  // Summary metrics calculated across matching search/category/folder filters
  const summaryMetrics = useMemo(() => {
    const baseItems = incomes.filter(tx => {
      const matchesSearch =
        (tx.description || '').toLowerCase().includes((searchTerm || '').toLowerCase()) ||
        (tx.attachment || '').toLowerCase().includes((searchTerm || '').toLowerCase()) ||
        (tx.group || '').toLowerCase().includes((searchTerm || '').toLowerCase());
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

    let dueTotal = 0;
    let dueCount = 0;
    let upcomingTotal = 0;
    let upcomingCount = 0;
    let fixedCount = 0;

    for (const tx of baseItems) {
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
    const totalCount = baseItems.length;
    const duePercentage = expectedTotal > 0 ? (dueTotal / expectedTotal) * 100 : 0;
    const upcomingPercentage = expectedTotal > 0 ? (upcomingTotal / expectedTotal) * 100 : 0;

    return {
      dueTotal,
      dueCount,
      upcomingTotal,
      upcomingCount,
      expectedTotal,
      totalCount,
      fixedCount,
      duePercentage,
      upcomingPercentage,
    };
  }, [incomes, searchTerm, categoryFilter, folderFilter, customCats]);

  const [pageSize, setPageSize] = useState<number>(25);
  const [currentPage, setCurrentPage] = useState<number>(1);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, categoryFilter, statusFilter, folderFilter, sortConfig]);

  const totalPages = Math.max(1, Math.ceil(sortedIncomes.length / (pageSize > 0 ? pageSize : 1)));

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  useEffect(() => {
    const validKeys = new Set(sortedIncomes.map(getTransactionKey));
    setSelectedIds(prev => {
      if (prev.size === 0) return prev;
      let changed = false;
      const next = new Set<string>();
      prev.forEach(k => {
        if (validKeys.has(k)) next.add(k);
        else changed = true;
      });
      return changed ? next : prev;
    });
  }, [sortedIncomes]);

  const paginatedIncomes = useMemo(() => {
    if (pageSize <= 0) return sortedIncomes;
    const start = (currentPage - 1) * pageSize;
    return sortedIncomes.slice(start, start + pageSize);
  }, [sortedIncomes, currentPage, pageSize]);

  const selectedIncomes = useMemo(() => {
    return sortedIncomes.filter(tx => selectedIds.has(getTransactionKey(tx)));
  }, [sortedIncomes, selectedIds]);

  const selectedKeys = useMemo(
    () => selectedIncomes.map(getTransactionKey),
    [selectedIncomes]
  );

  const singleBulkDescription = useMemo(() => {
    if (!bulkDeleteIds || bulkDeleteIds.length !== 1) return '';
    const targetKey = bulkDeleteIds[0];
    return sortedIncomes.find(tx => getTransactionKey(tx) === targetKey)?.description || '';
  }, [bulkDeleteIds, sortedIncomes]);

  const hasSelection = selectedIncomes.length > 0;
  const allVisibleSelected = sortedIncomes.length > 0 && selectedIncomes.length === sortedIncomes.length;
  const targetRows = hasSelection ? selectedIncomes : sortedIncomes;

  const displayDueTotal = targetRows
    .filter(tx => isIncomeDue(tx))
    .reduce((acc, tx) => acc + (tx.amount || 0), 0);

  const displayUpcomingTotal = targetRows
    .filter(tx => !isIncomeDue(tx))
    .reduce((acc, tx) => acc + (tx.amount || 0), 0);

  const hasActiveFilters = Boolean(searchTerm.trim() || categoryFilter || statusFilter !== 'all' || folderFilter);

  const clearAllFilters = () => {
    setSearchTerm('');
    setCategoryFilter('');
    setStatusFilter('all');
    setFolderFilter('');
  };

  if (incomes.length === 0) {
    return (
      <div className="bg-white dark:bg-[#13151a] border border-dashed border-zinc-300 dark:border-[#2a2e38] rounded-2xl p-12 text-center transition-colors flex flex-col items-center justify-center min-h-80 mt-4">
        <div className="w-14 h-14 bg-emerald-500/10 rounded-xl flex items-center justify-center mb-5 border border-emerald-500/20">
          <TrendingUp className="w-7 h-7 text-emerald-600 dark:text-emerald-400 stroke-[1.8]" />
        </div>
        <h3 className="text-zinc-900 dark:text-zinc-100 text-xl font-bold tracking-tight mb-2">
          Nenhuma receita neste período
        </h3>
        <p className="text-zinc-500 dark:text-zinc-400 text-xs sm:text-sm max-w-md mx-auto font-medium leading-relaxed mb-6">
          Cadastre seus salários, rendimentos, freelas ou entradas recorrentes. Receitas agendadas só entram na soma quando vencerem na data definida.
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

  return (
    <div className="w-full flex flex-col gap-4 print:block print:bg-white print:text-black">
      {/* Print Header */}
      <div className="hidden print:flex flex-col items-center justify-center border-b-2 border-zinc-900 pb-4 mb-6">
        <h1 className="text-2xl font-bold uppercase tracking-widest text-zinc-900">Relatório de Receitas</h1>
        <p className="text-sm font-medium text-zinc-600 mt-1">
          Gerado em: {new Date().toLocaleDateString('pt-BR')} às {new Date().toLocaleTimeString('pt-BR')}
        </p>
      </div>

      {/* Quick Summary Cards (3 Interactive Cards) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3.5 print:hidden">
        {/* Card 1: Receitas Recebidas / Vencidas */}
        <div
          role="button"
          tabIndex={0}
          aria-pressed={statusFilter === 'due'}
          onClick={() => setStatusFilter(statusFilter === 'due' ? 'all' : 'due')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setStatusFilter(statusFilter === 'due' ? 'all' : 'due');
            }
          }}
          className={`card-hover-fx bg-white dark:bg-[#13151a] border rounded-2xl p-3.5 sm:p-5 flex flex-col justify-between group cursor-pointer shadow-2xs ${
            statusFilter === 'due'
              ? 'border-emerald-500 ring-2 ring-emerald-500/15'
              : 'border-zinc-200 dark:border-[#242730]'
          }`}
          title="Filtrar apenas receitas já vencidas / recebidas"
        >
          <div>
            <div className="flex items-center justify-between gap-1.5 mb-1.5 sm:mb-2">
              <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 truncate">Recebidas</p>
              <span className="text-[10px] sm:text-[11px] font-medium text-emerald-700 dark:text-emerald-400 font-mono-numbers shrink-0">
                {summaryMetrics.dueCount} ({summaryMetrics.duePercentage.toFixed(0)}%)
              </span>
            </div>
            <p className="text-base sm:text-2xl font-semibold text-emerald-600 dark:text-emerald-400 font-mono-numbers tracking-tight truncate">
              +{formatCurrency(summaryMetrics.dueTotal)}
            </p>
          </div>
          <div className="mt-2.5 sm:mt-3.5 pt-2 sm:pt-2.5 border-t border-zinc-100 dark:border-[#20232b] space-y-1.5 sm:space-y-2">
            <div className="w-full h-1.5 bg-zinc-100 dark:bg-[#22252e] rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, summaryMetrics.duePercentage)}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400">
              <span className="truncate">No saldo</span>
              <span className={`font-medium shrink-0 ml-1 ${statusFilter === 'due' ? 'text-emerald-600 dark:text-emerald-400' : 'text-zinc-600 dark:text-zinc-300'}`}>
                {statusFilter === 'due' ? 'Ativo' : 'Filtrar'}
              </span>
            </div>
          </div>
        </div>

        {/* Card 2: Receitas A Vencer */}
        <div
          role="button"
          tabIndex={0}
          aria-pressed={statusFilter === 'upcoming'}
          onClick={() => setStatusFilter(statusFilter === 'upcoming' ? 'all' : 'upcoming')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setStatusFilter(statusFilter === 'upcoming' ? 'all' : 'upcoming');
            }
          }}
          className={`card-hover-fx bg-white dark:bg-[#13151a] border rounded-2xl p-3.5 sm:p-5 flex flex-col justify-between group cursor-pointer shadow-2xs ${
            statusFilter === 'upcoming'
              ? 'border-sky-500 ring-2 ring-sky-500/15'
              : 'border-zinc-200 dark:border-[#242730]'
          }`}
          title="Filtrar apenas receitas futuras que ainda vão vencer"
        >
          <div>
            <div className="flex items-center justify-between gap-1.5 mb-1.5 sm:mb-2">
              <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 truncate">A vencer</p>
              <span className="text-[10px] sm:text-[11px] font-medium text-sky-700 dark:text-sky-400 font-mono-numbers shrink-0">
                {summaryMetrics.upcomingCount} ({summaryMetrics.upcomingPercentage.toFixed(0)}%)
              </span>
            </div>
            <p className="text-base sm:text-2xl font-semibold text-sky-600 dark:text-sky-400 font-mono-numbers tracking-tight truncate">
              +{formatCurrency(summaryMetrics.upcomingTotal)}
            </p>
          </div>
          <div className="mt-2.5 sm:mt-3.5 pt-2 sm:pt-2.5 border-t border-zinc-100 dark:border-[#20232b] space-y-1.5 sm:space-y-2">
            <div className="w-full h-1.5 bg-zinc-100 dark:bg-[#22252e] rounded-full overflow-hidden">
              <div
                className="h-full bg-sky-500 rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, summaryMetrics.upcomingPercentage)}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400">
              <span className="truncate">Agendadas</span>
              <span className={`font-medium shrink-0 ml-1 ${statusFilter === 'upcoming' ? 'text-sky-600 dark:text-sky-400' : 'text-zinc-600 dark:text-zinc-300'}`}>
                {statusFilter === 'upcoming' ? 'Ativo' : 'Filtrar'}
              </span>
            </div>
          </div>
        </div>

        {/* Card 3: Total Previsto no Período */}
        <div
          role="button"
          tabIndex={0}
          aria-pressed={statusFilter === 'all'}
          onClick={() => setStatusFilter('all')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setStatusFilter('all');
            }
          }}
          className={`col-span-2 sm:col-span-1 card-hover-fx bg-white dark:bg-[#13151a] border rounded-2xl p-3.5 sm:p-5 flex flex-col justify-between group cursor-pointer shadow-2xs ${
            statusFilter === 'all'
              ? 'border-teal-500 ring-2 ring-teal-500/15'
              : 'border-zinc-200 dark:border-[#242730]'
          }`}
          title="Exibir todas as receitas do período"
        >
          <div className="flex sm:block items-baseline justify-between gap-2">
            <div className="flex items-center justify-between gap-2 sm:mb-2">
              <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Total previsto no período</p>
              <span className="hidden sm:inline text-[11px] font-medium text-zinc-400 dark:text-zinc-500 font-mono-numbers">
                {summaryMetrics.totalCount} {summaryMetrics.totalCount === 1 ? 'entrada' : 'entradas'}
              </span>
            </div>
            <p className="text-xl sm:text-2xl font-semibold text-zinc-900 dark:text-zinc-100 font-mono-numbers tracking-tight">
              +{formatCurrency(summaryMetrics.expectedTotal)}
            </p>
          </div>
          <div className="mt-2 sm:mt-3.5 pt-2 sm:pt-2.5 border-t border-zinc-100 dark:border-[#20232b] flex items-center justify-between text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400">
            <span>
              {summaryMetrics.fixedCount > 0
                ? `${summaryMetrics.fixedCount} recorrente${summaryMetrics.fixedCount !== 1 ? 's' : ''} (${summaryMetrics.totalCount} total)`
                : `${summaryMetrics.totalCount} entrada${summaryMetrics.totalCount !== 1 ? 's' : ''} no período`}
            </span>
            <span className={`font-medium ${statusFilter === 'all' ? 'text-teal-600 dark:text-teal-400' : 'text-zinc-600 dark:text-zinc-300'}`}>
              {statusFilter === 'all' ? 'Todas' : 'Mostrar todas'}
            </span>
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl p-3 sm:p-4 flex flex-col gap-2.5 sm:gap-3 print:hidden shadow-xs">
        <div className="flex flex-col lg:flex-row gap-2.5 sm:gap-3 justify-between items-stretch lg:items-center">
          <div className="flex flex-col sm:flex-row flex-wrap gap-2.5 flex-1">
            <div className="flex items-center gap-2 flex-1 sm:max-w-72">
              <div className="relative flex-1 min-w-0">
                <Search className="absolute left-3 top-2.5 w-4 h-4 text-zinc-400 dark:text-zinc-500 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Buscar receita, pasta..."
                  className="w-full bg-zinc-50 dark:bg-[#181b21] border border-zinc-300 dark:border-[#2f333e] rounded-xl pl-9 pr-8 py-2 text-xs font-bold text-zinc-800 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 dark:focus:border-emerald-500 outline-none transition-all shadow-xs"
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                />
                {searchTerm && (
                  <button
                    onClick={() => setSearchTerm('')}
                    className="absolute right-2.5 top-2.5 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 p-0.5 cursor-pointer"
                    title="Limpar busca"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setShowMobileFilters(prev => !prev)}
                className={`sm:hidden flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer shrink-0 ${
                  showMobileFilters || categoryFilter || statusFilter !== 'all' || folderFilter
                    ? 'bg-emerald-600 text-white border-emerald-500 shadow-xs'
                    : 'bg-zinc-50 dark:bg-[#1c2028] border-zinc-200 dark:border-[#2f333e] text-zinc-700 dark:text-zinc-200'
                }`}
                aria-label="Filtros e ordenação"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Filtros</span>
              </button>

              <button
                type="button"
                onClick={handleExportCSV}
                className="sm:hidden p-2 rounded-xl bg-zinc-50 dark:bg-[#1c2028] border border-zinc-200 dark:border-[#2f333e] text-zinc-600 dark:text-zinc-300 cursor-pointer shrink-0"
                title="Exportar CSV"
              >
                <Download className="w-4 h-4" />
              </button>
            </div>

            <div className={`${showMobileFilters ? 'grid grid-cols-2 gap-2' : 'hidden'} sm:flex sm:flex-wrap sm:items-center sm:gap-2.5`}>
              <div className="col-span-2 sm:col-span-1 sm:w-52">
                <CustomSelect
                  value={categoryFilter}
                  onChange={val => setCategoryFilter(val)}
                  icon={<Filter className="w-3.5 h-3.5 text-emerald-500" />}
                  size="sm"
                  className="w-full"
                  menuMinWidth={210}
                  options={[
                    { value: '', label: 'Todas as categorias', dotColor: '#94a3b8' },
                    ...customCats.map(cat => ({
                      value: cat.id,
                      label: cat.label,
                      dotColor: cat.color,
                    })),
                  ]}
                />
              </div>

              <div className="sm:w-44">
                <CustomSelect
                  value={statusFilter}
                  onChange={val => setStatusFilter(val as 'all' | 'due' | 'upcoming')}
                  size="sm"
                  className="w-full"
                  menuMinWidth={185}
                  options={[
                    { value: 'all', label: 'Status: Todos', dotColor: '#14b8a6' },
                    { value: 'due', label: 'Status: Recebidas', dotColor: '#10b981' },
                    { value: 'upcoming', label: 'Status: A Vencer', dotColor: '#0ea5e9' },
                  ]}
                />
              </div>

              <div className="md:hidden sm:w-44">
                <CustomSelect
                  value={sortConfig ? `${sortConfig.key}:${sortConfig.direction}` : 'date:desc'}
                  onChange={val => {
                    const [key, direction] = val.split(':') as [keyof Transaction, 'asc' | 'desc'];
                    setSortConfig({ key, direction });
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
                <div className="col-span-2 sm:col-span-1 sm:w-48">
                  <CustomSelect
                    value={folderFilter}
                    onChange={val => setFolderFilter(val)}
                    icon={<Folder className="w-3.5 h-3.5 text-violet-500" />}
                    size="sm"
                    className="w-full"
                    menuMinWidth={195}
                    options={[
                      { value: '', label: 'Todas as pastas', dotColor: '#94a3b8' },
                      { value: '__none__', label: 'Sem pasta', dotColor: '#64748b' },
                      ...existingGroups.map(grp => ({
                        value: grp,
                        label: grp,
                        dotColor: '#8b5cf6',
                      })),
                    ]}
                  />
                </div>
              )}

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/20 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap"
                  title="Limpar todos os filtros"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Limpar</span>
                </button>
              )}
            </div>
          </div>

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
            <button
              type="button"
              onClick={handleExportCSV}
              className="p-2 rounded-xl bg-zinc-50 dark:bg-zinc-800/80 border border-zinc-200 dark:border-[#2f333e] text-zinc-600 dark:text-zinc-300 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer"
              title="Exportar CSV"
            >
              <Download className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="p-2 rounded-xl bg-zinc-50 dark:bg-zinc-800/80 border border-zinc-200 dark:border-[#2f333e] text-zinc-600 dark:text-zinc-300 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer"
              title="Imprimir"
            >
              <Printer className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Bulk Actions Bar */}
        {hasSelection && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-zinc-100 dark:border-[#242730]">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30">
                {selectedIncomes.length} selecionada{selectedIncomes.length !== 1 ? 's' : ''}
              </span>
              <button
                type="button"
                onClick={() => setSelectedIds(new Set())}
                className="text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 underline text-[11px] font-bold cursor-pointer"
              >
                Desmarcar todas
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onBulkUpdate?.(selectedKeys, { isPaid: true });
                  setSelectedIds(new Set());
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 text-xs font-bold transition-all cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Marcar Recebido</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onBulkUpdate?.(selectedKeys, { isPaid: false });
                  setSelectedIds(new Set());
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-xs font-bold transition-all cursor-pointer"
              >
                <Clock className="w-3.5 h-3.5" />
                <span>Marcar A Receber</span>
              </button>
              <button
                type="button"
                onClick={() => setIsGroupModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-500/15 hover:bg-violet-500/25 text-violet-700 dark:text-violet-300 border border-violet-500/30 text-xs font-bold transition-all cursor-pointer"
              >
                <FolderPlus className="w-3.5 h-3.5" />
                <span>Pasta</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setBulkDeleteIds(selectedKeys);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-700 dark:text-rose-300 border border-rose-500/30 text-xs font-bold transition-all cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Excluir</span>
              </button>
            </div>
          </div>
        )}
      </div>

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
                {allVisibleSelected && (
                  <Check className="w-3 h-3 text-white stroke-3" />
                )}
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
            const isEditing = editingId === txKey;
            const isSelected = selectedIds.has(txKey);
            const due = isIncomeDue(tx);

            return (
              <div
                key={txKey}
                className={`rounded-2xl border transition-all overflow-hidden ${
                  isSelected
                    ? 'bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-400 dark:border-emerald-500/50'
                    : 'bg-white dark:bg-[#13151a] border-zinc-200 dark:border-[#242730]'
                } ${tx.isFixed ? 'border-l-4 border-l-purple-500' : ''}`}
              >
                {isEditing ? (
                  <div className="p-4 space-y-3 bg-emerald-50/30 dark:bg-emerald-950/15">
                    {editError && (
                      <div role="alert" className="px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/50 text-xs font-semibold text-rose-700 dark:text-rose-300">
                        {editError}
                      </div>
                    )}
                    <div>
                      <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">Descrição</label>
                      <input
                        type="text"
                        value={editDescription}
                        onChange={e => setEditDescription(e.target.value)}
                        className="w-full h-10 bg-white dark:bg-[#181b21] border border-zinc-300 dark:border-[#2f333e] rounded-xl px-3 text-xs font-bold text-zinc-800 dark:text-white outline-none focus:border-emerald-500"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">Valor ({currencySymbol})</label>
                        <input
                          type="number"
                          step="0.01"
                          value={editAmount}
                          onChange={e => setEditAmount(e.target.value)}
                          className="w-full h-10 bg-white dark:bg-[#181b21] border border-zinc-300 dark:border-[#2f333e] rounded-xl px-3 text-xs font-bold text-emerald-600 dark:text-emerald-400 outline-none focus:border-emerald-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">Data</label>
                        <input
                          type="date"
                          value={editDate}
                          onChange={e => setEditDate(e.target.value)}
                          className="w-full h-10 bg-white dark:bg-[#181b21] border border-zinc-300 dark:border-[#2f333e] rounded-xl px-2.5 text-xs font-bold text-zinc-800 dark:text-white outline-none focus:border-emerald-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">Categoria</label>
                        <CustomSelect
                          value={editCategory}
                          onChange={val => setEditCategory(val)}
                          size="sm"
                          className="w-full"
                          triggerClassName="h-9.5 rounded-xl"
                          options={customCats.map(cat => ({
                            value: cat.id,
                            label: cat.label,
                            dotColor: cat.color,
                          }))}
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">Conta</label>
                        <CustomSelect
                          value={editAccount}
                          onChange={val => setEditAccount(val)}
                          size="sm"
                          className="w-full"
                          triggerClassName="h-9.5 rounded-xl"
                          options={[
                            { value: '', label: 'Não informado', dotColor: '#94a3b8' },
                            ...customAccs.map(acc => ({
                              value: acc.id,
                              label: acc.label,
                              dotColor: acc.color,
                            })),
                          ]}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">Pasta</label>
                        <input
                          type="text"
                          value={editGroup}
                          onChange={e => setEditGroup(e.target.value)}
                          placeholder="Opcional"
                          className="w-full h-9.5 bg-white dark:bg-[#181b21] border border-zinc-300 dark:border-[#2f333e] rounded-xl px-3 text-xs font-bold text-zinc-800 dark:text-white outline-none focus:border-emerald-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">Anotação / Link</label>
                        <input
                          type="text"
                          value={editAttachment}
                          onChange={e => setEditAttachment(e.target.value)}
                          placeholder="Opcional"
                          className="w-full h-9.5 bg-white dark:bg-[#181b21] border border-zinc-300 dark:border-[#2f333e] rounded-xl px-3 text-xs font-bold text-zinc-800 dark:text-white outline-none focus:border-emerald-500"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-zinc-200/60 dark:border-white/10 gap-2 flex-wrap">
                      <div className="flex items-center gap-3">
                        <label className="flex items-center gap-1.5 cursor-pointer text-xs font-bold text-zinc-700 dark:text-zinc-300">
                          <input
                            type="checkbox"
                            checked={editIsFixed}
                            onChange={e => setEditIsFixed(e.target.checked)}
                            className="w-4 h-4 rounded text-emerald-600"
                          />
                          <span>Fixa</span>
                        </label>
                        <label className="flex items-center gap-1.5 cursor-pointer text-xs font-bold text-zinc-700 dark:text-zinc-300">
                          <input
                            type="checkbox"
                            checked={editIsPaid}
                            onChange={e => setEditIsPaid(e.target.checked)}
                            className="w-4 h-4 rounded text-emerald-600"
                          />
                          <span>Recebido</span>
                        </label>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="px-3 py-1.5 rounded-xl bg-white dark:bg-[#1c2028] border border-zinc-200 dark:border-[#2f333e] text-xs font-bold text-zinc-600 dark:text-zinc-300 cursor-pointer"
                        >
                          Cancelar
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSave(tx)}
                          className="px-4 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                        >
                          Salvar
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="p-3.5">
                    <div className="flex items-start gap-2.5">
                      <label className="pt-1 inline-flex items-center cursor-pointer shrink-0">
                        <input
                          type="checkbox"
                          className="sr-only peer"
                          checked={isSelected}
                          onChange={() => handleToggleSelection(txKey)}
                        />
                        <div className="w-4.5 h-4.5 bg-white dark:bg-zinc-900 border-2 border-zinc-300 dark:border-zinc-700 rounded-md peer-checked:bg-emerald-600 peer-checked:border-emerald-600 flex items-center justify-center transition-colors">
                          {isSelected && <Check className="w-3 h-3 text-white stroke-3" />}
                        </div>
                      </label>

                      <div className="w-9 h-9 rounded-xl bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200/80 dark:border-[#2f333e] flex items-center justify-center shrink-0">
                        {getCategoryIcon(tx.category, customCats)}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="font-bold text-[13px] text-zinc-900 dark:text-zinc-100 leading-snug truncate">
                            {tx.description}
                          </h4>
                          <span
                            className={`font-semibold font-mono-numbers text-sm shrink-0 ${
                              due ? 'text-emerald-600 dark:text-emerald-400' : 'text-sky-600 dark:text-sky-400'
                            }`}
                          >
                            +{formatCurrency(tx.amount)}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2 mt-0.5">
                          <div className="flex items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400 min-w-0 flex-wrap">
                            <span className="font-medium truncate max-w-26 capitalize">
                              {getCategoryLabel(tx.category)}
                            </span>
                            <span>•</span>
                            {quickDueDayTxId === txKey ? (
                              <CustomSelect
                                value={getDayFromDateString(tx.date)}
                                autoOpen
                                onClose={() => setQuickDueDayTxId(null)}
                                onChange={(val) => {
                                  const newDate = setDayInDateString(tx.date, Number(val));
                                  onUpdate({ ...tx, date: newDate });
                                  setQuickDueDayTxId(null);
                                }}
                                size="xs"
                                variant="indigo"
                                menuMinWidth={115}
                                options={DAY_OPTIONS}
                              />
                            ) : (
                              <button
                                type="button"
                                onClick={() => setQuickDueDayTxId(txKey)}
                                className="inline-flex items-center gap-1 font-semibold font-mono-numbers text-zinc-600 dark:text-zinc-300 hover:text-emerald-600 cursor-pointer"
                              >
                                <Calendar className="w-3 h-3 text-emerald-500 shrink-0" />
                                <span>{formatFullDate(tx.date)}</span>
                              </button>
                            )}
                          </div>

                          {tx.isFixed && (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-purple-600 dark:text-purple-400 shrink-0">
                              <Repeat className="w-2.5 h-2.5" /> Fixa
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {(tx.account || tx.group || tx.attachment) && (
                      <div className="flex flex-wrap items-center gap-1.5 mt-2 pl-7">
                        {tx.account && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800/80 text-[10px] font-semibold text-zinc-600 dark:text-zinc-300">
                            <CreditCard className="w-2.5 h-2.5 text-zinc-400" />
                            {getAccountLabel(tx.account)}
                          </span>
                        )}
                        {tx.group && (
                          <button
                            type="button"
                            onClick={() => setFolderFilter(folderFilter === tx.group ? '' : tx.group!)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-violet-500/10 text-violet-700 dark:text-violet-300 border border-violet-500/25 cursor-pointer"
                          >
                            <Folder className="w-2.5 h-2.5" />
                            <span>{tx.group}</span>
                          </button>
                        )}
                        {tx.attachment && (() => {
                          const isSafeImg = isSafeRasterDataImage(tx.attachment);
                          const safeUrl = !isSafeImg ? getSafeExternalUrl(tx.attachment) : null;
                          return (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold max-w-44 truncate">
                              {isSafeImg ? (
                                <button
                                  type="button"
                                  onClick={() => openSafeImagePreview(tx.attachment!)}
                                  className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                                >
                                  <Paperclip className="w-2.5 h-2.5" /> Comprovante
                                </button>
                              ) : safeUrl ? (
                                <a
                                  href={safeUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400"
                                >
                                  <ExternalLink className="w-2.5 h-2.5" /> Anexo
                                </a>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-zinc-500 dark:text-zinc-400 truncate">
                                  <Paperclip className="w-2.5 h-2.5 shrink-0" /> {tx.attachment}
                                </span>
                              )}
                            </span>
                          );
                        })()}
                      </div>
                    )}

                    <div className="mt-2.5 pt-2 border-t border-zinc-100 dark:border-[#20232b] flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onUpdate({ ...tx, isPaid: !tx.isPaid })}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border active:scale-95 transition-all cursor-pointer ${
                          !due
                            ? 'text-sky-700 bg-sky-500/12 dark:text-sky-300 dark:bg-sky-500/20 border-sky-500/25'
                            : tx.isPaid
                              ? 'text-emerald-700 bg-emerald-500/12 dark:text-emerald-300 dark:bg-emerald-500/20 border-emerald-500/25'
                              : 'text-amber-700 bg-amber-500/12 dark:text-amber-300 dark:bg-amber-500/20 border-amber-500/25'
                        }`}
                      >
                        {!due ? (
                          <>
                            <Clock className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                            <span>A Vencer</span>
                          </>
                        ) : tx.isPaid ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                            <span>Recebido</span>
                          </>
                        ) : (
                          <>
                            <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                            <span>A Receber • Confirmar</span>
                          </>
                        )}
                      </button>

                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => handleEditClick(tx)}
                          className="p-2 rounded-lg text-zinc-500 dark:text-zinc-400 hover:text-indigo-600 active:bg-indigo-500/15 cursor-pointer"
                          title="Editar receita"
                          aria-label="Editar receita"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDuplicate(tx)}
                          className="p-2 rounded-lg text-zinc-500 dark:text-zinc-400 hover:text-emerald-600 active:bg-emerald-500/15 cursor-pointer"
                          title="Duplicar receita"
                          aria-label="Duplicar receita"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTx(tx)}
                          className="p-2 rounded-lg text-zinc-500 dark:text-zinc-400 hover:text-rose-600 active:bg-rose-500/15 cursor-pointer"
                          title="Excluir receita"
                          aria-label="Excluir receita"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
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
            <thead className="bg-zinc-50/90 dark:bg-[#181b21]/90 border-b border-zinc-200/80 dark:border-white/10">
              <tr>
                <th className="pl-5 pr-2 py-3.5 w-10 print:hidden">
                  <input
                    type="checkbox"
                    checked={allVisibleSelected}
                    onChange={handleSelectAll}
                    aria-label="Selecionar todas as receitas"
                    className="w-4 h-4 rounded border-zinc-300 dark:border-[#2f333e] text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                  />
                </th>
                <th
                  className="px-4 py-3.5 font-semibold text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400 select-none cursor-pointer group hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
                  onClick={() => requestSort('date')}
                >
                  <div className="flex items-center">Data {renderSortIcon('date')}</div>
                </th>
                <th
                  className="px-4 py-3.5 font-semibold text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400 select-none cursor-pointer group hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
                  onClick={() => requestSort('description')}
                >
                  <div className="flex items-center">Descrição {renderSortIcon('description')}</div>
                </th>
                <th
                  className="px-4 py-3.5 font-semibold text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400 select-none cursor-pointer group hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
                  onClick={() => requestSort('category')}
                >
                  <div className="flex items-center">Categoria {renderSortIcon('category')}</div>
                </th>
                <th className="px-4 py-3.5 font-semibold text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400 select-none">
                  Conta / Destino
                </th>
                <th
                  className="px-4 py-3.5 font-semibold text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400 select-none cursor-pointer group hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
                  onClick={() => requestSort('amount')}
                >
                  <div className="flex items-center">Valor {renderSortIcon('amount')}</div>
                </th>
                <th
                  className="px-4 py-3.5 font-semibold text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400 text-center select-none cursor-pointer group hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
                  onClick={() => requestSort('isPaid')}
                >
                  <div className="flex items-center justify-center">Status {renderSortIcon('isPaid')}</div>
                </th>
                <th className="px-5 py-3.5 font-semibold text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400 text-right print:hidden">
                  Ações
                </th>
              </tr>
            </thead>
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
                    const isEditing = editingId === txKey;
                    const isSelected = selectedIds.has(txKey);
                    const due = isIncomeDue(tx);

                    return (
                      <tr
                        key={txKey}
                        className={`table-row transition-colors ${
                          isSelected
                            ? 'bg-emerald-50/70 dark:bg-emerald-950/25'
                            : 'hover:bg-zinc-50/80 dark:hover:bg-white/2'
                        }`}
                      >
                        {isEditing ? (
                          <td colSpan={8} className="p-4 bg-emerald-50/40 dark:bg-emerald-950/15 table-cell">
                            {editError && (
                              <div role="alert" className="mb-3 px-3.5 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/50 text-xs font-semibold text-rose-700 dark:text-rose-300">
                                {editError}
                              </div>
                            )}
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                              <div>
                                <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">Data</label>
                                <input
                                  type="date"
                                  value={editDate}
                                  onChange={e => setEditDate(e.target.value)}
                                  className="w-full bg-white dark:bg-[#181b21] border border-zinc-300 dark:border-[#2f333e] rounded-xl px-3 py-2 text-xs font-bold text-zinc-800 dark:text-white outline-none focus:border-emerald-500"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">Descrição</label>
                                <input
                                  type="text"
                                  value={editDescription}
                                  onChange={e => setEditDescription(e.target.value)}
                                  className="w-full bg-white dark:bg-[#181b21] border border-zinc-300 dark:border-[#2f333e] rounded-xl px-3 py-2 text-xs font-bold text-zinc-800 dark:text-white outline-none focus:border-emerald-500"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">Valor ({currencySymbol})</label>
                                <input
                                  type="number"
                                  step="0.01"
                                  value={editAmount}
                                  onChange={e => setEditAmount(e.target.value)}
                                  className="w-full bg-white dark:bg-[#181b21] border border-zinc-300 dark:border-[#2f333e] rounded-xl px-3 py-2 text-xs font-bold text-zinc-800 dark:text-white outline-none focus:border-emerald-500"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">Categoria</label>
                                <CustomSelect
                                  value={editCategory}
                                  onChange={val => setEditCategory(val)}
                                  size="sm"
                                  className="w-full"
                                  options={customCats.map(cat => ({
                                    value: cat.id,
                                    label: cat.label,
                                    dotColor: cat.color,
                                  }))}
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">Conta / Destino</label>
                                <CustomSelect
                                  value={editAccount}
                                  onChange={val => setEditAccount(val)}
                                  size="sm"
                                  className="w-full"
                                  options={[
                                    { value: '', label: 'Não informado', dotColor: '#94a3b8' },
                                    ...customAccs.map(acc => ({
                                      value: acc.id,
                                      label: acc.label,
                                      dotColor: acc.color,
                                    })),
                                  ]}
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">Pasta</label>
                                <input
                                  type="text"
                                  value={editGroup}
                                  onChange={e => setEditGroup(e.target.value)}
                                  placeholder="Ex: Salário, Freelas..."
                                  className="w-full bg-white dark:bg-[#181b21] border border-zinc-300 dark:border-[#2f333e] rounded-xl px-3 py-2 text-xs font-bold text-zinc-800 dark:text-white outline-none focus:border-emerald-500"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">Anotação / Link</label>
                                <input
                                  type="text"
                                  value={editAttachment}
                                  onChange={e => setEditAttachment(e.target.value)}
                                  placeholder="Opcional"
                                  className="w-full bg-white dark:bg-[#181b21] border border-zinc-300 dark:border-[#2f333e] rounded-xl px-3 py-2 text-xs font-bold text-zinc-800 dark:text-white outline-none focus:border-emerald-500"
                                />
                              </div>
                              <div className="flex items-end gap-3">
                                <label className="flex items-center gap-2 cursor-pointer py-2 text-xs font-bold text-zinc-700 dark:text-zinc-300">
                                  <input
                                    type="checkbox"
                                    checked={editIsFixed}
                                    onChange={e => setEditIsFixed(e.target.checked)}
                                    className="w-4 h-4 rounded text-emerald-600"
                                  />
                                  <span>Recorrente</span>
                                </label>
                                <label className="flex items-center gap-2 cursor-pointer py-2 text-xs font-bold text-zinc-700 dark:text-zinc-300">
                                  <input
                                    type="checkbox"
                                    checked={editIsPaid}
                                    onChange={e => setEditIsPaid(e.target.checked)}
                                    className="w-4 h-4 rounded text-emerald-600"
                                  />
                                  <span>Recebido</span>
                                </label>
                              </div>
                              <div className="sm:col-span-2 lg:col-span-4 flex items-center justify-end gap-2 pt-2 border-t border-zinc-200/60 dark:border-white/10">
                                <button
                                  type="button"
                                  onClick={() => setEditingId(null)}
                                  className="px-3.5 py-2 rounded-xl bg-white dark:bg-[#1c2028] border border-zinc-200 dark:border-[#2f333e] text-xs font-bold text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 cursor-pointer"
                                >
                                  Cancelar
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleSave(tx)}
                                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-xs cursor-pointer"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Salvar</span>
                                </button>
                              </div>
                            </div>
                          </td>
                        ) : (
                          <>
                            {/* Checkbox */}
                            <td className="table-cell pl-5 pr-2 py-4 print:hidden">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => handleToggleSelection(txKey)}
                                aria-label={`Selecionar receita ${tx.description}`}
                                className="w-4 h-4 rounded border-zinc-300 dark:border-[#2f333e] text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                              />
                            </td>

                            {/* Data + Quick Day Picker */}
                            <td className="px-4 py-4 table-cell whitespace-nowrap">
                              <div className="inline-flex items-center gap-1.5">
                                {quickDueDayTxId === txKey ? (
                                  <CustomSelect
                                    value={getDayFromDateString(tx.date)}
                                    autoOpen
                                    onClose={() => setQuickDueDayTxId(null)}
                                    onChange={(val) => {
                                      const newDate = setDayInDateString(tx.date, Number(val));
                                      onUpdate({ ...tx, date: newDate });
                                      setQuickDueDayTxId(null);
                                    }}
                                    size="xs"
                                    variant="indigo"
                                    menuMinWidth={110}
                                    options={DAY_OPTIONS}
                                  />
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setQuickDueDayTxId(txKey)}
                                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-100/80 dark:bg-zinc-800/80 hover:bg-emerald-500/15 hover:text-emerald-700 dark:hover:text-emerald-300 text-xs font-bold font-mono-numbers text-zinc-700 dark:text-zinc-200 transition-colors cursor-pointer"
                                    title="Clique para alterar o dia de recebimento"
                                  >
                                    <Calendar className="w-3 h-3 text-emerald-500" />
                                    <span>{formatFullDate(tx.date)}</span>
                                  </button>
                                )}
                              </div>
                            </td>

                            {/* Descrição */}
                            <td className="px-4 py-3.5 md:px-4 md:py-4 flex justify-between items-center md:table-cell border-b md:border-none border-zinc-100 dark:border-zinc-800/50">
                              <span className="md:hidden font-bold uppercase text-[10px] text-zinc-400">Descrição</span>
                              <div className="flex flex-col items-end md:items-start gap-1">
                                <div className="flex items-center gap-2 flex-wrap justify-end md:justify-start">
                                  <span className="font-bold text-sm text-zinc-900 dark:text-zinc-100">
                                    {tx.description}
                                  </span>
                                  {tx.isFixed && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase bg-purple-500/15 text-purple-700 dark:text-purple-300 border border-purple-500/25">
                                      <Repeat className="w-2.5 h-2.5" />
                                      Fixa
                                    </span>
                                  )}
                                  {tx.group && (
                                    <button
                                      type="button"
                                      onClick={() => setFolderFilter(folderFilter === tx.group ? '' : tx.group!)}
                                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-violet-500/10 text-violet-700 dark:text-violet-300 border border-violet-500/25 hover:bg-violet-500/20 transition-colors cursor-pointer"
                                      title={`Filtrar pela pasta "${tx.group}"`}
                                    >
                                      <Folder className="w-2.5 h-2.5" />
                                      <span>{tx.group}</span>
                                    </button>
                                  )}
                                  {tx.attachment && (() => {
                                    const isSafeImg = isSafeRasterDataImage(tx.attachment);
                                    const safeUrl = !isSafeImg ? getSafeExternalUrl(tx.attachment) : null;
                                    return isSafeImg ? (
                                      <button
                                        type="button"
                                        onClick={() => openSafeImagePreview(tx.attachment!)}
                                        className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                                        title="Ver comprovante"
                                      >
                                        <Paperclip className="w-3 h-3" />
                                        <ExternalLink className="w-2.5 h-2.5" />
                                      </button>
                                    ) : safeUrl ? (
                                      <a
                                        href={safeUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
                                        title="Abrir anexo"
                                      >
                                        <Paperclip className="w-3 h-3" />
                                        <ExternalLink className="w-2.5 h-2.5" />
                                      </a>
                                    ) : (
                                      <span className="text-[11px] text-zinc-400 dark:text-zinc-500 inline-flex items-center gap-1">
                                        <Paperclip className="w-3 h-3" />
                                        {tx.attachment}
                                      </span>
                                    );
                                  })()}
                                </div>
                              </div>
                            </td>

                            {/* Categoria */}
                            <td className="px-4 py-3.5 md:px-4 md:py-4 flex justify-between items-center md:table-cell border-b md:border-none border-zinc-100 dark:border-zinc-800/50 whitespace-nowrap">
                              <span className="md:hidden font-bold uppercase text-[10px] text-zinc-400">Categoria</span>
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-zinc-100/80 dark:bg-zinc-800/70 text-xs font-bold text-zinc-700 dark:text-zinc-200 border border-zinc-200/70 dark:border-[#2f333e]">
                                {getCategoryIcon(tx.category, customCats)}
                                <span>{getCategoryLabel(tx.category)}</span>
                              </span>
                            </td>

                            {/* Conta */}
                            <td className="px-4 py-3.5 md:px-4 md:py-4 flex justify-between items-center md:table-cell border-b md:border-none border-zinc-100 dark:border-zinc-800/50 whitespace-nowrap">
                              <span className="md:hidden font-bold uppercase text-[10px] text-zinc-400">Conta</span>
                              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-600 dark:text-zinc-300">
                                <CreditCard className="w-3.5 h-3.5 text-zinc-400" />
                                <span>{tx.account ? getAccountLabel(tx.account) : '—'}</span>
                              </span>
                            </td>

                            {/* Valor */}
                            <td className="px-4 py-3.5 md:px-4 md:py-4 flex justify-between items-center md:table-cell border-b md:border-none border-zinc-100 dark:border-zinc-800/50 whitespace-nowrap">
                              <span className="md:hidden font-bold uppercase text-[10px] text-zinc-400">Valor</span>
                              <span className={`font-semibold font-mono-numbers text-sm ${
                                due
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-sky-600 dark:text-sky-400'
                              }`}>
                                +{formatCurrency(tx.amount)}
                              </span>
                            </td>

                            {/* Status */}
                            <td className="px-4 py-3.5 md:px-4 md:py-4 flex justify-between items-center md:table-cell border-b md:border-none border-zinc-100 dark:border-zinc-800/50 md:text-center whitespace-nowrap">
                              <span className="md:hidden font-bold uppercase text-[10px] text-zinc-400">Status</span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onUpdate({ ...tx, isPaid: !tx.isPaid });
                                }}
                                title={tx.isPaid ? 'Clique para desmarcar (tornar a receber)' : 'Clique para marcar como recebido'}
                                className={`group/status inline-flex items-center justify-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wider border backdrop-blur-md transition-all cursor-pointer select-none shadow-xs hover:scale-105 active:scale-95 ${
                                  !due
                                    ? 'text-sky-700 bg-sky-500/15 dark:text-sky-300 dark:bg-sky-500/20 border-sky-500/30 hover:bg-emerald-500/20 hover:text-emerald-800 dark:hover:text-emerald-200 hover:border-emerald-500/40'
                                    : tx.isPaid
                                      ? 'text-emerald-700 bg-emerald-500/15 dark:text-emerald-300 dark:bg-emerald-500/20 border-emerald-500/30 hover:bg-amber-500/20 hover:text-amber-800 dark:hover:text-amber-200 hover:border-amber-500/40'
                                      : 'text-amber-700 bg-amber-500/15 dark:text-amber-300 dark:bg-amber-500/20 border-amber-500/30 hover:bg-emerald-500/20 hover:text-emerald-800 dark:hover:text-emerald-200 hover:border-emerald-500/40'
                                }`}
                              >
                                {!due ? (
                                  <>
                                    <Clock className="w-3.5 h-3.5 group-hover/status:hidden text-sky-600 dark:text-sky-400" />
                                    <CheckCircle2 className="w-3.5 h-3.5 hidden group-hover/status:inline-block text-emerald-600 dark:text-emerald-400" />
                                    <span className="group-hover/status:hidden">A Vencer</span>
                                    <span className="hidden group-hover/status:inline">Receber</span>
                                  </>
                                ) : tx.isPaid ? (
                                  <>
                                    <CheckCircle2 className="w-3.5 h-3.5 group-hover/status:hidden text-emerald-600 dark:text-emerald-400" />
                                    <Clock className="w-3.5 h-3.5 hidden group-hover/status:inline-block text-amber-600 dark:text-amber-400" />
                                    <span className="group-hover/status:hidden">Recebido</span>
                                    <span className="hidden group-hover/status:inline">Desmarcar</span>
                                  </>
                                ) : (
                                  <>
                                    <Clock className="w-3.5 h-3.5 group-hover/status:hidden text-amber-600 dark:text-amber-400" />
                                    <CheckCircle2 className="w-3.5 h-3.5 hidden group-hover/status:inline-block text-emerald-600 dark:text-emerald-400" />
                                    <span className="group-hover/status:hidden">A Receber</span>
                                    <span className="hidden group-hover/status:inline">Receber</span>
                                  </>
                                )}
                              </button>
                            </td>

                            {/* Ações */}
                            <td className="px-4 py-3 md:px-5 md:py-4 flex justify-end items-center md:table-cell bg-zinc-50/40 dark:bg-zinc-800/20 md:bg-transparent md:dark:bg-transparent print:hidden whitespace-nowrap">
                              <div className="flex justify-end items-center gap-1 w-full md:w-auto">
                                <button
                                  type="button"
                                  onClick={() => onUpdate({ ...tx, isPaid: !tx.isPaid })}
                                  className={`p-2 rounded-xl transition-all cursor-pointer ${
                                    tx.isPaid
                                      ? 'text-amber-600 dark:text-amber-400 hover:bg-amber-500/15'
                                      : 'text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/15'
                                  }`}
                                  title={tx.isPaid ? 'Desmarcar como recebido' : 'Marcar como recebido'}
                                >
                                  {tx.isPaid ? <Clock className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
                                  <span className="md:hidden text-xs font-bold ml-1.5">
                                    {tx.isPaid ? 'Desmarcar' : 'Receber'}
                                  </span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleEditClick(tx)}
                                  className="p-2 rounded-xl text-zinc-500 dark:text-zinc-400 hover:text-indigo-600 hover:bg-indigo-500/15 transition-all cursor-pointer"
                                  title="Editar receita"
                                >
                                  <Pencil className="w-4 h-4" />
                                  <span className="md:hidden text-xs font-bold ml-1.5">Editar</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDuplicate(tx)}
                                  className="p-2 rounded-xl text-zinc-500 dark:text-zinc-400 hover:text-emerald-600 hover:bg-emerald-500/15 transition-all cursor-pointer"
                                  title="Duplicar receita"
                                >
                                  <Copy className="w-4 h-4" />
                                  <span className="md:hidden text-xs font-bold ml-1.5">Duplicar</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeleteTx(tx)}
                                  className="p-2 rounded-xl text-zinc-500 dark:text-zinc-400 hover:text-rose-600 hover:bg-rose-500/15 transition-all cursor-pointer"
                                  title="Excluir receita"
                                >
                                  <Trash2 className="w-4 h-4" />
                                  <span className="md:hidden text-xs font-bold ml-1.5">Excluir</span>
                                </button>
                              </div>
                            </td>
                          </>
                        )}
                      </tr>
                    );
                  })
                )}
            </tbody>

            {/* Table Footer */}
            <tfoot className="bg-zinc-100/90 dark:bg-[#181b21]/90 border-t border-zinc-200/80 dark:border-white/10 print:bg-transparent print:border-t-2 print:border-zinc-900">
              <tr className="bg-emerald-500/5">
                <td colSpan={5} className="px-6 py-3.5 font-semibold text-emerald-700 dark:text-emerald-400 text-right uppercase tracking-wider text-xs">
                  {hasSelection ? `Receitas vencidas (${selectedIncomes.length} selecionadas):` : 'Total Receitas Vencidas / Recebidas:'}
                </td>
                <td className="px-4 py-3.5 font-bold text-emerald-600 dark:text-emerald-400 text-sm font-mono-numbers">
                  +{formatCurrency(displayDueTotal)}
                </td>
                <td colSpan={2}></td>
              </tr>
              {displayUpcomingTotal > 0 && (
                <tr className="border-t border-zinc-200/60 dark:border-white/5 bg-sky-500/5">
                  <td colSpan={5} className="px-6 py-3 font-semibold text-sky-700 dark:text-sky-400 text-right uppercase tracking-wider text-xs">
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

      {/* Pagination */}
      <TablePagination
        totalItems={sortedIncomes.length}
        pageSize={pageSize}
        currentPage={currentPage}
        totalPages={totalPages}
        onPageSizeChange={setPageSize}
        onPageChange={setCurrentPage}
      />

      {/* Mobile Footer Card */}
      {!renderDesktopTable && (
      <div className="bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl p-5 mt-2 flex flex-col gap-3 shadow-xs">
        <h4 className="font-semibold text-xs uppercase tracking-widest text-zinc-400 dark:text-zinc-400 flex items-center gap-1.5">
          <Wallet className="w-3.5 h-3.5 text-emerald-500" />
          <span>{hasSelection ? `${selectedIncomes.length} SELECIONADA(S)` : 'RESUMO DE RECEITAS'}</span>
        </h4>
        <div className="flex justify-between items-center">
          <span className="font-bold text-emerald-700 dark:text-emerald-400 text-sm">Recebidas / Vencidas:</span>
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
            setSelectedIds(new Set());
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
          setSelectedIds(new Set());
          setGroupInput('');
        }}
        onClearFolder={() => {
          onBulkUpdate?.(selectedKeys, { group: '' });
          setIsGroupModalOpen(false);
          setSelectedIds(new Set());
          setGroupInput('');
        }}
      />
    </div>
  );
}
