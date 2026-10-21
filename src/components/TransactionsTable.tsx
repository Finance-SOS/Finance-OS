import { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Transaction, TransactionType } from '../types';
import { formatCurrency, formatDate } from '../lib/utils';
import { useSettings, getCategoryLabel, getAccountLabel, resolveCategoryKey } from '../lib/settings';
import { ArrowUpDown, ArrowDown, ArrowUp, Pencil, Trash2, Utensils, Car, Home, Film, HeartPulse, GraduationCap, CircleEllipsis, Repeat, Check, X, Search, Filter, Download, Printer, Minus, Plus, Copy, List, AlignJustify, CheckCircle2, Receipt, Clock, Shirt, PawPrint, Sofa, Landmark, TrendingUp, Laptop, Sparkles, Gift, Briefcase, Coffee, Music, ShoppingBag, Plane, Gamepad2, Wrench, Scissors, Zap, ChevronLeft, ChevronRight } from 'lucide-react';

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
  const [sortConfig, setSortConfig] = useState<{ key: keyof Transaction, direction: 'asc' | 'desc' } | null>(null);
  const [deleteTx, setDeleteTx] = useState<Transaction | null>(null);
  
  // Settings
  const { categories: customCats, accounts: customAccs } = useSettings();

  // Search and Filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState(initialFilter?.category || '');
  const [statusFilter, setStatusFilter] = useState(initialFilter?.status || 'all');
  const [compactMode, setCompactMode] = useState(false);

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
  const [editType, setEditType] = useState<TransactionType>('expense');

  const handleEditClick = (tx: Transaction) => {
    setEditingId(tx.id);
    setEditDate(tx.originalDate || tx.date);
    setEditDescription(tx.description);
    setEditCategory(resolveCategoryKey(tx.category, customCats));
    setEditAmount(tx.amount.toFixed(2));
    setEditTotalAmount((tx.totalAmount || tx.amount).toFixed(2));
    setEditCurrentInst((tx.originalCurrentInstallment || tx.currentInstallment)?.toString() || '1');
    setEditTotalInst(tx.totalInstallments?.toString() || '1');
    setEditIsFixed(tx.isFixed || false);
    setEditAccount(tx.account || '');
    setEditAttachment(tx.attachment || '');
    setEditType(tx.type || 'expense');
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
    if (selectedIds.size === sortedTransactions.length && sortedTransactions.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(sortedTransactions.map(tx => tx.id)));
    }
  };

  const handleExportCSV = () => {
    if (sortedTransactions.length === 0) return;
    const headers = ['Data', 'Descrição', 'Categoria', 'Parcela', 'Valor', 'Status'];
    const rows = sortedTransactions.map(tx => [
      formatDate(tx.date),
      `"${tx.description.replace(/"/g, '""')}"`,
      getCategoryLabel(tx.category),
      tx.totalInstallments && tx.totalInstallments > 1 ? `${tx.currentInstallment}/${tx.totalInstallments}` : '-',
      `"${tx.amount.toFixed(2).replace('.', ',')}"`,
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
      const matchesSearch = (tx.description || '').toLowerCase().includes((searchTerm || '').toLowerCase());
      const matchesCategory = categoryFilter === '' || 
        tx.category === categoryFilter || 
        resolveCategoryKey(tx.category, customCats) === categoryFilter;
      const matchesStatus = statusFilter === 'all' ? true : statusFilter === 'paid' ? tx.isPaid : !tx.isPaid;
      return matchesSearch && matchesCategory && matchesStatus;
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
  }, [transactions, sortConfig, searchTerm, categoryFilter, statusFilter]);

  const requestSort = (key: keyof Transaction) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const renderSortIcon = (columnKey: keyof Transaction) => {
    if (!sortConfig || sortConfig.key !== columnKey) {
      return <ArrowUpDown className="w-3 h-3 ml-2 inline-block opacity-0 group-hover:opacity-100 transition-opacity text-zinc-400" />;
    }
    return sortConfig.direction === 'asc' 
      ? <ArrowUp className="w-3 h-3 ml-2 inline-block text-indigo-500" /> 
      : <ArrowDown className="w-3 h-3 ml-2 inline-block text-indigo-500" />;
  };

  const summaryMetrics = useMemo(() => {
    let total = 0;
    let paid = 0;
    let pending = 0;
    for (let i = 0; i < sortedTransactions.length; i++) {
      const tx = sortedTransactions[i];
      const amt = tx.amount || 0;
      total += amt;
      if (tx.isPaid) paid += amt;
      else pending += amt;
    }
    return { total, paid, pending };
  }, [sortedTransactions]);

  const [pageSize, setPageSize] = useState<number>(25);
  const [currentPage, setCurrentPage] = useState<number>(1);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, categoryFilter, statusFilter, sortConfig]);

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
  
  const displayTotalInstallment = hasSelection 
    ? selectedTransactions.reduce((acc, tx) => acc + tx.amount, 0)
    : summaryMetrics.total;

  const displayTotalFull = hasSelection
    ? selectedTransactions.reduce((acc, tx) => acc + (tx.totalAmount || tx.amount), 0)
    : sortedTransactions.reduce((acc, tx) => acc + (tx.totalAmount || tx.amount), 0);

  if (transactions.length === 0) {
    return (
      <div className="bg-white/50 dark:bg-zinc-900/30 border-2 border-dashed border-zinc-200 dark:border-zinc-800/50 rounded-4xl p-12 text-center transition-all flex flex-col items-center justify-center min-h-87.5 shadow-sm backdrop-blur-sm mt-4">
        <div className="w-20 h-20 bg-linear-to-tr from-indigo-100 to-emerald-100 dark:from-indigo-900/30 dark:to-emerald-900/30 rounded-3xl flex items-center justify-center mb-6 shadow-inner rotate-3 hover:rotate-0 transition-transform">
          <CircleEllipsis className="w-10 h-10 text-indigo-500 dark:text-indigo-400" />
        </div>
        <p className="text-zinc-800 dark:text-zinc-200 text-xl font-bold tracking-tight mb-2">Nenhuma fatura encontrada</p>
        <p className="text-zinc-500 dark:text-zinc-400 text-sm max-w-sm mx-auto">Adicione um novo lançamento usando o botão no canto inferior direito para começar a controlar suas finanças.</p>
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

      {/* Quick Summary Cards Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 print:hidden">
        <div className="bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 border-t-[3px] border-t-indigo-500 rounded-2xl shadow-xs hover:border-slate-300 dark:hover:border-slate-700 p-4 px-5 flex items-center justify-between group transition-all">
          <div>
            <div className="flex items-center gap-2">
              <p className="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-zinc-400">Total Faturas</p>
              <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-700 dark:text-indigo-300">
                {sortedTransactions.length} itens
              </span>
            </div>
            <p className="text-xl font-black text-slate-900 dark:text-zinc-100 font-mono-numbers mt-1 drop-shadow-xs">
              {formatCurrency(summaryMetrics.total)}
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center border border-indigo-500/20 group-hover:scale-110 transition-transform shrink-0">
            <Receipt className="w-5 h-5 stroke-[2.2]" />
          </div>
        </div>

        <div className="bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 border-t-[3px] border-t-emerald-500 rounded-2xl shadow-xs hover:border-slate-300 dark:hover:border-slate-700 p-4 px-5 flex items-center justify-between group transition-all">
          <div>
            <div className="flex items-center gap-2">
              <p className="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-zinc-400">Liquidadas</p>
              <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                {summaryMetrics.total > 0 ? ((summaryMetrics.paid / summaryMetrics.total) * 100).toFixed(0) : 0}% pago
              </span>
            </div>
            <p className="text-xl font-black text-emerald-600 dark:text-emerald-400 font-mono-numbers mt-1 drop-shadow-xs">
              {formatCurrency(summaryMetrics.paid)}
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center border border-emerald-500/20 group-hover:scale-110 transition-transform shrink-0">
            <CheckCircle2 className="w-5 h-5 stroke-[2.2]" />
          </div>
        </div>

        <div className="bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 border-t-[3px] border-t-amber-500 rounded-2xl shadow-xs hover:border-slate-300 dark:hover:border-slate-700 p-4 px-5 flex items-center justify-between group transition-all">
          <div>
            <div className="flex items-center gap-2">
              <p className="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-zinc-400">Pendentes</p>
              <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-300">
                Aguardando
              </span>
            </div>
            <p className="text-xl font-black text-amber-600 dark:text-amber-400 font-mono-numbers mt-1 drop-shadow-xs">
              {formatCurrency(summaryMetrics.pending)}
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center border border-amber-500/20 group-hover:scale-110 transition-transform shrink-0">
            <Clock className="w-5 h-5 stroke-[2.2]" />
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col xl:flex-row gap-4 justify-between items-start xl:items-center print:hidden shadow-xs">
        <div className="flex flex-col md:flex-row flex-wrap gap-3 w-full xl:w-auto">
          <div className="relative">
            <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400 dark:text-zinc-500 pointer-events-none" />
            <input 
              type="text" 
              placeholder="Buscar descrição ou nota..." 
              className="w-full sm:w-64 bg-white dark:bg-[#0a0f1d] border border-slate-300 dark:border-slate-700 rounded-xl pl-9 pr-3 py-2 text-xs font-bold text-slate-800 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 dark:focus:border-indigo-500 outline-none shadow-xs"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="relative">
            <Filter className="absolute left-3.5 top-3 w-4 h-4 text-slate-400 dark:text-zinc-500 pointer-events-none" />
            <select 
              className="w-full sm:w-48 bg-white dark:bg-[#0a0f1d] border border-slate-300 dark:border-slate-700 rounded-xl pl-9 pr-3 py-2 text-xs font-bold text-slate-800 dark:text-zinc-100 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 dark:focus:border-indigo-500 outline-none cursor-pointer shadow-xs"
              value={categoryFilter}
              onChange={e => setCategoryFilter(e.target.value)}
            >
              <option value="" className="bg-slate-100 dark:bg-zinc-900">Todas as categorias</option>
              {customCats.map(cat => (
                <option key={cat.id} value={cat.id} className="bg-slate-100 dark:bg-zinc-900">{cat.label}</option>
              ))}
            </select>
          </div>
          <div className="relative">
            <select 
              className="w-full sm:w-36 bg-white dark:bg-[#0a0f1d] border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 dark:text-zinc-100 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 dark:focus:border-indigo-500 outline-none cursor-pointer shadow-xs"
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
            >
              <option value="all" className="bg-slate-100 dark:bg-zinc-900">Status: Todos</option>
              <option value="paid" className="bg-slate-100 dark:bg-zinc-900">Status: Pagos</option>
              <option value="pending" className="bg-slate-100 dark:bg-zinc-900">Status: Pendentes</option>
            </select>
          </div>
          <button 
            onClick={() => setCompactMode(!compactMode)}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
              compactMode 
                ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-white border border-slate-200 dark:border-slate-700 shadow-xs' 
                : 'bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-zinc-400 hover:bg-white dark:hover:bg-slate-800'
            }`}
          >
            {compactMode ? <List className="w-4 h-4" /> : <AlignJustify className="w-4 h-4" />}
            Compacto
          </button>
        </div>

        <div className="flex flex-wrap gap-2 w-full xl:w-auto">
          {hasSelection && (
            <div className="flex gap-2 mr-auto xl:mr-3 border-r border-slate-200/60 dark:border-white/10 pr-3">
              <button onClick={() => {
                onBulkUpdate?.(Array.from(selectedIds), { isPaid: true });
                setSelectedIds(new Set());
              }} className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border border-emerald-500/40 rounded-xl hover:bg-emerald-500/30 transition-all text-xs font-bold shadow-xs cursor-pointer">
                <CheckCircle2 className="w-3.5 h-3.5" /> Pagar Selecionados
              </button>
              <button onClick={() => {
                  if (confirm(`Tem certeza que deseja excluir ${selectedIds.size} faturas?`)) {
                    onBulkDelete?.(Array.from(selectedIds));
                    setSelectedIds(new Set());
                  }
                }} className="flex items-center gap-1.5 px-3.5 py-2 bg-rose-500/20 text-rose-800 dark:text-rose-300 border border-rose-500/40 rounded-xl hover:bg-rose-500/30 transition-all text-xs font-bold shadow-xs cursor-pointer">
                <Trash2 className="w-3.5 h-3.5" /> Excluir
              </button>
            </div>
          )}
          <button onClick={handleExportCSV} className="flex-1 md:flex-none flex items-center justify-center gap-1.5 px-4 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-zinc-200 rounded-xl text-xs font-extrabold cursor-pointer shadow-xs">
            <Download className="w-4 h-4" /> CSV
          </button>
          <button onClick={handlePrint} className="flex-1 md:flex-none flex items-center justify-center gap-1.5 px-4 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-zinc-200 rounded-xl text-xs font-extrabold cursor-pointer shadow-xs">
            <Printer className="w-4 h-4" /> PDF
          </button>
        </div>
      </div>

      {/* Desktop Container -> Pure Tailwind wrapper */}
      <div className="w-full bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden print:shadow-none print:border-none print:rounded-none">
        <div className="w-full overflow-x-auto print:overflow-visible">
          <table className="w-full text-left text-sm md:text-base border-collapse">
            <thead className="hidden md:table-header-group bg-slate-200/40 dark:bg-zinc-900/60 border-b border-slate-200/60 dark:border-white/10 print:bg-transparent print:border-b-2 print:border-zinc-900 print:text-zinc-900 backdrop-blur-md">
              <tr>
                <th className="px-4 py-4 font-extrabold text-[11px] uppercase tracking-widest text-slate-500 dark:text-zinc-400 select-none w-10 print:hidden">
                  <label className="relative flex items-center cursor-pointer justify-center">
                    <input 
                      type="checkbox" 
                      className="sr-only peer" 
                      checked={sortedTransactions.length > 0 && selectedIds.size === sortedTransactions.length}
                      onChange={handleSelectAll}
                    />
                    <div className="w-4 h-4 bg-white/70 dark:bg-zinc-900 border-2 border-slate-300 dark:border-zinc-700 rounded-md peer-checked:bg-indigo-600 peer-checked:border-indigo-600 flex items-center justify-center transition-colors shadow-xs">
                      {sortedTransactions.length > 0 && selectedIds.size === sortedTransactions.length && <Check className="w-3 h-3 text-white stroke-3" />}
                    </div>
                  </label>
                </th>
                <th className="px-4 py-4 font-extrabold text-[11px] uppercase tracking-widest text-slate-500 dark:text-zinc-400 cursor-pointer group hover:text-slate-900 dark:hover:text-zinc-100 transition-colors select-none" onClick={() => requestSort('date')}>
                  <div className="flex items-center">Data {renderSortIcon('date')}</div>
                </th>
                <th className="px-4 py-4 font-extrabold text-[11px] uppercase tracking-widest text-slate-500 dark:text-zinc-400 cursor-pointer group hover:text-slate-900 dark:hover:text-zinc-100 transition-colors select-none" onClick={() => requestSort('description')}>
                  <div className="flex items-center">Descrição {renderSortIcon('description')}</div>
                </th>
                <th className="px-4 py-4 font-extrabold text-[11px] uppercase tracking-widest text-slate-500 dark:text-zinc-400 cursor-pointer group hover:text-slate-900 dark:hover:text-zinc-100 transition-colors select-none" onClick={() => requestSort('category')}>
                  <div className="flex items-center">Categoria {renderSortIcon('category')}</div>
                </th>
                <th className="px-4 py-4 font-extrabold text-[11px] uppercase tracking-widest text-slate-500 dark:text-zinc-400 select-none">
                  Parcela / Tipo
                </th>
                <th className="px-4 py-4 font-extrabold text-[11px] uppercase tracking-widest text-slate-500 dark:text-zinc-400 cursor-pointer group hover:text-slate-900 dark:hover:text-zinc-100 transition-colors select-none" onClick={() => requestSort('amount')}>
                  <div className="flex items-center">Valor Parcela {renderSortIcon('amount')}</div>
                </th>
                <th className="px-4 py-4 font-extrabold text-[11px] uppercase tracking-widest text-slate-500 dark:text-zinc-400 cursor-pointer group hover:text-slate-900 dark:hover:text-zinc-100 transition-colors select-none" onClick={() => requestSort('totalAmount')}>
                  <div className="flex items-center">Valor Total {renderSortIcon('totalAmount')}</div>
                </th>
                <th className="px-4 py-4 font-extrabold text-[11px] uppercase tracking-widest text-slate-500 dark:text-zinc-400 text-right select-none print:hidden">Ações</th>
              </tr>
            </thead>
            
            <tbody className={`block md:table-row-group ${compactMode ? 'text-xs md:text-xs lg:text-sm' : 'text-sm md:text-sm lg:text-base'}`}>
              <AnimatePresence initial={false}>
              {paginatedTransactions.map(tx => {
                const isEditing = editingId === tx.id;
                
                return (
                  <motion.tr 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.15 }}
                    key={tx.id} 
                    className={`group flex flex-col md:table-row bg-white/40 dark:bg-zinc-900/30 md:bg-transparent md:dark:bg-transparent mb-4 md:mb-0 rounded-2xl md:rounded-none shadow-sm md:shadow-none border border-slate-200/60 dark:border-white/5 md:border-none md:border-b md:border-slate-200/50 md:dark:border-white/5 overflow-hidden hover:bg-white/70 dark:hover:bg-white/5 transition-all print:border-b print:border-zinc-300 print:bg-transparent print:text-zinc-900 ${
                      tx.isFixed ? 'border-l-4 border-l-purple-500 md:border-l-0 relative print:border-l-0' :
                      tx.totalInstallments && tx.totalInstallments > 1 
                        ? 'border-l-4 border-l-blue-500 md:border-l-0 relative print:border-l-0' 
                        : 'border-l-4 border-l-transparent md:border-l-0 relative print:border-l-0'
                    }`}
                  >
                    {isEditing ? (
                      <td colSpan={8} className="p-5 md:p-6 bg-indigo-500/10 backdrop-blur-xl relative print:hidden">
                        {/* Modern row indicators for desktop */}
                        <div className="hidden md:block absolute left-0 top-0 bottom-0 w-1.5">
                          {tx.isFixed && <div className="absolute inset-0 bg-purple-500 shadow-sm"></div>}
                          {tx.totalInstallments && tx.totalInstallments > 1 && !tx.isFixed && <div className="absolute inset-0 bg-blue-500 shadow-sm"></div>}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 w-full">
                          <div className="flex flex-col gap-1.5 w-full">
                            <span className="font-extrabold text-[10px] uppercase tracking-widest text-slate-500 dark:text-zinc-400">Data</span>
                            <input 
                              type="date"
                              className="w-full bg-white dark:bg-[#0a0f1d] border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                              value={editDate} onChange={e => setEditDate(e.target.value)}
                            />
                          </div>
                          <div className="flex flex-col gap-1.5 w-full">
                            <span className="font-extrabold text-[10px] uppercase tracking-widest text-slate-500 dark:text-zinc-400">Descrição</span>
                            <div className="flex flex-col gap-2 w-full">
                              <input 
                                type="text" 
                                className="w-full bg-white dark:bg-[#0a0f1d] border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                                value={editDescription} onChange={e => setEditDescription(e.target.value)}
                              />
                            </div>
                          </div>
                          <div className="flex flex-col gap-1.5 w-full">
                            <span className="font-extrabold text-[10px] uppercase tracking-widest text-slate-500 dark:text-zinc-400">Categoria</span>
                            <select 
                              className="w-full bg-white dark:bg-[#0a0f1d] border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold outline-none cursor-pointer focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                              value={editCategory} onChange={e => setEditCategory(e.target.value)}
                            >
                              {customCats.map(cat => (
                                <option key={cat.id} value={cat.id} className="bg-slate-100 dark:bg-zinc-900">{cat.label}</option>
                              ))}
                            </select>
                          </div>
                          <div className="flex flex-col gap-1.5 w-full">
                            <span className="font-extrabold text-[10px] uppercase tracking-widest text-slate-500 dark:text-zinc-400">Método de Pgto</span>
                            <select 
                              className="w-full bg-white dark:bg-[#0a0f1d] border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold outline-none cursor-pointer focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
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
                              className="w-full bg-white dark:bg-[#0a0f1d] border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                              value={editAttachment} onChange={e => setEditAttachment(e.target.value)}
                              placeholder="Opcional"
                            />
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
                            <span className="font-extrabold text-[10px] uppercase tracking-widest text-slate-500 dark:text-zinc-400">Parcela</span>
                            <div className="relative">
                              <span className="absolute left-3 top-2.5 text-slate-400 dark:text-zinc-500 font-extrabold text-sm pointer-events-none">R$</span>
                              <input 
                                type="number" step="0.01" className="w-full bg-white dark:bg-[#0a0f1d] border border-slate-300 dark:border-slate-700 rounded-xl pl-9 pr-3 py-2 text-sm font-extrabold text-indigo-600 dark:text-indigo-400 outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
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
                            <span className="font-extrabold text-[10px] uppercase tracking-widest text-slate-500 dark:text-zinc-400">Total</span>
                            <div className="relative">
                              <span className="absolute left-3 top-2.5 text-slate-400 dark:text-zinc-500 font-extrabold text-sm pointer-events-none">R$</span>
                              <input 
                                type="number" step="0.01" className="w-full bg-white dark:bg-[#0a0f1d] border border-slate-300 dark:border-slate-700 rounded-xl pl-9 pr-3 py-2 text-sm font-extrabold text-indigo-600 dark:text-indigo-400 outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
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
                                <Check className="w-4 h-4 mr-1.5" /> <span>Salvar</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      </td>
                    ) : (
                      <>
                        <td className={`${compactMode ? 'px-3 py-2 md:px-4 md:py-3' : 'px-4 py-4 md:px-6 md:py-5'} flex justify-between items-center md:table-cell border-b md:border-none border-slate-100 dark:border-zinc-800/50 print:hidden`}>
                          <span className="md:hidden font-bold uppercase text-[10px] text-slate-400">Selecionar</span>
                          <div className="flex items-center justify-end md:justify-center">
                            <label className="relative flex items-center cursor-pointer">
                              <input 
                                type="checkbox" 
                                className="sr-only peer" 
                                checked={selectedIds.has(tx.id)}
                                onChange={() => handleToggleSelection(tx.id)}
                              />
                              <div className="w-5 h-5 bg-white/70 dark:bg-zinc-900 border-2 border-slate-300 dark:border-zinc-700 rounded peer-checked:bg-indigo-600 peer-checked:border-indigo-600 flex items-center justify-center transition-colors shadow-xs">
                                {selectedIds.has(tx.id) && <Check className="w-3.5 h-3.5 text-white stroke-3" />}
                              </div>
                            </label>
                          </div>
                        </td>
                        <td className={`${compactMode ? 'px-3 py-2 md:px-4 md:py-3' : 'px-4 py-3.5 md:px-5 md:py-4'} flex justify-between items-center md:table-cell text-slate-600 dark:text-zinc-400 border-b md:border-none border-slate-100 dark:border-zinc-800/50 relative`}>
                          <span className="md:hidden font-bold uppercase text-[10px] text-slate-400">Data</span>
                          <span className="text-right md:text-left font-bold font-mono-numbers text-xs text-slate-800 dark:text-zinc-200">{formatDate(tx.date)}</span>
                        </td>
                        <td className={`${compactMode ? 'px-3 py-2 md:px-4 md:py-3' : 'px-4 py-3.5 md:px-5 md:py-4'} flex flex-col sm:flex-row sm:justify-between sm:items-center md:table-cell border-b md:border-none border-slate-100 dark:border-zinc-800/50`}>
                          <span className="md:hidden font-bold uppercase text-[10px] text-slate-400 mb-1 sm:mb-0">Descrição</span>
                          <div className="flex flex-col items-end md:items-start gap-1 justify-end md:justify-start">
                            <div className="flex items-center gap-2">
                              <span className="text-right md:text-left font-extrabold text-slate-900 dark:text-white tracking-tight">{tx.description}</span>
                              {tx.isFixed && (
                                <span className="flex items-center justify-center text-purple-700 bg-purple-500/15 dark:text-purple-300 dark:bg-purple-500/20 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border border-purple-500/30 backdrop-blur-md" title="Despesa Fixa">
                                  Fixo
                                </span>
                              )}
                              {tx.isPaid ? (
                                <span className="flex items-center justify-center text-emerald-700 bg-emerald-500/15 dark:text-emerald-300 dark:bg-emerald-500/20 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border border-emerald-500/30 backdrop-blur-md" title="Pago">
                                  Pago
                                </span>
                              ) : (
                                <span className="flex items-center justify-center text-amber-700 bg-amber-500/15 dark:text-amber-300 dark:bg-amber-500/20 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border border-amber-500/30 backdrop-blur-md" title="Pendente">
                                  Pendente
                                </span>
                              )}
                            </div>
                            {(tx.account || tx.attachment) && (
                              <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-zinc-400 font-semibold">
                                {tx.account && (
                                  <span className="px-2.5 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-[11px] font-bold">
                                    {getAccountLabel(tx.account)}
                                  </span>
                                )}
                                {tx.attachment && (
                                  <span className="truncate max-w-30 md:max-w-50" title="Anexo/Anotação">
                                    {tx.attachment.startsWith('data:image') ? (
                                      <a href={tx.attachment} target="_blank" rel="noreferrer" className="text-indigo-600 dark:text-indigo-400 hover:underline font-bold" onClick={(e) => {
                                        e.preventDefault();
                                        const w = window.open("");
                                        if (w) w.document.write(`<img src="${tx.attachment}" style="max-width: 100%;" />`);
                                      }}>Ver Comprovante</a>
                                    ) : tx.attachment.startsWith('http') ? (
                                      <a href={tx.attachment} target="_blank" rel="noreferrer" className="text-indigo-600 dark:text-indigo-400 hover:underline font-bold">Link Anexo</a>
                                    ) : (
                                      tx.attachment
                                    )}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </td>
                        <td className={`${compactMode ? 'px-3 py-2 md:px-4 md:py-3' : 'px-4 py-3.5 md:px-5 md:py-4'} flex justify-between items-center md:table-cell border-b md:border-none border-slate-100 dark:border-zinc-800/50`}>
                          <span className="md:hidden font-bold uppercase text-[10px] text-slate-400">Categoria</span>
                          <div className="flex items-center gap-2.5 justify-end md:justify-start">
                            <div className="p-1.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
                              {getCategoryIcon(tx.category, customCats)}
                            </div>
                            <span className="font-extrabold text-xs text-slate-800 dark:text-zinc-200 capitalize">{getCategoryLabel(tx.category)}</span>
                          </div>
                        </td>
                        <td className={`${compactMode ? 'px-3 py-2 md:px-4 md:py-3' : 'px-4 py-3.5 md:px-5 md:py-4'} flex justify-between items-center md:table-cell border-b md:border-none border-slate-100 dark:border-zinc-800/50`}>
                          <span className="md:hidden font-bold uppercase text-[10px] text-slate-400">Parcela</span>
                          <span className="text-right md:text-left font-semibold text-slate-600 dark:text-zinc-400">
                            {tx.totalInstallments && tx.totalInstallments > 1 
                              ? <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-blue-500/15 text-blue-700 dark:text-blue-300 font-black text-xs border border-blue-500/30 font-mono-numbers backdrop-blur-md">{tx.currentInstallment} / {tx.totalInstallments}</span> 
                              : <span className="text-slate-300 dark:text-zinc-600 font-extrabold">-</span>}
                          </span>
                        </td>
                        <td className={`${compactMode ? 'px-3 py-2 md:px-4 md:py-3' : 'px-4 py-3.5 md:px-5 md:py-4'} flex justify-between items-center md:table-cell border-b md:border-none border-slate-100 dark:border-zinc-800/50`}>
                          <span className="md:hidden font-bold uppercase text-[10px] text-slate-400">Valor Parcela</span>
                          <span className={`text-right md:text-left font-black font-mono-numbers ${tx.type === 'income' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-900 dark:text-zinc-100'}`}>
                            {tx.type === 'income' ? '+' : ''}{formatCurrency(tx.amount)}
                          </span>
                        </td>
                        <td className={`${compactMode ? 'px-3 py-2 md:px-4 md:py-3' : 'px-4 py-3.5 md:px-5 md:py-4'} flex justify-between items-center md:table-cell border-b md:border-none border-slate-100 dark:border-zinc-800/50`}>
                          <span className="md:hidden font-bold uppercase text-[10px] text-slate-400">Valor Total</span>
                          <span className={`text-right md:text-left font-bold font-mono-numbers ${tx.type === 'income' ? 'text-emerald-500 dark:text-emerald-400/80' : 'text-slate-500 dark:text-zinc-400'}`}>
                            {tx.type === 'income' ? '+' : ''}{formatCurrency(tx.totalAmount || tx.amount)}
                          </span>
                        </td>
                        
                        <td className={`${compactMode ? 'px-2 py-1 md:px-4 md:py-2' : 'px-4 py-3 md:px-5 md:py-4'} flex justify-end items-center md:table-cell bg-slate-50/30 dark:bg-zinc-800/10 md:bg-transparent md:dark:bg-transparent`}>
                          <div className="flex justify-end gap-1 w-full md:w-auto">
                            <button onClick={() => handleEditClick(tx)} className="flex-1 md:flex-none flex justify-center items-center p-2 rounded-xl text-slate-500 dark:text-zinc-400 hover:text-indigo-600 hover:bg-indigo-500/15 transition-all cursor-pointer" title="Editar">
                              <Pencil className="w-4 h-4" /> <span className="md:hidden text-xs font-bold ml-2">Editar</span>
                            </button>
                            <button onClick={() => onDuplicate(tx)} className="flex-1 md:flex-none flex justify-center items-center p-2 rounded-xl text-slate-500 dark:text-zinc-400 hover:text-emerald-600 hover:bg-emerald-500/15 transition-all cursor-pointer" title="Duplicar">
                              <Copy className="w-4 h-4" /> <span className="md:hidden text-xs font-bold ml-2">Duplicar</span>
                            </button>
                            <button onClick={() => setDeleteTx(tx)} className="flex-1 md:flex-none flex justify-center items-center p-2 rounded-xl text-slate-500 dark:text-zinc-400 hover:text-rose-600 hover:bg-rose-500/15 transition-all cursor-pointer" title="Excluir">
                              <Trash2 className="w-4 h-4" /> <span className="md:hidden text-xs font-bold ml-2">Excluir</span>
                            </button>
                          </div>
                        </td>
                      </>
                    )}
                  </motion.tr>
                );
              })}
              </AnimatePresence>
            </tbody>
            
            <tfoot className="hidden md:table-footer-group bg-slate-200/30 dark:bg-zinc-900/60 border-t border-slate-200/60 dark:border-white/10 print:bg-transparent print:border-t-2 print:border-zinc-900">
              <tr className="print:text-zinc-900">
                <td colSpan={5} className="px-6 py-4 font-black text-slate-700 dark:text-zinc-300 text-right uppercase tracking-widest text-xs">
                  {hasSelection ? `${selectedIds.size} Selecionada(s):` : 'Total da Página:'}
                </td>
                <td className="px-4 py-4 font-black text-indigo-600 dark:text-indigo-400 text-sm font-mono-numbers">
                  {formatCurrency(displayTotalInstallment)}
                </td>
                <td className="px-4 py-4 font-black text-slate-900 dark:text-white text-sm font-mono-numbers">
                  {formatCurrency(displayTotalFull)}
                </td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Pagination & Row Stats Controls */}
      {sortedTransactions.length > 0 && (
        <div className="bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 rounded-2xl px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-bold text-slate-600 dark:text-zinc-400 print:hidden shadow-xs">
          <div className="flex items-center gap-2">
            <span>Mostrar:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="bg-white dark:bg-[#0a0f1d] border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1 text-xs font-bold text-slate-800 dark:text-zinc-100 outline-none cursor-pointer"
            >
              <option value="15" className="bg-slate-100 dark:bg-zinc-900">15 por página</option>
              <option value="25" className="bg-slate-100 dark:bg-zinc-900">25 por página</option>
              <option value="50" className="bg-slate-100 dark:bg-zinc-900">50 por página</option>
              <option value="100" className="bg-slate-100 dark:bg-zinc-900">100 por página</option>
              <option value="-1" className="bg-slate-100 dark:bg-zinc-900">Todas ({sortedTransactions.length})</option>
            </select>
            <span className="hidden sm:inline text-slate-400 dark:text-zinc-500">
              | Exibindo {pageSize <= 0 ? sortedTransactions.length : Math.min((currentPage - 1) * pageSize + 1, sortedTransactions.length)} - {pageSize <= 0 ? sortedTransactions.length : Math.min(currentPage * pageSize, sortedTransactions.length)} de {sortedTransactions.length}
            </span>
          </div>

          {pageSize > 0 && totalPages > 1 && (
            <div className="flex items-center gap-1.5">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer text-slate-700 dark:text-zinc-300 shadow-xs hover:bg-slate-50 dark:hover:bg-slate-700"
                title="Página Anterior"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-2 text-xs font-extrabold text-slate-800 dark:text-zinc-200">
                {currentPage} / {totalPages}
              </span>
              <button
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer text-slate-700 dark:text-zinc-300 shadow-xs hover:bg-slate-50 dark:hover:bg-slate-700"
                title="Próxima Página"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}
      
      {/* Mobile Footer Card */}
      <div className="md:hidden bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 mt-2 flex flex-col gap-3 shadow-xs">
        <h4 className="font-extrabold text-xs uppercase tracking-widest text-slate-400 dark:text-zinc-400 mb-1">
          {hasSelection ? `${selectedIds.size} SELECIONADA(S)` : 'RESUMO'}
        </h4>
        <div className="flex justify-between items-center">
          <span className="font-bold text-slate-700 dark:text-zinc-300 text-sm">Total Mês (Parcela):</span>
          <span className="font-black text-indigo-600 dark:text-indigo-400 text-lg font-mono-numbers">{formatCurrency(displayTotalInstallment)}</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="font-semibold text-slate-500 dark:text-zinc-400 text-sm">Total Mês (Integral):</span>
          <span className="font-extrabold text-slate-900 dark:text-zinc-200 font-mono-numbers">{formatCurrency(displayTotalFull)}</span>
        </div>
      </div>
      
      {deleteTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs transition-colors">
          <div className="bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 max-w-sm w-full relative animate-in fade-in zoom-in-95 duration-200 shadow-2xl">
            <h3 className="text-lg font-black text-slate-900 dark:text-white mb-2">Confirmar Exclusão</h3>
            <p className="text-slate-600 dark:text-zinc-300 text-xs font-medium mb-6">
              Tem certeza que deseja excluir a fatura <b className="text-slate-900 dark:text-white font-extrabold">{deleteTx.description}</b>? Esta ação não pode ser desfeita.
            </p>
            <div className="flex gap-3 justify-end">
              <button 
                onClick={() => setDeleteTx(null)}
                className="px-4 py-2.5 text-xs font-bold text-slate-700 dark:text-zinc-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-xl cursor-pointer shadow-xs"
              >
                Cancelar
              </button>
              <button 
                onClick={() => {
                  onDelete(deleteTx.id);
                  setDeleteTx(null);
                }}
                className="px-4 py-2.5 text-xs font-black text-white bg-rose-600 hover:bg-rose-500 rounded-xl transition-all shadow-md border-t border-white/30 cursor-pointer"
              >
                Excluir
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}