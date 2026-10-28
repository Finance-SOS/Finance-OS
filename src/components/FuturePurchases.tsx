import React, { useState, useEffect, useMemo } from 'react';
import {
  ShoppingBag,
  Plus,
  Calendar,
  TrendingUp,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Trash2,
  Edit2,
  ArrowRight,
  Clock,
  CreditCard,
  Search,
  SlidersHorizontal,
  ExternalLink,
  Check,
  X,
  CalendarPlus,
  Layers,
  ShieldCheck,
  DollarSign,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
} from 'recharts';
import { FuturePurchase, PurchasePriority, PurchaseStatus, Transaction } from '../types';
import {
  PRIORITY_CONFIG,
  STATUS_CONFIG,
  getStoredFuturePurchases,
  saveStoredFuturePurchases,
  fetchFuturePurchasesFromDatabase,
  createFuturePurchaseInDatabase,
  updateFuturePurchaseInDatabase,
  deleteFuturePurchaseFromDatabase,
  buildMonthlyForecast,
  type MonthlyForecastPoint,
} from '../lib/futurePurchases';
import {
  useSettings,
  getCategoryLabel,
  getCategoryColor,
  getAccountLabel,
} from '../lib/settings';
import { categoryKeywords } from '../lib/constants';
import { formatCurrency, getLocalISODate } from '../lib/utils';

interface FuturePurchasesProps {
  transactions: Transaction[];
  currentMonthIncome: number;
  currentMonthExpense: number;
  selectedMonth: number;
  selectedYear: number;
  onConvertToTransaction: (tx: Transaction) => Promise<void>;
  showToast: (message: string, type: 'success' | 'error') => void;
}

