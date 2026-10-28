import { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Transaction, TransactionType } from '../types';
import { formatCurrency, formatDate } from '../lib/utils';
import { setDayInDateString, getDayFromDateString } from '../lib/dateUtils';
import { useSettings, getCategoryLabel, getAccountLabel, resolveCategoryKey, getCategoryColor } from '../lib/settings';
import { 
  ArrowUpDown, ArrowDown, ArrowUp, Pencil, Trash2, Utensils, Car, Home, Film, HeartPulse, GraduationCap, 
  CircleEllipsis, Repeat, Check, X, Search, Filter, Download, Printer, Minus, Plus, Copy, CheckCircle2, 
  Receipt, Clock, Shirt, PawPrint, Sofa, Landmark, TrendingUp, Laptop, Sparkles, Gift, Briefcase, Coffee, 
  Music, ShoppingBag, Plane, Gamepad2, Wrench, Scissors, Zap, ChevronLeft, ChevronRight, ChevronsLeft, 
  ChevronsRight, CreditCard, RotateCcw, Paperclip, ExternalLink,
  Folder, FolderPlus, Calendar
} from 'lucide-react';

const ICON_MAP: Record<string, React.ElementType> = {
  Utensils, Car, Home, Film, HeartPulse, GraduationCap, Shirt, PawPrint, Sofa, Landmark, TrendingUp, Laptop, Sparkles, Gift, Briefcase, Coffee, Music, ShoppingBag, Plane, Gamepad2, Wrench, Scissors, Zap, CircleEllipsis
};

const getCategoryIcon = (category: string, customCats: any[] = []) => {
  const canonical = resolveCategoryKey(category, customCats);
  switch(canonical) {
    case 'alimentacao': return <Utensils className="w-4 h-4 text-orange-500" />;
    case 'transporte': return <Car className="w-4 h-4 text-blue-500" />;
    case 'moradia': return <Home className="w-4 h-4 text-violet-500" />;
    case 'lazer': return <Film className="w-4 h-4 text-pink-500" />;
    case 'saude': return <HeartPulse className="w-4 h-4 text-emerald-500" />;
    case 'educacao': return <GraduationCap className="w-4 h-4 text-amber-500" />;
    case 'vestuario': return <Shirt className="w-4 h-4 text-purple-500" />;
    case 'pet': return <PawPrint className="w-4 h-4 text-teal-500" />;
    case 'casa': return <Sofa className="w-4 h-4 text-indigo-500" />;
    case 'impostos': return <Landmark className="w-4 h-4 text-red-500" />;
    case 'investimentos': return <TrendingUp className="w-4 h-4 text-green-500" />;
    case 'tecnologia': return <Laptop className="w-4 h-4 text-sky-500" />;
    case 'beleza': return <Sparkles className="w-4 h-4 text-rose-500" />;
    case 'presentes': return <Gift className="w-4 h-4 text-amber-400" />;
    default:
      const customCat = customCats.find(c => c.id === canonical || c.id === category);
      if (customCat && (customCat as any).icon && ICON_MAP[(customCat as any).icon]) {
        const Icon = ICON_MAP[(customCat as any).icon];
        return <Icon className="w-4 h-4" style={{ color: customCat.color }} />;
      }
      return <CircleEllipsis className="w-4 h-4 text-gray-500" />;
  }
};

const formatFullDate = (dateString: string) => {
  if (!dateString) return '-';
  const parts = dateString.split('-');
  if (parts.length === 3) {
    const [year, month, day] = parts;
    return `${day}/${month}/${year}`;
  }
  return formatDate(dateString);
};

interface TransactionsTableProps {
  transactions: Transaction[];
  onUpdate: (tx: Transaction) => void;
  onDelete: (id: string) => void;
  onDuplicate: (tx: Transaction) => void;
  onBulkDelete?: (ids: string[]) => void;
  onBulkUpdate?: (ids: string[], updates: Partial<Transaction>) => void;
  initialFilter?: { status?: string; category?: string };
}

