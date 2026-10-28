import { FuturePurchase, PurchasePriority, PurchaseStatus, Transaction } from '../types';
import { getOccurrences } from './dateUtils';

export const PRIORITY_CONFIG: Record<
  PurchasePriority,
  { label: string; badgeClass: string; dotClass: string; borderClass: string }
> = {
  high: {
    label: 'Alta Prioridade',
    badgeClass: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30',
    dotClass: 'bg-rose-500',
    borderClass: 'border-rose-400/40 dark:border-rose-500/30',
  },
  medium: {
    label: 'Média / Importante',
    badgeClass: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
    dotClass: 'bg-amber-500',
    borderClass: 'border-amber-400/40 dark:border-amber-500/30',
  },
  low: {
    label: 'Desejo / Opcional',
    badgeClass: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30',
    dotClass: 'bg-indigo-500',
    borderClass: 'border-indigo-400/40 dark:border-indigo-500/30',
  },
};

export const STATUS_CONFIG: Record<
  PurchaseStatus,
  { label: string; badgeClass: string }
> = {
  planned: {
    label: 'Planejada',
    badgeClass: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30',
  },
  postponed: {
    label: 'Adiada',
    badgeClass: 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30',
  },
  purchased: {
    label: 'Comprada / Lançada',
    badgeClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  },
};

function getCurrentUserId(): string | null {
  try {
    const raw = localStorage.getItem('user_data');
    if (!raw) return null;
    const user = JSON.parse(raw);
    return user?.id || user?._id || user?.userId || null;
  } catch {
    return null;
  }
}

function getStorageKey(): string {
  const userId = getCurrentUserId();
  return userId ? `future_purchases_${userId}` : 'future_purchases_default';
}

export function getStoredFuturePurchases(): FuturePurchase[] {
  try {
    const key = getStorageKey();
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error('Failed to parse future purchases from storage', error);
    return [];
  }
}

export function saveStoredFuturePurchases(items: FuturePurchase[]): void {
  try {
    const key = getStorageKey();
    localStorage.setItem(key, JSON.stringify(items));
    window.dispatchEvent(new CustomEvent('future-purchases-updated', { detail: items }));
  } catch (error) {
    console.error('Failed to save future purchases to storage', error);
  }
}

export async function fetchFuturePurchasesFromDatabase(): Promise<FuturePurchase[]> {
  try {
    const token = localStorage.getItem('token');
    if (!token) return getStoredFuturePurchases();

    const response = await fetch('/api/future-purchases', {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      return getStoredFuturePurchases();
    }

    const data = await response.json();
    if (Array.isArray(data)) {
      const mapped: FuturePurchase[] = data.map((d: any) => ({
        ...d,
        id: d.id || d._id?.toString(),
      }));
      saveStoredFuturePurchases(mapped);
      return mapped;
    }
    return getStoredFuturePurchases();
  } catch (error) {
    console.warn('Could not sync future purchases with database, using local cache', error);
    return getStoredFuturePurchases();
  }
}

export async function createFuturePurchaseInDatabase(
  item: Omit<FuturePurchase, 'id'> & { id?: string }
): Promise<FuturePurchase | null> {
  try {
    const token = localStorage.getItem('token');
    if (!token) return null;

    const response = await fetch('/api/future-purchases', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(item),
    });

    if (response.ok) {
      return await response.json();
    }
    return null;
  } catch (error) {
    console.error('Failed to create future purchase in database', error);
    return null;
  }
}

