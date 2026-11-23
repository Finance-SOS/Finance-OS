import { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Transaction } from '../types';
import { formatCurrency, formatDate } from '../lib/utils';
import { setDayInDateString, getDayFromDateString, isIncomeDue } from '../lib/dateUtils';
import { useSettings, getCategoryLabel, getAccountLabel, resolveCategoryKey } from '../lib/settings';
import { CustomSelect } from './ui/CustomSelect';
import {
  ArrowUpDown, ArrowDown, ArrowUp, Pencil, Trash2, Utensils, Car, Home, Film, HeartPulse, GraduationCap,
  CircleEllipsis, Check, X, Search, Filter, Download, Printer, Plus, Copy, CheckCircle2,
  Clock, Shirt, PawPrint, Sofa, Landmark, TrendingUp, Laptop, Sparkles, Gift, Briefcase, Coffee,
  Music, ShoppingBag, Plane, Gamepad2, Wrench, Scissors, Zap, ChevronLeft, ChevronRight, ChevronsLeft,
  ChevronsRight, CreditCard, RotateCcw, Paperclip, ExternalLink,
  Folder, FolderPlus, Calendar, Repeat, Wallet
} from 'lucide-react';

const ICON_MAP: Record<string, React.ElementType> = {
  Utensils, Car, Home, Film, HeartPulse, GraduationCap, Shirt, PawPrint, Sofa, Landmark, TrendingUp, Laptop, Sparkles, Gift, Briefcase, Coffee, Music, ShoppingBag, Plane, Gamepad2, Wrench, Scissors, Zap, CircleEllipsis
};

