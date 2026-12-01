import { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Transaction, TransactionType } from '../types';
import { formatCurrency, getCurrencySymbol } from '../lib/utils';
import { isSafeRasterDataImage, getSafeExternalUrl, openSafeImagePreview, downloadCsv } from '../lib/safeLinks';
import { setDayInDateString, getDayFromDateString, getTransactionKey, getInstallmentPayoffSummary } from '../lib/dateUtils';
import type { PayoffInstallmentOptions } from '../hooks/useTransactions';
import { useSettings, getCategoryLabel, getAccountLabel, resolveCategoryKey } from '../lib/settings';
import { getCategoryIcon, formatFullDate } from '../lib/categoryIcons';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { CustomSelect } from './ui/CustomSelect';
import { TablePagination } from './tables/TablePagination';
import { DeleteConfirmModal } from './tables/DeleteConfirmModal';
import { FolderAssignModal } from './tables/FolderAssignModal';
import { PayoffDebtModal } from './tables/PayoffDebtModal';
import { 
  ArrowUpDown, ArrowDown, ArrowUp, Pencil, Trash2,
  Check, X, Search, Filter, SlidersHorizontal, Download, Printer, Minus, Plus, Copy, CheckCircle2, 
  Receipt, Clock, CreditCard, RotateCcw, Paperclip, ExternalLink,
  Folder, FolderPlus, Calendar, BadgeCheck
} from 'lucide-react';

const DAY_OPTIONS = Array.from({ length: 31 }, (_, i) => ({
  value: i + 1,
  label: `Dia ${String(i + 1).padStart(2, '0')}`,
}));