export function TransactionsTable({ 
  transactions, 
  onUpdate, 
  onDelete, 
  onDuplicate, 
  onBulkDelete, 
  onBulkUpdate,
  initialFilter 
}: TransactionsTableProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [quickDueDayTxId, setQuickDueDayTxId] = useState<string | null>(null);
  const [sortConfig, setSortConfig] = useState<{ key: keyof Transaction, direction: 'asc' | 'desc' } | null>(null);
  const [deleteTx, setDeleteTx] = useState<Transaction | null>(null);
  
  // Settings
  const { categories: customCats, accounts: customAccs } = useSettings();

  // Search and Filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState(initialFilter?.category || '');
  const [statusFilter, setStatusFilter] = useState(initialFilter?.status || 'all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'expense' | 'income'>('all');
  const [folderFilter, setFolderFilter] = useState('');

  // Group / Folder Modal State
  const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);
  const [groupInput, setGroupInput] = useState('');

  // Extract all distinct existing group/folder names from transactions
  const existingGroups = useMemo(() => {
    const set = new Set<string>();
    transactions.forEach(t => {
      if (t.group && t.group.trim()) {
        set.add(t.group.trim());
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [transactions]);

  useEffect(() => {
    if (initialFilter) {
      if (initialFilter.category !== undefined) setCategoryFilter(initialFilter.category);
      if (initialFilter.status !== undefined) setStatusFilter(initialFilter.status);
    }
  }, [initialFilter]);

  // Selection state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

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

  const handleEditClick = (tx: Transaction) => {
    setEditingId(tx.id);
    setEditDate(tx.date);
    setEditDescription(tx.description);
    setEditCategory(resolveCategoryKey(tx.category, customCats));
    setEditAmount(tx.amount.toFixed(2));
    setEditTotalAmount((tx.totalAmount || tx.amount).toFixed(2));
    setEditCurrentInst((tx.originalCurrentInstallment || tx.currentInstallment)?.toString() || '1');
    setEditTotalInst(tx.totalInstallments?.toString() || '1');
    setEditIsFixed(tx.isFixed || false);
    setEditAccount(tx.account || '');
    setEditAttachment(tx.attachment || '');
    setEditGroup(tx.group || '');
    setEditType(tx.type || 'expense');
    setEditIsPaid(tx.isPaid !== false);
  };

  const handleSave = (tx: Transaction) => {
    const updatedAmount = parseFloat(editAmount);
    const updatedTotalAmount = parseFloat(editTotalAmount);
    const updatedCurrentInst = parseInt(editCurrentInst);
    const updatedTotalInst = parseInt(editTotalInst);

    if (isNaN(updatedAmount) || isNaN(updatedTotalAmount) || !editDescription.trim() || !editDate) return;

    const payload = {
      ...tx,
      date: editDate,
      description: editDescription.trim(),
      category: editCategory as any,
      type: editType,
      amount: updatedAmount,
      totalAmount: updatedTotalAmount,
      currentInstallment: isNaN(updatedCurrentInst) ? 1 : updatedCurrentInst,
      totalInstallments: isNaN(updatedTotalInst) ? 1 : updatedTotalInst,
      isFixed: editIsFixed,
      account: editAccount || undefined,
      attachment: editAttachment.trim() || undefined,
      group: editGroup.trim() || undefined,
      isPaid: editIsPaid,
    };

    onUpdate(payload);
    setEditingId(null);
  };

  const handleToggleSelection = (id: string) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    setSelectedIds(newSet);
  };

  const handleSelectAll = () => {
    if (selectedIds.size === sortedTransactions.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(sortedTransactions.map(tx => tx.id)));
    }
  };

  const handleExportCSV = () => {
    if (sortedTransactions.length === 0) return;
    const headers = ['Data', 'Descrição', 'Categoria', 'Parcela', 'Valor Parcela', 'Valor Total', 'Status'];
    const rows = sortedTransactions.map(tx => [
      formatFullDate(tx.date),
      `"${tx.description.replace(/"/g, '""')}"`,
      getCategoryLabel(tx.category),
      tx.totalInstallments && tx.totalInstallments > 1 ? `${tx.currentInstallment}/${tx.totalInstallments}` : 'À vista',
      `"${tx.amount.toFixed(2).replace('.', ',')}"`,
      `"${(tx.totalAmount || tx.amount).toFixed(2).replace('.', ',')}"`,
      tx.isPaid ? 'Pago' : 'Pendente'
    ]);
    const csvContent = '\uFEFF' + [headers.join(';'), ...rows.map(e => e.join(';'))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `faturas_${new Date().getTime()}.csv`;
    link.click();
  };

  const handlePrint = () => {
    window.print();
  };

  const sortedTransactions = useMemo(() => {
    let filterableItems = transactions.filter(tx => {
      const matchesSearch = (tx.description || '').toLowerCase().includes((searchTerm || '').toLowerCase()) ||
        (tx.attachment || '').toLowerCase().includes((searchTerm || '').toLowerCase()) ||
        (tx.group || '').toLowerCase().includes((searchTerm || '').toLowerCase());
      const matchesCategory = categoryFilter === '' || 
        tx.category === categoryFilter || 
        resolveCategoryKey(tx.category, customCats) === categoryFilter;
      const matchesStatus = statusFilter === 'all' ? true : statusFilter === 'paid' ? tx.isPaid : !tx.isPaid;
      const matchesType = typeFilter === 'all'
        ? true
        : typeFilter === 'income'
          ? tx.type === 'income'
          : tx.type !== 'income';
      const matchesFolder = folderFilter === '' 
        ? true 
        : folderFilter === '__none__' 
          ? !tx.group 
          : tx.group === folderFilter;
      return matchesSearch && matchesCategory && matchesStatus && matchesType && matchesFolder;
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
  }, [transactions, sortConfig, searchTerm, categoryFilter, statusFilter, typeFilter, folderFilter, customCats]);

  const requestSort = (key: keyof Transaction) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const renderSortIcon = (columnKey: keyof Transaction) => {
    if (!sortConfig || sortConfig.key !== columnKey) {
      return <ArrowUpDown className="w-3.5 h-3.5 ml-1.5 inline-block opacity-40 group-hover:opacity-100 transition-opacity text-slate-400" />;
    }
    return sortConfig.direction === 'asc' 
      ? <ArrowUp className="w-3.5 h-3.5 ml-1.5 inline-block text-indigo-600 dark:text-indigo-400" /> 
      : <ArrowDown className="w-3.5 h-3.5 ml-1.5 inline-block text-indigo-600 dark:text-indigo-400" />;
  };

  // Base metrics calculated across matching search/category/folder filters
  const summaryMetrics = useMemo(() => {
    let total = 0;
    let paid = 0;
    let pending = 0;
    let paidCount = 0;
    let pendingCount = 0;

    const baseItems = transactions.filter(tx => {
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
      if (tx.type === 'income') continue;
      total += amt;
      if (tx.isPaid) {
        paid += amt;
        paidCount++;
      } else {
        pending += amt;
        pendingCount++;
      }
    }

    const incomeItems = baseItems.filter(tx => tx.type === 'income');
    const incomeTotal = incomeItems.reduce((sum, tx) => sum + (tx.amount || 0), 0);
    const incomeCount = incomeItems.length;

    const totalCount = paidCount + pendingCount;
    const paidPercentage = total > 0 ? (paid / total) * 100 : 0;
    const pendingPercentage = total > 0 ? (pending / total) * 100 : 0;

    return { total, paid, pending, totalCount, paidCount, pendingCount, paidPercentage, pendingPercentage, incomeTotal, incomeCount };
  }, [transactions, searchTerm, categoryFilter, folderFilter, customCats]);

  const [pageSize, setPageSize] = useState<number>(25);
  const [currentPage, setCurrentPage] = useState<number>(1);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, categoryFilter, statusFilter, folderFilter, sortConfig]);

  const totalPages = Math.max(1, Math.ceil(sortedTransactions.length / (pageSize > 0 ? pageSize : 1)));
  const paginatedTransactions = useMemo(() => {
    if (pageSize <= 0) return sortedTransactions;
    const start = (currentPage - 1) * pageSize;
    return sortedTransactions.slice(start, start + pageSize);
  }, [sortedTransactions, currentPage, pageSize]);

  const selectedTransactions = useMemo(() => {
    return sortedTransactions.filter(tx => selectedIds.has(tx.id));
  }, [sortedTransactions, selectedIds]);

  const hasSelection = selectedTransactions.length > 0;
  const targetRows = hasSelection ? selectedTransactions : sortedTransactions;
  
  const displayTotalInstallment = targetRows
    .filter(tx => tx.type !== 'income')
    .reduce((acc, tx) => acc + tx.amount, 0);

  const displayTotalFull = targetRows
    .filter(tx => tx.type !== 'income')
    .reduce((acc, tx) => acc + (tx.totalAmount || tx.amount), 0);

  const displayIncomeTotal = targetRows
    .filter(tx => tx.type === 'income')
    .reduce((acc, tx) => acc + tx.amount, 0);

  const hasActiveFilters = Boolean(searchTerm.trim() || categoryFilter || statusFilter !== 'all' || typeFilter !== 'all' || folderFilter);

  const clearAllFilters = () => {
    setSearchTerm('');
    setCategoryFilter('');
    setStatusFilter('all');
    setTypeFilter('all');
    setFolderFilter('');
  };

  if (transactions.length === 0) {
    return (
      <div className="bg-white/70 dark:bg-zinc-900/40 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-3xl p-12 text-center transition-all flex flex-col items-center justify-center min-h-80 shadow-xs backdrop-blur-md mt-4">
        <div className="w-20 h-20 bg-linear-to-tr from-indigo-100 to-emerald-100 dark:from-indigo-950/40 dark:to-emerald-950/40 rounded-3xl flex items-center justify-center mb-6 shadow-xs border border-indigo-200/50 dark:border-indigo-800/40 rotate-2 hover:rotate-0 transition-transform">
          <Receipt className="w-10 h-10 text-indigo-600 dark:text-indigo-400 stroke-[1.8]" />
        </div>
        <h3 className="text-slate-900 dark:text-zinc-100 text-xl font-black tracking-tight mb-2">Nenhuma fatura cadastrada</h3>
        <p className="text-slate-500 dark:text-zinc-400 text-xs sm:text-sm max-w-sm mx-auto font-medium leading-relaxed">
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

      {/* Quick Summary Cards (Interactive Filters) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 print:hidden">
        {/* Card 1: Total Faturas (Apenas Despesas) */}
        <div 
          onClick={() => {
            setStatusFilter('all');
            setTypeFilter(typeFilter === 'expense' ? 'all' : 'expense');
          }}
          className={`card-hover-fx bg-white dark:bg-[#111726] border rounded-2xl p-4.5 px-5 flex flex-col justify-between group transition-all cursor-pointer relative overflow-hidden ${
            statusFilter === 'all' && typeFilter === 'expense'
              ? 'border-indigo-500 shadow-md ring-2 ring-indigo-500/20 dark:ring-indigo-500/30 -translate-y-0.5'
              : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 shadow-xs hover:-translate-y-0.5'
          } border-t-[3px] border-t-indigo-500`}
          title="Clique para filtrar apenas as faturas (despesas)"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-zinc-400">Total Faturas</p>
                <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-500/20 font-mono-numbers">
                  {summaryMetrics.totalCount} faturas
                </span>
              </div>
              <p className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-zinc-100 font-mono-numbers mt-1.5 drop-shadow-xs">
                {formatCurrency(summaryMetrics.total)}
              </p>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center border border-indigo-500/20 group-hover:scale-110 transition-transform shrink-0">
              <Receipt className="w-5 h-5 stroke-[2.2]" />
            </div>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-white/5 flex items-center justify-between text-[11px] font-bold text-slate-500 dark:text-zinc-400">
            <span>Soma exclusiva de despesas</span>
            <span className={`text-[11px] font-black transition-colors ${typeFilter === 'expense' && statusFilter === 'all' ? 'text-indigo-600 dark:text-indigo-400' : 'group-hover:text-slate-800 dark:group-hover:text-zinc-200'}`}>
              {typeFilter === 'expense' && statusFilter === 'all' ? '● Só faturas' : 'Filtrar faturas →'}
            </span>
          </div>
        </div>

        {/* Card 2: Liquidadas */}
        <div 
          onClick={() => {
            setTypeFilter('expense');
            setStatusFilter(statusFilter === 'paid' ? 'all' : 'paid');
          }}
          className={`card-hover-fx bg-white dark:bg-[#111726] border rounded-2xl p-4.5 px-5 flex flex-col justify-between group transition-all cursor-pointer relative overflow-hidden ${
            statusFilter === 'paid' && typeFilter !== 'income'
              ? 'border-emerald-500 shadow-md ring-2 ring-emerald-500/20 dark:ring-emerald-500/30 -translate-y-0.5'
              : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 shadow-xs hover:-translate-y-0.5'
          } border-t-[3px] border-t-emerald-500`}
          title="Clique para filtrar apenas faturas pagas"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-zinc-400">Faturas Pagas</p>
                <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 font-mono-numbers">
                  {summaryMetrics.paidCount} pagas ({summaryMetrics.paidPercentage.toFixed(0)}%)
                </span>
              </div>
              <p className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400 font-mono-numbers mt-1.5 drop-shadow-xs">
                {formatCurrency(summaryMetrics.paid)}
              </p>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center border border-emerald-500/20 group-hover:scale-110 transition-transform shrink-0">
              <CheckCircle2 className="w-5 h-5 stroke-[2.2]" />
            </div>
          </div>
          {/* Progress Bar */}
          <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-white/5 flex flex-col gap-1.5">
            <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div 
                className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, summaryMetrics.paidPercentage)}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 dark:text-zinc-400">
              <span>{summaryMetrics.paidPercentage.toFixed(0)}% quitado</span>
              <span className={`text-[11px] font-black transition-colors ${statusFilter === 'paid' && typeFilter !== 'income' ? 'text-emerald-600 dark:text-emerald-400' : 'group-hover:text-emerald-500'}`}>
                {statusFilter === 'paid' && typeFilter !== 'income' ? '● Filtro ativo' : 'Filtrar pagas →'}
              </span>
            </div>
          </div>
        </div>

        {/* Card 3: Pendentes */}
        <div 
          onClick={() => {
            setTypeFilter('expense');
            setStatusFilter(statusFilter === 'pending' ? 'all' : 'pending');
          }}
          className={`card-hover-fx bg-white dark:bg-[#111726] border rounded-2xl p-4.5 px-5 flex flex-col justify-between group transition-all cursor-pointer relative overflow-hidden ${
            statusFilter === 'pending' && typeFilter !== 'income'
              ? 'border-amber-500 shadow-md ring-2 ring-amber-500/20 dark:ring-amber-500/30 -translate-y-0.5'
              : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 shadow-xs hover:-translate-y-0.5'
          } border-t-[3px] border-t-amber-500`}
          title="Clique para filtrar apenas faturas pendentes"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-zinc-400">Pendentes</p>
                <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20 font-mono-numbers">
                  {summaryMetrics.pendingCount} pendentes
                </span>
              </div>
              <p className="text-2xl sm:text-3xl font-black text-amber-600 dark:text-amber-400 font-mono-numbers mt-1.5 drop-shadow-xs">
                {formatCurrency(summaryMetrics.pending)}
              </p>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center border border-amber-500/20 group-hover:scale-110 transition-transform shrink-0">
              <Clock className="w-5 h-5 stroke-[2.2]" />
            </div>
          </div>
          {/* Progress Bar */}
          <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-white/5 flex flex-col gap-1.5">
            <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div 
                className="h-full bg-amber-500 rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, summaryMetrics.pendingPercentage)}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 dark:text-zinc-400">
              <span>{summaryMetrics.pendingPercentage.toFixed(0)}% a vencer</span>
              <span className={`text-[11px] font-black transition-colors ${statusFilter === 'pending' && typeFilter !== 'income' ? 'text-amber-600 dark:text-amber-400' : 'group-hover:text-amber-500'}`}>
                {statusFilter === 'pending' && typeFilter !== 'income' ? '● Filtro ativo' : 'Filtrar pendentes →'}
              </span>
            </div>
          </div>
        </div>

        {/* Card 4: Receitas / Entradas (Separado do Total de Faturas) */}
        <div 
          onClick={() => {
            setStatusFilter('all');
            setTypeFilter(typeFilter === 'income' ? 'all' : 'income');
          }}
          className={`card-hover-fx bg-white dark:bg-[#111726] border rounded-2xl p-4.5 px-5 flex flex-col justify-between group transition-all cursor-pointer relative overflow-hidden ${
            typeFilter === 'income'
              ? 'border-teal-500 shadow-md ring-2 ring-teal-500/20 dark:ring-teal-500/30 -translate-y-0.5'
              : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 shadow-xs hover:-translate-y-0.5'
          } border-t-[3px] border-t-teal-500`}
          title="Clique para listar apenas as receitas e entradas"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-zinc-400">Total Receitas</p>
                <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-teal-500/10 text-teal-700 dark:text-teal-300 border border-teal-500/20 font-mono-numbers">
                  {summaryMetrics.incomeCount} {summaryMetrics.incomeCount === 1 ? 'entrada' : 'entradas'}
                </span>
              </div>
              <p className="text-2xl sm:text-3xl font-black text-teal-600 dark:text-teal-400 font-mono-numbers mt-1.5 drop-shadow-xs">
                +{formatCurrency(summaryMetrics.incomeTotal)}
              </p>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-teal-500/10 text-teal-600 dark:text-teal-400 flex items-center justify-center border border-teal-500/20 group-hover:scale-110 transition-transform shrink-0">
              <TrendingUp className="w-5 h-5 stroke-[2.2]" />
            </div>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-white/5 flex items-center justify-between text-[11px] font-bold text-slate-500 dark:text-zinc-400">
            <span>Entradas separadas das faturas</span>
            <span className={`text-[11px] font-black transition-colors ${typeFilter === 'income' ? 'text-teal-600 dark:text-teal-400' : 'group-hover:text-teal-500'}`}>
              {typeFilter === 'income' ? '● Só receitas' : 'Filtrar receitas →'}
            </span>
          </div>
        </div>
      </div>

      {/* Modern Toolbar (Filters, Search, Bulk Actions & Export) */}
      <div className="bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col gap-3 print:hidden shadow-xs">
        <div className="flex flex-col lg:flex-row gap-3 justify-between items-stretch lg:items-center">
          {/* Search & Filters */}
          <div className="flex flex-col sm:flex-row flex-wrap gap-2.5 flex-1">
            <div className="relative flex-1 min-w-50 sm:max-w-72">
              <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400 dark:text-zinc-500 pointer-events-none" />
              <input 
                type="text" 
                placeholder="Buscar descrição, nota, comprovante..." 
                className="w-full bg-slate-50 dark:bg-[#0a0f1d] border border-slate-300 dark:border-slate-700/80 rounded-xl pl-9.5 pr-8 py-2 text-xs font-bold text-slate-800 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 dark:focus:border-indigo-500 outline-none transition-all shadow-xs"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
              />
              {searchTerm && (
                <button 
                  onClick={() => setSearchTerm('')} 
                  className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 p-0.5 cursor-pointer"
                  title="Limpar busca"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="relative sm:w-48">
              <Filter className="absolute left-3.5 top-3 w-4 h-4 text-slate-400 dark:text-zinc-500 pointer-events-none" />
              <select 
                className="w-full bg-slate-50 dark:bg-[#0a0f1d] border border-slate-300 dark:border-slate-700/80 rounded-xl pl-9.5 pr-8 py-2 text-xs font-bold text-slate-800 dark:text-zinc-100 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 dark:focus:border-indigo-500 outline-none cursor-pointer transition-all shadow-xs appearance-none"
                value={categoryFilter}
                onChange={e => setCategoryFilter(e.target.value)}
              >
                <option value="" className="bg-slate-100 dark:bg-zinc-900">Todas as categorias</option>
                {customCats.map(cat => (
                  <option key={cat.id} value={cat.id} className="bg-slate-100 dark:bg-zinc-900">{cat.label}</option>
                ))}
              </select>
            </div>

            <div className="relative sm:w-40">
              <select 
                className="w-full bg-slate-50 dark:bg-[#0a0f1d] border border-slate-300 dark:border-slate-700/80 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 dark:text-zinc-100 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 dark:focus:border-indigo-500 outline-none cursor-pointer transition-all shadow-xs"
                value={typeFilter}
                onChange={e => setTypeFilter(e.target.value as 'all' | 'expense' | 'income')}
              >
                <option value="all" className="bg-slate-100 dark:bg-zinc-900">Tipo: Todos</option>
                <option value="expense" className="bg-slate-100 dark:bg-zinc-900">Tipo: Faturas / Despesas</option>
                <option value="income" className="bg-slate-100 dark:bg-zinc-900">Tipo: Receitas</option>
              </select>
            </div>

            <div className="relative sm:w-40">
              <select 
                className="w-full bg-slate-50 dark:bg-[#0a0f1d] border border-slate-300 dark:border-slate-700/80 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 dark:text-zinc-100 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 dark:focus:border-indigo-500 outline-none cursor-pointer transition-all shadow-xs"
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
              >
                <option value="all" className="bg-slate-100 dark:bg-zinc-900">Status: Todos</option>
                <option value="paid" className="bg-slate-100 dark:bg-zinc-900">Status: Pagos</option>
                <option value="pending" className="bg-slate-100 dark:bg-zinc-900">Status: Pendentes</option>
              </select>
            </div>

            {existingGroups.length > 0 && (
              <div className="relative sm:w-44">
                <Folder className="absolute left-3.5 top-3 w-4 h-4 text-violet-400 pointer-events-none" />
                <select 
                  className="w-full bg-slate-50 dark:bg-[#0a0f1d] border border-slate-300 dark:border-slate-700/80 rounded-xl pl-9.5 pr-8 py-2 text-xs font-bold text-slate-800 dark:text-zinc-100 focus:ring-2 focus:ring-violet-500/20 focus:border-violet-600 dark:focus:border-violet-500 outline-none cursor-pointer transition-all shadow-xs appearance-none"
                  value={folderFilter}
                  onChange={e => setFolderFilter(e.target.value)}
                >
                  <option value="" className="bg-slate-100 dark:bg-zinc-900">Todas as pastas</option>
                  <option value="__none__" className="bg-slate-100 dark:bg-zinc-900">Sem pasta (avulsas)</option>
                  {existingGroups.map(grp => (
                    <option key={grp} value={grp} className="bg-slate-100 dark:bg-zinc-900">📁 {grp}</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Action Tools & Export */}
          <div className="flex items-center gap-2 flex-wrap justify-end">
            <button 
              onClick={handleExportCSV} 
              className="flex items-center justify-center gap-1.5 px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700/80 text-slate-700 dark:text-zinc-200 rounded-xl text-xs font-black cursor-pointer shadow-xs transition-all"
              title="Exportar dados filtrados para arquivo CSV"
            >
              <Download className="w-3.5 h-3.5" /> CSV
            </button>
            <button 
              onClick={handlePrint} 
              className="flex items-center justify-center gap-1.5 px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700/80 text-slate-700 dark:text-zinc-200 rounded-xl text-xs font-black cursor-pointer shadow-xs transition-all"
              title="Imprimir ou salvar como PDF"
            >
              <Printer className="w-3.5 h-3.5" /> PDF
            </button>
          </div>
        </div>

        {/* Active Filters Bar */}
        {hasActiveFilters && (
          <div className="flex items-center flex-wrap gap-2 pt-2.5 border-t border-slate-100 dark:border-white/5 text-xs">
            <span className="text-slate-400 dark:text-zinc-500 font-bold text-[11px] uppercase tracking-wider">Filtros:</span>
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
            {typeFilter !== 'all' && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-bold border border-emerald-500/20 text-xs">
                Tipo: {typeFilter === 'expense' ? 'Apenas Faturas' : 'Apenas Receitas'}
                <button onClick={() => setTypeFilter('all')} className="hover:text-rose-500 cursor-pointer p-0.5"><X className="w-3 h-3" /></button>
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
              className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 font-bold cursor-pointer ml-auto transition-colors"
            >
              <RotateCcw className="w-3 h-3" /> Limpar filtros
            </button>
          </div>
        )}

        {/* Bulk Action Controls */}
        {hasSelection && (
          <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/80 dark:border-indigo-800/40 rounded-xl animate-in fade-in duration-150">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-xs font-black font-mono-numbers shadow-xs">
                {selectedIds.size}
              </span>
              <span className="text-xs font-extrabold text-indigo-950 dark:text-indigo-200">
                fatura(s) selecionada(s)
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Ajustar Dia de Vencimento em Massa */}
              <div className="relative flex items-center">
                <Calendar className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 absolute left-2.5 pointer-events-none" />
                <select
                  defaultValue=""
                  onChange={(e) => {
                    const chosenDay = Number(e.target.value);
                    if (!chosenDay) return;
                    const txsToChange = sortedTransactions.filter(t => selectedIds.has(t.id));
                    txsToChange.forEach(t => {
                      onUpdate({
                        ...t,
                        date: setDayInDateString(t.date, chosenDay),
                      });
                    });
                    setSelectedIds(new Set());
                    e.target.value = '';
                  }}
                  className="pl-7 pr-3 py-1.5 bg-white dark:bg-slate-800 border border-indigo-300 dark:border-indigo-700 text-indigo-700 dark:text-indigo-300 rounded-lg text-xs font-black shadow-xs cursor-pointer outline-none"
                  title="Escolher um dia de vencimento para todas as faturas selecionadas"
                >
                  <option value="" disabled>Vencimento (Dia)...</option>
                  {Array.from({ length: 31 }, (_, i) => i + 1).map(d => (
                    <option key={d} value={d} className="bg-slate-100 dark:bg-zinc-900 text-slate-900 dark:text-zinc-100">
                      Dia {String(d).padStart(2, '0')}
                    </option>
                  ))}
                </select>
              </div>

              {/* Agrupar em Pasta Button */}
              <button 
                type="button"
                onClick={() => {
                  setGroupInput('');
                  setIsGroupModalOpen(true);
                }} 
                className="flex items-center gap-1.5 px-3 py-1.5 bg-violet-600 hover:bg-violet-500 text-white rounded-lg text-xs font-black shadow-xs transition-all cursor-pointer" 
                title="Agrupar faturas selecionadas em uma pasta ou grupo"
              >
                <FolderPlus className="w-3.5 h-3.5" /> Agrupar em Pasta
              </button>

              <button 
                onClick={() => {
                  onBulkUpdate?.(Array.from(selectedIds), { isPaid: true });
                  setSelectedIds(new Set());
                }} 
                className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-black shadow-xs transition-all cursor-pointer" 
                title="Marcar todas as faturas selecionadas como pagas"
              >
                <CheckCircle2 className="w-3.5 h-3.5" /> Pagar Selecionados
              </button>
              <button 
                onClick={() => {
                  onBulkUpdate?.(Array.from(selectedIds), { isPaid: false });
                  setSelectedIds(new Set());
                }} 
                className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-white rounded-lg text-xs font-black shadow-xs transition-all cursor-pointer" 
                title="Desmarcar pagamento e tornar faturas pendentes"
              >
                <Clock className="w-3.5 h-3.5" /> Marcar como Pendente
              </button>
              <button 
                onClick={() => {
                  if (confirm(`Tem certeza que deseja excluir ${selectedIds.size} faturas?`)) {
                    onBulkDelete?.(Array.from(selectedIds));
                    setSelectedIds(new Set());
                  }
                }} 
                className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-black shadow-xs transition-all cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> Excluir
              </button>
              <button 
                onClick={() => setSelectedIds(new Set())}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
                title="Cancelar seleção"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Main Table Container */}
      <div className="w-full bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden print:shadow-none print:border-none print:rounded-none">
        <div className="w-full overflow-x-auto print:overflow-visible">
          <table className="w-full text-left text-sm md:text-base border-collapse">
            <thead className="hidden md:table-header-group bg-slate-100/90 dark:bg-[#0c1222]/90 border-b border-slate-200/80 dark:border-white/10 print:bg-transparent print:border-b-2 print:border-zinc-900 print:text-zinc-900 backdrop-blur-md sticky top-0 z-20">
              <tr>
                <th className="px-4 py-3.5 font-black text-[11px] uppercase tracking-wider text-slate-500 dark:text-zinc-400 select-none w-12 print:hidden text-center">
                  <label className="relative inline-flex items-center cursor-pointer justify-center">
                    <input 
                      type="checkbox" 
                      className="sr-only peer" 
                      checked={sortedTransactions.length > 0 && selectedIds.size === sortedTransactions.length}
                      onChange={handleSelectAll}
                    />
                    <div className="w-4.5 h-4.5 bg-white/80 dark:bg-zinc-900 border-2 border-slate-300 dark:border-zinc-700 rounded-md peer-checked:bg-indigo-600 peer-checked:border-indigo-600 flex items-center justify-center transition-colors shadow-xs">
                      {sortedTransactions.length > 0 && selectedIds.size === sortedTransactions.length && <Check className="w-3 h-3 text-white stroke-3" />}
                    </div>
                  </label>
                </th>
                <th className="px-4 py-3.5 font-black text-[11px] uppercase tracking-wider text-slate-500 dark:text-zinc-400 cursor-pointer group hover:text-slate-900 dark:hover:text-zinc-100 transition-colors select-none" onClick={() => requestSort('date')}>
                  <div className="flex items-center gap-1">Data {renderSortIcon('date')}</div>
                </th>
                <th className="px-4 py-3.5 font-black text-[11px] uppercase tracking-wider text-slate-500 dark:text-zinc-400 cursor-pointer group hover:text-slate-900 dark:hover:text-zinc-100 transition-colors select-none" onClick={() => requestSort('description')}>
                  <div className="flex items-center gap-1">Descrição {renderSortIcon('description')}</div>
                </th>
                <th className="px-4 py-3.5 font-black text-[11px] uppercase tracking-wider text-slate-500 dark:text-zinc-400 cursor-pointer group hover:text-slate-900 dark:hover:text-zinc-100 transition-colors select-none" onClick={() => requestSort('category')}>
                  <div className="flex items-center gap-1">Categoria {renderSortIcon('category')}</div>
                </th>
                <th className="px-4 py-3.5 font-black text-[11px] uppercase tracking-wider text-slate-500 dark:text-zinc-400 cursor-pointer group hover:text-slate-900 dark:hover:text-zinc-100 transition-colors select-none" onClick={() => requestSort('currentInstallment')}>
                  <div className="flex items-center gap-1">Parcela {renderSortIcon('currentInstallment')}</div>
                </th>
                <th className="px-4 py-3.5 font-black text-[11px] uppercase tracking-wider text-slate-500 dark:text-zinc-400 cursor-pointer group hover:text-slate-900 dark:hover:text-zinc-100 transition-colors select-none" onClick={() => requestSort('amount')}>
                  <div className="flex items-center gap-1">Valor Parcela {renderSortIcon('amount')}</div>
                </th>
                <th className="px-4 py-3.5 font-black text-[11px] uppercase tracking-wider text-slate-500 dark:text-zinc-400 cursor-pointer group hover:text-slate-900 dark:hover:text-zinc-100 transition-colors select-none" onClick={() => requestSort('totalAmount')}>
                  <div className="flex items-center gap-1">Valor Total {renderSortIcon('totalAmount')}</div>
                </th>
                <th className="px-4 py-3.5 font-black text-[11px] uppercase tracking-wider text-slate-500 dark:text-zinc-400 text-center select-none cursor-pointer group hover:text-slate-900 dark:hover:text-zinc-100 transition-colors" onClick={() => requestSort('isPaid')}>
                  <div className="flex items-center justify-center gap-1">Status {renderSortIcon('isPaid')}</div>
                </th>
                <th className="px-4 py-3.5 font-black text-[11px] uppercase tracking-wider text-slate-500 dark:text-zinc-400 text-right select-none print:hidden">Ações</th>
              </tr>
            </thead>
            
            <tbody className="block md:table-row-group text-sm md:text-sm lg:text-base divide-y divide-slate-100 dark:divide-white/5">
              <AnimatePresence initial={false}>
              {sortedTransactions.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-14 px-6 text-center">
                    <div className="flex flex-col items-center justify-center max-w-sm mx-auto">
                      <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-slate-800/80 flex items-center justify-center text-slate-400 dark:text-zinc-500 mb-3 border border-slate-200 dark:border-slate-700">
                        <Search className="w-6 h-6 stroke-2" />
                      </div>
                      <h4 className="text-sm font-black text-slate-800 dark:text-zinc-200 mb-1">
                        Nenhuma fatura encontrada
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-zinc-400 mb-4 font-medium leading-relaxed">
                        Nenhum lançamento corresponde à busca ou filtros ativos.
                      </p>
                      <button
                        onClick={clearAllFilters}
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-black shadow-xs cursor-pointer transition-all"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Limpar Filtros e Busca
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedTransactions.map(tx => {
                  const isEditing = editingId === tx.id;
                  const isSelected = selectedIds.has(tx.id);
                  
                  return (
                    <motion.tr 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.15 }}
                      key={tx.id} 
                      className={`group flex flex-col md:table-row mb-4 md:mb-0 rounded-2xl md:rounded-none shadow-xs md:shadow-none border border-slate-200/60 dark:border-white/5 md:border-none overflow-hidden transition-colors print:border-b print:border-zinc-300 print:bg-transparent print:text-zinc-900 ${
                        isSelected 
                          ? 'bg-indigo-50/60 dark:bg-indigo-950/25' 
                          : 'bg-white/60 dark:bg-zinc-900/30 md:bg-transparent md:dark:bg-transparent hover:bg-slate-50 dark:hover:bg-slate-800/30'
                      } ${
                        tx.isFixed ? 'border-l-4 border-l-purple-500 md:border-l-0 relative' :
                        tx.totalInstallments && tx.totalInstallments > 1 
                          ? 'border-l-4 border-l-blue-500 md:border-l-0 relative' 
                          : 'border-l-4 border-l-transparent md:border-l-0 relative'
                      }`}
                    >
                      {isEditing ? (
                        <td colSpan={9} className="p-5 md:p-6 bg-indigo-50/40 dark:bg-indigo-950/20 backdrop-blur-xl relative print:hidden border-y-2 border-indigo-500/30">
                          {/* Indicator line */}
                          <div className="hidden md:block absolute left-0 top-0 bottom-0 w-1.5 bg-indigo-500"></div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 w-full">
                            <div className="flex flex-col gap-1.5 w-full">
                              <span className="font-extrabold text-[10px] uppercase tracking-widest text-slate-500 dark:text-zinc-400">Vencimento (Dia / Data)</span>
                              <div className="flex items-center gap-1.5">
                                <select
                                  value={getDayFromDateString(editDate)}
                                  onChange={e => setEditDate(prev => setDayInDateString(prev, Number(e.target.value)))}
                                  className="bg-white dark:bg-[#0a0f1d] border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-2 text-xs font-black text-indigo-600 dark:text-indigo-400 outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 cursor-pointer shadow-xs shrink-0"
                                  title="Escolher o dia de vencimento (1 a 31)"
                                >
                                  {Array.from({ length: 31 }, (_, i) => i + 1).map(d => (
                                    <option key={d} value={d} className="bg-slate-100 dark:bg-zinc-900">
                                      Dia {String(d).padStart(2, '0')}
                                    </option>
                                  ))}
                                </select>
                                <input 
                                  type="date"
                                  className="w-full bg-white dark:bg-[#0a0f1d] border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-2 text-xs font-bold outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 shadow-xs"
                                  value={editDate} onChange={e => setEditDate(e.target.value)}
                                />
                              </div>
                            </div>
                            <div className="flex flex-col gap-1.5 w-full">
                              <span className="font-extrabold text-[10px] uppercase tracking-widest text-slate-500 dark:text-zinc-400">Descrição</span>
                              <input 
                                type="text" 
                                className="w-full bg-white dark:bg-[#0a0f1d] border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 shadow-xs"
                                value={editDescription} onChange={e => setEditDescription(e.target.value)}
                              />
                            </div>
                            <div className="flex flex-col gap-1.5 w-full">
                              <span className="font-extrabold text-[10px] uppercase tracking-widest text-slate-500 dark:text-zinc-400">Categoria</span>
                              <select 
                                className="w-full bg-white dark:bg-[#0a0f1d] border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold outline-none cursor-pointer focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 shadow-xs"
                                value={editCategory} onChange={e => setEditCategory(e.target.value)}
                              >
                                {customCats.map(cat => (
                                  <option key={cat.id} value={cat.id} className="bg-slate-100 dark:bg-zinc-900">{cat.label}</option>
                                ))}
                              </select>
                            </div>
                            <div className="flex flex-col gap-1.5 w-full">
                              <span className="font-extrabold text-[10px] uppercase tracking-widest text-slate-500 dark:text-zinc-400">Status</span>
                              <div className="flex items-center gap-1 bg-white dark:bg-[#0a0f1d] border border-slate-300 dark:border-slate-700 p-1 rounded-xl h-10.5 shadow-xs">
                                <button
                                  type="button"
                                  onClick={() => setEditIsPaid(true)}
                                  className={`flex-1 h-full rounded-lg text-xs font-black transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                                    editIsPaid 
                                      ? 'bg-emerald-500 text-white shadow-xs' 
                                      : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200'
                                  }`}
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  Pago
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditIsPaid(false)}
                                  className={`flex-1 h-full rounded-lg text-xs font-black transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                                    !editIsPaid 
                                      ? 'bg-amber-500 text-white shadow-xs' 
                                      : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200'
                                  }`}
                                >
                                  <Clock className="w-3.5 h-3.5" />
                                  Pendente
                                </button>
                              </div>
                            </div>
                            <div className="flex flex-col gap-1.5 w-full">
                              <span className="font-extrabold text-[10px] uppercase tracking-widest text-slate-500 dark:text-zinc-400">Método de Pgto</span>
                              <select 
                                className="w-full bg-white dark:bg-[#0a0f1d] border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold outline-none cursor-pointer focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 shadow-xs"
                                value={editAccount} onChange={e => setEditAccount(e.target.value)}
                              >
                                <option value="" className="bg-slate-100 dark:bg-zinc-900">Não informado</option>
                                {customAccs.map(acc => (
                                  <option key={acc.id} value={acc.id} className="bg-slate-100 dark:bg-zinc-900">{acc.label}</option>
                                ))}
                              </select>
                            </div>
                            <div className="flex flex-col gap-1.5 w-full">
                              <span className="font-extrabold text-[10px] uppercase tracking-widest text-slate-500 dark:text-zinc-400">Anotação / Link</span>
                              <input 
                                type="text" 
                                className="w-full bg-white dark:bg-[#0a0f1d] border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 shadow-xs"
                                value={editAttachment} onChange={e => setEditAttachment(e.target.value)}
                                placeholder="Opcional"
                              />
                            </div>
                            <div className="flex flex-col gap-1.5 w-full">
                              <span className="font-extrabold text-[10px] uppercase tracking-widest text-slate-500 dark:text-zinc-400">Pasta / Grupo</span>
                              <input 
                                type="text" 
                                className="w-full bg-white dark:bg-[#0a0f1d] border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 shadow-xs"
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
                              <span className="font-extrabold text-[10px] uppercase tracking-widest text-slate-500 dark:text-zinc-400">Parcelas</span>
                              <div className="flex items-center justify-between gap-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-2 py-1 shadow-xs w-full h-10.5">
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => setEditCurrentInst(Math.max(1, (parseInt(editCurrentInst) || 1) - 1).toString())}
                                    className="w-7 h-7 flex items-center justify-center rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-zinc-300 hover:text-indigo-600 transition-colors cursor-pointer"
                                  >
                                    <Minus className="w-4 h-4" />
                                  </button>
                                  <input 
                                    type="number" 
                                    className="w-8 bg-transparent text-center text-sm font-extrabold text-slate-900 dark:text-white outline-none"
                                    value={editCurrentInst} onChange={e => setEditCurrentInst(e.target.value)} min="1"
                                    max={editTotalInst}
                                  />
                                  <button
                                    type="button"
                                    onClick={() => setEditCurrentInst(Math.min((parseInt(editTotalInst) || 2), (parseInt(editCurrentInst) || 1) + 1).toString())}
                                    className="w-7 h-7 flex items-center justify-center rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-zinc-300 hover:text-indigo-600 transition-colors cursor-pointer"
                                  >
                                    <Plus className="w-4 h-4" />
                                  </button>
                                </div>
                                <span className="text-slate-400 dark:text-zinc-500 font-bold text-xs px-1">de</span>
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
                                    className="w-7 h-7 flex items-center justify-center rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-zinc-300 hover:text-indigo-600 transition-colors cursor-pointer"
                                  >
                                    <Minus className="w-4 h-4" />
                                  </button>
                                  <input 
                                    type="number" 
                                    className="w-8 bg-transparent text-center text-sm font-extrabold text-slate-900 dark:text-white outline-none"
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
                                    className="w-7 h-7 flex items-center justify-center rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-zinc-300 hover:text-indigo-600 transition-colors cursor-pointer"
                                  >
                                    <Plus className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>
                            </div>
                            <div className="flex flex-col gap-1.5 w-full">
                              <span className="font-extrabold text-[10px] uppercase tracking-widest text-slate-500 dark:text-zinc-400">Valor Parcela</span>
                              <div className="relative">
                                <span className="absolute left-3 top-2.5 text-slate-400 dark:text-zinc-500 font-extrabold text-sm pointer-events-none">R$</span>
                                <input 
                                  type="number" step="0.01" className="w-full bg-white dark:bg-[#0a0f1d] border border-slate-300 dark:border-slate-700 rounded-xl pl-9 pr-3 py-2 text-sm font-extrabold text-indigo-600 dark:text-indigo-400 outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 shadow-xs"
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
                              <span className="font-extrabold text-[10px] uppercase tracking-widest text-slate-500 dark:text-zinc-400">Valor Total</span>
                              <div className="relative">
                                <span className="absolute left-3 top-2.5 text-slate-400 dark:text-zinc-500 font-extrabold text-sm pointer-events-none">R$</span>
                                <input 
                                  type="number" step="0.01" className="w-full bg-white dark:bg-[#0a0f1d] border border-slate-300 dark:border-slate-700 rounded-xl pl-9 pr-3 py-2 text-sm font-extrabold text-indigo-600 dark:text-indigo-400 outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 shadow-xs"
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
                            <div className="flex flex-col sm:flex-row gap-4 w-full sm:col-span-2 lg:col-span-3 xl:col-span-4 mt-2 justify-between items-center border-t border-slate-200/50 dark:border-white/10 pt-4">
                              <label className="flex w-full sm:w-auto items-center gap-3 cursor-pointer bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-4 py-2.5 rounded-xl shadow-xs">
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
                                  className="w-4 h-4 text-purple-600 rounded border-slate-300 focus:ring-purple-500"
                                />
                                <span className="text-xs font-bold text-slate-700 dark:text-zinc-300">Transformar em Fixo / Recorrente</span>
                              </label>
                              <div className="flex gap-2.5 w-full sm:w-auto justify-end">
                                <button onClick={() => setEditingId(null)} className="flex-1 sm:flex-none flex justify-center items-center px-4 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-zinc-300 font-bold text-xs cursor-pointer shadow-xs hover:bg-slate-50 dark:hover:bg-slate-700" title="Cancelar">
                                  <X className="w-4 h-4 mr-1.5" /> <span>Cancelar</span>
                                </button>
                                <button onClick={() => handleSave(tx)} className="flex-1 sm:flex-none flex justify-center items-center px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-xs shadow-md border-t border-white/40 cursor-pointer" title="Salvar">
                                  <Check className="w-4 h-4 mr-1.5" /> <span>Salvar Alterações</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        </td>
                      ) : (
                        <>
                          {/* Selection Checkbox */}
                          <td className="px-4 py-3.5 md:px-5 md:py-4 flex justify-between items-center md:table-cell border-b md:border-none border-slate-100 dark:border-zinc-800/50 print:hidden text-center w-12">
                            <span className="md:hidden font-bold uppercase text-[10px] text-slate-400">Selecionar</span>
                            <div className="flex items-center justify-end md:justify-center">
                              <label className="relative inline-flex items-center cursor-pointer">
                                <input 
                                  type="checkbox" 
                                  className="sr-only peer" 
                                  checked={isSelected}
                                  onChange={() => handleToggleSelection(tx.id)}
                                />
                                <div className="w-4.5 h-4.5 bg-white/80 dark:bg-zinc-900 border-2 border-slate-300 dark:border-zinc-700 rounded-md peer-checked:bg-indigo-600 peer-checked:border-indigo-600 flex items-center justify-center transition-colors shadow-xs">
                                  {isSelected && <Check className="w-3 h-3 text-white stroke-3" />}
                                </div>
                              </label>
                            </div>
                          </td>

                          {/* Data / Vencimento Column */}
                          <td className="px-4 py-3.5 md:px-5 md:py-4 flex justify-between items-center md:table-cell text-slate-600 dark:text-zinc-400 border-b md:border-none border-slate-100 dark:border-zinc-800/50 whitespace-nowrap relative">
                            <span className="md:hidden font-bold uppercase text-[10px] text-slate-400">Vencimento</span>
                            {quickDueDayTxId === tx.id ? (
                              <div className="flex items-center gap-1 bg-white dark:bg-slate-900 border border-indigo-400 dark:border-indigo-500 rounded-xl p-1 shadow-md z-10">
                                <select
                                  autoFocus
                                  value={getDayFromDateString(tx.date)}
                                  onChange={e => {
                                    const chosenDay = Number(e.target.value);
                                    onUpdate({
                                      ...tx,
                                      date: setDayInDateString(tx.date, chosenDay),
                                    });
                                    setQuickDueDayTxId(null);
                                  }}
                                  className="bg-transparent text-xs font-black text-indigo-600 dark:text-indigo-400 px-1.5 py-0.5 outline-none cursor-pointer"
                                  title="Escolher dia do vencimento"
                                >
                                  {Array.from({ length: 31 }, (_, i) => i + 1).map(d => (
                                    <option key={d} value={d} className="bg-slate-100 dark:bg-zinc-900 text-slate-900 dark:text-zinc-100">
                                      Dia {String(d).padStart(2, '0')}
                                    </option>
                                  ))}
                                </select>
                                <button
                                  type="button"
                                  onClick={() => setQuickDueDayTxId(null)}
                                  className="p-0.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                                  title="Fechar"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setQuickDueDayTxId(tx.id)}
                                className="group/date inline-flex items-center gap-1.5 px-2 py-1 -mx-2 rounded-lg hover:bg-indigo-500/10 text-right md:text-left font-black font-mono-numbers text-xs text-slate-800 dark:text-zinc-200 hover:text-indigo-600 dark:hover:text-indigo-400 transition-all cursor-pointer"
                                title="Clique para escolher o dia de vencimento (1 a 31)"
                              >
                                <Calendar className="w-3.5 h-3.5 text-slate-400 group-hover/date:text-indigo-500 transition-colors shrink-0" />
                                <span>{formatFullDate(tx.date)}</span>
                              </button>
                            )}
                          </td>

                          {/* Descrição Column */}
                          <td className="px-4 py-3.5 md:px-5 md:py-4 flex flex-col sm:flex-row sm:justify-between sm:items-center md:table-cell border-b md:border-none border-slate-100 dark:border-zinc-800/50">
                            <span className="md:hidden font-bold uppercase text-[10px] text-slate-400 mb-1 sm:mb-0">Descrição</span>
                            <div className="flex flex-col items-end md:items-start gap-1 justify-end md:justify-start">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-right md:text-left font-black text-slate-900 dark:text-white tracking-tight">
                                  {tx.description}
                                </span>
                                {tx.isFixed && (
                                  <span className="flex items-center justify-center text-purple-700 bg-purple-500/15 dark:text-purple-300 dark:bg-purple-500/20 px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border border-purple-500/30 backdrop-blur-md" title="Despesa Fixa Recorrente">
                                    Fixo
                                  </span>
                                )}
                                {tx.group && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setFolderFilter(tx.group === folderFilter ? 'ALL' : tx.group || 'ALL');
                                    }}
                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border transition-all cursor-pointer backdrop-blur-md ${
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
                                <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-zinc-400 font-semibold mt-0.5">
                                  {tx.account && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-[10px] font-bold">
                                      <CreditCard className="w-3 h-3 text-slate-400" />
                                      {getAccountLabel(tx.account)}
                                    </span>
                                  )}
                                  {tx.attachment && (
                                    <span className="truncate max-w-35 md:max-w-50 text-[10px] font-bold" title="Anexo / Comprovante">
                                      {tx.attachment.startsWith('data:image') ? (
                                        <a href={tx.attachment} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 hover:underline" onClick={(e) => {
                                          e.preventDefault();
                                          const w = window.open("");
                                          if (w) w.document.write(`<img src="${tx.attachment}" style="max-width: 100%;" />`);
                                        }}>
                                          <Paperclip className="w-3 h-3" /> Ver Comprovante
                                        </a>
                                      ) : tx.attachment.startsWith('http') ? (
                                        <a href={tx.attachment} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 hover:underline">
                                          <ExternalLink className="w-3 h-3" /> Link Anexo
                                        </a>
                                      ) : (
                                        <span className="inline-flex items-center gap-1 text-slate-500 dark:text-zinc-400">
                                          <Paperclip className="w-3 h-3" /> {tx.attachment}
                                        </span>
                                      )}
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          </td>

                          {/* Categoria Column */}
                          <td className="px-4 py-3.5 md:px-5 md:py-4 flex justify-between items-center md:table-cell border-b md:border-none border-slate-100 dark:border-zinc-800/50 whitespace-nowrap">
                            <span className="md:hidden font-bold uppercase text-[10px] text-slate-400">Categoria</span>
                            <div className="flex items-center gap-2 justify-end md:justify-start">
                              <div className="p-1.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 shrink-0">
                                {getCategoryIcon(tx.category, customCats)}
                              </div>
                              <span className="font-extrabold text-xs text-slate-800 dark:text-zinc-200 capitalize">
                                {getCategoryLabel(tx.category)}
                              </span>
                            </div>
                          </td>

                          {/* Parcela Column */}
                          <td className="px-4 py-3.5 md:px-5 md:py-4 flex justify-between items-center md:table-cell border-b md:border-none border-slate-100 dark:border-zinc-800/50 whitespace-nowrap">
                            <span className="md:hidden font-bold uppercase text-[10px] text-slate-400">Parcela</span>
                            <span className="text-right md:text-left font-semibold text-slate-600 dark:text-zinc-400">
                              {tx.totalInstallments && tx.totalInstallments > 1 ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-500/15 text-blue-700 dark:text-blue-300 font-black text-xs border border-blue-500/30 font-mono-numbers backdrop-blur-md">
                                  {tx.currentInstallment || 1} / {tx.totalInstallments}
                                </span>
                              ) : (
                                <span className="text-slate-400 dark:text-zinc-500 text-xs font-semibold">À vista</span>
                              )}
                            </span>
                          </td>

                          {/* Valor Parcela Column */}
                          <td className="px-4 py-3.5 md:px-5 md:py-4 flex justify-between items-center md:table-cell border-b md:border-none border-slate-100 dark:border-zinc-800/50 whitespace-nowrap">
                            <span className="md:hidden font-bold uppercase text-[10px] text-slate-400">Valor Parcela</span>
                            <span className={`text-right md:text-left font-black font-mono-numbers text-sm ${tx.type === 'income' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-900 dark:text-zinc-100'}`}>
                              {tx.type === 'income' ? '+' : ''}{formatCurrency(tx.amount)}
                            </span>
                          </td>

                          {/* Valor Total Column */}
                          <td className="px-4 py-3.5 md:px-5 md:py-4 flex justify-between items-center md:table-cell border-b md:border-none border-slate-100 dark:border-zinc-800/50 whitespace-nowrap">
                            <span className="md:hidden font-bold uppercase text-[10px] text-slate-400">Valor Total</span>
                            <span className={`text-right md:text-left font-bold font-mono-numbers text-xs ${tx.type === 'income' ? 'text-emerald-500 dark:text-emerald-400/80' : 'text-slate-500 dark:text-zinc-400'}`}>
                              {tx.type === 'income' ? '+' : ''}{formatCurrency(tx.totalAmount || tx.amount)}
                            </span>
                          </td>

                          {/* Status Dedicated Column */}
                          <td className="px-4 py-3.5 md:px-5 md:py-4 flex justify-between items-center md:table-cell border-b md:border-none border-slate-100 dark:border-zinc-800/50 md:text-center whitespace-nowrap">
                            <span className="md:hidden font-bold uppercase text-[10px] text-slate-400">Status</span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onUpdate({ ...tx, isPaid: !tx.isPaid });
                              }}
                              title={tx.isPaid ? "Clique para desmarcar como pago (tornar pendente)" : "Clique para marcar como pago"}
                              className={`group/status inline-flex items-center justify-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider border backdrop-blur-md transition-all cursor-pointer select-none shadow-xs hover:scale-105 active:scale-95 ${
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
                          <td className="px-4 py-3 md:px-5 md:py-4 flex justify-end items-center md:table-cell bg-slate-50/40 dark:bg-zinc-800/20 md:bg-transparent md:dark:bg-transparent print:hidden whitespace-nowrap">
                            <div className="flex justify-end items-center gap-1 w-full md:w-auto">
                              <button 
                                type="button"
                                onClick={() => onUpdate({ ...tx, isPaid: !tx.isPaid })} 
                                className={`p-2 rounded-xl transition-all cursor-pointer ${
                                  tx.isPaid 
                                    ? 'text-amber-600 dark:text-amber-400 hover:bg-amber-500/15' 
                                    : 'text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/15'
                                }`} 
                                title={tx.isPaid ? "Desmarcar como pago (tornar pendente)" : "Marcar como pago"}
                              >
                                {tx.isPaid ? <Clock className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
                                <span className="md:hidden text-xs font-bold ml-1.5">
                                  {tx.isPaid ? 'Desmarcar' : 'Pagar'}
                                </span>
                              </button>
                              <button 
                                onClick={() => handleEditClick(tx)} 
                                className="p-2 rounded-xl text-slate-500 dark:text-zinc-400 hover:text-indigo-600 hover:bg-indigo-500/15 transition-all cursor-pointer" 
                                title="Editar"
                              >
                                <Pencil className="w-4 h-4" />
                                <span className="md:hidden text-xs font-bold ml-1.5">Editar</span>
                              </button>
                              <button 
                                onClick={() => onDuplicate(tx)} 
                                className="p-2 rounded-xl text-slate-500 dark:text-zinc-400 hover:text-emerald-600 hover:bg-emerald-500/15 transition-all cursor-pointer" 
                                title="Duplicar"
                              >
                                <Copy className="w-4 h-4" />
                                <span className="md:hidden text-xs font-bold ml-1.5">Duplicar</span>
                              </button>
                              <button 
                                onClick={() => setDeleteTx(tx)} 
                                className="p-2 rounded-xl text-slate-500 dark:text-zinc-400 hover:text-rose-600 hover:bg-rose-500/15 transition-all cursor-pointer" 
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
            <tfoot className="hidden md:table-footer-group bg-slate-100/90 dark:bg-[#0c1222]/90 border-t border-slate-200/80 dark:border-white/10 print:bg-transparent print:border-t-2 print:border-zinc-900">
              {typeFilter !== 'income' && (
                <tr className="print:text-zinc-900">
                  <td colSpan={5} className="px-6 py-3.5 font-black text-slate-600 dark:text-zinc-300 text-right uppercase tracking-wider text-xs">
                    {hasSelection ? `Faturas (${selectedIds.size} selecionadas):` : 'Total Faturas (Despesas):'}
                  </td>
                  <td className="px-4 py-3.5 font-black text-indigo-600 dark:text-indigo-400 text-sm font-mono-numbers">
                    {formatCurrency(displayTotalInstallment)}
                  </td>
                  <td className="px-4 py-3.5 font-black text-slate-900 dark:text-white text-sm font-mono-numbers">
                    {formatCurrency(displayTotalFull)}
                  </td>
                  <td colSpan={2}></td>
                </tr>
              )}
              {(displayIncomeTotal > 0 || typeFilter === 'income') && (
                <tr className="print:text-zinc-900 border-t border-slate-200/60 dark:border-white/5 bg-emerald-500/5">
                  <td colSpan={5} className="px-6 py-3 font-black text-emerald-700 dark:text-emerald-400 text-right uppercase tracking-wider text-xs">
                    {hasSelection ? `Receitas (${selectedIds.size} selecionadas):` : 'Total Receitas (Entradas):'}
                  </td>
                  <td className="px-4 py-3 font-black text-emerald-600 dark:text-emerald-400 text-sm font-mono-numbers">
                    +{formatCurrency(displayIncomeTotal)}
                  </td>
                  <td className="px-4 py-3 font-black text-emerald-600 dark:text-emerald-400 text-sm font-mono-numbers">
                    +{formatCurrency(displayIncomeTotal)}
                  </td>
                  <td colSpan={2}></td>
                </tr>
              )}
            </tfoot>
          </table>
        </div>
      </div>

      {/* Pagination & Row Stats Controls */}
      {sortedTransactions.length > 0 && (
        <div className="bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 rounded-2xl px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-bold text-slate-600 dark:text-zinc-400 print:hidden shadow-xs">
          <div className="flex items-center gap-2 flex-wrap">
            <span>Mostrar:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="bg-slate-50 dark:bg-[#0a0f1d] border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1 text-xs font-bold text-slate-800 dark:text-zinc-100 outline-none cursor-pointer"
            >
              <option value="15" className="bg-slate-100 dark:bg-zinc-900">15 por página</option>
              <option value="25" className="bg-slate-100 dark:bg-zinc-900">25 por página</option>
              <option value="50" className="bg-slate-100 dark:bg-zinc-900">50 por página</option>
              <option value="100" className="bg-slate-100 dark:bg-zinc-900">100 por página</option>
              <option value="-1" className="bg-slate-100 dark:bg-zinc-900">Todas ({sortedTransactions.length})</option>
            </select>
            <span className="hidden sm:inline text-slate-400 dark:text-zinc-500 font-medium">
              | Exibindo {pageSize <= 0 ? sortedTransactions.length : Math.min((currentPage - 1) * pageSize + 1, sortedTransactions.length)} - {pageSize <= 0 ? sortedTransactions.length : Math.min(currentPage * pageSize, sortedTransactions.length)} de {sortedTransactions.length}
            </span>
          </div>

          {pageSize > 0 && totalPages > 1 && (
            <div className="flex items-center gap-1.5">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(1)}
                className="p-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer text-slate-700 dark:text-zinc-300 shadow-xs hover:bg-slate-100 dark:hover:bg-slate-700"
                title="Primeira Página"
              >
                <ChevronsLeft className="w-4 h-4" />
              </button>
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                className="p-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer text-slate-700 dark:text-zinc-300 shadow-xs hover:bg-slate-100 dark:hover:bg-slate-700"
                title="Página Anterior"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-2.5 text-xs font-black text-slate-800 dark:text-zinc-200 font-mono-numbers">
                {currentPage} / {totalPages}
              </span>
              <button
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                className="p-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer text-slate-700 dark:text-zinc-300 shadow-xs hover:bg-slate-100 dark:hover:bg-slate-700"
                title="Próxima Página"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage(totalPages)}
                className="p-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer text-slate-700 dark:text-zinc-300 shadow-xs hover:bg-slate-100 dark:hover:bg-slate-700"
                title="Última Página"
              >
                <ChevronsRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}
      
      {/* Mobile Footer Card */}
      <div className="md:hidden bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 mt-2 flex flex-col gap-3 shadow-xs">
        <h4 className="font-extrabold text-xs uppercase tracking-widest text-slate-400 dark:text-zinc-400 mb-1">
          {hasSelection ? `${selectedIds.size} SELECIONADA(S)` : 'RESUMO SEPARADO'}
        </h4>
        {typeFilter !== 'income' && (
          <>
            <div className="flex justify-between items-center">
              <span className="font-bold text-slate-700 dark:text-zinc-300 text-sm">Total Faturas (Parcela):</span>
              <span className="font-black text-indigo-600 dark:text-indigo-400 text-lg font-mono-numbers">{formatCurrency(displayTotalInstallment)}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="font-semibold text-slate-500 dark:text-zinc-400 text-sm">Total Faturas (Integral):</span>
              <span className="font-extrabold text-slate-900 dark:text-zinc-200 font-mono-numbers">{formatCurrency(displayTotalFull)}</span>
            </div>
          </>
        )}
        {(displayIncomeTotal > 0 || typeFilter === 'income') && (
          <div className="flex justify-between items-center pt-2 border-t border-slate-100 dark:border-white/5">
            <span className="font-bold text-emerald-700 dark:text-emerald-400 text-sm">Total Receitas:</span>
            <span className="font-black text-emerald-600 dark:text-emerald-400 text-lg font-mono-numbers">+{formatCurrency(displayIncomeTotal)}</span>
          </div>
        )}
      </div>
      
      {/* Delete Confirmation Modal */}
      {deleteTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs transition-colors">
          <div className="bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 max-w-sm w-full relative animate-in fade-in zoom-in-95 duration-200 shadow-2xl">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center border border-rose-500/20 mb-4">
              <Trash2 className="w-6 h-6 stroke-2" />
            </div>
            <h3 className="text-lg font-black text-slate-900 dark:text-white mb-2">Confirmar Exclusão</h3>
            <p className="text-slate-600 dark:text-zinc-300 text-xs font-medium mb-6 leading-relaxed">
              Tem certeza que deseja excluir a fatura <b className="text-slate-900 dark:text-white font-extrabold">{deleteTx.description}</b>? Esta ação não pode ser desfeita.
            </p>
            <div className="flex gap-3 justify-end">
              <button 
                onClick={() => setDeleteTx(null)}
                className="px-4 py-2.5 text-xs font-bold text-slate-700 dark:text-zinc-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-xl cursor-pointer shadow-xs transition-all"
              >
                Cancelar
              </button>
              <button 
                onClick={() => {
                  onDelete(deleteTx.id);
                  setDeleteTx(null);
                }}
                className="px-5 py-2.5 text-xs font-black text-white bg-rose-600 hover:bg-rose-500 rounded-xl transition-all shadow-md border-t border-white/30 cursor-pointer"
              >
                Excluir Fatura
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Group / Folder Modal */}
      {isGroupModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs transition-colors">
          <div className="bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-md w-full relative animate-in fade-in zoom-in-95 duration-200 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-violet-500/10 text-violet-600 dark:text-violet-400 flex items-center justify-center border border-violet-500/20">
                  <Folder className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white">
                    Agrupar em Pasta
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-zinc-400">
                    {selectedIds.size} fatura{selectedIds.size !== 1 ? 's' : ''} selecionada{selectedIds.size !== 1 ? 's' : ''}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsGroupModalOpen(false)}
                className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const cleanGroup = groupInput.trim();
                onBulkUpdate?.(Array.from(selectedIds), { group: cleanGroup || undefined });
                setIsGroupModalOpen(false);
                setSelectedIds(new Set());
                setGroupInput('');
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1.5">
                  Nome da Pasta ou Grupo
                </label>
                <div className="relative">
                  <Folder className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    autoFocus
                    placeholder="Ex: Viagem Salvador, Reforma, IPVA 2026..."
                    value={groupInput}
                    onChange={(e) => setGroupInput(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-[#0a0f1d] border border-slate-200 dark:border-slate-800 rounded-xl pl-10 pr-3 py-2.5 text-sm font-semibold text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-500 transition-all"
                  />
                </div>
              </div>

              {existingGroups.length > 0 && (
                <div>
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500 mb-2">
                    Pastas Existentes
                  </span>
                  <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto pr-1">
                    {existingGroups.map((grp) => (
                      <button
                        key={grp}
                        type="button"
                        onClick={() => setGroupInput(grp)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          groupInput.trim().toLowerCase() === grp.toLowerCase()
                            ? 'bg-violet-600 text-white shadow-xs'
                            : 'bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-zinc-300 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        <Folder className="w-3 h-3" />
                        <span>{grp}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-2 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onBulkUpdate?.(Array.from(selectedIds), { group: '' });
                    setIsGroupModalOpen(false);
                    setSelectedIds(new Set());
                    setGroupInput('');
                  }}
                  className="px-3 py-2 text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-xl transition-colors cursor-pointer"
                  title="Remover grupo de todas as faturas selecionadas"
                >
                  Remover de Pastas
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsGroupModalOpen(false)}
                    className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={!groupInput.trim()}
                    className="flex items-center gap-1.5 px-4 py-2 text-xs font-black text-white bg-violet-600 hover:bg-violet-500 disabled:opacity-40 disabled:cursor-not-allowed rounded-xl transition-all shadow-md cursor-pointer"
                  >
                    <FolderPlus className="w-3.5 h-3.5" />
                    Salvar na Pasta
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}