export async function updateFuturePurchaseInDatabase(
  id: string,
  updates: Partial<FuturePurchase>
): Promise<FuturePurchase | null> {
  try {
    const token = localStorage.getItem('token');
    if (!token) return null;

    const response = await fetch(`/api/future-purchases/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(updates),
    });

    if (response.ok) {
      return await response.json();
    }
    return null;
  } catch (error) {
    console.error('Failed to update future purchase in database', error);
    return null;
  }
}

export async function deleteFuturePurchaseFromDatabase(id: string): Promise<boolean> {
  try {
    const token = localStorage.getItem('token');
    if (!token) return true;

    const response = await fetch(`/api/future-purchases/${id}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    return response.ok;
  } catch (error) {
    console.error('Failed to delete future purchase from database', error);
    return false;
  }
}

export interface MonthlyForecastPoint {
  year: number;
  month: number; // 0-11
  monthKey: string; // YYYY-MM
  label: string; // Ex: "Nov/26"
  fullLabel: string; // Ex: "Novembro 2026"
  projectedIncome: number;
  committedExpenses: number; // Existing fixed + active installments
  fixedExpenses: number;
  installmentExpenses: number;
  simulatedPurchasesAmount: number; // Planned purchases active in simulation
  totalProjectedExpenses: number; // committedExpenses + simulatedPurchasesAmount
  freeBalanceBeforeSimulation: number; // projectedIncome - committedExpenses
  freeBalanceAfterSimulation: number; // projectedIncome - totalProjectedExpenses
  commitmentPercentage: number; // (totalProjectedExpenses / projectedIncome) * 100
  activePlannedItems: {
    id: string;
    title: string;
    installmentNumber: number;
    totalInstallments: number;
    monthlyImpact: number;
    priority: PurchasePriority;
    category: string;
  }[];
}

const SHORT_MONTHS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const FULL_MONTHS = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

/**
 * Calcula a projeção financeira mês a mês (horizonte de N meses a partir de baseYear/baseMonth),
 * combinando receitas, despesas já comprometidas (fixas e parcelas em aberto) e compras futuras simuladas.
 */
export function buildMonthlyForecast({
  transactions,
  futurePurchases,
  startMonth,
  startYear,
  horizonMonths = 6,
  fallbackMonthlyIncome = 0,
}: {
  transactions: Transaction[];
  futurePurchases: FuturePurchase[];
  startMonth: number;
  startYear: number;
  horizonMonths?: number;
  fallbackMonthlyIncome?: number;
}): MonthlyForecastPoint[] {
  const simulatedItems = futurePurchases.filter(
    item => item.status === 'planned' && item.includeInSimulation && item.amount > 0
  );

  const points: MonthlyForecastPoint[] = [];

  for (let offset = 0; offset < horizonMonths; offset++) {
    const targetDateObj = new Date(startYear, startMonth + offset, 1);
    const y = targetDateObj.getFullYear();
    const m = targetDateObj.getMonth();
    const monthStart = new Date(y, m, 1, 0, 0, 0);
    const monthEnd = new Date(y, m + 1, 0, 23, 59, 59);
    const monthKey = `${y}-${String(m + 1).padStart(2, '0')}`;

    let monthOccurrences: Transaction[] = [];
    transactions.forEach(tx => {
      const occs = getOccurrences(tx, monthStart, monthEnd);
      monthOccurrences.push(...occs);
    });

    // Deduplicate virtual occurrences when concrete sibling exists
    monthOccurrences = monthOccurrences.filter(tx => {
      if (!tx.originalDate) return true;
      const hasConcrete = monthOccurrences.some(
        c => !c.originalDate && c.recurrence === tx.id && c.date.substring(0, 7) === tx.date.substring(0, 7)
      );
      return !hasConcrete;
    });

    const recordedIncome = monthOccurrences
      .filter(tx => tx.type === 'income')
      .reduce((acc, tx) => acc + (tx.amount || 0), 0);

    const projectedIncome = recordedIncome > 0 ? recordedIncome : fallbackMonthlyIncome;

    let fixedExpenses = 0;
    let installmentExpenses = 0;
    let singleExpenses = 0;

    monthOccurrences
      .filter(tx => tx.type !== 'income')
      .forEach(tx => {
        const val = tx.amount || 0;
        if (tx.isFixed) {
          fixedExpenses += val;
        } else if (tx.totalInstallments && tx.totalInstallments > 1) {
          installmentExpenses += val;
        } else {
          singleExpenses += val;
        }
      });

    const committedExpenses = fixedExpenses + installmentExpenses + singleExpenses;

    // Calculate simulated planned purchases falling into this month (y, m)
    const activePlannedItems: MonthlyForecastPoint['activePlannedItems'] = [];
    let simulatedPurchasesAmount = 0;

    simulatedItems.forEach(item => {
      if (!item.targetDate) return;
      const parts = item.targetDate.split('-');
      if (parts.length < 2) return;
      const itemYear = parseInt(parts[0], 10);
      const itemMonth = parseInt(parts[1], 10) - 1;
      const totalInst = Math.max(1, Number(item.installments) || 1);
      const monthlyImpact = item.amount / totalInst;

      const monthDiff = (y - itemYear) * 12 + (m - itemMonth);
      if (monthDiff >= 0 && monthDiff < totalInst) {
        simulatedPurchasesAmount += monthlyImpact;
        activePlannedItems.push({
          id: item.id,
          title: item.title,
          installmentNumber: monthDiff + 1,
          totalInstallments: totalInst,
          monthlyImpact,
          priority: item.priority,
          category: item.category || 'outros',
        });
      }
    });

    const totalProjectedExpenses = committedExpenses + simulatedPurchasesAmount;
    const freeBalanceBeforeSimulation = projectedIncome - committedExpenses;
    const freeBalanceAfterSimulation = projectedIncome - totalProjectedExpenses;
    const commitmentPercentage =
      projectedIncome > 0 ? (totalProjectedExpenses / projectedIncome) * 100 : totalProjectedExpenses > 0 ? 100 : 0;

    points.push({
      year: y,
      month: m,
      monthKey,
      label: `${SHORT_MONTHS[m]}/${String(y).slice(-2)}`,
      fullLabel: `${FULL_MONTHS[m]} ${y}`,
      projectedIncome,
      committedExpenses,
      fixedExpenses,
      installmentExpenses,
      simulatedPurchasesAmount,
      totalProjectedExpenses,
      freeBalanceBeforeSimulation,
      freeBalanceAfterSimulation,
      commitmentPercentage,
      activePlannedItems,
    });
  }

  return points;
}

