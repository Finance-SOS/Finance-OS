import { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Transaction, TransactionType } from '../types';
import { formatCurrency, formatDate } from '../lib/utils';
import { useSettings, getCategoryLabel, getAccountLabel } from '../lib/settings';
import { ArrowUpDown, ArrowDown, ArrowUp, Pencil, Trash2, Utensils, Car, Home, Film, HeartPulse, GraduationCap, CircleEllipsis, Repeat, Check, X, Search, Filter, Download, Printer, Minus, Plus, Copy, List, AlignJustify, CheckCircle2, Receipt, Clock, Shirt, PawPrint, Sofa, Landmark, TrendingUp, Laptop, Sparkles, Gift, Briefcase, Coffee, Music, ShoppingBag, Plane, Gamepad2, Wrench, Scissors, Zap } from 'lucide-react';

const ICON_MAP: Record<string, React.ElementType> = {
  Utensils, Car, Home, Film, HeartPulse, GraduationCap, Shirt, PawPrint, Sofa, Landmark, TrendingUp, Laptop, Sparkles, Gift, Briefcase, Coffee, Music, ShoppingBag, Plane, Gamepad2, Wrench, Scissors, Zap, CircleEllipsis
};

const getCategoryIcon = (category: string, customCats: any[] = []) => {
  switch(category) {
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
      const customCat = customCats.find(c => c.id === category);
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
}

export function TransactionsTable({ transactions, onUpdate, onDelete, onDuplicate, onBulkDelete, onBulkUpdate }: TransactionsTableProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [sortConfig, setSortConfig] = useState<{ key: keyof Transaction, direction: 'asc' | 'desc' } | null>(null);
  const [deleteTx, setDeleteTx] = useState<Transaction | null>(null);
  
  // Settings
  const { categories: customCats, accounts: customAccs } = useSettings();

  // Search and Filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [compactMode, setCompactMode] = useState(false);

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
    setEditCategory(tx.category);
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
      const matchesSearch = tx.description.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = categoryFilter === '' || tx.category === categoryFilter;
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

  const selectedTransactions = useMemo(() => {
    return sortedTransactions.filter(tx => selectedIds.has(tx.id));
  }, [sortedTransactions, selectedIds]);

  const hasSelection = selectedTransactions.length > 0;
  
  const displayTotalInstallment = hasSelection 
    ? selectedTransactions.reduce((acc, tx) => acc + tx.amount, 0)
    : sortedTransactions.reduce((acc, tx) => acc + tx.amount, 0);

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
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 print:hidden">
        <div className="glass-card p-3.5 px-4 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">Total Faturas</p>
            <p className="text-base font-extrabold text-slate-900 dark:text-zinc-100 font-mono-numbers mt-0.5">
              {formatCurrency(sortedTransactions.reduce((a, b) => a + (b.amount || 0), 0))}
            </p>
          </div>
          <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
            <Receipt className="w-4 h-4" />
          </div>
        </div>

        <div className="glass-card p-3.5 px-4 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">Pagas</p>
            <p className="text-base font-extrabold text-emerald-600 dark:text-emerald-400 font-mono-numbers mt-0.5">
              {formatCurrency(sortedTransactions.filter(t => t.isPaid).reduce((a, b) => a + (b.amount || 0), 0))}
            </p>
          </div>
          <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <CheckCircle2 className="w-4 h-4" />
          </div>
        </div>

        <div className="glass-card p-3.5 px-4 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">Pendentes</p>
            <p className="text-base font-extrabold text-amber-600 dark:text-amber-400 font-mono-numbers mt-0.5">
              {formatCurrency(sortedTransactions.filter(t => !t.isPaid).reduce((a, b) => a + (b.amount || 0), 0))}
            </p>
          </div>
          <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center">
            <Clock className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="glass-card p-4 flex flex-col xl:flex-row gap-4 justify-between items-start xl:items-center print:hidden">
        <div className="flex flex-col md:flex-row flex-wrap gap-3 w-full xl:w-auto">
          <div className="relative">
            <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400 dark:text-zinc-500" />
            <input 
              type="text" 
              placeholder="Buscar descrição ou nota..." 
              className="w-full sm:w-64 bg-slate-100/60 dark:bg-zinc-950/60 border border-slate-200/80 dark:border-zinc-800 rounded-xl pl-9 pr-3 py-2 text-xs font-semibold text-slate-800 dark:text-zinc-100 outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-all placeholder:text-slate-400 dark:placeholder:text-zinc-500"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="relative">
            <Filter className="absolute left-3.5 top-3 w-4 h-4 text-slate-400 dark:text-zinc-500" />
            <select 
              className="w-full sm:w-48 bg-slate-100/60 dark:bg-zinc-950/60 border border-slate-200/80 dark:border-zinc-800 rounded-xl pl-9 pr-3 py-2 text-xs font-semibold text-slate-800 dark:text-zinc-100 outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-all appearance-none cursor-pointer"
              value={categoryFilter}
              onChange={e => setCategoryFilter(e.target.value)}
            >
              <option value="">Todas as categorias</option>
              {customCats.map(cat => (
                <option key={cat.id} value={cat.id}>{cat.label}</option>
              ))}
            </select>
          </div>
          <div className="relative">
            <select 
              className="w-full sm:w-36 bg-slate-100/60 dark:bg-zinc-950/60 border border-slate-200/80 dark:border-zinc-800 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 dark:text-zinc-100 outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-all appearance-none cursor-pointer"
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
            >
              <option value="all">Status: Todos</option>
              <option value="paid">Status: Pagos</option>
              <option value="pending">Status: Pendentes</option>
            </select>
          </div>
          <button 
            onClick={() => setCompactMode(!compactMode)}
            className={`flex items-center gap-2 px-3 py-2 rounded-xl border transition-all text-xs font-bold ${compactMode ? 'bg-indigo-50 border-indigo-200 text-indigo-700 dark:bg-indigo-950/50 dark:border-indigo-800/50 dark:text-indigo-400' : 'bg-slate-100/60 border-slate-200/80 text-slate-600 dark:bg-zinc-950/60 dark:border-zinc-800 dark:text-zinc-400 hover:bg-slate-200/50 dark:hover:bg-zinc-800/50'}`}
          >
            {compactMode ? <List className="w-4 h-4" /> : <AlignJustify className="w-4 h-4" />}
            Compacto
          </button>
        </div>

        <div className="flex flex-wrap gap-2 w-full xl:w-auto">
          {hasSelection && (
            <div className="flex gap-2 mr-auto xl:mr-3 border-r border-slate-200 dark:border-zinc-800 pr-3">
              <button onClick={() => {
                onBulkUpdate?.(Array.from(selectedIds), { isPaid: true });
                setSelectedIds(new Set());
              }} className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/50 rounded-xl hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors text-xs font-bold">
                <CheckCircle2 className="w-3.5 h-3.5" /> Pagar Selecionados
              </button>
              <button onClick={() => {
                  if (confirm(`Tem certeza que deseja excluir ${selectedIds.size} faturas?`)) {
                    onBulkDelete?.(Array.from(selectedIds));
                    setSelectedIds(new Set());
                  }
                }} className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400 border border-rose-200 dark:border-rose-800/50 rounded-xl hover:bg-rose-100 dark:hover:bg-rose-900/50 transition-colors text-xs font-bold">
                <Trash2 className="w-3.5 h-3.5" /> Excluir
              </button>
            </div>
          )}
          <button onClick={handleExportCSV} className="flex-1 md:flex-none flex items-center justify-center gap-1.5 px-3.5 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 rounded-xl hover:bg-slate-200 dark:hover:bg-zinc-700 transition-colors text-xs font-bold">
            <Download className="w-4 h-4" /> CSV
          </button>
          <button onClick={handlePrint} className="flex-1 md:flex-none flex items-center justify-center gap-1.5 px-3.5 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 rounded-xl hover:bg-slate-200 dark:hover:bg-zinc-700 transition-colors text-xs font-bold">
            <Printer className="w-4 h-4" /> PDF
          </button>
        </div>
      </div>

      {/* Desktop Container -> Modern seamless wrapper */}
      <div className="w-full md:bg-white md:dark:bg-zinc-900 md:shadow-sm md:border border-slate-200/80 dark:border-zinc-800/80 md:rounded-2xl transition-colors overflow-hidden print:shadow-none print:border-none print:rounded-none">
        <div className="w-full overflow-x-auto print:overflow-visible">
          <table className="w-full text-left text-sm md:text-base border-collapse">
            <thead className="hidden md:table-header-group bg-slate-50/80 dark:bg-zinc-900/90 border-b border-slate-200/80 dark:border-zinc-800/80 print:bg-transparent print:border-b-2 print:border-zinc-900 print:text-zinc-900">
              <tr>
                <th className="px-4 py-3.5 font-bold text-[11px] uppercase tracking-wider text-slate-400 dark:text-zinc-500 select-none w-10 print:hidden">
                  <label className="relative flex items-center cursor-pointer justify-center">
                    <input 
                      type="checkbox" 
                      className="sr-only peer" 
                      checked={sortedTransactions.length > 0 && selectedIds.size === sortedTransactions.length}
                      onChange={handleSelectAll}
                    />
                    <div className="w-4 h-4 bg-white dark:bg-zinc-950 border-2 border-slate-300 dark:border-zinc-700 rounded-md peer-checked:bg-indigo-600 peer-checked:border-indigo-600 flex items-center justify-center transition-colors">
                      {sortedTransactions.length > 0 && selectedIds.size === sortedTransactions.length && <Check className="w-3 h-3 text-white stroke-3" />}
                    </div>
                  </label>
                </th>
                <th className="px-4 py-3.5 font-bold text-[11px] uppercase tracking-wider text-slate-400 dark:text-zinc-500 cursor-pointer group hover:text-slate-900 dark:hover:text-zinc-100 transition-colors select-none" onClick={() => requestSort('date')}>
                  <div className="flex items-center">Data {renderSortIcon('date')}</div>
                </th>
                <th className="px-4 py-3.5 font-bold text-[11px] uppercase tracking-wider text-slate-400 dark:text-zinc-500 cursor-pointer group hover:text-slate-900 dark:hover:text-zinc-100 transition-colors select-none" onClick={() => requestSort('description')}>
                  <div className="flex items-center">Descrição {renderSortIcon('description')}</div>
                </th>
                <th className="px-4 py-3.5 font-bold text-[11px] uppercase tracking-wider text-slate-400 dark:text-zinc-500 cursor-pointer group hover:text-slate-900 dark:hover:text-zinc-100 transition-colors select-none" onClick={() => requestSort('category')}>
                  <div className="flex items-center">Categoria {renderSortIcon('category')}</div>
                </th>
                <th className="px-4 py-3.5 font-bold text-[11px] uppercase tracking-wider text-slate-400 dark:text-zinc-500 select-none">
                  Parcela / Tipo
                </th>
                <th className="px-4 py-3.5 font-bold text-[11px] uppercase tracking-wider text-slate-400 dark:text-zinc-500 cursor-pointer group hover:text-slate-900 dark:hover:text-zinc-100 transition-colors select-none" onClick={() => requestSort('amount')}>
                  <div className="flex items-center">Valor Parcela {renderSortIcon('amount')}</div>
                </th>
                <th className="px-4 py-3.5 font-bold text-[11px] uppercase tracking-wider text-slate-400 dark:text-zinc-500 cursor-pointer group hover:text-slate-900 dark:hover:text-zinc-100 transition-colors select-none" onClick={() => requestSort('totalAmount')}>
                  <div className="flex items-center">Valor Total {renderSortIcon('totalAmount')}</div>
                </th>
                <th className="px-4 py-3.5 font-bold text-[11px] uppercase tracking-wider text-slate-400 dark:text-zinc-500 text-right select-none print:hidden">Ações</th>
              </tr>
            </thead>
            
            <tbody className={`block md:table-row-group ${compactMode ? 'text-xs md:text-xs lg:text-sm' : 'text-sm md:text-sm lg:text-base'}`}>
              <AnimatePresence>
              {sortedTransactions.map(tx => {
                const isEditing = editingId === tx.id;
                
                return (
                  <motion.tr 
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.2 }}
                    key={tx.id} 
                    className={`group flex flex-col md:table-row bg-white dark:bg-zinc-900 md:bg-transparent md:dark:bg-transparent mb-4 md:mb-0 rounded-2xl md:rounded-none shadow-sm md:shadow-none border border-zinc-200 dark:border-zinc-800 md:border-none md:border-b md:border-zinc-100 md:dark:border-zinc-800/60 overflow-hidden hover:bg-zinc-50/80 dark:hover:bg-zinc-800/30 transition-colors print:border-b print:border-zinc-300 print:bg-transparent print:text-zinc-900 ${
                      tx.isFixed ? 'border-l-4 border-l-purple-500 md:border-l-0 relative print:border-l-0' :
                      tx.totalInstallments && tx.totalInstallments > 1 
                        ? 'border-l-4 border-l-blue-500 md:border-l-0 relative print:border-l-0' 
                        : 'border-l-4 border-l-transparent md:border-l-0 relative print:border-l-0'
                    }`}
                  >
                    {isEditing ? (
                      <td colSpan={8} className="p-4 md:p-6 bg-indigo-50/30 dark:bg-indigo-900/10 relative print:hidden">
                        {/* Modern row indicators for desktop */}
                        <div className="hidden md:block absolute left-0 top-0 bottom-0 w-1">
                          {tx.isFixed && <div className="absolute inset-0 bg-purple-500"></div>}
                          {tx.totalInstallments && tx.totalInstallments > 1 && !tx.isFixed && <div className="absolute inset-0 bg-blue-500"></div>}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 w-full">
                          <div className="flex flex-col gap-1.5 w-full">
                            <span className="font-semibold text-[11px] uppercase tracking-wider text-zinc-500">Data</span>
                            <input 
                              type="date"
                              className="w-full bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                              value={editDate} onChange={e => setEditDate(e.target.value)}
                            />
                          </div>
                          <div className="flex flex-col gap-1.5 w-full">
                            <span className="font-semibold text-[11px] uppercase tracking-wider text-zinc-500">Descrição</span>
                            <div className="flex flex-col gap-2 w-full">
                              <input 
                                type="text" 
                                className="w-full bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                                value={editDescription} onChange={e => setEditDescription(e.target.value)}
                              />
                            </div>
                          </div>
                          <div className="flex flex-col gap-1.5 w-full">
                            <span className="font-semibold text-[11px] uppercase tracking-wider text-zinc-500">Categoria</span>
                            <select 
                              className="w-full bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                              value={editCategory} onChange={e => setEditCategory(e.target.value)}
                            >
                              {customCats.map(cat => (
                                <option key={cat.id} value={cat.id}>{cat.label}</option>
                              ))}
                            </select>
                          </div>
                          <div className="flex flex-col gap-1.5 w-full">
                            <span className="font-semibold text-[11px] uppercase tracking-wider text-zinc-500">Método de Pgto</span>
                            <select 
                              className="w-full bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                              value={editAccount} onChange={e => setEditAccount(e.target.value)}
                            >
                              <option value="">Não informado</option>
                              {customAccs.map(acc => (
                                <option key={acc.id} value={acc.id}>{acc.label}</option>
                              ))}
                            </select>
                          </div>
                          <div className="flex flex-col gap-1.5 w-full">
                            <span className="font-semibold text-[11px] uppercase tracking-wider text-zinc-500">Anotação / Link</span>
                            <input 
                              type="text" 
                              className="w-full bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                              value={editAttachment} onChange={e => setEditAttachment(e.target.value)}
                              placeholder="Opcional"
                            />
                          </div>
                          <div className="flex flex-col gap-1.5 w-full">
                            <span className="font-semibold text-[11px] uppercase tracking-wider text-zinc-500">Parcelas</span>
                            <div className="flex items-center justify-between gap-1 bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-700 rounded-xl px-2 py-1 shadow-sm w-full h-10.5">
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => setEditCurrentInst(Math.max(1, (parseInt(editCurrentInst) || 1) - 1).toString())}
                                  className="w-7 h-7 flex items-center justify-center rounded-lg bg-white dark:bg-zinc-800 text-zinc-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 transition-colors shadow-sm border border-zinc-200 dark:border-zinc-700"
                                >
                                  <Minus className="w-4 h-4" />
                                </button>
                                <input 
                                  type="number" 
                                  className="w-8 bg-transparent text-center text-sm font-bold text-zinc-800 dark:text-white outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                  value={editCurrentInst} onChange={e => setEditCurrentInst(e.target.value)} min="1"
                                  max={editTotalInst}
                                />
                                <button
                                  type="button"
                                  onClick={() => setEditCurrentInst(Math.min((parseInt(editTotalInst) || 2), (parseInt(editCurrentInst) || 1) + 1).toString())}
                                  className="w-7 h-7 flex items-center justify-center rounded-lg bg-white dark:bg-zinc-800 text-zinc-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 transition-colors shadow-sm border border-zinc-200 dark:border-zinc-700"
                                >
                                  <Plus className="w-4 h-4" />
                                </button>
                              </div>
                              <span className="text-zinc-400 font-medium text-xs px-1">de</span>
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
                                  className="w-7 h-7 flex items-center justify-center rounded-lg bg-white dark:bg-zinc-800 text-zinc-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 transition-colors shadow-sm border border-zinc-200 dark:border-zinc-700"
                                >
                                  <Minus className="w-4 h-4" />
                                </button>
                                <input 
                                  type="number" 
                                  className="w-8 bg-transparent text-center text-sm font-bold text-zinc-800 dark:text-white outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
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
                                  className="w-7 h-7 flex items-center justify-center rounded-lg bg-white dark:bg-zinc-800 text-zinc-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 transition-colors shadow-sm border border-zinc-200 dark:border-zinc-700"
                                >
                                  <Plus className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          </div>
                          <div className="flex flex-col gap-1.5 w-full">
                            <span className="font-semibold text-[11px] uppercase tracking-wider text-zinc-500">Parcela</span>
                            <div className="relative">
                              <span className="absolute left-3 top-2.5 text-zinc-500 dark:text-zinc-400 font-bold text-sm">R$</span>
                              <input 
                                type="number" step="0.01" className="w-full bg-zinc-100 dark:bg-zinc-900 border-2 border-zinc-200 dark:border-zinc-800 rounded-xl pl-8 pr-3 py-2 text-base font-bold text-indigo-600 dark:text-indigo-400 outline-none focus:border-indigo-500 focus:bg-white dark:focus:bg-zinc-950 shadow-inner transition-colors"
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
                            <span className="font-semibold text-[11px] uppercase tracking-wider text-zinc-500">Total</span>
                            <div className="relative">
                              <span className="absolute left-3 top-2.5 text-zinc-500 dark:text-zinc-400 font-bold text-sm">R$</span>
                              <input 
                                type="number" step="0.01" className="w-full bg-zinc-100 dark:bg-zinc-900 border-2 border-zinc-200 dark:border-zinc-800 rounded-xl pl-8 pr-3 py-2 text-base font-bold text-indigo-600 dark:text-indigo-400 outline-none focus:border-indigo-500 focus:bg-white dark:focus:bg-zinc-950 shadow-inner transition-colors"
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
                          <div className="flex flex-col sm:flex-row gap-4 w-full sm:col-span-2 lg:col-span-3 xl:col-span-4 mt-2 justify-between items-center border-t border-zinc-200 dark:border-zinc-800/60 pt-4">
                            <label className="flex w-full sm:w-auto items-center gap-3 cursor-pointer bg-zinc-50 dark:bg-zinc-800/30 px-4 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700/50 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors">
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
                                className="w-4 h-4 text-purple-600 rounded border-zinc-300 focus:ring-purple-500 bg-white"
                              />
                              <span className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">Transformar em Fixo / Recorrente</span>
                            </label>
                            <div className="flex gap-2 w-full sm:w-auto justify-end">
                              <button onClick={() => setEditingId(null)} className="flex-1 sm:flex-none flex justify-center items-center px-4 py-2 rounded-lg text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 transition-colors shadow-sm" title="Cancelar">
                                <X className="w-4 h-4 mr-2" /> <span className="text-sm font-medium">Cancelar</span>
                              </button>
                              <button onClick={() => handleSave(tx)} className="flex-1 sm:flex-none flex justify-center items-center px-4 py-2 rounded-lg text-white bg-indigo-600 hover:bg-indigo-700 transition-colors shadow-sm font-medium" title="Salvar">
                                <Check className="w-4 h-4 mr-2" /> <span className="text-sm font-medium">Salvar</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      </td>
                    ) : (
                      <>
                        <td className={`${compactMode ? 'px-3 py-2 md:px-4 md:py-3' : 'px-4 py-4 md:px-6 md:py-5'} flex justify-between items-center md:table-cell border-b md:border-none border-zinc-100 dark:border-zinc-800/50 print:hidden`}>
                          <span className="md:hidden font-semibold uppercase text-[10px] text-zinc-400">Selecionar</span>
                          <div className="flex items-center justify-end md:justify-center">
                            <label className="relative flex items-center cursor-pointer">
                              <input 
                                type="checkbox" 
                                className="sr-only peer" 
                                checked={selectedIds.has(tx.id)}
                                onChange={() => handleToggleSelection(tx.id)}
                              />
                              <div className="w-5 h-5 bg-white dark:bg-zinc-950 border-2 border-zinc-300 dark:border-zinc-700 rounded peer-checked:bg-indigo-500 peer-checked:border-indigo-500 flex items-center justify-center transition-colors">
                                {selectedIds.has(tx.id) && <Check className="w-3 h-3 text-white" />}
                              </div>
                            </label>
                          </div>
                        </td>
                        <td className={`${compactMode ? 'px-3 py-2 md:px-4 md:py-3' : 'px-4 py-3.5 md:px-5 md:py-4'} flex justify-between items-center md:table-cell text-slate-600 dark:text-zinc-400 border-b md:border-none border-slate-100 dark:border-zinc-800/50 relative`}>
                          <span className="md:hidden font-bold uppercase text-[10px] text-slate-400">Data</span>
                          <span className="text-right md:text-left font-semibold font-mono-numbers text-xs text-slate-700 dark:text-zinc-300">{formatDate(tx.date)}</span>
                        </td>
                        <td className={`${compactMode ? 'px-3 py-2 md:px-4 md:py-3' : 'px-4 py-3.5 md:px-5 md:py-4'} flex flex-col sm:flex-row sm:justify-between sm:items-center md:table-cell border-b md:border-none border-slate-100 dark:border-zinc-800/50`}>
                          <span className="md:hidden font-bold uppercase text-[10px] text-slate-400 mb-1 sm:mb-0">Descrição</span>
                          <div className="flex flex-col items-end md:items-start gap-1 justify-end md:justify-start">
                            <div className="flex items-center gap-2">
                              <span className="text-right md:text-left font-bold text-slate-900 dark:text-zinc-100">{tx.description}</span>
                              {tx.isFixed && (
                                <span className="flex items-center justify-center text-purple-600 bg-purple-50 dark:text-purple-400 dark:bg-purple-950/50 px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider border border-purple-200/60 dark:border-purple-800/50" title="Despesa Fixa">
                                  Fixo
                                </span>
                              )}
                              {tx.isPaid ? (
                                <span className="flex items-center justify-center text-emerald-600 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-950/50 px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider border border-emerald-200/60 dark:border-emerald-800/50" title="Pago">
                                  Pago
                                </span>
                              ) : (
                                <span className="flex items-center justify-center text-amber-600 bg-amber-50 dark:text-amber-400 dark:bg-amber-950/50 px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider border border-amber-200/60 dark:border-amber-800/50" title="Pendente">
                                  Pendente
                                </span>
                              )}
                            </div>
                            {(tx.account || tx.attachment) && (
                              <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-zinc-400 font-medium">
                                {tx.account && (
                                  <span className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-zinc-800/80 border border-slate-200 dark:border-zinc-700 text-xs font-semibold">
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
                          <div className="flex items-center gap-2 justify-end md:justify-start">
                            <div className="p-1.5 rounded-lg bg-slate-100/80 dark:bg-zinc-800/60 border border-slate-200/60 dark:border-zinc-700/60">
                              {getCategoryIcon(tx.category, customCats)}
                            </div>
                            <span className="font-semibold text-xs text-slate-700 dark:text-zinc-300 capitalize">{getCategoryLabel(tx.category)}</span>
                          </div>
                        </td>
                        <td className={`${compactMode ? 'px-3 py-2 md:px-4 md:py-3' : 'px-4 py-3.5 md:px-5 md:py-4'} flex justify-between items-center md:table-cell border-b md:border-none border-slate-100 dark:border-zinc-800/50`}>
                          <span className="md:hidden font-bold uppercase text-[10px] text-slate-400">Parcela</span>
                          <span className="text-right md:text-left font-medium text-slate-600 dark:text-zinc-400">
                            {tx.totalInstallments && tx.totalInstallments > 1 
                              ? <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-400 font-extrabold text-xs border border-blue-200/60 dark:border-blue-800/50 font-mono-numbers">{tx.currentInstallment} / {tx.totalInstallments}</span> 
                              : <span className="text-slate-300 dark:text-zinc-600 font-bold">-</span>}
                          </span>
                        </td>
                        <td className={`${compactMode ? 'px-3 py-2 md:px-4 md:py-3' : 'px-4 py-3.5 md:px-5 md:py-4'} flex justify-between items-center md:table-cell border-b md:border-none border-slate-100 dark:border-zinc-800/50`}>
                          <span className="md:hidden font-bold uppercase text-[10px] text-slate-400">Valor Parcela</span>
                          <span className={`text-right md:text-left font-bold font-mono-numbers ${tx.type === 'income' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-900 dark:text-zinc-100'}`}>
                            {tx.type === 'income' ? '+' : ''}{formatCurrency(tx.amount)}
                          </span>
                        </td>
                        <td className={`${compactMode ? 'px-3 py-2 md:px-4 md:py-3' : 'px-4 py-3.5 md:px-5 md:py-4'} flex justify-between items-center md:table-cell border-b md:border-none border-slate-100 dark:border-zinc-800/50`}>
                          <span className="md:hidden font-bold uppercase text-[10px] text-slate-400">Valor Total</span>
                          <span className={`text-right md:text-left font-medium font-mono-numbers ${tx.type === 'income' ? 'text-emerald-500 dark:text-emerald-400/80' : 'text-slate-500 dark:text-zinc-400'}`}>
                            {tx.type === 'income' ? '+' : ''}{formatCurrency(tx.totalAmount || tx.amount)}
                          </span>
                        </td>
                        
                        <td className={`${compactMode ? 'px-2 py-1 md:px-4 md:py-2' : 'px-4 py-3 md:px-5 md:py-4'} flex justify-end items-center md:table-cell bg-slate-50/50 dark:bg-zinc-800/10 md:bg-transparent md:dark:bg-transparent`}>
                          <div className="flex justify-end gap-1.5 w-full md:w-auto opacity-100">
                            <button onClick={() => handleEditClick(tx)} className="flex-1 md:flex-none flex justify-center items-center p-2 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition-colors" title="Editar">
                              <Pencil className="w-4 h-4" /> <span className="md:hidden text-xs font-semibold ml-2">Editar</span>
                            </button>
                            <button onClick={() => onDuplicate(tx)} className="flex-1 md:flex-none flex justify-center items-center p-2 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors" title="Duplicar">
                              <Copy className="w-4 h-4" /> <span className="md:hidden text-xs font-semibold ml-2">Duplicar</span>
                            </button>
                            <button onClick={() => setDeleteTx(tx)} className="flex-1 md:flex-none flex justify-center items-center p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors" title="Excluir">
                              <Trash2 className="w-4 h-4" /> <span className="md:hidden text-xs font-semibold ml-2">Excluir</span>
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
            
            <tfoot className="hidden md:table-footer-group bg-slate-50/80 dark:bg-zinc-900/90 border-t border-slate-200/80 dark:border-zinc-800/80 print:bg-transparent print:border-t-2 print:border-zinc-900">
              <tr className="print:text-zinc-900">
                <td colSpan={5} className="px-6 py-4 font-bold text-slate-700 dark:text-zinc-300 text-right uppercase tracking-wider text-xs">
                  {hasSelection ? `${selectedIds.size} Selecionada(s):` : 'Total da Página:'}
                </td>
                <td className="px-4 py-4 font-extrabold text-indigo-600 dark:text-indigo-400 text-sm font-mono-numbers">
                  {formatCurrency(displayTotalInstallment)}
                </td>
                <td className="px-4 py-4 font-extrabold text-slate-900 dark:text-white text-sm font-mono-numbers">
                  {formatCurrency(displayTotalFull)}
                </td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
      
      {/* Mobile Footer Card */}
      <div className="md:hidden bg-white dark:bg-zinc-900 rounded-2xl shadow-sm border border-zinc-200 dark:border-zinc-800 p-5 mt-2 flex flex-col gap-3">
        <h4 className="font-bold text-xs uppercase tracking-wider text-zinc-400 mb-1">
          {hasSelection ? `${selectedIds.size} SELECIONADA(S)` : 'RESUMO'}
        </h4>
        <div className="flex justify-between items-center">
          <span className="font-semibold text-zinc-600 dark:text-zinc-300 text-sm">Total Mês (Parcela):</span>
          <span className="font-bold text-indigo-600 dark:text-indigo-400 text-lg">{formatCurrency(displayTotalInstallment)}</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="font-medium text-zinc-500 dark:text-zinc-400 text-sm">Total Mês (Integral):</span>
          <span className="font-semibold text-zinc-800 dark:text-zinc-200">{formatCurrency(displayTotalFull)}</span>
        </div>
      </div>
      
      {deleteTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-900/40 dark:bg-zinc-950/80 backdrop-blur-sm transition-colors">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl p-6 max-w-sm w-full shadow-xl relative animate-in fade-in zoom-in-95 duration-200 border border-zinc-200 dark:border-zinc-800">
            <h3 className="text-lg font-bold text-zinc-900 dark:text-white mb-2">Confirmar Exclusão</h3>
            <p className="text-zinc-500 dark:text-zinc-400 text-sm mb-6">
              Tem certeza que deseja excluir a fatura <b className="text-zinc-800 dark:text-zinc-200">{deleteTx.description}</b>? Esta ação não pode ser desfeita.
            </p>
            <div className="flex gap-3 justify-end">
              <button 
                onClick={() => setDeleteTx(null)}
                className="px-4 py-2.5 text-sm font-semibold text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-xl transition-colors"
              >
                Cancelar
              </button>
              <button 
                onClick={() => {
                  onDelete(deleteTx.id);
                  setDeleteTx(null);
                }}
                className="px-4 py-2.5 text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-xl transition-colors shadow-sm"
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