const getCategoryIcon = (category: string, customCats: any[] = []) => {
  const canonical = resolveCategoryKey(category, customCats);
  switch (canonical) {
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
    default: {
      const customCat = customCats.find(c => c.id === canonical || c.id === category);
      if (customCat && (customCat as any).icon && ICON_MAP[(customCat as any).icon]) {
        const Icon = ICON_MAP[(customCat as any).icon];
        return <Icon className="w-4 h-4" style={{ color: customCat.color }} />;
      }
      return <CircleEllipsis className="w-4 h-4 text-gray-500" />;
    }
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

  const { categories: customCats, accounts: customAccs } = useSettings();

  // Search and Filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'due' | 'upcoming'>('all');
  const [folderFilter, setFolderFilter] = useState('');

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

  const handleEditClick = (tx: Transaction) => {
    setEditingId(tx.id);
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
    if (isNaN(updatedAmount) || updatedAmount <= 0 || !editDescription.trim() || !editDate) return;

    const payload: Transaction = {
      ...tx,
      type: 'income',
      date: editDate,
      description: editDescription.trim(),
      category: editCategory as any,
      amount: updatedAmount,
      totalAmount: updatedAmount,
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
        let aValue: any = a[sortConfig.key];
        let bValue: any = b[sortConfig.key];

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

        if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
        if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
      } else {
        if (a.date < b.date) return 1;
        if (a.date > b.date) return -1;
      }
      return 0;
    });

    return sortableItems;
  }, [incomes, sortConfig, searchTerm, categoryFilter, statusFilter, folderFilter, customCats]);

  const handleSelectAll = () => {
    if (selectedIds.size === sortedIncomes.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(sortedIncomes.map(tx => tx.id)));
    }
  };

  const handleExportCSV = () => {
    if (sortedIncomes.length === 0) return;
    const headers = ['Data', 'Descrição', 'Categoria', 'Conta', 'Pasta', 'Valor', 'Status'];
    const rows = sortedIncomes.map(tx => {
      const due = isIncomeDue(tx);
      const statusText = tx.isPaid ? 'Recebido' : due ? 'Vencida / A Receber' : 'A Vencer';
      return [
        formatFullDate(tx.date),
        `"${tx.description.replace(/"/g, '""')}"`,
        getCategoryLabel(tx.category),
        tx.account ? getAccountLabel(tx.account) : '-',
        tx.group ? `"${tx.group.replace(/"/g, '""')}"` : '-',
        `"${tx.amount.toFixed(2).replace('.', ',')}"`,
        statusText,
      ];
    });
    const csvContent = '\uFEFF' + [headers.join(';'), ...rows.map(e => e.join(';'))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `receitas_${new Date().getTime()}.csv`;
    link.click();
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
      return <ArrowUpDown className="w-3.5 h-3.5 ml-1.5 inline-block opacity-40 group-hover:opacity-100 transition-opacity text-slate-400" />;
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
  const paginatedIncomes = useMemo(() => {
    if (pageSize <= 0) return sortedIncomes;
    const start = (currentPage - 1) * pageSize;
    return sortedIncomes.slice(start, start + pageSize);
  }, [sortedIncomes, currentPage, pageSize]);

  const selectedIncomes = useMemo(() => {
    return sortedIncomes.filter(tx => selectedIds.has(tx.id));
  }, [sortedIncomes, selectedIds]);

  const hasSelection = selectedIncomes.length > 0;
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
      <div className="bg-white/70 dark:bg-zinc-900/40 border-2 border-dashed border-emerald-200/80 dark:border-emerald-900/40 rounded-3xl p-12 text-center transition-all flex flex-col items-center justify-center min-h-80 shadow-xs backdrop-blur-md mt-4">
        <div className="w-20 h-20 bg-linear-to-tr from-emerald-100 to-teal-100 dark:from-emerald-950/50 dark:to-teal-950/50 rounded-3xl flex items-center justify-center mb-6 shadow-xs border border-emerald-200/60 dark:border-emerald-800/40 rotate-2 hover:rotate-0 transition-transform">
          <TrendingUp className="w-10 h-10 text-emerald-600 dark:text-emerald-400 stroke-[1.8]" />
        </div>
        <h3 className="text-slate-900 dark:text-zinc-100 text-xl font-black tracking-tight mb-2">
          Nenhuma receita neste período
        </h3>
        <p className="text-slate-500 dark:text-zinc-400 text-xs sm:text-sm max-w-md mx-auto font-medium leading-relaxed mb-6">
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
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 print:hidden">
        {/* Card 1: Receitas Recebidas / Vencidas */}
        <div
          onClick={() => setStatusFilter(statusFilter === 'due' ? 'all' : 'due')}
          className={`card-hover-fx bg-white dark:bg-[#13151a] border rounded-2xl p-5 flex flex-col justify-between group cursor-pointer shadow-2xs ${
            statusFilter === 'due'
              ? 'border-emerald-500 ring-2 ring-emerald-500/15'
              : 'border-zinc-200 dark:border-[#242730]'
          }`}
          title="Filtrar apenas receitas já vencidas / recebidas"
        >
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Receitas recebidas / vencidas</p>
              <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 font-mono-numbers">
                {summaryMetrics.dueCount} ({summaryMetrics.duePercentage.toFixed(0)}%)
              </span>
            </div>
            <p className="text-2xl font-semibold text-emerald-600 dark:text-emerald-400 font-mono-numbers tracking-tight">
              +{formatCurrency(summaryMetrics.dueTotal)}
            </p>
          </div>
          <div className="mt-3.5 pt-2.5 border-t border-zinc-100 dark:border-[#20232b] space-y-2">
            <div className="w-full h-1.5 bg-zinc-100 dark:bg-[#22252e] rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, summaryMetrics.duePercentage)}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
              <span>Somado no saldo atual</span>
              <span className={`font-medium ${statusFilter === 'due' ? 'text-emerald-600 dark:text-emerald-400' : 'text-zinc-600 dark:text-zinc-300'}`}>
                {statusFilter === 'due' ? 'Ativo' : 'Filtrar'}
              </span>
            </div>
          </div>
        </div>

        {/* Card 2: Receitas A Vencer */}
        <div
          onClick={() => setStatusFilter(statusFilter === 'upcoming' ? 'all' : 'upcoming')}
          className={`card-hover-fx bg-white dark:bg-[#13151a] border rounded-2xl p-5 flex flex-col justify-between group cursor-pointer shadow-2xs ${
            statusFilter === 'upcoming'
              ? 'border-sky-500 ring-2 ring-sky-500/15'
              : 'border-zinc-200 dark:border-[#242730]'
          }`}
          title="Filtrar apenas receitas futuras que ainda vão vencer"
        >
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">A vencer (agendadas)</p>
              <span className="text-[11px] font-medium text-sky-700 dark:text-sky-400 font-mono-numbers">
                {summaryMetrics.upcomingCount} ({summaryMetrics.upcomingPercentage.toFixed(0)}%)
              </span>
            </div>
            <p className="text-2xl font-semibold text-sky-600 dark:text-sky-400 font-mono-numbers tracking-tight">
              +{formatCurrency(summaryMetrics.upcomingTotal)}
            </p>
          </div>
          <div className="mt-3.5 pt-2.5 border-t border-zinc-100 dark:border-[#20232b] space-y-2">
            <div className="w-full h-1.5 bg-zinc-100 dark:bg-[#22252e] rounded-full overflow-hidden">
              <div
                className="h-full bg-sky-500 rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, summaryMetrics.upcomingPercentage)}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
              <span>Entra na soma ao vencer</span>
              <span className={`font-medium ${statusFilter === 'upcoming' ? 'text-sky-600 dark:text-sky-400' : 'text-zinc-600 dark:text-zinc-300'}`}>
                {statusFilter === 'upcoming' ? 'Ativo' : 'Filtrar'}
              </span>
            </div>
          </div>
        </div>

        {/* Card 3: Total Previsto no Período */}
        <div
          onClick={() => setStatusFilter('all')}
          className={`card-hover-fx bg-white dark:bg-[#13151a] border rounded-2xl p-5 flex flex-col justify-between group cursor-pointer shadow-2xs ${
            statusFilter === 'all'
              ? 'border-teal-500 ring-2 ring-teal-500/15'
              : 'border-zinc-200 dark:border-[#242730]'
          }`}
          title="Exibir todas as receitas do período"
        >
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Total previsto no período</p>
              <span className="text-[11px] font-medium text-zinc-400 dark:text-zinc-500 font-mono-numbers">
                {summaryMetrics.totalCount} {summaryMetrics.totalCount === 1 ? 'entrada' : 'entradas'}
              </span>
            </div>
            <p className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100 font-mono-numbers tracking-tight">
              +{formatCurrency(summaryMetrics.expectedTotal)}
            </p>
          </div>
          <div className="mt-3.5 pt-2.5 border-t border-zinc-100 dark:border-[#20232b] flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
            <span>
              {summaryMetrics.fixedCount > 0
                ? `${summaryMetrics.fixedCount} recorrente${summaryMetrics.fixedCount !== 1 ? 's' : ''}`
                : 'Recebidas + a vencer'}
            </span>
            <span className={`font-medium ${statusFilter === 'all' ? 'text-teal-600 dark:text-teal-400' : 'text-zinc-600 dark:text-zinc-300'}`}>
              {statusFilter === 'all' ? 'Todas' : 'Mostrar todas'}
            </span>
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col gap-3 print:hidden shadow-xs">
        <div className="flex flex-col lg:flex-row gap-3 justify-between items-stretch lg:items-center">
          <div className="flex flex-col sm:flex-row flex-wrap gap-2.5 flex-1">
            <div className="relative flex-1 min-w-50 sm:max-w-72">
              <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400 dark:text-zinc-500 pointer-events-none" />
              <input
                type="text"
                placeholder="Buscar receita, pasta, comprovante..."
                className="w-full bg-slate-50 dark:bg-[#0a0f1d] border border-slate-300 dark:border-slate-700/80 rounded-xl pl-9.5 pr-8 py-2 text-xs font-bold text-slate-800 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 dark:focus:border-emerald-500 outline-none transition-all shadow-xs"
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

            <div className="sm:w-52">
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

            {existingGroups.length > 0 && (
              <div className="sm:w-48">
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
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/20 text-xs font-extrabold transition-all cursor-pointer whitespace-nowrap"
                title="Limpar todos os filtros"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Limpar</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 justify-end shrink-0">
            {onOpenNewIncome && (
              <button
                type="button"
                onClick={onOpenNewIncome}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold transition-all cursor-pointer shadow-xs whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>Nova receita</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleExportCSV}
              className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-zinc-300 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer"
              title="Exportar CSV"
            >
              <Download className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-zinc-300 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer"
              title="Imprimir"
            >
              <Printer className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Bulk Actions Bar */}
        {selectedIds.size > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800/80">
            <div className="flex items-center gap-2 text-xs font-extrabold text-emerald-700 dark:text-emerald-400">
              <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30">
                {selectedIds.size} selecionada{selectedIds.size !== 1 ? 's' : ''}
              </span>
              <button
                type="button"
                onClick={() => setSelectedIds(new Set())}
                className="text-slate-500 hover:text-slate-800 dark:hover:text-zinc-200 underline text-[11px] font-bold cursor-pointer"
              >
                Desmarcar todas
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onBulkUpdate?.(Array.from(selectedIds), { isPaid: true });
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
                  onBulkUpdate?.(Array.from(selectedIds), { isPaid: false });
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
                  onBulkDelete?.(Array.from(selectedIds));
                  setSelectedIds(new Set());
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

      {/* Main Table */}
      <div className="bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs print:border-none print:shadow-none">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="hidden md:table-header-group bg-slate-50/90 dark:bg-[#0d1424]/90 border-b border-slate-200/80 dark:border-white/10">
              <tr>
                <th className="pl-5 pr-2 py-3.5 w-10 print:hidden">
                  <input
                    type="checkbox"
                    checked={sortedIncomes.length > 0 && selectedIds.size === sortedIncomes.length}
                    onChange={handleSelectAll}
                    className="w-4 h-4 rounded border-slate-300 dark:border-slate-700 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                  />
                </th>
                <th
                  className="px-4 py-3.5 font-black text-[11px] uppercase tracking-wider text-slate-500 dark:text-zinc-400 select-none cursor-pointer group hover:text-slate-900 dark:hover:text-zinc-100 transition-colors"
                  onClick={() => requestSort('date')}
                >
                  <div className="flex items-center">Data {renderSortIcon('date')}</div>
                </th>
                <th
                  className="px-4 py-3.5 font-black text-[11px] uppercase tracking-wider text-slate-500 dark:text-zinc-400 select-none cursor-pointer group hover:text-slate-900 dark:hover:text-zinc-100 transition-colors"
                  onClick={() => requestSort('description')}
                >
                  <div className="flex items-center">Descrição {renderSortIcon('description')}</div>
                </th>
                <th
                  className="px-4 py-3.5 font-black text-[11px] uppercase tracking-wider text-slate-500 dark:text-zinc-400 select-none cursor-pointer group hover:text-slate-900 dark:hover:text-zinc-100 transition-colors"
                  onClick={() => requestSort('category')}
                >
                  <div className="flex items-center">Categoria {renderSortIcon('category')}</div>
                </th>
                <th className="px-4 py-3.5 font-black text-[11px] uppercase tracking-wider text-slate-500 dark:text-zinc-400 select-none">
                  Conta / Destino
                </th>
                <th
                  className="px-4 py-3.5 font-black text-[11px] uppercase tracking-wider text-slate-500 dark:text-zinc-400 select-none cursor-pointer group hover:text-slate-900 dark:hover:text-zinc-100 transition-colors"
                  onClick={() => requestSort('amount')}
                >
                  <div className="flex items-center">Valor {renderSortIcon('amount')}</div>
                </th>
                <th
                  className="px-4 py-3.5 font-black text-[11px] uppercase tracking-wider text-slate-500 dark:text-zinc-400 text-center select-none cursor-pointer group hover:text-slate-900 dark:hover:text-zinc-100 transition-colors"
                  onClick={() => requestSort('isPaid')}
                >
                  <div className="flex items-center justify-center">Status {renderSortIcon('isPaid')}</div>
                </th>
                <th className="px-5 py-3.5 font-black text-[11px] uppercase tracking-wider text-slate-500 dark:text-zinc-400 text-right print:hidden">
                  Ações
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5 block md:table-row-group">
              <AnimatePresence initial={false}>
                {paginatedIncomes.length === 0 ? (
                  <tr className="block md:table-row">
                    <td colSpan={8} className="px-6 py-12 text-center block md:table-cell">
                      <p className="text-sm font-bold text-slate-500 dark:text-zinc-400">
                        Nenhuma receita encontrada com os filtros atuais.
                      </p>
                      {hasActiveFilters && (
                        <button
                          type="button"
                          onClick={clearAllFilters}
                          className="mt-3 px-4 py-2 rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-xs font-extrabold cursor-pointer hover:bg-emerald-500/25 transition-colors"
                        >
                          Limpar filtros
                        </button>
                      )}
                    </td>
                  </tr>
                ) : (
                  paginatedIncomes.map((tx) => {
                    const isEditing = editingId === tx.id;
                    const isSelected = selectedIds.has(tx.id);
                    const due = isIncomeDue(tx);

                    return (
                      <motion.tr
                        key={tx.id}
                        layout
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.16 }}
                        className={`block md:table-row transition-colors mb-3 md:mb-0 border md:border-none border-slate-200 dark:border-slate-800 rounded-2xl md:rounded-none overflow-hidden ${
                          isSelected
                            ? 'bg-emerald-50/70 dark:bg-emerald-950/25'
                            : 'hover:bg-slate-50/80 dark:hover:bg-white/2'
                        }`}
                      >
                        {isEditing ? (
                          <td colSpan={8} className="p-4 bg-emerald-50/40 dark:bg-emerald-950/15 block md:table-cell">
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                              <div>
                                <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1">Data</label>
                                <input
                                  type="date"
                                  value={editDate}
                                  onChange={e => setEditDate(e.target.value)}
                                  className="w-full bg-white dark:bg-[#0a0f1d] border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 dark:text-white outline-none focus:border-emerald-500"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1">Descrição</label>
                                <input
                                  type="text"
                                  value={editDescription}
                                  onChange={e => setEditDescription(e.target.value)}
                                  className="w-full bg-white dark:bg-[#0a0f1d] border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 dark:text-white outline-none focus:border-emerald-500"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1">Valor (R$)</label>
                                <input
                                  type="number"
                                  step="0.01"
                                  value={editAmount}
                                  onChange={e => setEditAmount(e.target.value)}
                                  className="w-full bg-white dark:bg-[#0a0f1d] border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 dark:text-white outline-none focus:border-emerald-500"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1">Categoria</label>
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
                                <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1">Conta / Destino</label>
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
                                <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1">Pasta</label>
                                <input
                                  type="text"
                                  value={editGroup}
                                  onChange={e => setEditGroup(e.target.value)}
                                  placeholder="Ex: Salário, Freelas..."
                                  className="w-full bg-white dark:bg-[#0a0f1d] border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 dark:text-white outline-none focus:border-emerald-500"
                                />
                              </div>
                              <div className="flex items-end gap-3">
                                <label className="flex items-center gap-2 cursor-pointer py-2 text-xs font-bold text-slate-700 dark:text-zinc-300">
                                  <input
                                    type="checkbox"
                                    checked={editIsFixed}
                                    onChange={e => setEditIsFixed(e.target.checked)}
                                    className="w-4 h-4 rounded text-emerald-600"
                                  />
                                  <span>Recorrente</span>
                                </label>
                                <label className="flex items-center gap-2 cursor-pointer py-2 text-xs font-bold text-slate-700 dark:text-zinc-300">
                                  <input
                                    type="checkbox"
                                    checked={editIsPaid}
                                    onChange={e => setEditIsPaid(e.target.checked)}
                                    className="w-4 h-4 rounded text-emerald-600"
                                  />
                                  <span>Recebido</span>
                                </label>
                              </div>
                              <div className="flex items-end justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => setEditingId(null)}
                                  className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-zinc-300 hover:bg-slate-100 cursor-pointer"
                                >
                                  Cancelar
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleSave(tx)}
                                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold shadow-xs cursor-pointer"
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
                            <td className="hidden md:table-cell pl-5 pr-2 py-4 print:hidden">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => handleToggleSelection(tx.id)}
                                className="w-4 h-4 rounded border-slate-300 dark:border-slate-700 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                              />
                            </td>

                            {/* Data + Quick Day Picker */}
                            <td className="px-4 py-3.5 md:px-4 md:py-4 flex justify-between items-center md:table-cell border-b md:border-none border-slate-100 dark:border-zinc-800/50 whitespace-nowrap">
                              <span className="md:hidden font-bold uppercase text-[10px] text-slate-400">Data</span>
                              <div className="inline-flex items-center gap-1.5">
                                {quickDueDayTxId === tx.id ? (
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
                                    options={Array.from({ length: 31 }, (_, i) => i + 1).map(d => ({
                                      value: d,
                                      label: `Dia ${String(d).padStart(2, '0')}`,
                                    }))}
                                  />
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setQuickDueDayTxId(tx.id)}
                                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100/80 dark:bg-slate-800/80 hover:bg-emerald-500/15 hover:text-emerald-700 dark:hover:text-emerald-300 text-xs font-bold font-mono-numbers text-slate-700 dark:text-zinc-200 transition-colors cursor-pointer"
                                    title="Clique para alterar o dia de recebimento"
                                  >
                                    <Calendar className="w-3 h-3 text-emerald-500" />
                                    <span>{formatFullDate(tx.date)}</span>
                                  </button>
                                )}
                              </div>
                            </td>

                            {/* Descrição */}
                            <td className="px-4 py-3.5 md:px-4 md:py-4 flex justify-between items-center md:table-cell border-b md:border-none border-slate-100 dark:border-zinc-800/50">
                              <span className="md:hidden font-bold uppercase text-[10px] text-slate-400">Descrição</span>
                              <div className="flex flex-col items-end md:items-start gap-1">
                                <div className="flex items-center gap-2 flex-wrap justify-end md:justify-start">
                                  <span className="font-bold text-sm text-slate-900 dark:text-zinc-100">
                                    {tx.description}
                                  </span>
                                  {tx.isFixed && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-purple-500/15 text-purple-700 dark:text-purple-300 border border-purple-500/25">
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
                                  {tx.attachment && (
                                    tx.attachment.startsWith('http') || tx.attachment.startsWith('data:image') ? (
                                      <a
                                        href={tx.attachment}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
                                        title="Ver comprovante"
                                      >
                                        <Paperclip className="w-3 h-3" />
                                        <ExternalLink className="w-2.5 h-2.5" />
                                      </a>
                                    ) : (
                                      <span className="text-[11px] text-slate-400 dark:text-zinc-500 inline-flex items-center gap-1">
                                        <Paperclip className="w-3 h-3" />
                                        {tx.attachment}
                                      </span>
                                    )
                                  )}
                                </div>
                              </div>
                            </td>

                            {/* Categoria */}
                            <td className="px-4 py-3.5 md:px-4 md:py-4 flex justify-between items-center md:table-cell border-b md:border-none border-slate-100 dark:border-zinc-800/50 whitespace-nowrap">
                              <span className="md:hidden font-bold uppercase text-[10px] text-slate-400">Categoria</span>
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-100/80 dark:bg-slate-800/70 text-xs font-bold text-slate-700 dark:text-zinc-200 border border-slate-200/70 dark:border-slate-700/60">
                                {getCategoryIcon(tx.category, customCats)}
                                <span>{getCategoryLabel(tx.category)}</span>
                              </span>
                            </td>

                            {/* Conta */}
                            <td className="px-4 py-3.5 md:px-4 md:py-4 flex justify-between items-center md:table-cell border-b md:border-none border-slate-100 dark:border-zinc-800/50 whitespace-nowrap">
                              <span className="md:hidden font-bold uppercase text-[10px] text-slate-400">Conta</span>
                              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-zinc-300">
                                <CreditCard className="w-3.5 h-3.5 text-slate-400" />
                                <span>{tx.account ? getAccountLabel(tx.account) : '—'}</span>
                              </span>
                            </td>

                            {/* Valor */}
                            <td className="px-4 py-3.5 md:px-4 md:py-4 flex justify-between items-center md:table-cell border-b md:border-none border-slate-100 dark:border-zinc-800/50 whitespace-nowrap">
                              <span className="md:hidden font-bold uppercase text-[10px] text-slate-400">Valor</span>
                              <span className={`font-black font-mono-numbers text-sm ${
                                due
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-sky-600 dark:text-sky-400'
                              }`}>
                                +{formatCurrency(tx.amount)}
                              </span>
                            </td>

                            {/* Status */}
                            <td className="px-4 py-3.5 md:px-4 md:py-4 flex justify-between items-center md:table-cell border-b md:border-none border-slate-100 dark:border-zinc-800/50 md:text-center whitespace-nowrap">
                              <span className="md:hidden font-bold uppercase text-[10px] text-slate-400">Status</span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onUpdate({ ...tx, isPaid: !tx.isPaid });
                                }}
                                title={tx.isPaid ? 'Clique para desmarcar (tornar a receber)' : 'Clique para marcar como recebido'}
                                className={`group/status inline-flex items-center justify-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider border backdrop-blur-md transition-all cursor-pointer select-none shadow-xs hover:scale-105 active:scale-95 ${
                                  tx.isPaid
                                    ? 'text-emerald-700 bg-emerald-500/15 dark:text-emerald-300 dark:bg-emerald-500/20 border-emerald-500/30 hover:bg-amber-500/20 hover:text-amber-800 dark:hover:text-amber-200 hover:border-amber-500/40'
                                    : !due
                                      ? 'text-sky-700 bg-sky-500/15 dark:text-sky-300 dark:bg-sky-500/20 border-sky-500/30 hover:bg-emerald-500/20 hover:text-emerald-800 dark:hover:text-emerald-200 hover:border-emerald-500/40'
                                      : 'text-amber-700 bg-amber-500/15 dark:text-amber-300 dark:bg-amber-500/20 border-amber-500/30 hover:bg-emerald-500/20 hover:text-emerald-800 dark:hover:text-emerald-200 hover:border-emerald-500/40'
                                }`}
                              >
                                {tx.isPaid ? (
                                  <>
                                    <CheckCircle2 className="w-3.5 h-3.5 group-hover/status:hidden text-emerald-600 dark:text-emerald-400" />
                                    <Clock className="w-3.5 h-3.5 hidden group-hover/status:inline-block text-amber-600 dark:text-amber-400" />
                                    <span className="group-hover/status:hidden">Recebido</span>
                                    <span className="hidden group-hover/status:inline">Desmarcar</span>
                                  </>
                                ) : (
                                  <>
                                    <Clock className={`w-3.5 h-3.5 group-hover/status:hidden ${!due ? 'text-sky-600 dark:text-sky-400' : 'text-amber-600 dark:text-amber-400'}`} />
                                    <CheckCircle2 className="w-3.5 h-3.5 hidden group-hover/status:inline-block text-emerald-600 dark:text-emerald-400" />
                                    <span className="group-hover/status:hidden">{!due ? 'A Vencer' : 'A Receber'}</span>
                                    <span className="hidden group-hover/status:inline">Receber</span>
                                  </>
                                )}
                              </button>
                            </td>

                            {/* Ações */}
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
                                  className="p-2 rounded-xl text-slate-500 dark:text-zinc-400 hover:text-indigo-600 hover:bg-indigo-500/15 transition-all cursor-pointer"
                                  title="Editar receita"
                                >
                                  <Pencil className="w-4 h-4" />
                                  <span className="md:hidden text-xs font-bold ml-1.5">Editar</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDuplicate(tx)}
                                  className="p-2 rounded-xl text-slate-500 dark:text-zinc-400 hover:text-emerald-600 hover:bg-emerald-500/15 transition-all cursor-pointer"
                                  title="Duplicar receita"
                                >
                                  <Copy className="w-4 h-4" />
                                  <span className="md:hidden text-xs font-bold ml-1.5">Duplicar</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeleteTx(tx)}
                                  className="p-2 rounded-xl text-slate-500 dark:text-zinc-400 hover:text-rose-600 hover:bg-rose-500/15 transition-all cursor-pointer"
                                  title="Excluir receita"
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
              <tr className="bg-emerald-500/5">
                <td colSpan={5} className="px-6 py-3.5 font-black text-emerald-700 dark:text-emerald-400 text-right uppercase tracking-wider text-xs">
                  {hasSelection ? `Receitas vencidas (${selectedIds.size} selecionadas):` : 'Total Receitas Vencidas / Recebidas:'}
                </td>
                <td className="px-4 py-3.5 font-black text-emerald-600 dark:text-emerald-400 text-sm font-mono-numbers">
                  +{formatCurrency(displayDueTotal)}
                </td>
                <td colSpan={2}></td>
              </tr>
              {displayUpcomingTotal > 0 && (
                <tr className="border-t border-slate-200/60 dark:border-white/5 bg-sky-500/5">
                  <td colSpan={5} className="px-6 py-3 font-black text-sky-700 dark:text-sky-400 text-right uppercase tracking-wider text-xs">
                    Receitas A Vencer (não somadas ainda):
                  </td>
                  <td className="px-4 py-3 font-black text-sky-600 dark:text-sky-400 text-sm font-mono-numbers">
                    +{formatCurrency(displayUpcomingTotal)}
                  </td>
                  <td colSpan={2}></td>
                </tr>
              )}
            </tfoot>
          </table>
        </div>
      </div>

      {/* Pagination */}
      {sortedIncomes.length > 0 && (
        <div className="bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 rounded-2xl px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-bold text-slate-600 dark:text-zinc-400 print:hidden shadow-xs">
          <div className="flex items-center gap-2 flex-wrap">
            <span>Mostrar:</span>
            <CustomSelect
              value={pageSize}
              onChange={(val) => {
                setPageSize(Number(val));
                setCurrentPage(1);
              }}
              size="xs"
              menuMinWidth={165}
              options={[
                { value: 15, label: '15 por página' },
                { value: 25, label: '25 por página' },
                { value: 50, label: '50 por página' },
                { value: 100, label: '100 por página' },
                { value: -1, label: `Todas (${sortedIncomes.length})` },
              ]}
            />
            <span className="hidden sm:inline text-slate-400 dark:text-zinc-500 font-medium">
              | Exibindo {pageSize <= 0 ? sortedIncomes.length : Math.min((currentPage - 1) * pageSize + 1, sortedIncomes.length)} - {pageSize <= 0 ? sortedIncomes.length : Math.min(currentPage * pageSize, sortedIncomes.length)} de {sortedIncomes.length}
            </span>
          </div>

          {pageSize > 0 && totalPages > 1 && (
            <div className="flex items-center gap-1.5">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(1)}
                className="p-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer text-slate-700 dark:text-zinc-300 shadow-xs"
                title="Primeira Página"
              >
                <ChevronsLeft className="w-4 h-4" />
              </button>
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                className="p-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer text-slate-700 dark:text-zinc-300 shadow-xs"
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
                className="p-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer text-slate-700 dark:text-zinc-300 shadow-xs"
                title="Próxima Página"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage(totalPages)}
                className="p-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer text-slate-700 dark:text-zinc-300 shadow-xs"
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
        <h4 className="font-extrabold text-xs uppercase tracking-widest text-slate-400 dark:text-zinc-400 flex items-center gap-1.5">
          <Wallet className="w-3.5 h-3.5 text-emerald-500" />
          <span>{hasSelection ? `${selectedIds.size} SELECIONADA(S)` : 'RESUMO DE RECEITAS'}</span>
        </h4>
        <div className="flex justify-between items-center">
          <span className="font-bold text-emerald-700 dark:text-emerald-400 text-sm">Recebidas / Vencidas:</span>
          <span className="font-black text-emerald-600 dark:text-emerald-400 text-lg font-mono-numbers">
            +{formatCurrency(displayDueTotal)}
          </span>
        </div>
        {displayUpcomingTotal > 0 && (
          <div className="flex justify-between items-center pt-2 border-t border-slate-100 dark:border-white/5">
            <span className="font-semibold text-sky-600 dark:text-sky-400 text-sm">A Vencer:</span>
            <span className="font-extrabold text-sky-600 dark:text-sky-400 font-mono-numbers">
              +{formatCurrency(displayUpcomingTotal)}
            </span>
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
              Tem certeza que deseja excluir a receita <b className="text-slate-900 dark:text-white font-extrabold">{deleteTx.description}</b>? Esta ação não pode ser desfeita.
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
                Excluir Receita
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
                  <h3 className="text-base font-black text-slate-900 dark:text-white">Agrupar Receitas em Pasta</h3>
                  <p className="text-xs text-slate-500 dark:text-zinc-400">
                    {selectedIds.size} receita{selectedIds.size !== 1 ? 's' : ''} selecionada{selectedIds.size !== 1 ? 's' : ''}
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
                    placeholder="Ex: Salário, Freelas, Dividendos..."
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