export function FuturePurchases({
  transactions,
  currentMonthIncome,
  selectedMonth,
  selectedYear,
  onConvertToTransaction,
  showToast,
}: FuturePurchasesProps) {
  const { categories, accounts } = useSettings();

  const [items, setItems] = useState<FuturePurchase[]>(() => getStoredFuturePurchases());
  const [isLoading, setIsLoading] = useState(false);

  // Forecast Controls
  const [horizonMonths, setHorizonMonths] = useState<6 | 12>(6);
  const [customBaseIncome, setCustomBaseIncome] = useState<string>(() => {
    const saved = localStorage.getItem('future_purchases_base_income');
    return saved || '';
  });

  // Filters
  const [statusFilter, setStatusFilter] = useState<'all' | PurchaseStatus>('planned');
  const [priorityFilter, setPriorityFilter] = useState<'all' | PurchasePriority>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Form Modal / Drawer State
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [installments, setInstallments] = useState('1');
  const [targetDate, setTargetDate] = useState(() => {
    const nextMonth = new Date(selectedYear, selectedMonth + 1, 10);
    return getLocalISODate(nextMonth);
  });
  const [category, setCategory] = useState('outros');
  const [account, setAccount] = useState('cartao_credito');
  const [priority, setPriority] = useState<PurchasePriority>('medium');
  const [notes, setNotes] = useState('');
  const [link, setLink] = useState('');
  const [includeInSimulation, setIncludeInSimulation] = useState(true);

  // Sync with database on mount
  useEffect(() => {
    let mounted = true;
    setIsLoading(true);
    fetchFuturePurchasesFromDatabase()
      .then(data => {
        if (mounted) setItems(data);
      })
      .finally(() => {
        if (mounted) setIsLoading(false);
      });

    const handleUpdated = (e: Event) => {
      const customEvent = e as CustomEvent<FuturePurchase[]>;
      if (customEvent.detail && mounted) {
        setItems(customEvent.detail);
      }
    };
    window.addEventListener('future-purchases-updated', handleUpdated);
    return () => {
      mounted = false;
      window.removeEventListener('future-purchases-updated', handleUpdated);
    };
  }, []);

  // Auto-detect category from title keywords when creating new item
  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!editingId && val.trim().length > 2) {
      const lower = val.toLowerCase();
      for (const [catKey, keywords] of Object.entries(categoryKeywords)) {
        if (keywords.some(kw => lower.includes(kw))) {
          setCategory(catKey);
          break;
        }
      }
    }
  };

  // Fallback Monthly Income (uses customBaseIncome if provided, otherwise currentMonthIncome or average income)
  const fallbackMonthlyIncome = useMemo(() => {
    const parsedCustom = parseFloat(customBaseIncome);
    if (!isNaN(parsedCustom) && parsedCustom > 0) return parsedCustom;
    if (currentMonthIncome > 0) return currentMonthIncome;

    const incomes = transactions.filter(t => t.type === 'income');
    if (incomes.length === 0) return 0;
    const byMonth = new Map<string, number>();
    incomes.forEach(t => {
      const mKey = t.date.substring(0, 7);
      byMonth.set(mKey, (byMonth.get(mKey) || 0) + (t.amount || 0));
    });
    const values = Array.from(byMonth.values());
    return values.reduce((a, b) => a + b, 0) / values.length;
  }, [customBaseIncome, currentMonthIncome, transactions]);

  const handleBaseIncomeChange = (val: string) => {
    setCustomBaseIncome(val);
    localStorage.setItem('future_purchases_base_income', val);
  };

  // Build Month-by-Month Forecast
  const forecastPoints = useMemo(() => {
    return buildMonthlyForecast({
      transactions,
      futurePurchases: items,
      startMonth: selectedMonth,
      startYear: selectedYear,
      horizonMonths,
      fallbackMonthlyIncome,
    });
  }, [transactions, items, selectedMonth, selectedYear, horizonMonths, fallbackMonthlyIncome]);

  // Executive KPIs
  const kpis = useMemo(() => {
    const plannedItems = items.filter(i => i.status === 'planned');
    const simulatedItems = plannedItems.filter(i => i.includeInSimulation);

    const totalPlannedValue = plannedItems.reduce((sum, i) => sum + (i.amount || 0), 0);
    const totalSimulatedValue = simulatedItems.reduce((sum, i) => sum + (i.amount || 0), 0);

    const maxMonthlySimulatedImpact = forecastPoints.reduce(
      (max, p) => Math.max(max, p.simulatedPurchasesAmount),
      0
    );

    const avgFreeBalanceAfter =
      forecastPoints.length > 0
        ? forecastPoints.reduce((sum, p) => sum + p.freeBalanceAfterSimulation, 0) / forecastPoints.length
        : 0;

    const negativeMonths = forecastPoints.filter(
      p => p.projectedIncome > 0 && p.freeBalanceAfterSimulation < 0
    );
    const tightMonths = forecastPoints.filter(
      p => p.projectedIncome > 0 && p.freeBalanceAfterSimulation >= 0 && p.commitmentPercentage > 85
    );

    let viability: 'comfortable' | 'tight' | 'exceeded' | 'no_income' = 'comfortable';
    if (fallbackMonthlyIncome <= 0 && forecastPoints.every(p => p.projectedIncome <= 0)) {
      viability = 'no_income';
    } else if (negativeMonths.length > 0) {
      viability = 'exceeded';
    } else if (tightMonths.length > 0) {
      viability = 'tight';
    }

    return {
      plannedCount: plannedItems.length,
      simulatedCount: simulatedItems.length,
      totalPlannedValue,
      totalSimulatedValue,
      maxMonthlySimulatedImpact,
      avgFreeBalanceAfter,
      negativeMonths,
      tightMonths,
      viability,
    };
  }, [items, forecastPoints, fallbackMonthlyIncome]);

  // Filtered Items for List
  const filteredItems = useMemo(() => {
    return items
      .filter(item => {
        if (statusFilter !== 'all' && item.status !== statusFilter) return false;
        if (priorityFilter !== 'all' && item.priority !== priorityFilter) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const catLabel = getCategoryLabel(item.category).toLowerCase();
          if (
            !item.title.toLowerCase().includes(q) &&
            !catLabel.includes(q) &&
            !(item.notes || '').toLowerCase().includes(q)
          ) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => {
        const prioOrder: Record<PurchasePriority, number> = { high: 0, medium: 1, low: 2 };
        if (a.targetDate !== b.targetDate) return a.targetDate.localeCompare(b.targetDate);
        return prioOrder[a.priority] - prioOrder[b.priority];
      });
  }, [items, statusFilter, priorityFilter, searchQuery]);

  // Open Modal for New / Edit
  const openNewForm = () => {
    setEditingId(null);
    setTitle('');
    setAmount('');
    setInstallments('1');
    const nextMonth = new Date(selectedYear, selectedMonth + 1, 10);
    setTargetDate(getLocalISODate(nextMonth));
    setCategory('outros');
    setAccount('cartao_credito');
    setPriority('medium');
    setNotes('');
    setLink('');
    setIncludeInSimulation(true);
    setIsFormOpen(true);
  };

  const openEditForm = (item: FuturePurchase) => {
    setEditingId(item.id);
    setTitle(item.title);
    setAmount(String(item.amount));
    setInstallments(String(item.installments || 1));
    setTargetDate(item.targetDate);
    setCategory(item.category || 'outros');
    setAccount(item.account || 'cartao_credito');
    setPriority(item.priority || 'medium');
    setNotes(item.notes || '');
    setLink(item.link || '');
    setIncludeInSimulation(item.includeInSimulation);
    setIsFormOpen(true);
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = parseFloat(amount.replace(',', '.'));
    if (!title.trim() || isNaN(numericAmount) || numericAmount <= 0) {
      showToast('Preencha o nome do item e um valor válido maior que zero.', 'error');
      return;
    }

    const numericInstallments = Math.max(1, Math.min(48, parseInt(installments, 10) || 1));

    if (editingId) {
      const updates: Partial<FuturePurchase> = {
        title: title.trim(),
        amount: numericAmount,
        installments: numericInstallments,
        targetDate,
        category,
        account,
        priority,
        includeInSimulation,
        notes: notes.trim(),
        link: link.trim(),
      };

      const nextList = items.map(it => (it.id === editingId ? { ...it, ...updates } : it));
      setItems(nextList);
      saveStoredFuturePurchases(nextList);
      setIsFormOpen(false);

      const dbUpdated = await updateFuturePurchaseInDatabase(editingId, updates);
      if (dbUpdated) {
        const synced = nextList.map(it => (it.id === editingId ? { ...it, ...dbUpdated } : it));
        setItems(synced);
        saveStoredFuturePurchases(synced);
      }
      showToast('Compra planejada atualizada!', 'success');
    } else {
      const tempId = 'fp_' + Math.random().toString(36).substring(2, 10);
      const newItem: FuturePurchase = {
        id: tempId,
        title: title.trim(),
        amount: numericAmount,
        installments: numericInstallments,
        targetDate,
        category,
        account,
        priority,
        status: 'planned',
        includeInSimulation,
        notes: notes.trim(),
        link: link.trim(),
        createdAt: new Date().toISOString(),
      };

      const nextList = [newItem, ...items];
      setItems(nextList);
      saveStoredFuturePurchases(nextList);
      setIsFormOpen(false);

      const savedDb = await createFuturePurchaseInDatabase(newItem);
      if (savedDb) {
        const replaced = nextList.map(it => (it.id === tempId ? savedDb : it));
        setItems(replaced);
        saveStoredFuturePurchases(replaced);
      }
      showToast('Compra futura adicionada ao planejamento!', 'success');
    }
  };

  const handleToggleSimulation = async (item: FuturePurchase) => {
    const nextVal = !item.includeInSimulation;
    const nextList = items.map(it => (it.id === item.id ? { ...it, includeInSimulation: nextVal } : it));
    setItems(nextList);
    saveStoredFuturePurchases(nextList);
    await updateFuturePurchaseInDatabase(item.id, { includeInSimulation: nextVal });
  };

  const handlePostponeOneMonth = async (item: FuturePurchase) => {
    const parts = item.targetDate.split('-').map(Number);
    if (parts.length < 3) return;
    const [y, m, d] = parts;
    const nextDateObj = new Date(y, m, Math.min(d, 28)); // +1 month safely
    const nextDateStr = getLocalISODate(nextDateObj);

    const nextList = items.map(it => (it.id === item.id ? { ...it, targetDate: nextDateStr } : it));
    setItems(nextList);
    saveStoredFuturePurchases(nextList);
    await updateFuturePurchaseInDatabase(item.id, { targetDate: nextDateStr });
    showToast(`"${item.title}" adiada em +1 mês (${nextDateStr.split('-').reverse().join('/')}).`, 'success');
  };

  const handleChangeStatus = async (item: FuturePurchase, status: PurchaseStatus) => {
    const updates: Partial<FuturePurchase> = {
      status,
      includeInSimulation: status === 'planned' ? true : false,
    };
    const nextList = items.map(it => (it.id === item.id ? { ...it, ...updates } : it));
    setItems(nextList);
    saveStoredFuturePurchases(nextList);
    await updateFuturePurchaseInDatabase(item.id, updates);
  };

  const handleDelete = async (id: string) => {
    const nextList = items.filter(it => it.id !== id);
    setItems(nextList);
    saveStoredFuturePurchases(nextList);
    await deleteFuturePurchaseFromDatabase(id);
    showToast('Compra planejada removida.', 'success');
  };

  const handleConvertPurchase = async (item: FuturePurchase) => {
    const totalInst = Math.max(1, Number(item.installments) || 1);
    const installmentAmount = Number((item.amount / totalInst).toFixed(2));

    const newTx: Transaction = {
      id: Math.random().toString(36).substring(2, 9),
      date: item.targetDate || getLocalISODate(),
      description: item.title,
      amount: installmentAmount,
      totalAmount: item.amount,
      totalInstallments: totalInst > 1 ? totalInst : undefined,
      currentInstallment: totalInst > 1 ? 1 : undefined,
      category: item.category || 'outros',
      type: 'expense',
      account: item.account || 'cartao_credito',
      isPaid: false,
      attachment: item.link || item.notes || undefined,
      group: 'Compras Planejadas',
    };

    await onConvertToTransaction(newTx);
    await handleChangeStatus(item, 'purchased');
  };

  // Preview calculation inside the Form Modal
  const formPreview = useMemo(() => {
    const numAmt = parseFloat(amount.replace(',', '.')) || 0;
    const numInst = Math.max(1, parseInt(installments, 10) || 1);
    const monthlyValue = numAmt > 0 ? numAmt / numInst : 0;

    const targetMonthKey = targetDate ? targetDate.substring(0, 7) : '';
    const matchingPoint = forecastPoints.find(p => p.monthKey === targetMonthKey);

    return {
      monthlyValue,
      numInst,
      matchingPoint,
    };
  }, [amount, installments, targetDate, forecastPoints]);

  return (
    <div className="space-y-6">
      {/* 1. TOP KPIs & VIABILITY BANNER */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Planejado */}
        <div className="card-hover-fx bg-white dark:bg-[#111726] border border-slate-200/80 dark:border-slate-800/80 rounded-3xl p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-400 dark:text-zinc-400">
              Compras Simuladas
            </span>
            <div className="w-9 h-9 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              {formatCurrency(kpis.totalSimulatedValue)}
            </div>
            <p className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 mt-1">
              {kpis.simulatedCount} de {kpis.plannedCount} planejadas ativas no simulador
            </p>
          </div>
        </div>

        {/* Card 2: Impacto Mensal Máximo */}
        <div className="card-hover-fx bg-white dark:bg-[#111726] border border-slate-200/80 dark:border-slate-800/80 rounded-3xl p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-400 dark:text-zinc-400">
              Pico Mensal Simulado
            </span>
            <div className="w-9 h-9 rounded-2xl bg-violet-500/10 text-violet-600 dark:text-violet-400 flex items-center justify-center">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-violet-600 dark:text-violet-400 tracking-tight">
              + {formatCurrency(kpis.maxMonthlySimulatedImpact)}
              <span className="text-xs font-bold text-slate-400 dark:text-zinc-500">/mês</span>
            </div>
            <p className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 mt-1">
              Maior acréscimo mensal nos próximos {horizonMonths} meses
            </p>
          </div>
        </div>

        {/* Card 3: Folga Orçamentária Média */}
        <div className="card-hover-fx bg-white dark:bg-[#111726] border border-slate-200/80 dark:border-slate-800/80 rounded-3xl p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-400 dark:text-zinc-400">
              Saldo Livre Médio ({horizonMonths}m)
            </span>
            <div
              className={`w-9 h-9 rounded-2xl flex items-center justify-center ${
                kpis.avgFreeBalanceAfter >= 0
                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                  : 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
              }`}
            >
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div
              className={`text-2xl font-black tracking-tight ${
                kpis.avgFreeBalanceAfter >= 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {formatCurrency(kpis.avgFreeBalanceAfter)}
            </div>
            <p className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 mt-1">
              Receita projetada menos gastos fixos, parcelas e compras
            </p>
          </div>
        </div>

        {/* Card 4: Diagnóstico "Cabe no Bolso?" */}
        <div
          className={`card-hover-fx rounded-3xl p-5 border shadow-xs flex flex-col justify-between ${
            kpis.viability === 'comfortable'
              ? 'bg-emerald-500/5 dark:bg-emerald-950/20 border-emerald-500/30'
              : kpis.viability === 'tight'
              ? 'bg-amber-500/5 dark:bg-amber-950/20 border-amber-500/30'
              : kpis.viability === 'exceeded'
              ? 'bg-rose-500/5 dark:bg-rose-950/20 border-rose-500/30'
              : 'bg-white dark:bg-[#111726] border-slate-200/80 dark:border-slate-800/80'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              Diagnóstico de Viabilidade
            </span>
            {kpis.viability === 'comfortable' && <ShieldCheck className="w-5 h-5 text-emerald-500" />}
            {kpis.viability === 'tight' && <AlertTriangle className="w-5 h-5 text-amber-500" />}
            {kpis.viability === 'exceeded' && <AlertTriangle className="w-5 h-5 text-rose-500" />}
            {kpis.viability === 'no_income' && <Sparkles className="w-5 h-5 text-indigo-500" />}
          </div>
          <div className="mt-3">
            <div className="text-base font-black text-slate-900 dark:text-white">
              {kpis.viability === 'comfortable' && 'Cabe no Orçamento!'}
              {kpis.viability === 'tight' && 'Atenção: Margem Apertada'}
              {kpis.viability === 'exceeded' && `Orçamento Excedido (${kpis.negativeMonths.length}m)`}
              {kpis.viability === 'no_income' && 'Defina a Renda Base abaixo'}
            </div>
            <p className="text-[11px] font-bold text-slate-600 dark:text-zinc-400 mt-1">
              {kpis.viability === 'comfortable' &&
                'Suas compras planejadas respeitam a receita projetada dos próximos meses.'}
              {kpis.viability === 'tight' &&
                `Comprometimento supera 85% em ${kpis.tightMonths.map(m => m.label).join(', ')}.`}
              {kpis.viability === 'exceeded' &&
                `Saldo negativo em ${kpis.negativeMonths.map(m => m.label).join(', ')}. Tente parcelar ou adiar +1 mês.`}
              {kpis.viability === 'no_income' &&
                'Informe sua receita mensal estimada para calcular a folga livre.'}
            </p>
          </div>
        </div>
      </div>

      {/* 2. FORECAST CHART & SCENARIO CONTROLS */}
      <div className="bg-white dark:bg-[#111726] border border-slate-200/80 dark:border-slate-800/80 rounded-3xl p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800/80">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-500" />
              <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight">
                Simulador de Impacto nos Próximos Meses
              </h3>
            </div>
            <p className="text-xs font-semibold text-slate-500 dark:text-zinc-400 mt-0.5">
              Compare o que já está comprometido (parcelas atuais + contas fixas) com o acréscimo das compras planejadas
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Base Monthly Income Input for Simulation */}
            <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-2xl px-3 py-1.5">
              <DollarSign className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 whitespace-nowrap">
                Renda Base Simulada:
              </span>
              <input
                type="number"
                min="0"
                step="100"
                placeholder={fallbackMonthlyIncome > 0 ? String(Math.round(fallbackMonthlyIncome)) : 'Ex: 5000'}
                value={customBaseIncome}
                onChange={e => handleBaseIncomeChange(e.target.value)}
                className="w-24 bg-transparent text-xs font-black text-slate-900 dark:text-white outline-none"
                title="Receita mensal usada como referência nos meses futuros sem receita cadastrada"
              />
            </div>

            {/* Horizon Selector (6m / 12m) */}
            <div className="flex items-center bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-1">
              <button
                type="button"
                onClick={() => setHorizonMonths(6)}
                className={`px-3 py-1 rounded-xl text-xs font-black transition-all cursor-pointer ${
                  horizonMonths === 6
                    ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-white shadow-2xs'
                    : 'text-slate-500 dark:text-zinc-400'
                }`}
              >
                6 Meses
              </button>
              <button
                type="button"
                onClick={() => setHorizonMonths(12)}
                className={`px-3 py-1 rounded-xl text-xs font-black transition-all cursor-pointer ${
                  horizonMonths === 12
                    ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-white shadow-2xs'
                    : 'text-slate-500 dark:text-zinc-400'
                }`}
              >
                12 Meses
              </button>
            </div>

            {/* Primary CTA: Add Planned Purchase */}
            <button
              type="button"
              onClick={openNewForm}
              className="flex items-center gap-2 bg-linear-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white px-4 py-2 rounded-2xl text-xs font-black uppercase tracking-wider shadow-md shadow-indigo-500/20 cursor-pointer transition-all"
            >
              <Plus className="w-4 h-4 stroke-3" />
              <span>Planejar Compra</span>
            </button>
          </div>
        </div>

        {/* Stacked Bar Chart */}
        <div className="h-72 w-full mt-5">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={forecastPoints} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148, 163, 184, 0.15)" />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fontWeight: 700, fill: '#94a3b8' }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fontWeight: 700, fill: '#94a3b8' }}
                tickFormatter={v => `R$${v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v}`}
              />
              <Tooltip
                cursor={{ fill: 'rgba(99, 102, 241, 0.06)' }}
                content={({ active, payload }) => {
                  if (!active || !payload || !payload.length) return null;
                  const point: MonthlyForecastPoint = payload[0].payload;
                  return (
                    <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200 dark:border-slate-700 rounded-2xl p-3.5 shadow-xl text-xs space-y-2 min-w-56">
                      <div className="font-black text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-1.5 flex items-center justify-between">
                        <span>{point.fullLabel}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-zinc-300">
                          {point.commitmentPercentage.toFixed(0)}% da renda
                        </span>
                      </div>
                      <div className="space-y-1 font-semibold">
                        <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                          <span>Receita Prevista:</span>
                          <span>{formatCurrency(point.projectedIncome)}</span>
                        </div>
                        <div className="flex justify-between text-slate-600 dark:text-zinc-300">
                          <span>Já Comprometido:</span>
                          <span>{formatCurrency(point.committedExpenses)}</span>
                        </div>
                        <div className="flex justify-between text-violet-600 dark:text-violet-400 font-bold">
                          <span>+ Compras Futuras:</span>
                          <span>{formatCurrency(point.simulatedPurchasesAmount)}</span>
                        </div>
                        <div className="border-t border-slate-100 dark:border-slate-800 pt-1.5 flex justify-between font-black">
                          <span className="text-slate-700 dark:text-zinc-200">Saldo Livre Final:</span>
                          <span
                            className={
                              point.freeBalanceAfterSimulation >= 0
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-rose-600 dark:text-rose-400'
                            }
                          >
                            {formatCurrency(point.freeBalanceAfterSimulation)}
                          </span>
                        </div>
                      </div>
                      {point.activePlannedItems.length > 0 && (
                        <div className="pt-1 border-t border-slate-100 dark:border-slate-800">
                          <p className="text-[10px] font-black uppercase text-violet-500 mb-1">
                            Compras neste mês:
                          </p>
                          <div className="space-y-0.5 max-h-28 overflow-y-auto">
                            {point.activePlannedItems.map(ap => (
                              <div key={ap.id} className="flex justify-between text-[11px] text-slate-600 dark:text-zinc-300">
                                <span className="truncate max-w-36">
                                  • {ap.title}{' '}
                                  {ap.totalInstallments > 1 ? `(${ap.installmentNumber}/${ap.totalInstallments})` : ''}
                                </span>
                                <span className="font-bold">{formatCurrency(ap.monthlyImpact)}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                }}
              />
              {fallbackMonthlyIncome > 0 && (
                <ReferenceLine
                  y={fallbackMonthlyIncome}
                  stroke="#10b981"
                  strokeDasharray="4 4"
                  label={{
                    value: 'Renda Base',
                    position: 'insideTopRight',
                    fill: '#10b981',
                    fontSize: 10,
                    fontWeight: 800,
                  }}
                />
              )}
              <Bar
                dataKey="committedExpenses"
                name="Despesas Já Comprometidas"
                stackId="expenses"
                fill="#6366f1"
                radius={[0, 0, 6, 6]}
                maxBarSize={48}
              />
              <Bar
                dataKey="simulatedPurchasesAmount"
                name="+ Compras Planejadas (Simulação)"
                stackId="expenses"
                fill="#a855f7"
                radius={[8, 8, 0, 0]}
                maxBarSize={48}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Monthly Timeline Cards Strip */}
        <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {forecastPoints.map(point => {
            const isNegative = point.projectedIncome > 0 && point.freeBalanceAfterSimulation < 0;
            return (
              <div
                key={point.monthKey}
                className={`rounded-2xl p-3.5 border transition-all ${
                  isNegative
                    ? 'bg-rose-500/5 dark:bg-rose-950/20 border-rose-500/40'
                    : point.simulatedPurchasesAmount > 0
                    ? 'bg-violet-500/5 dark:bg-violet-950/15 border-violet-500/30'
                    : 'bg-slate-50/70 dark:bg-slate-900/50 border-slate-200/70 dark:border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-black text-slate-900 dark:text-white">{point.label}</span>
                  <span
                    className={`text-[10px] font-black px-1.5 py-0.5 rounded-md ${
                      isNegative
                        ? 'bg-rose-500/20 text-rose-600 dark:text-rose-300'
                        : 'bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-zinc-400'
                    }`}
                  >
                    {point.commitmentPercentage.toFixed(0)}%
                  </span>
                </div>

                <div className="space-y-1 text-[11px]">
                  <div className="flex justify-between text-slate-500 dark:text-zinc-400">
                    <span>Atual:</span>
                    <span className="font-bold text-slate-700 dark:text-zinc-200">
                      {formatCurrency(point.committedExpenses)}
                    </span>
                  </div>
                  <div className="flex justify-between text-violet-600 dark:text-violet-400">
                    <span>+ Futuras:</span>
                    <span className="font-black">{formatCurrency(point.simulatedPurchasesAmount)}</span>
                  </div>
                  <div className="pt-1 border-t border-slate-200/60 dark:border-slate-800 flex justify-between font-black">
                    <span className="text-slate-500 dark:text-zinc-400">Livre:</span>
                    <span
                      className={
                        point.freeBalanceAfterSimulation >= 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }
                    >
                      {formatCurrency(point.freeBalanceAfterSimulation)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. PLANNED PURCHASES LIST & FILTERS */}
      <div className="bg-white dark:bg-[#111726] border border-slate-200/80 dark:border-slate-800/80 rounded-3xl p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800/80">
          <div>
            <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight">
              Lista de Compras Futuras & Desejos
            </h3>
            <p className="text-xs font-semibold text-slate-500 dark:text-zinc-400 mt-0.5">
              Ative ou desative itens na simulação para testar cenários ou converta em fatura real quando realizar a compra
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Search */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Buscar compra..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-2 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-800 dark:text-zinc-200 outline-none focus:border-indigo-500 w-44 sm:w-52"
              />
            </div>

            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value as any)}
              className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl px-3 py-2 text-xs font-bold text-slate-700 dark:text-zinc-200 outline-none cursor-pointer"
            >
              <option value="planned">Planejadas</option>
              <option value="postponed">Adiadas</option>
              <option value="purchased">Já Compradas</option>
              <option value="all">Todos os Status</option>
            </select>

            {/* Priority Filter */}
            <select
              value={priorityFilter}
              onChange={e => setPriorityFilter(e.target.value as any)}
              className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl px-3 py-2 text-xs font-bold text-slate-700 dark:text-zinc-200 outline-none cursor-pointer"
            >
              <option value="all">Todas Prioridades</option>
              <option value="high">Alta Prioridade</option>
              <option value="medium">Média / Importante</option>
              <option value="low">Desejo / Opcional</option>
            </select>
          </div>
        </div>

        {/* Empty State */}
        {filteredItems.length === 0 ? (
          <div className="py-14 text-center max-w-md mx-auto">
            <div className="w-14 h-14 rounded-3xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center mx-auto mb-3">
              <ShoppingBag className="w-7 h-7" />
            </div>
            <h4 className="text-base font-black text-slate-900 dark:text-white">
              Nenhuma compra planejada encontrada
            </h4>
            <p className="text-xs font-semibold text-slate-500 dark:text-zinc-400 mt-1 mb-5">
              Adicione compras que você pretende fazer nos próximos meses para simular parcelas e descobrir o melhor mês para comprar sem apertar o orçamento.
            </p>
            <button
              type="button"
              onClick={openNewForm}
              className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-2xl text-xs font-black uppercase tracking-wider shadow-md shadow-indigo-500/20 cursor-pointer transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Adicionar Primeira Compra Futura</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-5">
            {filteredItems.map(item => {
              const prio = PRIORITY_CONFIG[item.priority || 'medium'];
              const stat = STATUS_CONFIG[item.status || 'planned'];
              const totalInst = Math.max(1, Number(item.installments) || 1);
              const monthlyAmount = item.amount / totalInst;
              const catColor = getCategoryColor(item.category);
              const catLabel = getCategoryLabel(item.category);

              return (
                <div
                  key={item.id}
                  className={`rounded-2xl p-4 sm:p-5 border transition-all flex flex-col justify-between gap-4 ${
                    item.status === 'purchased'
                      ? 'bg-emerald-500/5 dark:bg-emerald-950/10 border-emerald-500/25 opacity-80'
                      : item.includeInSimulation
                      ? 'bg-white dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 shadow-2xs hover:border-indigo-500/40'
                      : 'bg-slate-50/60 dark:bg-slate-900/30 border-slate-200/60 dark:border-slate-800/50 opacity-70'
                  }`}
                >
                  <div>
                    {/* Top Badges & Simulation Switch */}
                    <div className="flex items-center justify-between gap-2 flex-wrap mb-2.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-lg border ${prio.badgeClass}`}
                        >
                          {prio.label}
                        </span>
                        <span
                          className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-lg border"
                          style={{
                            backgroundColor: `${catColor}15`,
                            color: catColor,
                            borderColor: `${catColor}40`,
                          }}
                        >
                          {catLabel}
                        </span>
                        {item.status !== 'planned' && (
                          <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-lg border ${stat.badgeClass}`}>
                            {stat.label}
                          </span>
                        )}
                      </div>

                      {/* Simulation Toggle */}
                      {item.status === 'planned' && (
                        <button
                          type="button"
                          onClick={() => handleToggleSimulation(item)}
                          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-black border transition-all cursor-pointer ${
                            item.includeInSimulation
                              ? 'bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-zinc-400 border-slate-200 dark:border-slate-700'
                          }`}
                          title="Incluir ou remover esta compra do gráfico de simulação"
                        >
                          <SlidersHorizontal className="w-3 h-3" />
                          <span>{item.includeInSimulation ? 'Simulando' : 'Ignorada'}</span>
                        </button>
                      )}
                    </div>

                    {/* Title & Amount */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h4 className="text-base font-black text-slate-900 dark:text-white truncate">
                          {item.title}
                        </h4>
                        <div className="flex items-center gap-3 text-xs font-bold text-slate-500 dark:text-zinc-400 mt-1 flex-wrap">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                            Previsto: {item.targetDate.split('-').reverse().join('/')}
                          </span>
                          <span className="flex items-center gap-1">
                            <CreditCard className="w-3.5 h-3.5 text-slate-400" />
                            {getAccountLabel(item.account || 'cartao_credito')}
                          </span>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-lg font-black text-slate-900 dark:text-white">
                          {formatCurrency(item.amount)}
                        </div>
                        <div className="text-[11px] font-black text-violet-600 dark:text-violet-400">
                          {totalInst > 1
                            ? `${totalInst}x de ${formatCurrency(monthlyAmount)}`
                            : 'À vista (1x)'}
                        </div>
                      </div>
                    </div>

                    {/* Notes / Link */}
                    {(item.notes || item.link) && (
                      <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800/70 flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-zinc-400">
                        {item.notes && <p className="truncate font-medium">{item.notes}</p>}
                        {item.link && (
                          <a
                            href={item.link.startsWith('http') ? item.link : `https://${item.link}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 font-bold hover:underline shrink-0"
                          >
                            <span>Ver Loja</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Action Bar */}
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5">
                      {item.status === 'planned' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleConvertPurchase(item)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black shadow-xs cursor-pointer transition-all"
                            title="Lançar como fatura real em Faturas & Lançamentos"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Converter em Fatura</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handlePostponeOneMonth(item)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-zinc-300 text-xs font-bold cursor-pointer transition-colors"
                            title="Empurrar data prevista para o mês seguinte (+1 mês)"
                          >
                            <CalendarPlus className="w-3.5 h-3.5 text-amber-500" />
                            <span>+1 Mês</span>
                          </button>
                        </>
                      )}

                      {item.status !== 'planned' && (
                        <button
                          type="button"
                          onClick={() => handleChangeStatus(item, 'planned')}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 text-xs font-bold cursor-pointer"
                        >
                          <Clock className="w-3.5 h-3.5" />
                          <span>Voltar para Planejadas</span>
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditForm(item)}
                        className="p-1.5 rounded-xl text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        title="Editar compra planejada"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        title="Excluir compra planejada"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 4. MODAL DE CADASTRO / EDIÇÃO DE COMPRA FUTURA */}
      {isFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                  <ShoppingBag className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white">
                    {editingId ? 'Editar Compra Planejada' : 'Planejar Nova Compra Futura'}
                  </h3>
                  <p className="text-xs font-semibold text-slate-500 dark:text-zinc-400">
                    Simule o impacto antes de comprar
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveItem} className="space-y-4">
              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-slate-600 dark:text-zinc-300 mb-1.5">
                  O que você planeja comprar? *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Notebook, Geladeira, Viagem, Pneus..."
                  value={title}
                  onChange={e => handleTitleChange(e.target.value)}
                  className="w-full rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-black uppercase tracking-wider text-slate-600 dark:text-zinc-300 mb-1.5">
                    Valor Total Estimado (R$) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    placeholder="0,00"
                    value={amount}
                    onChange={e => setAmount(e.target.value)}
                    className="w-full rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black uppercase tracking-wider text-slate-600 dark:text-zinc-300 mb-1.5">
                    Parcelamento Simulado
                  </label>
                  <select
                    value={installments}
                    onChange={e => setInstallments(e.target.value)}
                    className="w-full rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3.5 py-2.5 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-indigo-500 cursor-pointer"
                  >
                    <option value="1">À vista (1x)</option>
                    {[2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 18, 24].map(n => (
                      <option key={n} value={String(n)}>
                        {n}x sem juros
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-black uppercase tracking-wider text-slate-600 dark:text-zinc-300 mb-1.5">
                    Data / Mês Previsto *
                  </label>
                  <input
                    type="date"
                    required
                    value={targetDate}
                    onChange={e => setTargetDate(e.target.value)}
                    className="w-full rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3.5 py-2.5 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black uppercase tracking-wider text-slate-600 dark:text-zinc-300 mb-1.5">
                    Prioridade
                  </label>
                  <select
                    value={priority}
                    onChange={e => setPriority(e.target.value as PurchasePriority)}
                    className="w-full rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3.5 py-2.5 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-indigo-500 cursor-pointer"
                  >
                    <option value="high">Alta Prioridade / Essencial</option>
                    <option value="medium">Média / Importante</option>
                    <option value="low">Baixa / Desejo</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-black uppercase tracking-wider text-slate-600 dark:text-zinc-300 mb-1.5">
                    Categoria
                  </label>
                  <select
                    value={category}
                    onChange={e => setCategory(e.target.value)}
                    className="w-full rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3.5 py-2.5 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-indigo-500 cursor-pointer"
                  >
                    {categories.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-black uppercase tracking-wider text-slate-600 dark:text-zinc-300 mb-1.5">
                    Meio de Pagamento / Conta
                  </label>
                  <select
                    value={account}
                    onChange={e => setAccount(e.target.value)}
                    className="w-full rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3.5 py-2.5 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-indigo-500 cursor-pointer"
                  >
                    {accounts.map(a => (
                      <option key={a.id} value={a.id}>
                        {a.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-black uppercase tracking-wider text-slate-600 dark:text-zinc-300 mb-1.5">
                    Link da Loja (Opcional)
                  </label>
                  <input
                    type="text"
                    placeholder="https://..."
                    value={link}
                    onChange={e => setLink(e.target.value)}
                    className="w-full rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-black uppercase tracking-wider text-slate-600 dark:text-zinc-300 mb-1.5">
                    Observação / Modelo
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: Esperar promoção Black Friday"
                    value={notes}
                    onChange={e => setNotes(e.target.value)}
                    className="w-full rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              {/* Live Impact Preview Box */}
              {formPreview.monthlyValue > 0 && (
                <div className="rounded-2xl p-3.5 bg-indigo-500/10 border border-indigo-500/25 flex items-center justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                      Impacto Simulado no Fluxo
                    </span>
                    <div className="text-sm font-black text-slate-900 dark:text-white mt-0.5">
                      {formPreview.numInst}x de {formatCurrency(formPreview.monthlyValue)} / mês
                    </div>
                  </div>
                  {formPreview.matchingPoint && (
                    <div className="text-right">
                      <span className="text-[10px] font-bold text-slate-500 dark:text-zinc-400">
                        Saldo livre em {formPreview.matchingPoint.label}:
                      </span>
                      <div
                        className={`text-xs font-black ${
                          formPreview.matchingPoint.freeBalanceAfterSimulation - formPreview.monthlyValue >= 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {formatCurrency(
                          formPreview.matchingPoint.freeBalanceAfterSimulation -
                            (editingId ? 0 : formPreview.monthlyValue)
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="px-4 py-2.5 rounded-2xl text-xs font-black text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex items-center gap-1.5 bg-linear-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white px-5 py-2.5 rounded-2xl text-xs font-black uppercase tracking-wider shadow-md shadow-indigo-500/20 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>{editingId ? 'Salvar Alterações' : 'Adicionar ao Planejamento'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
