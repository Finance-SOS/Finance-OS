import { FuturePurchase, PurchasePriority, PurchaseStatus, Transaction } from '../types';
import { expandAndDeduplicateOccurrences } from './dateUtils';
import { getCurrentUserId, notifySessionExpired } from './session';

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
    badgeClass: 'bg-zinc-500/15 text-zinc-700 dark:text-zinc-300 border-zinc-500/30',
  },
  purchased: {
    label: 'Comprada / Lançada',
    badgeClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  },
};

function getStorageKey(): string {
  const userId = getCurrentUserId();
  return userId ? `future_purchases_${userId}` : 'future_purchases_default';
}

export function getStoredFuturePurchases(): FuturePurchase[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(getStorageKey());
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error('Failed to parse future purchases from storage', error);
    return [];
  }
}

export function saveStoredFuturePurchases(items: FuturePurchase[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(getStorageKey(), JSON.stringify(items));
    window.dispatchEvent(new CustomEvent('future-purchases-updated', { detail: items }));
  } catch (error) {
    console.error('Failed to save future purchases to storage', error);
  }
}

function normalizeFuturePurchase(raw: Record<string, unknown>): FuturePurchase {
  return {
    ...(raw as unknown as FuturePurchase),
    id: String(raw.id || raw._id || ''),
  };
}

export async function fetchFuturePurchasesFromDatabase(
  options?: { throwOnError?: boolean }
): Promise<FuturePurchase[]> {
  try {
    const token = localStorage.getItem('token');
    if (!token || token === 'local-offline-mode') return getStoredFuturePurchases();

    const response = await fetch('/api/future-purchases', {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });

    if (localStorage.getItem('token') !== token) return [];

    if (response.status === 401 || response.status === 403) {
      notifySessionExpired();
      if (options?.throwOnError) throw new Error('Sessão expirada');
      return getStoredFuturePurchases();
    }
    if (!response.ok) {
      if (options?.throwOnError) throw new Error(`HTTP ${response.status}`);
      return getStoredFuturePurchases();
    }

    const data = await response.json();
    if (localStorage.getItem('token') !== token) return [];

    if (Array.isArray(data)) {
      const mapped: FuturePurchase[] = data.map((d: Record<string, unknown>) => normalizeFuturePurchase(d));
      saveStoredFuturePurchases(mapped);
      return mapped;
    }
    return getStoredFuturePurchases();
  } catch (error) {
    if (options?.throwOnError) throw error;
    console.warn('Could not sync future purchases with database, using local cache', error);
    return getStoredFuturePurchases();
  }
}

export async function createFuturePurchaseInDatabase(
  item: Omit<FuturePurchase, 'id'> & { id?: string }
): Promise<FuturePurchase | null> {
  try {
    const token = localStorage.getItem('token');
    if (!token || token === 'local-offline-mode') return null;

    const response = await fetch('/api/future-purchases', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(item),
    });

    if (localStorage.getItem('token') !== token) return null;

    if (response.status === 401 || response.status === 403) {
      notifySessionExpired();
      return null;
    }
    if (response.ok) {
      const data = (await response.json()) as Record<string, unknown>;
      return normalizeFuturePurchase(data);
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
    if (!token || token === 'local-offline-mode') return null;

    const response = await fetch(`/api/future-purchases/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(updates),
    });

    if (localStorage.getItem('token') !== token) return null;

    if (response.status === 401 || response.status === 403) {
      notifySessionExpired();
      return null;
    }
    if (response.ok) {
      const data = (await response.json()) as Record<string, unknown>;
      return normalizeFuturePurchase(data);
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
    if (!token || token === 'local-offline-mode') return true;

    const response = await fetch(`/api/future-purchases/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });

    if (localStorage.getItem('token') !== token) return false;

    if (response.status === 401 || response.status === 403) {
      notifySessionExpired();
      return false;
    }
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
  committedExpenses: number;
  fixedExpenses: number;
  installmentExpenses: number;
  simulatedPurchasesAmount: number;
  totalProjectedExpenses: number;
  freeBalanceBeforeSimulation: number;
  freeBalanceAfterSimulation: number;
  commitmentPercentage: number;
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

function roundCurrency(val: number): number {
  return Number(val.toFixed(2));
}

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
    (item) => item.status === 'planned' && item.includeInSimulation && item.amount > 0
  );

  const points: MonthlyForecastPoint[] = [];

  for (let offset = 0; offset < horizonMonths; offset++) {
    const targetDateObj = new Date(startYear, startMonth + offset, 1);
    const y = targetDateObj.getFullYear();
    const m = targetDateObj.getMonth();
    const monthStart = new Date(y, m, 1, 0, 0, 0);
    const monthEnd = new Date(y, m + 1, 0, 23, 59, 59);
    const monthKey = `${y}-${String(m + 1).padStart(2, '0')}`;

    const monthOccurrences = expandAndDeduplicateOccurrences(transactions, monthStart, monthEnd);

    const recordedIncome = roundCurrency(
      monthOccurrences
        .filter((tx) => tx.type === 'income')
        .reduce((acc, tx) => acc + (tx.amount || 0), 0)
    );

    const projectedIncome = recordedIncome > 0 ? recordedIncome : fallbackMonthlyIncome;

    let fixedExpenses = 0;
    let installmentExpenses = 0;
    let singleExpenses = 0;

    monthOccurrences
      .filter((tx) => tx.type !== 'income')
      .forEach((tx) => {
        const val = tx.amount || 0;
        if (tx.isFixed) {
          fixedExpenses += val;
        } else if (tx.totalInstallments && tx.totalInstallments > 1) {
          installmentExpenses += val;
        } else {
          singleExpenses += val;
        }
      });

    fixedExpenses = roundCurrency(fixedExpenses);
    installmentExpenses = roundCurrency(installmentExpenses);
    singleExpenses = roundCurrency(singleExpenses);
    const committedExpenses = roundCurrency(fixedExpenses + installmentExpenses + singleExpenses);

    const activePlannedItems: MonthlyForecastPoint['activePlannedItems'] = [];
    let simulatedPurchasesAmount = 0;

    simulatedItems.forEach((item) => {
      if (!item.targetDate) return;
      const parts = item.targetDate.split('-');
      if (parts.length < 2) return;
      const itemYear = parseInt(parts[0], 10);
      const itemMonth = parseInt(parts[1], 10) - 1;
      if (Number.isNaN(itemYear) || Number.isNaN(itemMonth) || itemMonth < 0 || itemMonth > 11) return;
      const totalInst = Math.max(1, Number(item.installments) || 1);
      const monthlyImpact = roundCurrency(item.amount / totalInst);

      const monthDiff = (y - itemYear) * 12 + (m - itemMonth);
      if (monthDiff >= 0 && monthDiff < totalInst) {
        simulatedPurchasesAmount = roundCurrency(simulatedPurchasesAmount + monthlyImpact);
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

    const totalProjectedExpenses = roundCurrency(committedExpenses + simulatedPurchasesAmount);
    const freeBalanceBeforeSimulation = roundCurrency(projectedIncome - committedExpenses);
    const freeBalanceAfterSimulation = roundCurrency(projectedIncome - totalProjectedExpenses);
    const commitmentPercentage =
      projectedIncome > 0
        ? (totalProjectedExpenses / projectedIncome) * 100
        : totalProjectedExpenses > 0
          ? 100
          : 0;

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
