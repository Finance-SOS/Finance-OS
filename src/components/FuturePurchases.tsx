import { useState, useEffect, useMemo, useRef } from 'react';
import { FuturePurchase, PurchasePriority, PurchaseStatus, Transaction } from '../types';
import {
  getStoredFuturePurchases,
  saveStoredFuturePurchases,
  fetchFuturePurchasesFromDatabase,
  createFuturePurchaseInDatabase,
  updateFuturePurchaseInDatabase,
  deleteFuturePurchaseFromDatabase,
  buildMonthlyForecast,
} from '../lib/futurePurchases';
import { useSettings, getCategoryLabel } from '../lib/settings';
import { getLocalISODate } from '../lib/utils';
import { getSafeExternalUrl } from '../lib/safeLinks';
import { generateClientId, getUserScopedStorageKey } from '../lib/session';
import { PlanningSummaryKPIs, type PlanningKpis } from './planning/PlanningSummaryKPIs';
import { PlanningForecastChart } from './planning/PlanningForecastChart';
import { FuturePurchasesList } from './planning/FuturePurchasesList';
import {
  FuturePurchaseFormModal,
  type FuturePurchaseFormData,
} from './planning/FuturePurchaseFormModal';
import { DeletePurchaseModal } from './planning/DeletePurchaseModal';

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

  const [items, setItems] = useState<FuturePurchase[]>(() => getStoredFuturePurchases());
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const idMapRef = useRef<Record<string, string>>({});
  const pendingUpdatesRef = useRef<Record<string, Partial<FuturePurchase>>>({});
  const pendingDeletesRef = useRef<Set<string>>(new Set());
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

  // Form Modal State
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<FuturePurchase | null>(null);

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
  const kpis = useMemo<PlanningKpis>(() => {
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

    let viability: PlanningKpis['viability'] = 'comfortable';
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
    setEditingItem(null);
    setIsFormOpen(true);
  };

  const openEditForm = (item: FuturePurchase) => {
    setEditingItem(item);
    setIsFormOpen(true);
  };

  const commitItems = (nextList: FuturePurchase[]) => {
    itemsRef.current = nextList;
    setItems(nextList);
    saveStoredFuturePurchases(nextList);
  };

  const handleSaveItem = async (formData: FuturePurchaseFormData) => {
    if (formData.editingId) {
      const targetEditId = formData.editingId;
      const resolvedId = idMapRef.current[targetEditId] || targetEditId;
      const updates: Partial<FuturePurchase> = {
        title: formData.title,
        amount: formData.amount,
        installments: formData.installments,
        targetDate: formData.targetDate,
        category: formData.category,
        account: formData.account,
        priority: formData.priority,
        includeInSimulation: formData.includeInSimulation,
        notes: formData.notes,
        link: formData.link,
      };

      const nextList = itemsRef.current.map((it) =>
        it.id === targetEditId || it.id === resolvedId ? { ...it, ...updates } : it
      );
      commitItems(nextList);
      setIsFormOpen(false);

      if (resolvedId.startsWith('fp_')) {
        pendingUpdatesRef.current[resolvedId] = {
          ...(pendingUpdatesRef.current[resolvedId] || {}),
          ...updates,
        };
        showToast('Compra planejada atualizada!', 'success');
        return;
      }

      const dbUpdated = await updateFuturePurchaseInDatabase(resolvedId, updates);
      if (dbUpdated) {
        const synced = itemsRef.current.map((it) =>
          it.id === resolvedId || it.id === targetEditId ? { ...it, ...dbUpdated } : it
        );
        commitItems(synced);
        showToast('Compra planejada atualizada!', 'success');
      } else {
        showToast('Atualizado localmente, mas falhou ao sincronizar com o servidor.', 'error');
      }
    } else {
      const tempId = generateClientId('fp');
      const newItem: FuturePurchase = {
        id: tempId,
        title: formData.title,
        amount: formData.amount,
        installments: formData.installments,
        targetDate: formData.targetDate,
        category: formData.category,
        account: formData.account,
        priority: formData.priority,
        status: 'planned',
        includeInSimulation: formData.includeInSimulation,
        notes: formData.notes,
        link: formData.link,
        createdAt: new Date().toISOString(),
      };

      commitItems([newItem, ...itemsRef.current]);
      setIsFormOpen(false);

      const savedDb = await createFuturePurchaseInDatabase(newItem);
      if (savedDb && savedDb.id) {
        // Se o item foi excluído localmente enquanto o POST estava em voo, remove no servidor
        if (pendingDeletesRef.current.has(tempId)) {
          pendingDeletesRef.current.delete(tempId);
          delete pendingUpdatesRef.current[tempId];
          void deleteFuturePurchaseFromDatabase(savedDb.id);
          return;
        }

        idMapRef.current[tempId] = savedDb.id;
        const queued = pendingUpdatesRef.current[tempId];
        let finalItem = savedDb;
        if (queued) {
          delete pendingUpdatesRef.current[tempId];
          const synced = await updateFuturePurchaseInDatabase(savedDb.id, queued);
          finalItem = synced ? synced : { ...savedDb, ...queued };
        }

        const replaced = itemsRef.current.map((it) => (it.id === tempId ? finalItem : it));
        commitItems(replaced);
        showToast('Compra futura adicionada ao planejamento!', 'success');
      } else {
        showToast('Salvo localmente, mas falhou ao sincronizar com o servidor.', 'error');
      }
    }
  };

  const applyItemUpdate = async (item: FuturePurchase, updates: Partial<FuturePurchase>) => {
    const resolvedId = idMapRef.current[item.id] || item.id;
    const nextList = itemsRef.current.map((it) =>
      it.id === item.id || it.id === resolvedId ? { ...it, ...updates } : it
    );
    commitItems(nextList);

    if (resolvedId.startsWith('fp_')) {
      pendingUpdatesRef.current[resolvedId] = {
        ...(pendingUpdatesRef.current[resolvedId] || {}),
        ...updates,
      };
      return;
    }
    await updateFuturePurchaseInDatabase(resolvedId, updates);
  };

  const handleToggleSimulation = async (item: FuturePurchase) => {
    await applyItemUpdate(item, { includeInSimulation: !item.includeInSimulation });
  };

  const handlePostponeOneMonth = async (item: FuturePurchase) => {
    const parts = item.targetDate.split('-').map(Number);
    if (parts.length < 3) return;
    const [y, m, d] = parts;
    const nextDateObj = new Date(y, m, Math.min(d, 28));
    const nextDateStr = getLocalISODate(nextDateObj);

    await applyItemUpdate(item, { targetDate: nextDateStr });
    showToast(`"${item.title}" adiada em +1 mês (${nextDateStr.split('-').reverse().join('/')}).`, 'success');
  };

  const handleChangeStatus = async (item: FuturePurchase, status: PurchaseStatus) => {
    await applyItemUpdate(item, {
      status,
      includeInSimulation: status === 'planned',
    });
  };

  const handleDelete = async (id: string) => {
    setConfirmDeleteItem(null);
    const resolvedId = idMapRef.current[id] || id;
    const nextList = itemsRef.current.filter((it) => it.id !== id && it.id !== resolvedId);
    commitItems(nextList);

    if (resolvedId.startsWith('fp_')) {
      delete pendingUpdatesRef.current[resolvedId];
      pendingDeletesRef.current.add(resolvedId);
      showToast('Compra planejada removida.', 'success');
      return;
    }

    const ok = await deleteFuturePurchaseFromDatabase(resolvedId);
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

  return (
    <div className="space-y-4 sm:space-y-6">
      <PlanningSummaryKPIs kpis={kpis} horizonMonths={horizonMonths} />

      <PlanningForecastChart
        forecastPoints={forecastPoints}
        fallbackMonthlyIncome={fallbackMonthlyIncome}
        customBaseIncome={customBaseIncome}
        onBaseIncomeChange={handleBaseIncomeChange}
        horizonMonths={horizonMonths}
        onHorizonChange={setHorizonMonths}
        onNewPurchase={openNewForm}
      />

      <FuturePurchasesList
        items={filteredItems}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        priorityFilter={priorityFilter}
        onPriorityFilterChange={setPriorityFilter}
        onNewPurchase={openNewForm}
        onToggleSimulation={handleToggleSimulation}
        onConvertPurchase={handleConvertPurchase}
        onPostponeOneMonth={handlePostponeOneMonth}
        onChangeStatus={handleChangeStatus}
        onEdit={openEditForm}
        onRequestDelete={setConfirmDeleteItem}
      />

      {confirmDeleteItem && (
        <DeletePurchaseModal
          item={confirmDeleteItem}
          onCancel={() => setConfirmDeleteItem(null)}
          onConfirm={handleDelete}
        />
      )}

      {isFormOpen && (
        <FuturePurchaseFormModal
          key={editingItem?.id || 'new'}
          editingItem={editingItem}
          selectedMonth={selectedMonth}
          selectedYear={selectedYear}
          categories={categories}
          accounts={accounts}
          forecastPoints={forecastPoints}
          onClose={() => setIsFormOpen(false)}
          onSave={handleSaveItem}
          showToast={showToast}
        />
      )}
    </div>
  );
}
