import React, { useState, useEffect, useMemo } from 'react';
import {
  ShoppingBag,
  Plus,
  Calendar,
  TrendingUp,
  CheckCircle2,
  AlertTriangle,
  Trash2,
  Edit2,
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
import { CustomSelect } from './ui/CustomSelect';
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
import { formatCurrency, formatCompactCurrency, getCurrencySymbol, getLocalISODate } from '../lib/utils';
import { getSafeExternalUrl } from '../lib/safeLinks';
import { generateClientId, getUserScopedStorageKey } from '../lib/session';

function ForecastTooltip({ active, payload }: { active?: boolean; payload?: Array<{ payload: MonthlyForecastPoint }> }) {
  if (!active || !payload || !payload.length) return null;
  const point = payload[0].payload;
  return (
    <div className="bg-white/95 dark:bg-[#13151a]/95 backdrop-blur-md border border-zinc-200 dark:border-[#2f333e] rounded-2xl p-3.5 shadow-xl text-xs space-y-2 min-w-56">
      <div className="font-semibold text-zinc-900 dark:text-white border-b border-zinc-100 dark:border-[#242730] pb-1.5 flex items-center justify-between">
        <span>{point.fullLabel}</span>
        <span className="text-[10px] px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-[#1c2028] text-zinc-600 dark:text-zinc-300">
          {point.commitmentPercentage.toFixed(0)}% da renda
        </span>
      </div>
      <div className="space-y-1 font-semibold">
        <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
          <span>Receita Prevista:</span>
          <span>{formatCurrency(point.projectedIncome)}</span>
        </div>
        <div className="flex justify-between text-zinc-600 dark:text-zinc-300">
          <span>Já Comprometido:</span>
          <span>{formatCurrency(point.committedExpenses)}</span>
        </div>
        <div className="flex justify-between text-violet-600 dark:text-violet-400 font-bold">
          <span>+ Compras Futuras:</span>
          <span>{formatCurrency(point.simulatedPurchasesAmount)}</span>
        </div>
        <div className="border-t border-zinc-100 dark:border-[#242730] pt-1.5 flex justify-between font-semibold">
          <span className="text-zinc-700 dark:text-zinc-200">Saldo Livre Final:</span>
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
        <div className="pt-1 border-t border-zinc-100 dark:border-[#242730]">
          <p className="text-[10px] font-semibold uppercase text-violet-500 mb-1">
            Compras neste mês:
          </p>
          <div className="space-y-0.5 max-h-28 overflow-y-auto">
            {point.activePlannedItems.map((ap) => (
              <div key={ap.id} className="flex justify-between text-[11px] text-zinc-600 dark:text-zinc-300">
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
}

interface FuturePurchasesProps {
  transactions: Transaction[];
  currentMonthIncome: number;
  currentMonthExpense: number;
  selectedMonth: number;
  selectedYear: number;
  onConvertToTransaction: (tx: Transaction) => Promise<boolean>;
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
  const currencySymbol = getCurrencySymbol();

  const [items, setItems] = useState<FuturePurchase[]>(() => getStoredFuturePurchases());
  const [confirmDeleteItem, setConfirmDeleteItem] = useState<FuturePurchase | null>(null);

  const baseIncomeStorageKey = useMemo(() => getUserScopedStorageKey('future_purchases_base_income'), []);

  // Forecast Controls
  const [horizonMonths, setHorizonMonths] = useState<6 | 12>(6);
  const [customBaseIncome, setCustomBaseIncome] = useState<string>(() => {
    return localStorage.getItem(baseIncomeStorageKey) || '';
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
    fetchFuturePurchasesFromDatabase()
      .then(data => {
        if (mounted) setItems(data);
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
    localStorage.setItem(baseIncomeStorageKey, val);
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
      const targetEditId = editingId;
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

      setItems((prev) => {
        const nextList = prev.map((it) => (it.id === targetEditId ? { ...it, ...updates } : it));
        saveStoredFuturePurchases(nextList);
        return nextList;
      });
      setIsFormOpen(false);

      const dbUpdated = await updateFuturePurchaseInDatabase(targetEditId, updates);
      if (dbUpdated) {
        setItems((prev) => {
          const synced = prev.map((it) => (it.id === targetEditId ? { ...it, ...dbUpdated } : it));
          saveStoredFuturePurchases(synced);
          return synced;
        });
        showToast('Compra planejada atualizada!', 'success');
      } else {
        showToast('Atualizado localmente, mas falhou ao sincronizar com o servidor.', 'error');
      }
    } else {
      const tempId = generateClientId('fp');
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

      setItems((prev) => {
        const nextList = [newItem, ...prev];
        saveStoredFuturePurchases(nextList);
        return nextList;
      });
      setIsFormOpen(false);

      const savedDb = await createFuturePurchaseInDatabase(newItem);
      if (savedDb) {
        setItems((prev) => {
          const replaced = prev.map((it) => (it.id === tempId ? savedDb : it));
          saveStoredFuturePurchases(replaced);
          return replaced;
        });
        showToast('Compra futura adicionada ao planejamento!', 'success');
      } else {
        showToast('Salvo localmente, mas falhou ao sincronizar com o servidor.', 'error');
      }
    }
  };

  const handleToggleSimulation = async (item: FuturePurchase) => {
    const nextVal = !item.includeInSimulation;
    setItems((prev) => {
      const nextList = prev.map((it) => (it.id === item.id ? { ...it, includeInSimulation: nextVal } : it));
      saveStoredFuturePurchases(nextList);
      return nextList;
    });
    await updateFuturePurchaseInDatabase(item.id, { includeInSimulation: nextVal });
  };

  const handlePostponeOneMonth = async (item: FuturePurchase) => {
    const parts = item.targetDate.split('-').map(Number);
    if (parts.length < 3) return;
    const [y, m, d] = parts;
    const nextDateObj = new Date(y, m, Math.min(d, 28));
    const nextDateStr = getLocalISODate(nextDateObj);

    setItems((prev) => {
      const nextList = prev.map((it) => (it.id === item.id ? { ...it, targetDate: nextDateStr } : it));
      saveStoredFuturePurchases(nextList);
      return nextList;
    });
    await updateFuturePurchaseInDatabase(item.id, { targetDate: nextDateStr });
    showToast(`"${item.title}" adiada em +1 mês (${nextDateStr.split('-').reverse().join('/')}).`, 'success');
  };

  const handleChangeStatus = async (item: FuturePurchase, status: PurchaseStatus) => {
    const updates: Partial<FuturePurchase> = {
      status,
      includeInSimulation: status === 'planned',
    };
    setItems((prev) => {
      const nextList = prev.map((it) => (it.id === item.id ? { ...it, ...updates } : it));
      saveStoredFuturePurchases(nextList);
      return nextList;
    });
    await updateFuturePurchaseInDatabase(item.id, updates);
  };

  const handleDelete = async (id: string) => {
    setConfirmDeleteItem(null);
    setItems((prev) => {
      const nextList = prev.filter((it) => it.id !== id);
      saveStoredFuturePurchases(nextList);
      return nextList;
    });
    const ok = await deleteFuturePurchaseFromDatabase(id);
    if (ok) {
      showToast('Compra planejada removida.', 'success');
    } else {
      showToast('Removido localmente, mas falhou ao excluir no servidor.', 'error');
    }
  };

  const handleConvertPurchase = async (item: FuturePurchase) => {
    const totalInst = Math.max(1, Number(item.installments) || 1);
    const installmentAmount = Number((item.amount / totalInst).toFixed(2));

    const newTx: Transaction = {
      id: generateClientId('tx'),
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
      attachment: getSafeExternalUrl(item.link) || undefined,
      group: 'Compras Planejadas',
    };

    const ok = await onConvertToTransaction(newTx);
    if (ok) {
      await handleChangeStatus(item, 'purchased');
    }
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
    <div className="space-y-4 sm:space-y-6">
      {/* 1. TOP KPIs & VIABILITY BANNER */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        {/* Card 1: Total Planejado */}
        <div className="bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl p-3.5 sm:p-5 shadow-2xs flex flex-col justify-between min-w-0">
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-[11px] sm:text-xs font-medium text-zinc-500 dark:text-zinc-400 truncate">
              Compras simuladas
            </span>
            <ShoppingBag className="w-4 h-4 text-zinc-400 shrink-0" />
          </div>
          <div className="mt-2">
            <div className="text-base sm:text-2xl font-semibold text-zinc-900 dark:text-zinc-100 tracking-tight font-mono-numbers truncate">
              {formatCurrency(kpis.totalSimulatedValue)}
            </div>
            <p className="text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400 mt-1 truncate">
              {kpis.simulatedCount} de {kpis.plannedCount} ativas
            </p>
          </div>
        </div>

        {/* Card 2: Impacto Mensal Máximo */}
        <div className="bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl p-3.5 sm:p-5 shadow-2xs flex flex-col justify-between min-w-0">
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-[11px] sm:text-xs font-medium text-zinc-500 dark:text-zinc-400 truncate">
              Pico mensal
            </span>
            <Layers className="w-4 h-4 text-zinc-400 shrink-0" />
          </div>
          <div className="mt-2">
            <div className="text-base sm:text-2xl font-semibold text-zinc-900 dark:text-zinc-100 tracking-tight font-mono-numbers truncate">
              +{formatCurrency(kpis.maxMonthlySimulatedImpact)}
            </div>
            <p className="text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400 mt-1 truncate">
              Maior parcela ({horizonMonths}m)
            </p>
          </div>
        </div>

        {/* Card 3: Folga Orçamentária Média */}
        <div className="bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl p-3.5 sm:p-5 shadow-2xs flex flex-col justify-between min-w-0">
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-[11px] sm:text-xs font-medium text-zinc-500 dark:text-zinc-400 truncate">
              Saldo livre ({horizonMonths}m)
            </span>
            <TrendingUp className="w-4 h-4 text-zinc-400 shrink-0" />
          </div>
          <div className="mt-2">
            <div
              className={`text-base sm:text-2xl font-semibold tracking-tight font-mono-numbers truncate ${
                kpis.avgFreeBalanceAfter >= 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {formatCurrency(kpis.avgFreeBalanceAfter)}
            </div>
            <p className="text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400 mt-1 truncate">
              Média mensal livre
            </p>
          </div>
        </div>

        {/* Card 4: Diagnóstico */}
        <div
          className={`rounded-2xl p-3.5 sm:p-5 border shadow-2xs flex flex-col justify-between min-w-0 ${
            kpis.viability === 'comfortable'
              ? 'bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/50'
              : kpis.viability === 'tight'
              ? 'bg-amber-50/60 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800/50'
              : kpis.viability === 'exceeded'
              ? 'bg-rose-50/60 dark:bg-rose-950/20 border-rose-200 dark:border-rose-800/50'
              : 'bg-white dark:bg-[#13151a] border-zinc-200 dark:border-[#242730]'
          }`}
        >
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-[11px] sm:text-xs font-medium text-zinc-500 dark:text-zinc-400 truncate">
              Viabilidade
            </span>
            {kpis.viability === 'comfortable' && <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />}
            {kpis.viability === 'tight' && <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />}
            {kpis.viability === 'exceeded' && <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />}
            {kpis.viability === 'no_income' && <DollarSign className="w-4 h-4 text-zinc-400 shrink-0" />}
          </div>
          <div className="mt-2">
            <div className="text-xs sm:text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
              {kpis.viability === 'comfortable' && 'Cabe no orçamento'}
              {kpis.viability === 'tight' && 'Margem apertada'}
              {kpis.viability === 'exceeded' && `Excedido (${kpis.negativeMonths.length}m)`}
              {kpis.viability === 'no_income' && 'Defina renda base'}
            </div>
            <p className="text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400 mt-1 line-clamp-2">
              {kpis.viability === 'comfortable' &&
                'As compras respeitam a receita projetada.'}
              {kpis.viability === 'tight' &&
                `Acima de 85% em ${kpis.tightMonths.map(m => m.label).join(', ')}.`}
              {kpis.viability === 'exceeded' &&
                `Saldo negativo em ${kpis.negativeMonths.map(m => m.label).join(', ')}.`}
              {kpis.viability === 'no_income' &&
                'Informe sua receita estimada abaixo.'}
            </p>
          </div>
        </div>
      </div>

      {/* 2. FORECAST CHART & SCENARIO CONTROLS */}
      <div className="bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl p-4 sm:p-6 shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 sm:gap-4 pb-4 sm:pb-5 border-b border-zinc-100 dark:border-[#20232b]">
          <div>
            <h3 className="text-sm sm:text-base font-semibold text-zinc-900 dark:text-zinc-100">
              Projeção dos próximos meses
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Compare o que já está comprometido com o impacto das compras planejadas
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Base Monthly Income Input */}
            <div className="flex-1 sm:flex-initial flex items-center justify-between gap-2 bg-zinc-50 dark:bg-[#181b21] border border-zinc-200 dark:border-[#272a34] rounded-xl px-3 py-1.5">
              <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
                Renda base:
              </span>
              <input
                type="number"
                min="0"
                step="100"
                placeholder={fallbackMonthlyIncome > 0 ? String(Math.round(fallbackMonthlyIncome)) : 'Ex: 5000'}
                value={customBaseIncome}
                onChange={e => handleBaseIncomeChange(e.target.value)}
                className="w-20 sm:w-24 text-right sm:text-left bg-transparent text-xs font-semibold font-mono-numbers text-zinc-900 dark:text-zinc-100 outline-none"
                title="Receita mensal usada como referência nos meses futuros sem receita cadastrada"
              />
            </div>

            {/* Horizon Selector */}
            <div className="flex items-center bg-zinc-100 dark:bg-[#181b21] border border-zinc-200 dark:border-[#272a34] rounded-xl p-0.5">
              <button
                type="button"
                onClick={() => setHorizonMonths(6)}
                className={`px-2.5 sm:px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  horizonMonths === 6
                    ? 'bg-white dark:bg-[#242730] text-zinc-900 dark:text-white shadow-2xs'
                    : 'text-zinc-500 dark:text-zinc-400'
                }`}
              >
                6m
              </button>
              <button
                type="button"
                onClick={() => setHorizonMonths(12)}
                className={`px-2.5 sm:px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  horizonMonths === 12
                    ? 'bg-white dark:bg-[#242730] text-zinc-900 dark:text-white shadow-2xs'
                    : 'text-zinc-500 dark:text-zinc-400'
                }`}
              >
                12m
              </button>
            </div>

            {/* Primary CTA */}
            <button
              type="button"
              onClick={openNewForm}
              className="w-full sm:w-auto flex items-center justify-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-xs font-medium cursor-pointer transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Nova compra</span>
            </button>
          </div>
        </div>

        {/* Stacked Bar Chart */}
        <div className="h-56 sm:h-72 w-full mt-4 sm:mt-5">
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
                tickFormatter={(v) => formatCompactCurrency(Number(v))}
              />
              <Tooltip
                cursor={{ fill: 'rgba(99, 102, 241, 0.06)' }}
                content={<ForecastTooltip />}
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
                    : 'bg-zinc-50/70 dark:bg-[#13151a]/50 border-zinc-200/70 dark:border-[#242730]'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-zinc-900 dark:text-white">{point.label}</span>
                  <span
                    className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-md ${
                      isNegative
                        ? 'bg-rose-500/20 text-rose-600 dark:text-rose-300'
                        : 'bg-zinc-200/70 dark:bg-[#1c2028] text-zinc-600 dark:text-zinc-400'
                    }`}
                  >
                    {point.commitmentPercentage.toFixed(0)}%
                  </span>
                </div>

                <div className="space-y-1 text-[11px]">
                  <div className="flex justify-between text-zinc-500 dark:text-zinc-400">
                    <span>Atual:</span>
                    <span className="font-bold text-zinc-700 dark:text-zinc-200">
                      {formatCurrency(point.committedExpenses)}
                    </span>
                  </div>
                  <div className="flex justify-between text-violet-600 dark:text-violet-400">
                    <span>+ Futuras:</span>
                    <span className="font-semibold">{formatCurrency(point.simulatedPurchasesAmount)}</span>
                  </div>
                  <div className="pt-1 border-t border-zinc-200/60 dark:border-[#242730] flex justify-between font-semibold">
                    <span className="text-zinc-500 dark:text-zinc-400">Livre:</span>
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
      <div className="bg-white dark:bg-[#13151a] border border-zinc-200/80 dark:border-[#242730] rounded-2xl sm:rounded-2xl p-4 sm:p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3.5 sm:gap-4 pb-4 sm:pb-5 border-b border-zinc-100 dark:border-[#242730]">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-white tracking-tight">
              Lista de Compras Futuras & Desejos
            </h3>
            <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 mt-0.5">
              Ative ou desative itens na simulação para testar cenários ou converta em fatura real
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2 w-full md:w-auto">
            {/* Search */}
            <div className="relative w-full sm:w-52">
              <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Buscar compra..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-2 rounded-xl bg-zinc-50 dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] text-xs font-bold text-zinc-800 dark:text-zinc-200 outline-none focus:border-indigo-500"
              />
            </div>

            <div className="grid grid-cols-2 sm:flex items-center gap-2">
              {/* Status Filter */}
              <CustomSelect
                value={statusFilter}
                onChange={val => setStatusFilter(val as PurchaseStatus | 'all')}
                size="md"
                className="w-full sm:w-auto"
                menuMinWidth={185}
                options={[
                  { value: 'planned', label: 'Planejadas', dotColor: '#6366f1' },
                  { value: 'postponed', label: 'Adiadas', dotColor: '#f59e0b' },
                  { value: 'purchased', label: 'Compradas', dotColor: '#10b981' },
                  { value: 'all', label: 'Todos Status', dotColor: '#94a3b8' },
                ]}
              />

              {/* Priority Filter */}
              <CustomSelect
                value={priorityFilter}
                onChange={val => setPriorityFilter(val as PurchasePriority | 'all')}
                size="md"
                className="w-full sm:w-auto"
                menuMinWidth={195}
                options={[
                  { value: 'all', label: 'Prioridades', dotColor: '#94a3b8' },
                  { value: 'high', label: 'Alta Prioridade', dotColor: '#f43f5e' },
                  { value: 'medium', label: 'Média', dotColor: '#f59e0b' },
                  { value: 'low', label: 'Desejo', dotColor: '#10b981' },
                ]}
              />
            </div>
          </div>
        </div>

        {/* Empty State */}
        {filteredItems.length === 0 ? (
          <div className="py-14 text-center max-w-md mx-auto">
            <div className="w-14 h-14 rounded-2xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center mx-auto mb-3">
              <ShoppingBag className="w-7 h-7" />
            </div>
            <h4 className="text-base font-semibold text-zinc-900 dark:text-white">
              Nenhuma compra planejada encontrada
            </h4>
            <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 mt-1 mb-5">
              Adicione compras que você pretende fazer nos próximos meses para simular parcelas e descobrir o melhor mês para comprar sem apertar o orçamento.
            </p>
            <button
              type="button"
              onClick={openNewForm}
              className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-2xl text-xs font-semibold uppercase tracking-wider shadow-md cursor-pointer transition-all"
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
                      ? 'bg-white dark:bg-[#13151a]/60 border-zinc-200 dark:border-[#242730] shadow-2xs hover:border-indigo-500/40'
                      : 'bg-zinc-50/60 dark:bg-[#13151a]/30 border-zinc-200/60 dark:border-[#242730] opacity-70'
                  }`}
                >
                  <div>
                    {/* Top Badges & Simulation Switch */}
                    <div className="flex items-center justify-between gap-2 flex-wrap mb-2.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-lg border ${prio.badgeClass}`}
                        >
                          {prio.label}
                        </span>
                        <span
                          className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-lg border"
                          style={{
                            backgroundColor: `${catColor}15`,
                            color: catColor,
                            borderColor: `${catColor}40`,
                          }}
                        >
                          {catLabel}
                        </span>
                        {item.status !== 'planned' && (
                          <span className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded-lg border ${stat.badgeClass}`}>
                            {stat.label}
                          </span>
                        )}
                      </div>

                      {/* Simulation Toggle */}
                      {item.status === 'planned' && (
                        <button
                          type="button"
                          onClick={() => handleToggleSimulation(item)}
                          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-semibold border transition-all cursor-pointer ${
                            item.includeInSimulation
                              ? 'bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30'
                              : 'bg-zinc-100 dark:bg-[#1c2028] text-zinc-500 dark:text-zinc-400 border-zinc-200 dark:border-[#2f333e]'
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
                        <h4 className="text-base font-semibold text-zinc-900 dark:text-white truncate">
                          {item.title}
                        </h4>
                        <div className="flex items-center gap-3 text-xs font-bold text-zinc-500 dark:text-zinc-400 mt-1 flex-wrap">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                            Previsto: {item.targetDate.split('-').reverse().join('/')}
                          </span>
                          <span className="flex items-center gap-1">
                            <CreditCard className="w-3.5 h-3.5 text-zinc-400" />
                            {getAccountLabel(item.account || 'cartao_credito')}
                          </span>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-lg font-bold text-zinc-900 dark:text-white">
                          {formatCurrency(item.amount)}
                        </div>
                        <div className="text-[11px] font-semibold text-violet-600 dark:text-violet-400">
                          {totalInst > 1
                            ? `${totalInst}x de ${formatCurrency(monthlyAmount)}`
                            : 'À vista (1x)'}
                        </div>
                      </div>
                    </div>

                    {/* Notes / Link */}
                    {(item.notes || item.link) && (() => {
                      const safeStoreUrl = item.link ? getSafeExternalUrl(item.link, { autoHttps: true }) : null;
                      if (!item.notes && !safeStoreUrl) return null;
                      return (
                        <div className="mt-2.5 pt-2 border-t border-zinc-100 dark:border-[#242730] flex items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                          {item.notes && <p className="truncate font-medium">{item.notes}</p>}
                          {safeStoreUrl && (
                            <a
                              href={safeStoreUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 font-bold hover:underline shrink-0"
                            >
                              <span>Ver Loja</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      );
                    })()}
                  </div>

                  {/* Action Bar */}
                  <div className="pt-3 border-t border-zinc-100 dark:border-[#242730] flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5">
                      {item.status === 'planned' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleConvertPurchase(item)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-xs cursor-pointer transition-all"
                            title="Lançar como fatura real em Faturas & Lançamentos"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Converter em Fatura</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handlePostponeOneMonth(item)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-zinc-100 dark:bg-[#1c2028] hover:bg-zinc-200 dark:hover:bg-[#262a35] text-zinc-700 dark:text-zinc-300 text-xs font-bold cursor-pointer transition-colors"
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
                        className="p-1.5 rounded-xl text-zinc-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-[#1f232c] transition-colors cursor-pointer"
                        title="Editar compra planejada"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteItem(item)}
                        aria-label={`Excluir ${item.title}`}
                        className="p-1.5 rounded-xl text-zinc-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-[#1f232c] transition-colors cursor-pointer"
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

      {/* Modal de confirmação de exclusão */}
      {confirmDeleteItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="fp-delete-title"
          onClick={() => setConfirmDeleteItem(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl max-w-sm w-full p-5 shadow-2xl space-y-4"
          >
            <h3 id="fp-delete-title" className="text-sm font-semibold text-zinc-900 dark:text-white">
              Excluir compra planejada?
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Tem certeza que deseja remover <strong className="text-zinc-800 dark:text-zinc-200">"{confirmDeleteItem.title}"</strong> do planejamento?
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteItem(null)}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-zinc-100 dark:bg-[#1c2028] text-zinc-700 dark:text-zinc-300 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => handleDelete(confirmDeleteItem.id)}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
              >
                Excluir
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. MODAL DE CADASTRO / EDIÇÃO DE COMPRA FUTURA */}
      {isFormOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="fp-form-title"
          onClick={() => setIsFormOpen(false)}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-[#13151a] border-t sm:border border-zinc-200 dark:border-[#242730] rounded-t-2xl sm:rounded-2xl max-w-lg w-full p-4 sm:p-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:pb-6 shadow-2xl space-y-4 sm:space-y-5 max-h-[92dvh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-zinc-100 dark:border-[#242730] pb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                  <ShoppingBag className="w-5 h-5" />
                </div>
                <div>
                  <h3 id="fp-form-title" className="text-base font-semibold text-zinc-900 dark:text-white">
                    {editingId ? 'Editar Compra Planejada' : 'Planejar Nova Compra Futura'}
                  </h3>
                  <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                    Simule o impacto antes de comprar
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                aria-label="Fechar formulário"
                className="p-2 rounded-xl bg-zinc-100 dark:bg-[#1c2028] text-zinc-500 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveItem} className="space-y-4">
              <div>
                <label htmlFor="fp-title-input" className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300 mb-1.5">
                  O que você planeja comprar? *
                </label>
                <input
                  id="fp-title-input"
                  type="text"
                  required
                  placeholder="Ex: Notebook, Geladeira, Viagem, Pneus..."
                  value={title}
                  onChange={e => handleTitleChange(e.target.value)}
                  className="w-full rounded-2xl bg-zinc-50 dark:bg-[#13151a] border border-zinc-200 dark:border-[#2f333e] px-4 py-2.5 text-sm font-bold text-zinc-900 dark:text-white outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="fp-amount-input" className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300 mb-1.5">
                    Valor Total Estimado ({currencySymbol}) *
                  </label>
                  <input
                    id="fp-amount-input"
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    placeholder="0,00"
                    value={amount}
                    onChange={e => setAmount(e.target.value)}
                    className="w-full rounded-2xl bg-zinc-50 dark:bg-[#13151a] border border-zinc-200 dark:border-[#2f333e] px-4 py-2.5 text-sm font-bold text-zinc-900 dark:text-white outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300 mb-1.5">
                    Parcelamento Simulado
                  </label>
                  <CustomSelect
                    value={installments}
                    onChange={val => setInstallments(val)}
                    icon={<Layers className="w-4 h-4 text-indigo-500" />}
                    size="lg"
                    className="w-full"
                    options={[
                      { value: '1', label: 'À vista (1x)', badge: '1x' },
                      ...[2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 18, 24].map(n => ({
                        value: String(n),
                        label: `${n}x sem juros`,
                        badge: `${n}x`,
                      })),
                    ]}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300 mb-1.5">
                    Data / Mês Previsto *
                  </label>
                  <input
                    type="date"
                    required
                    value={targetDate}
                    onChange={e => setTargetDate(e.target.value)}
                    className="w-full rounded-2xl bg-zinc-50 dark:bg-[#13151a] border border-zinc-200 dark:border-[#2f333e] px-3.5 py-2.5 text-sm font-bold text-zinc-900 dark:text-white outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300 mb-1.5">
                    Prioridade
                  </label>
                  <CustomSelect
                    value={priority}
                    onChange={val => setPriority(val as PurchasePriority)}
                    size="lg"
                    className="w-full"
                    options={[
                      { value: 'high', label: 'Alta Prioridade / Essencial', dotColor: '#f43f5e' },
                      { value: 'medium', label: 'Média / Importante', dotColor: '#f59e0b' },
                      { value: 'low', label: 'Baixa / Desejo', dotColor: '#10b981' },
                    ]}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300 mb-1.5">
                    Categoria
                  </label>
                  <CustomSelect
                    value={category}
                    onChange={val => setCategory(val)}
                    size="lg"
                    className="w-full"
                    options={categories.map(c => ({
                      value: c.id,
                      label: c.label,
                      dotColor: c.color,
                    }))}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300 mb-1.5">
                    Meio de Pagamento / Conta
                  </label>
                  <CustomSelect
                    value={account}
                    onChange={val => setAccount(val)}
                    icon={<CreditCard className="w-4 h-4 text-indigo-500" />}
                    size="lg"
                    className="w-full"
                    options={accounts.map(a => ({
                      value: a.id,
                      label: a.label,
                      dotColor: a.color,
                    }))}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300 mb-1.5">
                    Link da Loja (Opcional)
                  </label>
                  <input
                    type="text"
                    placeholder="https://..."
                    value={link}
                    onChange={e => setLink(e.target.value)}
                    className="w-full rounded-2xl bg-zinc-50 dark:bg-[#13151a] border border-zinc-200 dark:border-[#2f333e] px-3.5 py-2 text-xs font-bold text-zinc-900 dark:text-white outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300 mb-1.5">
                    Observação / Modelo
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: Esperar promoção Black Friday"
                    value={notes}
                    onChange={e => setNotes(e.target.value)}
                    className="w-full rounded-2xl bg-zinc-50 dark:bg-[#13151a] border border-zinc-200 dark:border-[#2f333e] px-3.5 py-2 text-xs font-bold text-zinc-900 dark:text-white outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              {/* Live Impact Preview Box */}
              {formPreview.monthlyValue > 0 && (
                <div className="rounded-2xl p-3.5 bg-indigo-500/10 border border-indigo-500/25 flex items-center justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                      Impacto Simulado no Fluxo
                    </span>
                    <div className="text-sm font-semibold text-zinc-900 dark:text-white mt-0.5">
                      {formPreview.numInst}x de {formatCurrency(formPreview.monthlyValue)} / mês
                    </div>
                  </div>
                  {formPreview.matchingPoint && (
                    <div className="text-right">
                      <span className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400">
                        Saldo livre em {formPreview.matchingPoint.label}:
                      </span>
                      <div
                        className={`text-xs font-semibold ${
                          formPreview.matchingPoint.freeBalanceAfterSimulation -
                            (editingId ? 0 : formPreview.monthlyValue) >= 0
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

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-zinc-100 dark:border-[#242730]">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="px-4 py-2.5 rounded-2xl text-xs font-semibold text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-[#1f232c] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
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