interface TransactionsTableProps {
  transactions: Transaction[];
  allExpenses?: Transaction[];
  onUpdate: (tx: Transaction) => void;
  onDelete: (id: string) => void;
  onDuplicate: (tx: Transaction) => void;
  onBulkDelete?: (ids: string[]) => void;
  onBulkUpdate?: (ids: string[], updates: Partial<Transaction>) => void;
  onBulkChangeDueDay?: (ids: string[], targetDay: number) => void;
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
  onPayoffDebt,
  initialFilter 
}: TransactionsTableProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [quickDueDayTxId, setQuickDueDayTxId] = useState<string | null>(null);
  const [sortConfig, setSortConfig] = useState<{ key: keyof Transaction, direction: 'asc' | 'desc' } | null>(null);
  const [deleteTx, setDeleteTx] = useState<Transaction | null>(null);
  const [bulkDeleteIds, setBulkDeleteIds] = useState<string[] | null>(null);
  const [payoffTx, setPayoffTx] = useState<Transaction | null>(null);
  
  // Settings
  const { categories: customCats, accounts: customAccs } = useSettings();

  // Search and Filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState(initialFilter?.category || '');
  const [statusFilter, setStatusFilter] = useState(initialFilter?.status || 'all');
  const [folderFilter, setFolderFilter] = useState(initialFilter?.folder || '');
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  // Garante que apenas faturas/despesas apareçam nesta tela (receitas ficam na tela dedicada de Receitas)
  const expenseTransactions = useMemo(
    () => transactions.filter(t => t.type !== 'income'),
    [transactions]
  );

  const payoffSourceExpenses = allExpenses || expenseTransactions;

  const payoffSummary = useMemo(
    () => (payoffTx ? getInstallmentPayoffSummary(payoffTx, payoffSourceExpenses) : null),
    [payoffTx, payoffSourceExpenses]
  );

  const getRowPayoffInfo = (tx: Transaction) => {
    if (!onPayoffDebt || tx.isFixed || !tx.totalInstallments || tx.totalInstallments <= 1 || tx.recurrence === 'quitado') {
      return null;
    }
    const info = getInstallmentPayoffSummary(tx, payoffSourceExpenses);
    return info && info.unpaidCount > 0 ? info : null;
  };

  // Group / Folder Modal State
  const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);
  const [groupInput, setGroupInput] = useState('');

  // Extract all distinct existing group/folder names from transactions
  const existingGroups = useMemo(() => {
    const set = new Set<string>();
    expenseTransactions.forEach(t => {
      if (t.group && t.group.trim()) {
        set.add(t.group.trim());
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [expenseTransactions]);

  useEffect(() => {
    if (initialFilter) {
      if (initialFilter.category !== undefined) setCategoryFilter(initialFilter.category);
      if (initialFilter.status !== undefined) setStatusFilter(initialFilter.status);
      if (initialFilter.folder !== undefined) setFolderFilter(initialFilter.folder);
    }
  }, [initialFilter]);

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
  const [editTotalAmount, setEditTotalAmount] = useState('');
  const [editCurrentInst, setEditCurrentInst] = useState('');
  const [editTotalInst, setEditTotalInst] = useState('');
  const [editIsFixed, setEditIsFixed] = useState(false);
  const [editAccount, setEditAccount] = useState('');
  const [editAttachment, setEditAttachment] = useState('');
  const [editGroup, setEditGroup] = useState('');
  const [editType, setEditType] = useState<TransactionType>('expense');
  const [editIsPaid, setEditIsPaid] = useState(true);
  const [editError, setEditError] = useState<string | null>(null);

  const handleEditClick = (tx: Transaction) => {
    setEditingId(getTransactionKey(tx));
    setEditError(null);
    setEditDate(tx.date);
    setEditDescription(tx.description);
    setEditCategory(resolveCategoryKey(tx.category, customCats));
    setEditAmount(tx.amount.toFixed(2));
    setEditTotalAmount((tx.totalAmount || tx.amount).toFixed(2));
    setEditCurrentInst(tx.currentInstallment?.toString() || '1');
    setEditTotalInst(tx.totalInstallments?.toString() || '1');
    setEditIsFixed(tx.isFixed || false);
    setEditAccount(tx.account || '');
    setEditAttachment(tx.attachment || '');
    setEditGroup(tx.group || '');
    setEditType(tx.type || 'expense');
    setEditIsPaid(tx.isPaid !== false);
  };

  const handleSave = (tx: Transaction) => {
    const updatedAmount = parseFloat(editAmount.replace(',', '.'));
    const updatedTotalAmount = parseFloat(editTotalAmount.replace(',', '.'));
    const updatedCurrentInst = parseInt(editCurrentInst, 10);
    const updatedTotalInst = parseInt(editTotalInst, 10);

    if (!editDescription.trim()) {
      setEditError('Informe uma descrição válida.');
      return;
    }
    if (!editDate) {
      setEditError('Informe uma data de vencimento válida.');
      return;
    }
    if (isNaN(updatedAmount) || updatedAmount <= 0 || isNaN(updatedTotalAmount) || updatedTotalAmount <= 0) {
      setEditError('Informe valores maiores que zero.');
      return;
    }

    const safeTotalInst = isNaN(updatedTotalInst) ? 1 : Math.max(1, Math.min(240, updatedTotalInst));
    const safeCurrentInst = isNaN(updatedCurrentInst)
      ? 1
      : Math.max(1, Math.min(safeTotalInst, updatedCurrentInst));

    const payload: Transaction = {
      ...tx,
      date: editDate,
      description: editDescription.trim(),
      category: editCategory,
      type: editType,
      amount: Number(updatedAmount.toFixed(2)),
      totalAmount: Number(updatedTotalAmount.toFixed(2)),
      currentInstallment: safeCurrentInst,
      totalInstallments: safeTotalInst,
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

  const handleSelectAll = () => {
    if (selectedTransactions.length === sortedTransactions.length && sortedTransactions.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(sortedTransactions.map(getTransactionKey)));
    }
  };

  const handleExportCSV = () => {
    if (sortedTransactions.length === 0) return;
    const headers = ['Data', 'Descrição', 'Categoria', 'Parcela', 'Valor Parcela', 'Valor Total', 'Status'];
    const rows = sortedTransactions.map(tx => [
      formatFullDate(tx.date),
      tx.description,
      getCategoryLabel(tx.category),
      tx.totalInstallments && tx.totalInstallments > 1 ? `${tx.currentInstallment}/${tx.totalInstallments}` : 'À vista',
      tx.amount.toFixed(2).replace('.', ','),
      (tx.totalAmount || tx.amount).toFixed(2).replace('.', ','),
      tx.isPaid ? 'Pago' : 'Pendente',
    ]);
    downloadCsv(`faturas_${new Date().getTime()}.csv`, headers, rows);
  };

  const handlePrint = () => {
    window.print();
  };

  const sortedTransactions = useMemo(() => {
    let filterableItems = expenseTransactions.filter(tx => {
      const matchesSearch = (tx.description || '').toLowerCase().includes((searchTerm || '').toLowerCase()) ||
        (tx.attachment || '').toLowerCase().includes((searchTerm || '').toLowerCase()) ||
        (tx.group || '').toLowerCase().includes((searchTerm || '').toLowerCase());
      const matchesCategory = categoryFilter === '' || 
        tx.category === categoryFilter || 
        resolveCategoryKey(tx.category, customCats) === categoryFilter;
      const matchesStatus = statusFilter === 'all' ? true : statusFilter === 'paid' ? tx.isPaid : !tx.isPaid;
      const matchesFolder = folderFilter === '' 
        ? true 
        : folderFilter === '__none__' 
          ? !tx.group 
          : tx.group === folderFilter;
      return matchesSearch && matchesCategory && matchesStatus && matchesFolder;
    });

    let sortableItems = [...filterableItems];
    
    sortableItems.sort((a, b) => {
      const aFixed = Boolean(a.isFixed);
      const bFixed = Boolean(b.isFixed);

      if (aFixed && !bFixed) return -1;
      if (!aFixed && bFixed) return 1;

      if (sortConfig !== null) {
        let aValue = a[sortConfig.key];
        let bValue = b[sortConfig.key];
        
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
          aValue = aValue.toLowerCase();
          bValue = bValue.toLowerCase();
        }

        if (aValue < bValue) {
          return sortConfig.direction === 'asc' ? -1 : 1;
        }
        if (aValue > bValue) {
          return sortConfig.direction === 'asc' ? 1 : -1;
        }
      } else {
        if (a.date < b.date) return 1;
        if (a.date > b.date) return -1;
      }
      return 0;
    });
    
    return sortableItems;
  }, [expenseTransactions, sortConfig, searchTerm, categoryFilter, statusFilter, folderFilter, customCats]);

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
      ? <ArrowUp className="w-3.5 h-3.5 ml-1.5 inline-block text-indigo-600 dark:text-indigo-400" /> 
      : <ArrowDown className="w-3.5 h-3.5 ml-1.5 inline-block text-indigo-600 dark:text-indigo-400" />;
  };

  // Base metrics calculated across matching search/category/folder filters (apenas faturas/despesas)
  const summaryMetrics = useMemo(() => {
    let total = 0;
    let paid = 0;
    let pending = 0;
    let paidCount = 0;
    let pendingCount = 0;

    const baseItems = expenseTransactions.filter(tx => {
      const matchesSearch = (tx.description || '').toLowerCase().includes((searchTerm || '').toLowerCase()) ||
        (tx.attachment || '').toLowerCase().includes((searchTerm || '').toLowerCase()) ||
        (tx.group || '').toLowerCase().includes((searchTerm || '').toLowerCase());
      const matchesCategory = categoryFilter === '' || 
        tx.category === categoryFilter || 
        resolveCategoryKey(tx.category, customCats) === categoryFilter;
      const matchesFolder = folderFilter === '' 
        ? true 
        : folderFilter === '__none__' 
          ? !tx.group 
          : tx.group === folderFilter;
      return matchesSearch && matchesCategory && matchesFolder;
    });

    for (let i = 0; i < baseItems.length; i++) {
      const tx = baseItems[i];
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
    const paidPercentage = total > 0 ? (paid / total) * 100 : 0;
    const pendingPercentage = total > 0 ? (pending / total) * 100 : 0;

    return { 
      total, 
      paid, 
      pending, 
      totalCount, 
      paidCount, 
      pendingCount, 
      paidPercentage, 
      pendingPercentage
    };
  }, [expenseTransactions, searchTerm, categoryFilter, folderFilter, customCats]);

  const [pageSize, setPageSize] = useState<number>(25);
  const [currentPage, setCurrentPage] = useState<number>(1);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, categoryFilter, statusFilter, folderFilter, sortConfig]);

  const totalPages = Math.max(1, Math.ceil(sortedTransactions.length / (pageSize > 0 ? pageSize : 1)));

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  useEffect(() => {
    const validKeys = new Set(sortedTransactions.map(getTransactionKey));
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
  }, [sortedTransactions]);

  const paginatedTransactions = useMemo(() => {
    if (pageSize <= 0) return sortedTransactions;
    const start = (currentPage - 1) * pageSize;
    return sortedTransactions.slice(start, start + pageSize);
  }, [sortedTransactions, currentPage, pageSize]);

  const selectedTransactions = useMemo(() => {
    return sortedTransactions.filter(tx => selectedIds.has(getTransactionKey(tx)));
  }, [sortedTransactions, selectedIds]);

  const selectedKeys = useMemo(
    () => selectedTransactions.map(getTransactionKey),
    [selectedTransactions]
  );

  const singleBulkDescription = useMemo(() => {
    if (!bulkDeleteIds || bulkDeleteIds.length !== 1) return '';
    const targetKey = bulkDeleteIds[0];
    return sortedTransactions.find(tx => getTransactionKey(tx) === targetKey)?.description || '';
  }, [bulkDeleteIds, sortedTransactions]);

  const hasSelection = selectedTransactions.length > 0;
  const allVisibleSelected = sortedTransactions.length > 0 && selectedTransactions.length === sortedTransactions.length;
  const targetRows = hasSelection ? selectedTransactions : sortedTransactions;
  
  const displayTotalInstallment = targetRows
    .reduce((acc, tx) => acc + tx.amount, 0);

  const displayTotalFull = targetRows
    .reduce((acc, tx) => acc + (tx.totalAmount || tx.amount), 0);

  const hasActiveFilters = Boolean(searchTerm.trim() || categoryFilter || statusFilter !== 'all' || folderFilter);

  const clearAllFilters = () => {
    setSearchTerm('');
    setCategoryFilter('');
    setStatusFilter('all');
    setFolderFilter('');
  };

  if (expenseTransactions.length === 0) {
    return (
      <div className="bg-white dark:bg-[#13151a] border border-dashed border-zinc-300 dark:border-[#2a2e38] rounded-2xl p-12 text-center transition-colors flex flex-col items-center justify-center min-h-80 mt-4">
        <div className="w-14 h-14 bg-indigo-500/10 rounded-xl flex items-center justify-center mb-5 border border-indigo-500/20">
          <Receipt className="w-7 h-7 text-indigo-600 dark:text-indigo-400 stroke-[1.8]" />
        </div>
        <h3 className="text-zinc-900 dark:text-zinc-100 text-xl font-bold tracking-tight mb-2">Nenhuma fatura cadastrada</h3>
        <p className="text-zinc-500 dark:text-zinc-400 text-xs sm:text-sm max-w-sm mx-auto font-medium leading-relaxed">
          Adicione seu primeiro lançamento usando o botão azul no canto da tela para iniciar o controle financeiro.
        </p>
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col gap-4 print:block print:bg-white print:text-black">
      {/* Print Header */}
      <div className="hidden print:flex flex-col items-center justify-center border-b-2 border-zinc-900 pb-4 mb-6">
        <h1 className="text-2xl font-bold uppercase tracking-widest text-zinc-900">Relatório de Finanças</h1>
        <p className="text-sm font-medium text-zinc-600 mt-1">Gerado em: {new Date().toLocaleDateString('pt-BR')} às {new Date().toLocaleTimeString('pt-BR')}</p>
      </div>

      {/* Quick Summary Cards (Interactive Filters - Faturas) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3.5 print:hidden">
        {/* Card 1: Total Faturas */}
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
              ? 'border-indigo-500 ring-2 ring-indigo-500/15'
              : 'border-zinc-200 dark:border-[#242730]'
          }`}
          title="Exibir todas as faturas"
        >
          <div className="flex sm:block items-baseline justify-between gap-2">
            <div className="flex items-center justify-between gap-2 sm:mb-2">
              <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Total em faturas</p>
              <span className="hidden sm:inline text-[11px] font-medium text-zinc-400 dark:text-zinc-500 font-mono-numbers">
                {summaryMetrics.totalCount}
              </span>
            </div>
            <p className="text-xl sm:text-2xl font-semibold text-zinc-900 dark:text-zinc-100 font-mono-numbers tracking-tight">
              {formatCurrency(summaryMetrics.total)}
            </p>
          </div>
          <div className="mt-2 sm:mt-3.5 pt-2 sm:pt-2.5 border-t border-zinc-100 dark:border-[#20232b] flex items-center justify-between text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400">
            <span>{summaryMetrics.totalCount} despesas no período</span>
            <span className={`font-medium ${statusFilter === 'all' ? 'text-indigo-600 dark:text-indigo-400' : 'text-zinc-600 dark:text-zinc-300'}`}>
              {statusFilter === 'all' ? 'Ativo' : 'Mostrar todas'}
            </span>
          </div>
        </div>

        {/* Card 2: Pagas */}
        <div
          role="button"
          tabIndex={0}
          aria-pressed={statusFilter === 'paid'}
          onClick={() => setStatusFilter(statusFilter === 'paid' ? 'all' : 'paid')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setStatusFilter(statusFilter === 'paid' ? 'all' : 'paid');
            }
          }}
          className={`card-hover-fx bg-white dark:bg-[#13151a] border rounded-2xl p-3.5 sm:p-5 flex flex-col justify-between group cursor-pointer shadow-2xs ${
            statusFilter === 'paid'
              ? 'border-emerald-500 ring-2 ring-emerald-500/15'
              : 'border-zinc-200 dark:border-[#242730]'
          }`}
          title="Filtrar faturas pagas"
        >
          <div>
            <div className="flex items-center justify-between gap-1.5 mb-1.5 sm:mb-2">
              <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Pagas</p>
              <span className="text-[10px] sm:text-[11px] font-medium text-emerald-700 dark:text-emerald-400 font-mono-numbers">
                {summaryMetrics.paidCount} ({summaryMetrics.paidPercentage.toFixed(0)}%)
              </span>
            </div>
            <p className="text-base sm:text-2xl font-semibold text-emerald-600 dark:text-emerald-400 font-mono-numbers tracking-tight truncate">
              {formatCurrency(summaryMetrics.paid)}
            </p>
          </div>
          <div className="mt-2.5 sm:mt-3.5 pt-2 sm:pt-2.5 border-t border-zinc-100 dark:border-[#20232b] space-y-1.5 sm:space-y-2">
            <div className="w-full h-1.5 bg-zinc-100 dark:bg-[#22252e] rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, summaryMetrics.paidPercentage)}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400">
              <span className="truncate">{summaryMetrics.paidPercentage.toFixed(0)}% quitado</span>
              <span className={`font-medium shrink-0 ml-1 ${statusFilter === 'paid' ? 'text-emerald-600 dark:text-emerald-400' : 'text-zinc-600 dark:text-zinc-300'}`}>
                {statusFilter === 'paid' ? 'Ativo' : 'Filtrar'}
              </span>
            </div>
          </div>
        </div>

        {/* Card 3: Pendentes */}
        <div
          role="button"
          tabIndex={0}
          aria-pressed={statusFilter === 'pending'}
          onClick={() => setStatusFilter(statusFilter === 'pending' ? 'all' : 'pending')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setStatusFilter(statusFilter === 'pending' ? 'all' : 'pending');
            }
          }}
          className={`card-hover-fx bg-white dark:bg-[#13151a] border rounded-2xl p-3.5 sm:p-5 flex flex-col justify-between group cursor-pointer shadow-2xs ${
            statusFilter === 'pending'
              ? 'border-amber-500 ring-2 ring-amber-500/15'
              : 'border-zinc-200 dark:border-[#242730]'
          }`}
          title="Filtrar faturas pendentes"
        >
          <div>
            <div className="flex items-center justify-between gap-1.5 mb-1.5 sm:mb-2">
              <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Pendentes</p>
              <span className="text-[10px] sm:text-[11px] font-medium text-amber-700 dark:text-amber-400 font-mono-numbers">
                {summaryMetrics.pendingCount}
              </span>
            </div>
            <p className="text-base sm:text-2xl font-semibold text-amber-600 dark:text-amber-400 font-mono-numbers tracking-tight truncate">
              {formatCurrency(summaryMetrics.pending)}
            </p>
          </div>
          <div className="mt-2.5 sm:mt-3.5 pt-2 sm:pt-2.5 border-t border-zinc-100 dark:border-[#20232b] space-y-1.5 sm:space-y-2">
            <div className="w-full h-1.5 bg-zinc-100 dark:bg-[#22252e] rounded-full overflow-hidden">
              <div
                className="h-full bg-amber-500 rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, summaryMetrics.pendingPercentage)}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400">
              <span className="truncate">{summaryMetrics.pendingPercentage.toFixed(0)}% aberto</span>
              <span className={`font-medium shrink-0 ml-1 ${statusFilter === 'pending' ? 'text-amber-600 dark:text-amber-400' : 'text-zinc-600 dark:text-zinc-300'}`}>
                {statusFilter === 'pending' ? 'Ativo' : 'Filtrar'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Modern Toolbar (Filters, Search, Bulk Actions & Export) */}
      <div className="bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl p-3 sm:p-4 flex flex-col gap-2.5 sm:gap-3 print:hidden shadow-xs">
        <div className="flex flex-col lg:flex-row gap-2.5 sm:gap-3 justify-between items-stretch lg:items-center">
          {/* Top Search Row on Mobile + Inline Filters on Desktop */}
          <div className="flex flex-col sm:flex-row flex-wrap gap-2.5 flex-1">
            <div className="flex items-center gap-2 flex-1 sm:max-w-72">
              <div className="relative flex-1 min-w-0">
                <Search className="absolute left-3 top-2.5 w-4 h-4 text-zinc-400 dark:text-zinc-500 pointer-events-none" />
                <input 
                  type="text" 
                  placeholder="Buscar fatura, pasta..." 
                  className="w-full bg-zinc-50 dark:bg-[#181b21] border border-zinc-300 dark:border-[#2f333e] rounded-xl pl-9 pr-8 py-2 text-xs font-bold text-zinc-800 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 dark:focus:border-indigo-500 outline-none transition-all shadow-xs"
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

              {/* Mobile Filter Toggle Button */}
              <button
                type="button"
                onClick={() => setShowMobileFilters(prev => !prev)}
                className={`sm:hidden flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer shrink-0 ${
                  showMobileFilters || categoryFilter || statusFilter !== 'all' || folderFilter
                    ? 'bg-indigo-600 text-white border-indigo-500 shadow-xs'
                    : 'bg-zinc-50 dark:bg-[#1c2028] border-zinc-200 dark:border-[#2f333e] text-zinc-700 dark:text-zinc-200'
                }`}
                aria-label="Filtros e ordenação"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Filtros</span>
              </button>

              {/* Compact Mobile CSV Export */}
              <button 
                onClick={handleExportCSV} 
                className="sm:hidden p-2 bg-zinc-50 dark:bg-[#1c2028] border border-zinc-200 dark:border-[#2f333e] text-zinc-700 dark:text-zinc-200 rounded-xl cursor-pointer shrink-0"
                title="Exportar CSV"
              >
                <Download className="w-4 h-4" />
              </button>
            </div>

            {/* Filter Selects: Collapsible on Mobile, Always Visible on sm+ */}
            <div className={`${showMobileFilters ? 'grid grid-cols-2 gap-2' : 'hidden'} sm:flex sm:flex-wrap sm:items-center sm:gap-2.5`}>
              <div className="col-span-2 sm:col-span-1 sm:w-52">
                <CustomSelect
                  value={categoryFilter}
                  onChange={val => setCategoryFilter(val)}
                  icon={<Filter className="w-3.5 h-3.5 text-indigo-500" />}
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

              <div className="sm:w-42">
                <CustomSelect
                  value={statusFilter}
                  onChange={val => setStatusFilter(val)}
                  size="sm"
                  className="w-full"
                  menuMinWidth={175}
                  options={[
                    { value: 'all', label: 'Status: Todos', dotColor: '#94a3b8' },
                    { value: 'paid', label: 'Status: Pagos', dotColor: '#10b981' },
                    { value: 'pending', label: 'Status: Pendentes', dotColor: '#f59e0b' },
                  ]}
                />
              </div>

              {/* Mobile Sort Control (since table headers are hidden on mobile) */}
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
                <div className="col-span-2 sm:col-span-1 sm:w-46">
                  <CustomSelect
                    value={folderFilter}
                    onChange={val => setFolderFilter(val)}
                    icon={<Folder className="w-3.5 h-3.5 text-violet-500" />}
                    size="sm"
                    className="w-full"
                    menuMinWidth={200}
                    options={[
                      { value: '', label: 'Todas as pastas', dotColor: '#8b5cf6' },
                      { value: '__none__', label: 'Sem pasta (avulsas)', dotColor: '#94a3b8' },
                      ...existingGroups.map(grp => ({
                        value: grp,
                        label: `📁 ${grp}`,
                        dotColor: '#a855f7',
                      })),
                    ]}
                  />
                </div>
              )}
            </div>
          </div>

          {/* Action Tools & Export (Tablet/Desktop) */}
          <div className="hidden sm:flex items-center gap-2 flex-wrap justify-end">
            <button 
              onClick={handleExportCSV} 
              className="flex items-center justify-center gap-1.5 px-3.5 py-2 bg-zinc-50 dark:bg-[#1c2028] border border-zinc-200 dark:border-[#2f333e] hover:bg-zinc-100 dark:hover:bg-[#262a35]/80 text-zinc-700 dark:text-zinc-200 rounded-xl text-xs font-semibold cursor-pointer shadow-xs transition-all"
              title="Exportar dados filtrados para arquivo CSV"
            >
              <Download className="w-3.5 h-3.5" /> CSV
            </button>
            <button 
              onClick={handlePrint} 
              className="flex items-center justify-center gap-1.5 px-3.5 py-2 bg-zinc-50 dark:bg-[#1c2028] border border-zinc-200 dark:border-[#2f333e] hover:bg-zinc-100 dark:hover:bg-[#262a35]/80 text-zinc-700 dark:text-zinc-200 rounded-xl text-xs font-semibold cursor-pointer shadow-xs transition-all"
              title="Imprimir ou salvar como PDF"
            >
              <Printer className="w-3.5 h-3.5" /> PDF
            </button>
          </div>
        </div>

        {/* Active Filters Bar */}
        {hasActiveFilters && (
          <div className="flex items-center flex-wrap gap-2 pt-2.5 border-t border-zinc-100 dark:border-white/5 text-xs">
            <span className="text-zinc-400 dark:text-zinc-500 font-bold text-[11px] uppercase tracking-wider">Filtros:</span>
            {searchTerm.trim() && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 font-bold border border-indigo-500/20 text-xs">
                Termo: "{searchTerm}"
                <button onClick={() => setSearchTerm('')} className="hover:text-rose-500 cursor-pointer p-0.5"><X className="w-3 h-3" /></button>
              </span>
            )}
            {categoryFilter && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 font-bold border border-indigo-500/20 text-xs">
                Categoria: {getCategoryLabel(categoryFilter)}
                <button onClick={() => setCategoryFilter('')} className="hover:text-rose-500 cursor-pointer p-0.5"><X className="w-3 h-3" /></button>
              </span>
            )}
            {statusFilter !== 'all' && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 font-bold border border-indigo-500/20 text-xs">
                Status: {statusFilter === 'paid' ? 'Pagos' : 'Pendentes'}
                <button onClick={() => setStatusFilter('all')} className="hover:text-rose-500 cursor-pointer p-0.5"><X className="w-3 h-3" /></button>
              </span>
            )}
            {folderFilter && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-violet-500/10 text-violet-700 dark:text-violet-300 font-bold border border-violet-500/20 text-xs">
                Pasta: {folderFilter === '__none__' ? 'Sem pasta' : folderFilter}
                <button onClick={() => setFolderFilter('')} className="hover:text-rose-500 cursor-pointer p-0.5"><X className="w-3 h-3" /></button>
              </span>
            )}
            <button 
              onClick={clearAllFilters}
              className="inline-flex items-center gap-1 text-[11px] text-zinc-500 dark:text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 font-bold cursor-pointer ml-auto transition-colors"
            >
              <RotateCcw className="w-3 h-3" /> Limpar filtros
            </button>
          </div>
        )}

        {/* Bulk Action Controls */}
        {hasSelection && (
          <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/80 dark:border-indigo-800/40 rounded-xl animate-in fade-in duration-150">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-xs font-bold font-mono-numbers shadow-xs">
                {selectedTransactions.length}
              </span>
              <span className="text-xs font-semibold text-indigo-950 dark:text-indigo-200">
                fatura(s) selecionada(s)
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Ajustar Dia de Vencimento em Massa */}
              <CustomSelect
                value=""
                placeholder="Vencimento (Dia)..."
                icon={<Calendar className="w-3.5 h-3.5 text-indigo-500" />}
                variant="indigo"
                size="sm"
                className="shrink-0 w-44"
                menuMinWidth={160}
                title="Escolher um dia de vencimento para todas as faturas selecionadas"
                onChange={(val) => {
                  const chosenDay = Number(val);
                  if (!chosenDay) return;
                  if (onBulkChangeDueDay) {
                    onBulkChangeDueDay(selectedKeys, chosenDay);
                  } else {
                    selectedTransactions.forEach(t => {
                      onUpdate({
                        ...t,
                        date: setDayInDateString(t.date, chosenDay),
                      });
                    });
                  }
                  setSelectedIds(new Set());
                }}
                options={DAY_OPTIONS}
              />

              {/* Agrupar em Pasta Button */}
              <button 
                type="button"
                onClick={() => {
                  setGroupInput('');
                  setIsGroupModalOpen(true);
                }} 
                className="flex items-center gap-1.5 px-3 py-1.5 min-h-8.5 bg-violet-600 hover:bg-violet-500 text-white rounded-xl text-xs font-semibold shadow-xs transition-all cursor-pointer whitespace-nowrap" 
                title="Agrupar faturas selecionadas em uma pasta ou grupo"
              >
                <FolderPlus className="w-3.5 h-3.5 shrink-0" /> Agrupar em Pasta
              </button>

              <button 
                onClick={() => {
                  onBulkUpdate?.(selectedKeys, { isPaid: true });
                  setSelectedIds(new Set());
                }} 
                className="flex items-center gap-1.5 px-3 py-1.5 min-h-8.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold shadow-xs transition-all cursor-pointer whitespace-nowrap" 
                title="Marcar todas as faturas selecionadas como pagas"
              >
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> Pagar Selecionados
              </button>
              <button 
                onClick={() => {
                  onBulkUpdate?.(selectedKeys, { isPaid: false });
                  setSelectedIds(new Set());
                }} 
                className="flex items-center gap-1.5 px-3 py-1.5 min-h-8.5 bg-amber-500 hover:bg-amber-400 text-white rounded-xl text-xs font-semibold shadow-xs transition-all cursor-pointer whitespace-nowrap" 
                title="Desmarcar pagamento e tornar faturas pendentes"
              >
                <Clock className="w-3.5 h-3.5 shrink-0" /> Marcar como Pendente
              </button>
              <button 
                onClick={() => {
                  setBulkDeleteIds(selectedKeys);
                }} 
                className="flex items-center gap-1.5 px-3 py-1.5 min-h-8.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-semibold shadow-xs transition-all cursor-pointer whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5 shrink-0" /> Excluir
              </button>
              <button 
                onClick={() => setSelectedIds(new Set())}
                className="p-1.5 min-h-8.5 rounded-xl text-zinc-500 hover:text-zinc-800 dark:hover:text-white cursor-pointer"
                title="Cancelar seleção"
                aria-label="Cancelar seleção"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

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
                {allVisibleSelected && (
                  <Check className="w-3 h-3 text-white stroke-3" />
                )}
              </div>
              <span>Selecionar todas ({sortedTransactions.length})</span>
            </label>
            <span className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 font-mono-numbers">
              {formatCurrency(displayTotalInstallment)}
            </span>
          </div>
        )}

        {sortedTransactions.length === 0 ? (
          <div className="bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl py-12 px-5 text-center">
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
              onClick={clearAllFilters}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold shadow-xs cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Limpar Filtros
            </button>
          </div>
        ) : (
          paginatedTransactions.map((tx) => {
            const txKey = getTransactionKey(tx);
            const isEditing = editingId === txKey;
            const isSelected = selectedIds.has(txKey);

            return (
              <div
                key={txKey}
                className={`rounded-2xl border transition-all overflow-hidden ${
                  isSelected
                    ? 'bg-indigo-50/70 dark:bg-indigo-950/25 border-indigo-400 dark:border-indigo-500/50'
                    : 'bg-white dark:bg-[#13151a] border-zinc-200 dark:border-[#242730]'
                } ${
                  tx.isFixed
                    ? 'border-l-4 border-l-purple-500'
                    : tx.totalInstallments && tx.totalInstallments > 1
                      ? 'border-l-4 border-l-blue-500'
                      : ''
                }`}
              >
                {isEditing ? (
                  <div className="p-4 space-y-3 bg-indigo-50/30 dark:bg-indigo-950/15">
                    {editError && (
                      <div role="alert" className="px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/50 text-xs font-semibold text-rose-700 dark:text-rose-300">
                        {editError}
                      </div>
                    )}
                    <div className="flex flex-col gap-1">
                      <span className="font-semibold text-[10px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Descrição</span>
                      <input
                        type="text"
                        className="w-full h-10 bg-white dark:bg-[#181b21] border border-zinc-300 dark:border-[#2f333e] rounded-xl px-3 text-xs font-bold outline-none focus:border-indigo-600"
                        value={editDescription}
                        onChange={e => setEditDescription(e.target.value)}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="flex flex-col gap-1">
                        <span className="font-semibold text-[10px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Valor Parcela</span>
                        <input
                          type="number"
                          step="0.01"
                          className="w-full h-10 bg-white dark:bg-[#181b21] border border-zinc-300 dark:border-[#2f333e] rounded-xl px-3 text-xs font-semibold text-indigo-600 dark:text-indigo-400 outline-none focus:border-indigo-600"
                          value={editAmount}
                          onChange={e => {
                            const val = e.target.value;
                            setEditAmount(val);
                            const amt = parseFloat(val);
                            const inst = parseInt(editTotalInst) || 1;
                            if (!isNaN(amt)) setEditTotalAmount((amt * inst).toFixed(2));
                          }}
                        />
                      </div>

                      <div className="flex flex-col gap-1">
                        <span className="font-semibold text-[10px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Vencimento</span>
                        <input
                          type="date"
                          className="w-full h-10 bg-white dark:bg-[#181b21] border border-zinc-300 dark:border-[#2f333e] rounded-xl px-2.5 text-xs font-bold outline-none focus:border-indigo-600"
                          value={editDate}
                          onChange={e => setEditDate(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="flex flex-col gap-1">
                        <span className="font-semibold text-[10px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Categoria</span>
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

                      <div className="flex flex-col gap-1">
                        <span className="font-semibold text-[10px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Conta</span>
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
                      <div className="flex flex-col gap-1">
                        <span className="font-semibold text-[10px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Pasta</span>
                        <input
                          type="text"
                          className="w-full h-9.5 bg-white dark:bg-[#181b21] border border-zinc-300 dark:border-[#2f333e] rounded-xl px-3 text-xs font-bold outline-none focus:border-indigo-600"
                          value={editGroup}
                          onChange={e => setEditGroup(e.target.value)}
                          placeholder="Opcional"
                        />
                      </div>

                      <div className="flex flex-col gap-1">
                        <span className="font-semibold text-[10px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Status</span>
                        <div className="flex bg-white dark:bg-[#181b21] border border-zinc-300 dark:border-[#2f333e] p-0.5 rounded-xl h-9.5">
                          <button
                            type="button"
                            onClick={() => setEditIsPaid(true)}
                            className={`flex-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                              editIsPaid ? 'bg-emerald-500 text-white' : 'text-zinc-500'
                            }`}
                          >
                            Pago
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditIsPaid(false)}
                            className={`flex-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                              !editIsPaid ? 'bg-amber-500 text-white' : 'text-zinc-500'
                            }`}
                          >
                            Pendente
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-zinc-200/60 dark:border-white/10 gap-2">
                      <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-zinc-700 dark:text-zinc-300">
                        <input
                          type="checkbox"
                          checked={editIsFixed}
                          onChange={e => {
                            setEditIsFixed(e.target.checked);
                            if (e.target.checked) {
                              setEditTotalInst('1');
                              setEditCurrentInst('1');
                              setEditTotalAmount(editAmount);
                            }
                          }}
                          className="w-4 h-4 rounded text-purple-600"
                        />
                        <span>Fixo mensal</span>
                      </label>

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
                          className="px-4 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
                        >
                          Salvar
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="p-3.5">
                    {/* Row 1: Checkbox + Category Icon + Title/Meta + Amount */}
                    <div className="flex items-start gap-2.5">
                      <label className="pt-1 inline-flex items-center cursor-pointer shrink-0">
                        <input
                          type="checkbox"
                          className="sr-only peer"
                          checked={isSelected}
                          onChange={() => handleToggleSelection(txKey)}
                        />
                        <div className="w-4.5 h-4.5 bg-white dark:bg-zinc-900 border-2 border-zinc-300 dark:border-zinc-700 rounded-md peer-checked:bg-indigo-600 peer-checked:border-indigo-600 flex items-center justify-center transition-colors">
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
                          <span className="font-bold font-mono-numbers text-sm text-zinc-900 dark:text-zinc-100 shrink-0">
                            {formatCurrency(tx.amount)}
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
                                autoOpen
                                value={getDayFromDateString(tx.date)}
                                onChange={val => {
                                  onUpdate({
                                    ...tx,
                                    date: setDayInDateString(tx.date, Number(val)),
                                  });
                                  setQuickDueDayTxId(null);
                                }}
                                onClose={() => setQuickDueDayTxId(null)}
                                variant="indigo"
                                size="xs"
                                menuMinWidth={125}
                                options={DAY_OPTIONS}
                              />
                            ) : (
                              <button
                                type="button"
                                onClick={() => setQuickDueDayTxId(txKey)}
                                className="inline-flex items-center gap-1 font-semibold font-mono-numbers text-zinc-600 dark:text-zinc-300 hover:text-indigo-600 cursor-pointer"
                              >
                                <Calendar className="w-3 h-3 text-zinc-400 shrink-0" />
                                <span>{formatFullDate(tx.date)}</span>
                              </button>
                            )}
                          </div>

                          {tx.totalInstallments && tx.totalInstallments > 1 ? (
                            <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400 font-mono-numbers shrink-0">
                              {tx.currentInstallment || 1}/{tx.totalInstallments} ({formatCurrency(tx.totalAmount || tx.amount)})
                            </span>
                          ) : tx.isFixed ? (
                            <span className="text-[10px] font-bold text-purple-600 dark:text-purple-400 shrink-0">
                              Fixo
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    {/* Optional Tags Row (Account, Folder, Attachment) */}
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
                            onClick={() => setFolderFilter(tx.group === folderFilter ? '' : tx.group || '')}
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border cursor-pointer ${
                              folderFilter === tx.group
                                ? 'bg-violet-600 text-white border-violet-600'
                                : 'bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/25'
                            }`}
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
                                  className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                                  onClick={() => openSafeImagePreview(tx.attachment!)}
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

                    {/* Bottom Action Bar: 1-Tap Status Pill + Compact Icon Actions */}
                    <div className="mt-2.5 pt-2 border-t border-zinc-100 dark:border-[#20232b] flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <button
                          type="button"
                          onClick={() => onUpdate({ ...tx, isPaid: !tx.isPaid })}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border active:scale-95 transition-all cursor-pointer ${
                            tx.isPaid
                              ? 'text-emerald-700 bg-emerald-500/12 dark:text-emerald-300 dark:bg-emerald-500/20 border-emerald-500/25'
                              : 'text-amber-700 bg-amber-500/12 dark:text-amber-300 dark:bg-amber-500/20 border-amber-500/25'
                          }`}
                        >
                          {tx.isPaid ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                              <span>Pago</span>
                            </>
                          ) : (
                            <>
                              <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                              <span>Pendente • Pagar</span>
                            </>
                          )}
                        </button>
                        {(() => {
                          const rowPayoff = getRowPayoffInfo(tx);
                          if (!rowPayoff) return null;
                          return (
                            <button
                              type="button"
                              onClick={() => setPayoffTx(tx)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-teal-500/30 bg-teal-500/12 text-[#156773] dark:text-teal-300 active:scale-95 transition-all cursor-pointer"
                              title={`Quitar dívida (${rowPayoff.unpaidCount} parcelas restantes)`}
                            >
                              <BadgeCheck className="w-3.5 h-3.5" />
                              <span>Quitar</span>
                            </button>
                          );
                        })()}
                      </div>

                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => handleEditClick(tx)}
                          className="p-2 rounded-lg text-zinc-500 dark:text-zinc-400 hover:text-indigo-600 active:bg-indigo-500/15 cursor-pointer"
                          title="Editar"
                          aria-label="Editar fatura"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDuplicate(tx)}
                          className="p-2 rounded-lg text-zinc-500 dark:text-zinc-400 hover:text-emerald-600 active:bg-emerald-500/15 cursor-pointer"
                          title="Duplicar"
                          aria-label="Duplicar fatura"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTx(tx)}
                          className="p-2 rounded-lg text-zinc-500 dark:text-zinc-400 hover:text-rose-600 active:bg-rose-500/15 cursor-pointer"
                          title="Excluir"
                          aria-label="Excluir fatura"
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

      {/* Main Desktop Table Container (md+ & print) */}
      {renderDesktopTable && (
      <div className="w-full bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl shadow-xs overflow-hidden print:shadow-none print:border-none print:rounded-none">
        <div className="w-full overflow-x-auto print:overflow-visible">
          <table className="w-full text-left text-sm md:text-base border-collapse">
            <thead className="bg-zinc-100/90 dark:bg-[#181b21]/90 border-b border-zinc-200/80 dark:border-white/10 print:bg-transparent print:border-b-2 print:border-zinc-900 print:text-zinc-900 backdrop-blur-md sticky top-0 z-20">
              <tr>
                <th className="px-4 py-3.5 font-semibold text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400 select-none w-12 print:hidden text-center">
                  <label className="relative inline-flex items-center cursor-pointer justify-center">
                    <input 
                      type="checkbox" 
                      className="sr-only peer" 
                      checked={allVisibleSelected}
                      onChange={handleSelectAll}
                    />
                    <div className="w-4.5 h-4.5 bg-white/80 dark:bg-zinc-900 border-2 border-zinc-300 dark:border-zinc-700 rounded-md peer-checked:bg-indigo-600 peer-checked:border-indigo-600 flex items-center justify-center transition-colors shadow-xs">
                      {allVisibleSelected && <Check className="w-3 h-3 text-white stroke-3" />}
                    </div>
                  </label>
                </th>
                <th className="px-4 py-3.5 font-semibold text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400 cursor-pointer group hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors select-none" onClick={() => requestSort('date')}>
                  <div className="flex items-center gap-1">Data {renderSortIcon('date')}</div>
                </th>
                <th className="px-4 py-3.5 font-semibold text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400 cursor-pointer group hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors select-none" onClick={() => requestSort('description')}>
                  <div className="flex items-center gap-1">Descrição {renderSortIcon('description')}</div>
                </th>
                <th className="px-4 py-3.5 font-semibold text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400 cursor-pointer group hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors select-none" onClick={() => requestSort('category')}>
                  <div className="flex items-center gap-1">Categoria {renderSortIcon('category')}</div>
                </th>
                <th className="px-4 py-3.5 font-semibold text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400 cursor-pointer group hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors select-none" onClick={() => requestSort('currentInstallment')}>
                  <div className="flex items-center gap-1">Parcela {renderSortIcon('currentInstallment')}</div>
                </th>
                <th className="px-4 py-3.5 font-semibold text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400 cursor-pointer group hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors select-none" onClick={() => requestSort('amount')}>
                  <div className="flex items-center gap-1">Valor Parcela {renderSortIcon('amount')}</div>
                </th>
                <th className="px-4 py-3.5 font-semibold text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400 cursor-pointer group hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors select-none" onClick={() => requestSort('totalAmount')}>
                  <div className="flex items-center gap-1">Valor Total {renderSortIcon('totalAmount')}</div>
                </th>
                <th className="px-4 py-3.5 font-semibold text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400 text-center select-none cursor-pointer group hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors" onClick={() => requestSort('isPaid')}>
                  <div className="flex items-center justify-center gap-1">Status {renderSortIcon('isPaid')}</div>
                </th>
                <th className="px-4 py-3.5 font-semibold text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400 text-right select-none print:hidden">Ações</th>
              </tr>
            </thead>
            
            <tbody className="block md:table-row-group text-sm md:text-sm lg:text-base divide-y divide-zinc-100 dark:divide-white/5">
              <AnimatePresence initial={false}>
              {sortedTransactions.length === 0 ? (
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
                        onClick={clearAllFilters}
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold shadow-xs cursor-pointer transition-all"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Limpar Filtros e Busca
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedTransactions.map(tx => {
                  const txKey = getTransactionKey(tx);
                  const isEditing = editingId === txKey;
                  const isSelected = selectedIds.has(txKey);
                  
                  return (
                    <motion.tr 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.15 }}
                      key={txKey} 
                      className={`group table-row transition-colors print:border-b print:border-zinc-300 print:bg-transparent print:text-zinc-900 ${
                        isSelected 
                          ? 'bg-indigo-50/60 dark:bg-indigo-950/25' 
                          : 'bg-transparent hover:bg-zinc-50 dark:hover:bg-[#1f232c]/30'
                      }`}
                    >
                      {isEditing ? (
                        <td colSpan={9} className="p-5 md:p-6 bg-indigo-50/40 dark:bg-indigo-950/20 backdrop-blur-xl relative print:hidden border-y-2 border-indigo-500/30">
                          {/* Indicator line */}
                          <div className="hidden md:block absolute left-0 top-0 bottom-0 w-1.5 bg-indigo-500"></div>

                          {editError && (
                            <div role="alert" className="mb-4 px-3.5 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/50 text-xs font-semibold text-rose-700 dark:text-rose-300">
                              {editError}
                            </div>
                          )}

                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 w-full">
                            <div className="flex flex-col gap-1.5 w-full">
                              <span className="font-semibold text-[10px] uppercase tracking-widest text-zinc-500 dark:text-zinc-400">Vencimento (Dia / Data)</span>
                              <div className="flex items-center gap-1.5">
                                <CustomSelect
                                  value={getDayFromDateString(editDate)}
                                  onChange={val => setEditDate(prev => setDayInDateString(prev, Number(val)))}
                                  variant="indigo"
                                  size="sm"
                                  className="shrink-0 w-24"
                                  triggerClassName="h-10 rounded-xl"
                                  menuMinWidth={135}
                                  title="Escolher o dia de vencimento (1 a 31)"
                                  options={DAY_OPTIONS}
                                />
                                <input 
                                  type="date"
                                  className="flex-1 min-w-0 h-10 bg-white dark:bg-[#181b21] border border-zinc-300 dark:border-[#2f333e] rounded-xl px-2.5 py-2 text-xs font-bold outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 shadow-xs"
                                  value={editDate} onChange={e => setEditDate(e.target.value)}
                                />
                              </div>
                            </div>
                            <div className="flex flex-col gap-1.5 w-full">
                              <span className="font-semibold text-[10px] uppercase tracking-widest text-zinc-500 dark:text-zinc-400">Descrição</span>
                              <input 
                                type="text" 
                                className="w-full h-10 bg-white dark:bg-[#181b21] border border-zinc-300 dark:border-[#2f333e] rounded-xl px-3 py-2 text-xs font-bold outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 shadow-xs"
                                value={editDescription} onChange={e => setEditDescription(e.target.value)}
                              />
                            </div>
                            <div className="flex flex-col gap-1.5 w-full">
                              <span className="font-semibold text-[10px] uppercase tracking-widest text-zinc-500 dark:text-zinc-400">Categoria</span>
                              <CustomSelect
                                value={editCategory}
                                onChange={val => setEditCategory(val)}
                                size="sm"
                                className="w-full"
                                triggerClassName="h-10 rounded-xl"
                                options={customCats.map(cat => ({
                                  value: cat.id,
                                  label: cat.label,
                                  dotColor: cat.color,
                                }))}
                              />
                            </div>
                            <div className="flex flex-col gap-1.5 w-full">
                              <span className="font-semibold text-[10px] uppercase tracking-widest text-zinc-500 dark:text-zinc-400">Status</span>
                              <div className="flex items-center gap-1 bg-white dark:bg-[#181b21] border border-zinc-300 dark:border-[#2f333e] p-1 rounded-xl h-10.5 shadow-xs">
                                <button
                                  type="button"
                                  onClick={() => setEditIsPaid(true)}
                                  className={`flex-1 h-full rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                                    editIsPaid 
                                      ? 'bg-emerald-500 text-white shadow-xs' 
                                      : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                                  }`}
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  Pago
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditIsPaid(false)}
                                  className={`flex-1 h-full rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                                    !editIsPaid 
                                      ? 'bg-amber-500 text-white shadow-xs' 
                                      : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                                  }`}
                                >
                                  <Clock className="w-3.5 h-3.5" />
                                  Pendente
                                </button>
                              </div>
                            </div>
                            <div className="flex flex-col gap-1.5 w-full">
                              <span className="font-semibold text-[10px] uppercase tracking-widest text-zinc-500 dark:text-zinc-400">Método de Pgto</span>
                              <CustomSelect
                                value={editAccount}
                                onChange={val => setEditAccount(val)}
                                icon={<CreditCard className="w-3.5 h-3.5 text-indigo-500" />}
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
                            <div className="flex flex-col gap-1.5 w-full">
                              <span className="font-semibold text-[10px] uppercase tracking-widest text-zinc-500 dark:text-zinc-400">Anotação / Link</span>
                              <input 
                                type="text" 
                                className="w-full bg-white dark:bg-[#181b21] border border-zinc-300 dark:border-[#2f333e] rounded-xl px-3 py-2 text-xs font-bold outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 shadow-xs"
                                value={editAttachment} onChange={e => setEditAttachment(e.target.value)}
                                placeholder="Opcional"
                              />
                            </div>
                            <div className="flex flex-col gap-1.5 w-full">
                              <span className="font-semibold text-[10px] uppercase tracking-widest text-zinc-500 dark:text-zinc-400">Pasta / Grupo</span>
                              <input 
                                type="text" 
                                className="w-full bg-white dark:bg-[#181b21] border border-zinc-300 dark:border-[#2f333e] rounded-xl px-3 py-2 text-xs font-bold outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 shadow-xs"
                                value={editGroup} onChange={e => setEditGroup(e.target.value)}
                                placeholder="Ex: Viagem, Reforma (Opcional)"
                                list="existing-groups-datalist"
                              />
                              <datalist id="existing-groups-datalist">
                                {existingGroups.map(g => (
                                  <option key={g} value={g} />
                                ))}
                              </datalist>
                            </div>
                            <div className="flex flex-col gap-1.5 w-full">
                              <span className="font-semibold text-[10px] uppercase tracking-widest text-zinc-500 dark:text-zinc-400">Parcelas</span>
                              <div className="flex items-center justify-between gap-1 bg-zinc-100 dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-xl px-2 py-1 shadow-xs w-full h-10.5">
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => setEditCurrentInst(Math.max(1, (parseInt(editCurrentInst) || 1) - 1).toString())}
                                    className="w-7 h-7 flex items-center justify-center rounded-lg bg-white dark:bg-[#1c2028] border border-zinc-200 dark:border-[#2f333e] text-zinc-600 dark:text-zinc-300 hover:text-indigo-600 transition-colors cursor-pointer"
                                  >
                                    <Minus className="w-4 h-4" />
                                  </button>
                                  <input 
                                    type="number" 
                                    className="w-8 bg-transparent text-center text-sm font-semibold text-zinc-900 dark:text-white outline-none"
                                    value={editCurrentInst} onChange={e => setEditCurrentInst(e.target.value)} min="1"
                                    max={editTotalInst}
                                  />
                                  <button
                                    type="button"
                                    onClick={() => setEditCurrentInst(Math.min((parseInt(editTotalInst) || 2), (parseInt(editCurrentInst) || 1) + 1).toString())}
                                    className="w-7 h-7 flex items-center justify-center rounded-lg bg-white dark:bg-[#1c2028] border border-zinc-200 dark:border-[#2f333e] text-zinc-600 dark:text-zinc-300 hover:text-indigo-600 transition-colors cursor-pointer"
                                  >
                                    <Plus className="w-4 h-4" />
                                  </button>
                                </div>
                                <span className="text-zinc-400 dark:text-zinc-500 font-bold text-xs px-1">de</span>
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const newVal = Math.max(1, (parseInt(editTotalInst) || 1) - 1).toString();
                                      setEditTotalInst(newVal);
                                      if ((parseInt(editCurrentInst) || 1) > parseInt(newVal)) {
                                        setEditCurrentInst(newVal);
                                      }
                                      const amt = parseFloat(editAmount);
                                      if (!isNaN(amt)) setEditTotalAmount((amt * parseInt(newVal)).toFixed(2));
                                    }}
                                    className="w-7 h-7 flex items-center justify-center rounded-lg bg-white dark:bg-[#1c2028] border border-zinc-200 dark:border-[#2f333e] text-zinc-600 dark:text-zinc-300 hover:text-indigo-600 transition-colors cursor-pointer"
                                  >
                                    <Minus className="w-4 h-4" />
                                  </button>
                                  <input 
                                    type="number" 
                                    className="w-8 bg-transparent text-center text-sm font-semibold text-zinc-900 dark:text-white outline-none"
                                    value={editTotalInst} onChange={e => {
                                      const val = e.target.value;
                                      setEditTotalInst(val);
                                      const inst = parseInt(val) || 1;
                                      if (parseInt(editCurrentInst) > inst) {
                                        setEditCurrentInst(inst.toString());
                                      }
                                      const amt = parseFloat(editAmount);
                                      if (!isNaN(amt)) setEditTotalAmount((amt * inst).toFixed(2));
                                    }} min="1"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const newVal = ((parseInt(editTotalInst) || 1) + 1).toString();
                                      setEditTotalInst(newVal);
                                      const amt = parseFloat(editAmount);
                                      if (!isNaN(amt)) setEditTotalAmount((amt * parseInt(newVal)).toFixed(2));
                                    }}
                                    className="w-7 h-7 flex items-center justify-center rounded-lg bg-white dark:bg-[#1c2028] border border-zinc-200 dark:border-[#2f333e] text-zinc-600 dark:text-zinc-300 hover:text-indigo-600 transition-colors cursor-pointer"
                                  >
                                    <Plus className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>
                            </div>
                            <div className="flex flex-col gap-1.5 w-full">
                              <span className="font-semibold text-[10px] uppercase tracking-widest text-zinc-500 dark:text-zinc-400">Valor Parcela</span>
                              <div className="relative">
                                <span className="absolute left-3 top-2.5 text-zinc-400 dark:text-zinc-500 font-semibold text-sm pointer-events-none">{currencySymbol}</span>
                                <input 
                                  type="number" step="0.01" className="w-full bg-white dark:bg-[#181b21] border border-zinc-300 dark:border-[#2f333e] rounded-xl pl-9 pr-3 py-2 text-sm font-semibold text-indigo-600 dark:text-indigo-400 outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 shadow-xs"
                                  value={editAmount} onChange={e => {
                                    const val = e.target.value;
                                    setEditAmount(val);
                                    const amt = parseFloat(val);
                                    const inst = parseInt(editTotalInst) || 1;
                                    if (!isNaN(amt)) {
                                      setEditTotalAmount((amt * inst).toFixed(2));
                                    }
                                  }}
                                />
                              </div>
                            </div>
                            <div className="flex flex-col gap-1.5 w-full">
                              <span className="font-semibold text-[10px] uppercase tracking-widest text-zinc-500 dark:text-zinc-400">Valor Total</span>
                              <div className="relative">
                                <span className="absolute left-3 top-2.5 text-zinc-400 dark:text-zinc-500 font-semibold text-sm pointer-events-none">{currencySymbol}</span>
                                <input 
                                  type="number" step="0.01" className="w-full bg-white dark:bg-[#181b21] border border-zinc-300 dark:border-[#2f333e] rounded-xl pl-9 pr-3 py-2 text-sm font-semibold text-indigo-600 dark:text-indigo-400 outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 shadow-xs"
                                  value={editTotalAmount} onChange={e => {
                                    const val = e.target.value;
                                    setEditTotalAmount(val);
                                    const total = parseFloat(val);
                                    const inst = parseInt(editTotalInst) || 1;
                                    if (!isNaN(total)) {
                                      setEditAmount((total / inst).toFixed(2));
                                    }
                                  }}
                                />
                              </div>
                            </div>
                            <div className="flex flex-col sm:flex-row gap-4 w-full sm:col-span-2 lg:col-span-3 xl:col-span-4 mt-2 justify-between items-center border-t border-zinc-200/50 dark:border-white/10 pt-4">
                              <label className="flex w-full sm:w-auto items-center gap-3 cursor-pointer bg-white dark:bg-[#1c2028] border border-zinc-200 dark:border-[#2f333e] px-4 py-2.5 rounded-xl shadow-xs">
                                <input 
                                  type="checkbox" 
                                  checked={editIsFixed}
                                  onChange={e => {
                                    setEditIsFixed(e.target.checked);
                                    if(e.target.checked) {
                                      setEditTotalInst('1');
                                      setEditCurrentInst('1');
                                      setEditTotalAmount(editAmount);
                                    }
                                  }}
                                  className="w-4 h-4 text-purple-600 rounded border-zinc-300 focus:ring-purple-500"
                                />
                                <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300">Transformar em Fixo / Recorrente</span>
                              </label>
                              <div className="flex gap-2.5 w-full sm:w-auto justify-end">
                                <button onClick={() => setEditingId(null)} className="flex-1 sm:flex-none flex justify-center items-center px-4 py-2 rounded-xl bg-white dark:bg-[#1c2028] border border-zinc-200 dark:border-[#2f333e] text-zinc-700 dark:text-zinc-300 font-bold text-xs cursor-pointer shadow-xs hover:bg-zinc-50 dark:hover:bg-[#262a35]" title="Cancelar">
                                  <X className="w-4 h-4 mr-1.5" /> <span>Cancelar</span>
                                </button>
                                <button onClick={() => handleSave(tx)} className="flex-1 sm:flex-none flex justify-center items-center px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs shadow-md cursor-pointer" title="Salvar">
                                  <Check className="w-4 h-4 mr-1.5" /> <span>Salvar Alterações</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        </td>
                      ) : (
                        <>
                          {/* Selection Checkbox */}
                          <td className="px-5 py-4 table-cell print:hidden text-center w-12">
                            <div className="flex items-center justify-center">
                              <label className="relative inline-flex items-center cursor-pointer">
                                <input 
                                  type="checkbox" 
                                  className="sr-only peer" 
                                  checked={isSelected}
                                  onChange={() => handleToggleSelection(txKey)}
                                />
                                <div className="w-4.5 h-4.5 bg-white/80 dark:bg-zinc-900 border-2 border-zinc-300 dark:border-zinc-700 rounded-md peer-checked:bg-indigo-600 peer-checked:border-indigo-600 flex items-center justify-center transition-colors shadow-xs">
                                  {isSelected && <Check className="w-3 h-3 text-white stroke-3" />}
                                </div>
                              </label>
                            </div>
                          </td>

                          {/* Data / Vencimento Column */}
                          <td className="px-5 py-4 table-cell text-zinc-600 dark:text-zinc-400 whitespace-nowrap relative">
                            {quickDueDayTxId === txKey ? (
                              <div className="inline-flex items-center gap-1">
                                <CustomSelect
                                  autoOpen
                                  value={getDayFromDateString(tx.date)}
                                  onChange={val => {
                                    const chosenDay = Number(val);
                                    onUpdate({
                                      ...tx,
                                      date: setDayInDateString(tx.date, chosenDay),
                                    });
                                    setQuickDueDayTxId(null);
                                  }}
                                  onClose={() => setQuickDueDayTxId(null)}
                                  variant="indigo"
                                  size="xs"
                                  menuMinWidth={135}
                                  title="Escolher dia do vencimento"
                                  options={DAY_OPTIONS}
                                />
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setQuickDueDayTxId(txKey)}
                                className="group/date inline-flex items-center gap-1.5 px-2 py-1 -mx-2 rounded-lg hover:bg-indigo-500/10 text-left font-bold font-mono-numbers text-xs text-zinc-800 dark:text-zinc-200 hover:text-indigo-600 dark:hover:text-indigo-400 transition-all cursor-pointer"
                                title="Clique para escolher o dia de vencimento (1 a 31)"
                              >
                                <Calendar className="w-3.5 h-3.5 text-zinc-400 group-hover/date:text-indigo-500 transition-colors shrink-0" />
                                <span>{formatFullDate(tx.date)}</span>
                              </button>
                            )}
                          </td>

                          {/* Descrição Column */}
                          <td className="px-4 py-3.5 md:px-5 md:py-4 flex flex-col sm:flex-row sm:justify-between sm:items-center md:table-cell border-b md:border-none border-zinc-100 dark:border-zinc-800/50">
                            <span className="md:hidden font-bold uppercase text-[10px] text-zinc-400 mb-1 sm:mb-0">Descrição</span>
                            <div className="flex flex-col items-end md:items-start gap-1 justify-end md:justify-start">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-right md:text-left font-semibold text-zinc-900 dark:text-white tracking-tight">
                                  {tx.description}
                                </span>
                                {tx.isFixed && (
                                  <span className="flex items-center justify-center text-purple-700 bg-purple-500/15 dark:text-purple-300 dark:bg-purple-500/20 px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider border border-purple-500/30 backdrop-blur-md" title="Despesa Fixa Recorrente">
                                    Fixo
                                  </span>
                                )}
                                {tx.group && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setFolderFilter(tx.group === folderFilter ? '' : tx.group || '');
                                    }}
                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider border transition-all cursor-pointer backdrop-blur-md ${
                                      folderFilter === tx.group 
                                        ? 'bg-amber-500 text-white border-amber-600 shadow-xs' 
                                        : 'text-amber-700 bg-amber-500/15 dark:text-amber-300 dark:bg-amber-500/20 border-amber-500/30 hover:bg-amber-500/25'
                                    }`}
                                    title={`Filtrar pela pasta: ${tx.group}`}
                                  >
                                    <Folder className="w-2.5 h-2.5" />
                                    <span>{tx.group}</span>
                                  </button>
                                )}
                              </div>
                              {(tx.account || tx.attachment) && (
                                <div className="flex flex-wrap items-center gap-2 text-[11px] text-zinc-500 dark:text-zinc-400 font-semibold mt-0.5">
                                  {tx.account && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200 dark:border-[#2f333e] text-[10px] font-bold">
                                      <CreditCard className="w-3 h-3 text-zinc-400" />
                                      {getAccountLabel(tx.account)}
                                    </span>
                                  )}
                                  {tx.attachment && (() => {
                                    const isSafeImg = isSafeRasterDataImage(tx.attachment);
                                    const safeUrl = !isSafeImg ? getSafeExternalUrl(tx.attachment) : null;
                                    return (
                                      <span className="truncate max-w-35 md:max-w-50 text-[10px] font-bold" title="Anexo / Comprovante">
                                        {isSafeImg ? (
                                          <button
                                            type="button"
                                            className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                                            onClick={() => openSafeImagePreview(tx.attachment!)}
                                          >
                                            <Paperclip className="w-3 h-3" /> Ver Comprovante
                                          </button>
                                        ) : safeUrl ? (
                                          <a href={safeUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 hover:underline">
                                            <ExternalLink className="w-3 h-3" /> Link Anexo
                                          </a>
                                        ) : (
                                          <span className="inline-flex items-center gap-1 text-zinc-500 dark:text-zinc-400">
                                            <Paperclip className="w-3 h-3" /> {tx.attachment}
                                          </span>
                                        )}
                                      </span>
                                    );
                                  })()}
                                </div>
                              )}
                            </div>
                          </td>

                          {/* Categoria Column */}
                          <td className="px-4 py-3.5 md:px-5 md:py-4 flex justify-between items-center md:table-cell border-b md:border-none border-zinc-100 dark:border-zinc-800/50 whitespace-nowrap">
                            <span className="md:hidden font-bold uppercase text-[10px] text-zinc-400">Categoria</span>
                            <div className="flex items-center gap-2 justify-end md:justify-start">
                              <div className="p-1.5 rounded-xl bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200 dark:border-[#2f333e] shrink-0">
                                {getCategoryIcon(tx.category, customCats)}
                              </div>
                              <span className="font-semibold text-xs text-zinc-800 dark:text-zinc-200 capitalize">
                                {getCategoryLabel(tx.category)}
                              </span>
                            </div>
                          </td>

                          {/* Parcela Column */}
                          <td className="px-4 py-3.5 md:px-5 md:py-4 flex justify-between items-center md:table-cell border-b md:border-none border-zinc-100 dark:border-zinc-800/50 whitespace-nowrap">
                            <span className="md:hidden font-bold uppercase text-[10px] text-zinc-400">Parcela</span>
                            <span className="text-right md:text-left font-semibold text-zinc-600 dark:text-zinc-400">
                              {tx.totalInstallments && tx.totalInstallments > 1 ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-500/15 text-blue-700 dark:text-blue-300 font-bold text-xs border border-blue-500/30 font-mono-numbers backdrop-blur-md">
                                  {tx.currentInstallment || 1} / {tx.totalInstallments}
                                </span>
                              ) : (
                                <span className="text-zinc-400 dark:text-zinc-500 text-xs font-semibold">À vista</span>
                              )}
                            </span>
                          </td>

                          {/* Valor Parcela Column */}
                          <td className="px-4 py-3.5 md:px-5 md:py-4 flex justify-between items-center md:table-cell border-b md:border-none border-zinc-100 dark:border-zinc-800/50 whitespace-nowrap">
                            <span className="md:hidden font-bold uppercase text-[10px] text-zinc-400">Valor Parcela</span>
                            <span className={`text-right md:text-left font-semibold font-mono-numbers text-sm ${tx.type === 'income' ? 'text-emerald-600 dark:text-emerald-400' : 'text-zinc-900 dark:text-zinc-100'}`}>
                              {tx.type === 'income' ? '+' : ''}{formatCurrency(tx.amount)}
                            </span>
                          </td>

                          {/* Valor Total Column */}
                          <td className="px-4 py-3.5 md:px-5 md:py-4 flex justify-between items-center md:table-cell border-b md:border-none border-zinc-100 dark:border-zinc-800/50 whitespace-nowrap">
                            <span className="md:hidden font-bold uppercase text-[10px] text-zinc-400">Valor Total</span>
                            <span className={`text-right md:text-left font-bold font-mono-numbers text-xs ${tx.type === 'income' ? 'text-emerald-500 dark:text-emerald-400/80' : 'text-zinc-500 dark:text-zinc-400'}`}>
                              {tx.type === 'income' ? '+' : ''}{formatCurrency(tx.totalAmount || tx.amount)}
                            </span>
                          </td>

                          {/* Status Dedicated Column */}
                          <td className="px-4 py-3.5 md:px-5 md:py-4 flex justify-between items-center md:table-cell border-b md:border-none border-zinc-100 dark:border-zinc-800/50 md:text-center whitespace-nowrap">
                            <span className="md:hidden font-bold uppercase text-[10px] text-zinc-400">Status</span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onUpdate({ ...tx, isPaid: !tx.isPaid });
                              }}
                              title={tx.isPaid ? "Clique para desmarcar como pago (tornar pendente)" : "Clique para marcar como pago"}
                              className={`group/status inline-flex items-center justify-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wider border backdrop-blur-md transition-all cursor-pointer select-none shadow-xs hover:scale-105 active:scale-95 ${
                                tx.isPaid 
                                  ? 'text-emerald-700 bg-emerald-500/15 dark:text-emerald-300 dark:bg-emerald-500/20 border-emerald-500/30 hover:bg-amber-500/20 hover:text-amber-800 dark:hover:text-amber-200 hover:border-amber-500/40' 
                                  : 'text-amber-700 bg-amber-500/15 dark:text-amber-300 dark:bg-amber-500/20 border-amber-500/30 hover:bg-emerald-500/20 hover:text-emerald-800 dark:hover:text-emerald-200 hover:border-emerald-500/40'
                              }`}
                            >
                              {tx.isPaid ? (
                                <>
                                  <CheckCircle2 className="w-3.5 h-3.5 group-hover/status:hidden text-emerald-600 dark:text-emerald-400" />
                                  <Clock className="w-3.5 h-3.5 hidden group-hover/status:inline-block text-amber-600 dark:text-amber-400" />
                                  <span className="group-hover/status:hidden">Pago</span>
                                  <span className="hidden group-hover/status:inline">Desmarcar</span>
                                </>
                              ) : (
                                <>
                                  <Clock className="w-3.5 h-3.5 group-hover/status:hidden text-amber-600 dark:text-amber-400" />
                                  <CheckCircle2 className="w-3.5 h-3.5 hidden group-hover/status:inline-block text-emerald-600 dark:text-emerald-400" />
                                  <span className="group-hover/status:hidden">Pendente</span>
                                  <span className="hidden group-hover/status:inline">Pagar</span>
                                </>
                              )}
                            </button>
                          </td>
                          
                          {/* Ações Column */}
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
                                title={
                                  tx.type === 'income'
                                    ? (tx.isPaid ? "Desmarcar como recebido" : "Marcar como recebido")
                                    : (tx.isPaid ? "Desmarcar como pago (tornar pendente)" : "Marcar como pago")
                                }
                              >
                                {tx.isPaid ? <Clock className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
                                <span className="md:hidden text-xs font-bold ml-1.5">
                                  {tx.isPaid ? 'Desmarcar' : tx.type === 'income' ? 'Receber' : 'Pagar'}
                                </span>
                              </button>
                              {(() => {
                                const rowPayoff = getRowPayoffInfo(tx);
                                if (!rowPayoff) return null;
                                return (
                                  <button
                                    type="button"
                                    onClick={() => setPayoffTx(tx)}
                                    className="p-2 rounded-xl text-[#156773] dark:text-teal-300 hover:bg-teal-500/15 transition-all cursor-pointer"
                                    title={`Quitar dívida parcelada (${rowPayoff.unpaidCount} ${rowPayoff.unpaidCount === 1 ? 'parcela restante' : 'parcelas restantes'} · ${formatCurrency(rowPayoff.remainingAmount)})`}
                                    aria-label="Quitar dívida parcelada"
                                  >
                                    <BadgeCheck className="w-4 h-4" />
                                    <span className="md:hidden text-xs font-bold ml-1.5">Quitar dívida</span>
                                  </button>
                                );
                              })()}
                              <button 
                                onClick={() => handleEditClick(tx)} 
                                className="p-2 rounded-xl text-zinc-500 dark:text-zinc-400 hover:text-indigo-600 hover:bg-indigo-500/15 transition-all cursor-pointer" 
                                title="Editar"
                              >
                                <Pencil className="w-4 h-4" />
                                <span className="md:hidden text-xs font-bold ml-1.5">Editar</span>
                              </button>
                              <button 
                                onClick={() => onDuplicate(tx)} 
                                className="p-2 rounded-xl text-zinc-500 dark:text-zinc-400 hover:text-emerald-600 hover:bg-emerald-500/15 transition-all cursor-pointer" 
                                title="Duplicar"
                              >
                                <Copy className="w-4 h-4" />
                                <span className="md:hidden text-xs font-bold ml-1.5">Duplicar</span>
                              </button>
                              <button 
                                onClick={() => setDeleteTx(tx)} 
                                className="p-2 rounded-xl text-zinc-500 dark:text-zinc-400 hover:text-rose-600 hover:bg-rose-500/15 transition-all cursor-pointer" 
                                title="Excluir"
                              >
                                <Trash2 className="w-4 h-4" />
                                <span className="md:hidden text-xs font-bold ml-1.5">Excluir</span>
                              </button>
                            </div>
                          </td>
                        </>
                      )}
                    </motion.tr>
                  );
                })
              )}
              </AnimatePresence>
            </tbody>
            
            {/* Table Footer */}
            <tfoot className="bg-zinc-100/90 dark:bg-[#181b21]/90 border-t border-zinc-200/80 dark:border-white/10 print:bg-transparent print:border-t-2 print:border-zinc-900">
              <tr className="print:text-zinc-900">
                <td colSpan={5} className="px-6 py-3.5 font-semibold text-zinc-600 dark:text-zinc-300 text-right uppercase tracking-wider text-xs">
                  {hasSelection ? `Faturas (${selectedTransactions.length} selecionadas):` : 'Total Faturas (Despesas):'}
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

      {/* Pagination & Row Stats Controls */}
      <TablePagination
        totalItems={sortedTransactions.length}
        pageSize={pageSize}
        currentPage={currentPage}
        totalPages={totalPages}
        onPageSizeChange={setPageSize}
        onPageChange={setCurrentPage}
      />
      
      {/* Mobile Footer Card */}
      {!renderDesktopTable && (
      <div className="bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl p-5 mt-2 flex flex-col gap-3 shadow-xs">
        <h4 className="font-semibold text-xs uppercase tracking-widest text-zinc-400 dark:text-zinc-400 mb-1">
          {hasSelection ? `${selectedTransactions.length} SELECIONADA(S)` : 'RESUMO DE FATURAS'}
        </h4>
        <div className="flex justify-between items-center">
          <span className="font-bold text-zinc-700 dark:text-zinc-300 text-sm">Total Faturas (Parcela):</span>
          <span className="font-bold text-indigo-600 dark:text-indigo-400 text-lg font-mono-numbers">{formatCurrency(displayTotalInstallment)}</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="font-semibold text-zinc-500 dark:text-zinc-400 text-sm">Total Faturas (Integral):</span>
          <span className="font-semibold text-zinc-900 dark:text-zinc-200 font-mono-numbers">{formatCurrency(displayTotalFull)}</span>
        </div>
      </div>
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
        entityPluralLabel="fatura"
        selectedCount={selectedTransactions.length}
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

      <PayoffDebtModal
        summary={payoffSummary}
        onClose={() => setPayoffTx(null)}
        onConfirm={(opts) =>
          payoffTx && onPayoffDebt ? onPayoffDebt(payoffTx, opts) : Promise.resolve(false)
        }
      />
    </div>
  );
}