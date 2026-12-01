import { useState, useEffect, useCallback } from 'react';
import { categoryColors, categoryLabels, paymentMethodLabels, paymentMethodColors, categoryKeywords } from './constants';
import { getStoredNotes, saveStoredNotes, fetchNotesFromDatabase } from './notes';
import { getStoredFuturePurchases, saveStoredFuturePurchases, fetchFuturePurchasesFromDatabase } from './futurePurchases';
import { getStoredSavingsGoals, saveStoredSavingsGoals, fetchSavingsGoalsFromDatabase } from './savingsGoals';
import { getStoredFolders, saveStoredFolders, syncFoldersFromDatabase } from './folders';
import { normalizeAvatarForStorage } from './avatars';
import { normalizeAccentTheme, applyAccentThemeToRoot } from './accentPalette';
import { getCurrentUserId, getUserScopedStorageKey, notifySessionExpired } from './session';

export { getCurrentUserId };

export interface CustomCategory {
  id: string;
  label: string;
  color: string;
  icon?: string;
}

export interface CustomAccount {
  id: string;
  label: string;
  color?: string;
  type?: string;
  institution?: string;
}

// In-memory cache to prevent blocking synchronous localStorage reads and JSON.parse in render loops
let cachedCategories: CustomCategory[] | null = null;
let cachedAccounts: CustomAccount[] | null = null;
let cachedBudgets: Record<string, number> | null = null;
let cachedPreferences: AppPreferences | null = null;
let categoryLabelMap = new Map<string, string>();
let categoryColorMap = new Map<string, string>();
let accountLabelMap = new Map<string, string>();

let categoriesSyncTimer: ReturnType<typeof setTimeout> | null = null;
let accountsSyncTimer: ReturnType<typeof setTimeout> | null = null;
let budgetsSyncTimer: ReturnType<typeof setTimeout> | null = null;
let preferencesSyncTimer: ReturnType<typeof setTimeout> | null = null;
let profileSyncTimer: ReturnType<typeof setTimeout> | null = null;
let retrySyncTimer: ReturnType<typeof setTimeout> | null = null;

export type SettingsSyncPhase = 'idle' | 'saving' | 'synced' | 'error' | 'offline';

export interface SettingsSyncStatus {
  phase: SettingsSyncPhase;
  pendingCount: number;
  lastSyncedAt: number | null;
  error: string | null;
}

const ALL_DIRTY_TABLES: DirtyTable[] = ['categories', 'accounts', 'budgets', 'preferences', 'profile'];
let inFlightSyncCount = 0;
let lastSyncedTimestamp: number | null = null;
let lastSyncError: string | null = null;

function isBrowserOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

function getPendingTimerCount(): number {
  let count = 0;
  if (categoriesSyncTimer) count++;
  if (accountsSyncTimer) count++;
  if (budgetsSyncTimer) count++;
  if (preferencesSyncTimer) count++;
  if (profileSyncTimer) count++;
  return count;
}

export function getDirtyTables(): DirtyTable[] {
  if (typeof window === 'undefined') return [];
  return ALL_DIRTY_TABLES.filter((table) => isSettingDirty(table));
}

export function hasDirtySettings(): boolean {
  return getDirtyTables().length > 0 || getPendingTimerCount() > 0;
}

export function getSettingsSyncStatus(): SettingsSyncStatus {
  const dirtyCount = getDirtyTables().length;
  const pendingCount = Math.max(dirtyCount, getPendingTimerCount(), inFlightSyncCount);

  if (isBrowserOffline()) {
    return {
      phase: 'offline',
      pendingCount,
      lastSyncedAt: lastSyncedTimestamp,
      error: null,
    };
  }

  if (inFlightSyncCount > 0 || getPendingTimerCount() > 0) {
    return {
      phase: 'saving',
      pendingCount,
      lastSyncedAt: lastSyncedTimestamp,
      error: null,
    };
  }

  if (lastSyncError && dirtyCount > 0) {
    return {
      phase: 'error',
      pendingCount: dirtyCount,
      lastSyncedAt: lastSyncedTimestamp,
      error: lastSyncError,
    };
  }

  if (lastSyncedTimestamp !== null) {
    return {
      phase: 'synced',
      pendingCount: 0,
      lastSyncedAt: lastSyncedTimestamp,
      error: null,
    };
  }

  return {
    phase: 'idle',
    pendingCount: dirtyCount,
    lastSyncedAt: null,
    error: null,
  };
}

function emitSyncStatus(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<SettingsSyncStatus>('settings-sync-status', { detail: getSettingsSyncStatus() }));
}

function scheduleRetryIfNeeded(): void {
  if (typeof window === 'undefined' || isBrowserOffline() || retrySyncTimer) return;
  if (getDirtyTables().length === 0) return;
  retrySyncTimer = setTimeout(() => {
    retrySyncTimer = null;
    if (!isBrowserOffline() && getDirtyTables().length > 0) {
      void flushPendingSettingsSync();
    }
  }, 5000);
}

function markSyncStart(): void {
  inFlightSyncCount++;
  lastSyncError = null;
  emitSyncStatus();
}

function markSyncEnd(success: boolean, errorMessage?: string): void {
  inFlightSyncCount = Math.max(0, inFlightSyncCount - 1);
  if (success) {
    lastSyncedTimestamp = Date.now();
    if (getDirtyTables().length === 0) {
      lastSyncError = null;
    }
    if (typeof window !== 'undefined') {
      localStorage.setItem('db_online', 'true');
    }
  } else {
    lastSyncError = errorMessage || 'Falha ao sincronizar configurações com o banco de dados.';
    if (!isBrowserOffline()) {
      scheduleRetryIfNeeded();
    }
  }
  emitSyncStatus();
}

export function useSettingsSyncStatus(): SettingsSyncStatus {
  const [status, setStatus] = useState<SettingsSyncStatus>(() => getSettingsSyncStatus());

  useEffect(() => {
    const update = () => setStatus(getSettingsSyncStatus());
    window.addEventListener('settings-sync-status', update);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    window.addEventListener('session-updated', update);
    return () => {
      window.removeEventListener('settings-sync-status', update);
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
      window.removeEventListener('session-updated', update);
    };
  }, []);

  return status;
}

/**
 * Retorna uma chave do localStorage atrelada ao usuário atual.
 */
export function getUserStorageKey(baseKey: string): string {
  return getUserScopedStorageKey(baseKey);
}

type DirtyTable = 'categories' | 'accounts' | 'budgets' | 'preferences' | 'profile';

export function markSettingDirty(table: DirtyTable): number {
  const ts = Date.now();
  if (typeof window === 'undefined') return ts;
  localStorage.setItem(getUserStorageKey(`dirty_${table}`), String(ts));
  return ts;
}

export function clearSettingDirty(table: DirtyTable, maxTimestamp?: number): void {
  if (typeof window === 'undefined') return;
  const key = getUserStorageKey(`dirty_${table}`);
  if (maxTimestamp !== undefined) {
    const current = Number(localStorage.getItem(key) || 0);
    if (current > maxTimestamp) {
      return;
    }
  }
  localStorage.removeItem(key);
}

export function isSettingDirty(table: DirtyTable): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(localStorage.getItem(getUserStorageKey(`dirty_${table}`)));
}

/**
 * Limpa apenas os caches em memória para forçar releitura do localStorage
 * sem cancelar timers de sincronização pendentes nem zerar o status de sync.
 */
function clearSettingsMemoryCache(): void {
  cachedCategories = null;
  cachedAccounts = null;
  cachedBudgets = null;
  cachedPreferences = null;
  categoryLabelMap.clear();
  categoryColorMap.clear();
  accountLabelMap.clear();
}

/**
 * Invalida todos os caches em memória e cancela timers pendentes de sincronização
 * para evitar vazamento ou envio com token de outra sessão após logout/troca de usuário.
 */
export function invalidateSettingsCache(): void {
  if (categoriesSyncTimer) {
    clearTimeout(categoriesSyncTimer);
    categoriesSyncTimer = null;
  }
  if (accountsSyncTimer) {
    clearTimeout(accountsSyncTimer);
    accountsSyncTimer = null;
  }
  if (budgetsSyncTimer) {
    clearTimeout(budgetsSyncTimer);
    budgetsSyncTimer = null;
  }
  if (preferencesSyncTimer) {
    clearTimeout(preferencesSyncTimer);
    preferencesSyncTimer = null;
  }
  if (profileSyncTimer) {
    clearTimeout(profileSyncTimer);
    profileSyncTimer = null;
  }
  if (retrySyncTimer) {
    clearTimeout(retrySyncTimer);
    retrySyncTimer = null;
  }
  inFlightSyncCount = 0;
  lastSyncedTimestamp = null;
  lastSyncError = null;
  clearSettingsMemoryCache();
  emitSyncStatus();
}

function updateCategoryCache(cats: CustomCategory[]) {
  cachedCategories = cats;
  categoryLabelMap.clear();
  categoryColorMap.clear();
  Object.keys(categoryLabels).forEach(k => {
    categoryLabelMap.set(k, categoryLabels[k]);
    categoryColorMap.set(k, categoryColors[k] || '#6b7280');
  });
  cats.forEach(c => {
    categoryLabelMap.set(c.id, c.label);
    categoryColorMap.set(c.id, c.color);
  });
}

function updateAccountCache(accs: CustomAccount[]) {
  cachedAccounts = accs;
  accountLabelMap.clear();
  Object.keys(paymentMethodLabels).forEach(k => {
    accountLabelMap.set(k, paymentMethodLabels[k]);
  });
  accs.forEach(a => {
    accountLabelMap.set(a.id, a.label);
  });
}

export function getCategories(): CustomCategory[] {
  if (cachedCategories) return cachedCategories;
  if (typeof window === 'undefined') return [];

  const scopedKey = getUserStorageKey('customCategories');
  const saved = localStorage.getItem(scopedKey);

  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        updateCategoryCache(parsed as CustomCategory[]);
        return parsed as CustomCategory[];
      }
    } catch (e) {
      console.error('Failed to parse customCategories', e);
    }
  }

  const defaults = Object.keys(categoryLabels).map((key) => ({
    id: key,
    label: categoryLabels[key],
    color: categoryColors[key] || '#6b7280',
  }));
  localStorage.setItem(scopedKey, JSON.stringify(defaults));
  updateCategoryCache(defaults);
  return defaults;
}

export function saveCategories(newCategories: CustomCategory[], syncToDatabase = true): void {
  updateCategoryCache(newCategories);
  const scopedKey = getUserStorageKey('customCategories');
  localStorage.setItem(scopedKey, JSON.stringify(newCategories));
  markSettingDirty('categories');
  window.dispatchEvent(new Event('settings-updated'));

  if (syncToDatabase) {
    if (categoriesSyncTimer) clearTimeout(categoriesSyncTimer);
    categoriesSyncTimer = setTimeout(() => {
      categoriesSyncTimer = null;
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      if (token) {
        exportCategoriesToDatabase(getCategories(), token).catch(() => {});
      } else {
        emitSyncStatus();
      }
    }, 350);
    emitSyncStatus();
  }
}

export function getAccounts(): CustomAccount[] {
  if (cachedAccounts) return cachedAccounts;
  if (typeof window === 'undefined') return [];

  const scopedKey = getUserStorageKey('customAccounts');
  const saved = localStorage.getItem(scopedKey);

  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const normalized: CustomAccount[] = parsed.map((a: CustomAccount) => ({
          ...a,
          color: a.color || paymentMethodColors[a.id] || '#3b82f6',
        }));
        updateAccountCache(normalized);
        return normalized;
      }
    } catch (e) {
      console.error('Failed to parse customAccounts', e);
    }
  }

  const defaults = Object.keys(paymentMethodLabels).map((key) => ({
    id: key,
    label: paymentMethodLabels[key],
    color: paymentMethodColors[key] || '#3b82f6',
  }));
  localStorage.setItem(scopedKey, JSON.stringify(defaults));
  updateAccountCache(defaults);
  return defaults;
}

export function saveAccounts(newAccounts: CustomAccount[], syncToDatabase = true): void {
  updateAccountCache(newAccounts);
  const scopedKey = getUserStorageKey('customAccounts');
  localStorage.setItem(scopedKey, JSON.stringify(newAccounts));
  markSettingDirty('accounts');
  window.dispatchEvent(new Event('settings-updated'));

  if (syncToDatabase) {
    if (accountsSyncTimer) clearTimeout(accountsSyncTimer);
    accountsSyncTimer = setTimeout(() => {
      accountsSyncTimer = null;
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      if (token) {
        exportAccountsToDatabase(getAccounts(), token).catch(() => {});
      } else {
        emitSyncStatus();
      }
    }, 350);
    emitSyncStatus();
  }
}

export function getBudgets(): Record<string, number> {
  if (cachedBudgets) return cachedBudgets;
  if (typeof window === 'undefined') return {};
  const scopedKey = getUserStorageKey('user_budgets');
  const saved = localStorage.getItem(scopedKey);
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed === 'object') {
        cachedBudgets = parsed;
        return parsed;
      }
    } catch {
      return {};
    }
  }
  cachedBudgets = {};
  return {};
}

export function saveBudgets(budgets: Record<string, number>, syncToDatabase = true): void {
  if (typeof window === 'undefined') return;
  cachedBudgets = { ...budgets };
  const scopedKey = getUserStorageKey('user_budgets');
  localStorage.setItem(scopedKey, JSON.stringify(budgets));
  markSettingDirty('budgets');
  window.dispatchEvent(new Event('settings-updated'));

  if (syncToDatabase) {
    if (budgetsSyncTimer) clearTimeout(budgetsSyncTimer);
    budgetsSyncTimer = setTimeout(() => {
      budgetsSyncTimer = null;
      const token = localStorage.getItem('token');
      if (token) {
        exportBudgetsToDatabase(getBudgets(), token).catch(() => {});
      } else {
        emitSyncStatus();
      }
    }, 350);
    emitSyncStatus();
  }
}

const SETTINGS_STORAGE_PREFIXES = ['customCategories', 'customAccounts', 'user_budgets', 'user_data'];

export function useSettings() {
  const [categories, setCategories] = useState<CustomCategory[]>(() => getCategories());
  const [accounts, setAccounts] = useState<CustomAccount[]>(() => getAccounts());

  useEffect(() => {
    const syncLocalSettings = () => {
      clearSettingsMemoryCache();
      setCategories(getCategories());
      setAccounts(getAccounts());
    };
    const syncOnSessionChange = () => {
      invalidateSettingsCache();
      setCategories(getCategories());
      setAccounts(getAccounts());
    };
    const handleStorage = (e: StorageEvent) => {
      if (e.key && !SETTINGS_STORAGE_PREFIXES.some((prefix) => e.key!.startsWith(prefix))) {
        return;
      }
      syncLocalSettings();
    };
    window.addEventListener('settings-updated', syncLocalSettings);
    window.addEventListener('session-updated', syncOnSessionChange);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('settings-updated', syncLocalSettings);
      window.removeEventListener('session-updated', syncOnSessionChange);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  return { categories, accounts, saveCategories, saveAccounts };
}

/**
 * Exporta categorias locais diretamente para a tabela 'categories' no banco de dados MongoDB Atlas.
 */
export async function exportCategoriesToDatabase(
  customCats: CustomCategory[] = getCategories(),
  token?: string | null,
  options?: { keepalive?: boolean }
): Promise<{ success: boolean; message: string; count?: number }> {
  const authToken = token || (typeof window !== 'undefined' ? localStorage.getItem('token') : null);
  if (!authToken) {
    return { success: false, message: 'Usuário não autenticado para sincronizar com o banco.' };
  }

  markSyncStart();
  try {
    const requestStartTs = Date.now();
    const payload = customCats.map(cat => ({
      id: cat.id,
      label: cat.label,
      color: cat.color,
      icon: cat.icon,
      isDefault: Object.prototype.hasOwnProperty.call(categoryLabels, cat.id),
      keywords: categoryKeywords[cat.id] || [],
    }));
    const body = JSON.stringify({ categories: payload });

    const res = await fetch('/api/categories/sync', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body,
      keepalive: Boolean(options?.keepalive && body.length < 60_000),
    });

    if (res.status === 401 || res.status === 403) {
      notifySessionExpired();
      markSyncEnd(false, 'Sessão expirada.');
      return { success: false, message: 'Sessão expirada.' };
    }

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Erro ao sincronizar categorias com o banco.');
    }

    clearSettingDirty('categories', requestStartTs);
    markSyncEnd(true);
    const data = await res.json();
    return {
      success: true,
      message: data.message || `${payload.length} categorias exportadas com sucesso para a tabela do banco!`,
      count: data.totalCount || payload.length,
    };
  } catch (error: any) {
    console.error('Falha ao exportar categorias para o banco de dados:', error);
    const msg = error?.message || 'Falha ao conectar com o banco de dados.';
    markSyncEnd(false, msg);
    return {
      success: false,
      message: msg,
    };
  }
}

/**
 * Busca as categorias salvas no banco de dados para a conta autenticada.
 */
export async function fetchCategoriesFromDatabase(token?: string | null): Promise<CustomCategory[] | null> {
  try {
    const authToken = token || (typeof window !== 'undefined' ? localStorage.getItem('token') : null);
    if (!authToken) return null;

    if (isSettingDirty('categories')) {
      const localCats = getCategories();
      await exportCategoriesToDatabase(localCats, authToken);
      return localCats;
    }

    const res = await fetch('/api/categories', {
      headers: {
        Authorization: `Bearer ${authToken}`,
      },
      cache: 'no-store',
    });

    if (!res.ok) return null;
    const data = await res.json();
    if (!Array.isArray(data) || data.length === 0) return null;

    if (isSettingDirty('categories')) {
      const localCats = getCategories();
      await exportCategoriesToDatabase(localCats, authToken);
      return localCats;
    }

    const loadedCats: CustomCategory[] = data.map((d: any) => ({
      id: d.categoryId || d.id || d._id?.toString(),
      label: d.label,
      color: d.color,
      icon: d.icon,
    }));

    updateCategoryCache(loadedCats);
    localStorage.setItem(getUserStorageKey('customCategories'), JSON.stringify(loadedCats));
    clearSettingDirty('categories');
    window.dispatchEvent(new Event('settings-updated'));
    return loadedCats;
  } catch {
    return null;
  }
}

/**
 * Exporta contas bancárias diretamente para a tabela 'accounts' no MongoDB Atlas.
 */
export async function exportAccountsToDatabase(
  customAccs: CustomAccount[] = getAccounts(),
  token?: string | null,
  options?: { keepalive?: boolean }
): Promise<{ success: boolean; message: string; count?: number }> {
  const authToken = token || (typeof window !== 'undefined' ? localStorage.getItem('token') : null);
  if (!authToken) {
    return { success: false, message: 'Usuário não autenticado para sincronizar com o banco.' };
  }

  markSyncStart();
  try {
    const requestStartTs = Date.now();
    const payload = customAccs.map(acc => ({
      id: acc.id,
      label: acc.label,
      color: acc.color || paymentMethodColors[acc.id] || '#3b82f6',
      type: acc.type,
      institution: acc.institution,
      isDefault: Object.prototype.hasOwnProperty.call(paymentMethodLabels, acc.id),
    }));
    const body = JSON.stringify({ accounts: payload });

    const res = await fetch('/api/accounts/sync', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body,
      keepalive: Boolean(options?.keepalive && body.length < 60_000),
    });

    if (res.status === 401 || res.status === 403) {
      notifySessionExpired();
      markSyncEnd(false, 'Sessão expirada.');
      return { success: false, message: 'Sessão expirada.' };
    }

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Erro ao sincronizar contas com o banco.');
    }

    clearSettingDirty('accounts', requestStartTs);
    markSyncEnd(true);
    const data = await res.json();
    return {
      success: true,
      message: data.message || `${payload.length} contas bancárias exportadas com sucesso!`,
      count: data.totalCount || payload.length,
    };
  } catch (error: any) {
    console.error('Falha ao exportar contas para o banco de dados:', error);
    const msg = error?.message || 'Falha ao conectar com o banco de dados.';
    markSyncEnd(false, msg);
    return {
      success: false,
      message: msg,
    };
  }
}

/**
 * Busca as contas bancárias salvas no banco de dados.
 */
export async function fetchAccountsFromDatabase(token?: string | null): Promise<CustomAccount[] | null> {
  try {
    const authToken = token || (typeof window !== 'undefined' ? localStorage.getItem('token') : null);
    if (!authToken) return null;

    if (isSettingDirty('accounts')) {
      const localAccs = getAccounts();
      await exportAccountsToDatabase(localAccs, authToken);
      return localAccs;
    }

    const res = await fetch('/api/accounts', {
      headers: { Authorization: `Bearer ${authToken}` },
      cache: 'no-store',
    });

    if (!res.ok) return null;
    const data = await res.json();
    if (!Array.isArray(data) || data.length === 0) return null;

    if (isSettingDirty('accounts')) {
      const localAccs = getAccounts();
      await exportAccountsToDatabase(localAccs, authToken);
      return localAccs;
    }

    const loadedAccs: CustomAccount[] = data.map((d: any) => {
      const accId = d.accountId || d.id || d._id?.toString();
      return {
        id: accId,
        label: d.label,
        color: d.color || paymentMethodColors[accId] || '#3b82f6',
        type: d.type,
        institution: d.institution,
      };
    });

    updateAccountCache(loadedAccs);
    localStorage.setItem(getUserStorageKey('customAccounts'), JSON.stringify(loadedAccs));
    clearSettingDirty('accounts');
    window.dispatchEvent(new Event('settings-updated'));
    return loadedAccs;
  } catch {
    return null;
  }
}

/**
 * Exporta tetos e metas orçamentárias diretamente para a tabela 'budgets' no MongoDB Atlas.
 */
export async function exportBudgetsToDatabase(
  budgetsMap?: Record<string, number>,
  token?: string | null,
  options?: { keepalive?: boolean }
): Promise<{ success: boolean; message: string; count?: number }> {
  const authToken = token || (typeof window !== 'undefined' ? localStorage.getItem('token') : null);
  if (!authToken) {
    return { success: false, message: 'Usuário não autenticado para sincronizar orçamentos.' };
  }

  markSyncStart();
  try {
    const requestStartTs = Date.now();
    const budgetsToUse = budgetsMap !== undefined ? budgetsMap : getBudgets();
    const body = JSON.stringify({ budgets: budgetsToUse });

    const res = await fetch('/api/budgets/sync', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body,
      keepalive: Boolean(options?.keepalive && body.length < 60_000),
    });

    if (res.status === 401 || res.status === 403) {
      notifySessionExpired();
      markSyncEnd(false, 'Sessão expirada.');
      return { success: false, message: 'Sessão expirada.' };
    }

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Erro ao sincronizar orçamentos.');
    }

    clearSettingDirty('budgets', requestStartTs);
    markSyncEnd(true);
    const data = await res.json();
    return {
      success: true,
      message: data.message || 'Tetos orçamentários exportados com sucesso!',
      count: data.totalCount ?? Object.keys(budgetsToUse).length,
    };
  } catch (error: any) {
    console.error('Falha ao exportar orçamentos para o banco:', error);
    const msg = error?.message || 'Falha ao sincronizar orçamentos.';
    markSyncEnd(false, msg);
    return {
      success: false,
      message: msg,
    };
  }
}

/**
 * Busca os tetos orçamentários salvos no banco de dados.
 */
export async function fetchBudgetsFromDatabase(token?: string | null): Promise<Record<string, number> | null> {
  try {
    const authToken = token || (typeof window !== 'undefined' ? localStorage.getItem('token') : null);
    if (!authToken) return null;

    if (isSettingDirty('budgets')) {
      const localBudgets = getBudgets();
      await exportBudgetsToDatabase(localBudgets, authToken);
      return localBudgets;
    }

    const res = await fetch('/api/budgets', {
      headers: { Authorization: `Bearer ${authToken}` },
      cache: 'no-store',
    });

    if (!res.ok) return null;
    const data = await res.json();

    if (isSettingDirty('budgets')) {
      const localBudgets = getBudgets();
      await exportBudgetsToDatabase(localBudgets, authToken);
      return localBudgets;
    }

    const map = data.budgets || {};
    cachedBudgets = { ...map };
    localStorage.setItem(getUserStorageKey('user_budgets'), JSON.stringify(map));
    clearSettingDirty('budgets');
    window.dispatchEvent(new Event('settings-updated'));
    return map;
  } catch {
    return null;
  }
}

/**
 * Exporta preferências e configurações do usuário para a tabela 'preferences' no MongoDB Atlas.
 */
export async function exportPreferencesToDatabase(
  prefs: AppPreferences = getPreferences(),
  token?: string | null,
  options?: { keepalive?: boolean }
): Promise<{ success: boolean; message: string }> {
  const authToken = token || (typeof window !== 'undefined' ? localStorage.getItem('token') : null);
  if (!authToken) {
    return { success: false, message: 'Usuário não autenticado.' };
  }

  markSyncStart();
  try {
    const requestStartTs = Date.now();
    const cleanPrefs = sanitizePreferences(prefs);
    const body = JSON.stringify(cleanPrefs);

    const res = await fetch('/api/preferences', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body,
      keepalive: Boolean(options?.keepalive && body.length < 60_000),
    });

    if (res.status === 401 || res.status === 403) {
      notifySessionExpired();
      markSyncEnd(false, 'Sessão expirada.');
      return { success: false, message: 'Sessão expirada.' };
    }

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Erro ao sincronizar preferências.');
    }

    clearSettingDirty('preferences', requestStartTs);
    markSyncEnd(true);
    return {
      success: true,
      message: 'Preferências salvas com sucesso no banco de dados!',
    };
  } catch (error: any) {
    console.error('Falha ao exportar preferências para o banco:', error);
    const msg = error?.message || 'Falha ao sincronizar preferências.';
    markSyncEnd(false, msg);
    return {
      success: false,
      message: msg,
    };
  }
}

/**
 * Busca as preferências salvas no banco de dados para a conta autenticada.
 */
export async function fetchPreferencesFromDatabase(token?: string | null): Promise<AppPreferences | null> {
  try {
    const authToken = token || (typeof window !== 'undefined' ? localStorage.getItem('token') : null);
    if (!authToken) return null;

    if (isSettingDirty('preferences')) {
      const localPrefs = getPreferences();
      await exportPreferencesToDatabase(localPrefs, authToken);
      return localPrefs;
    }

    const res = await fetch('/api/preferences', {
      headers: { Authorization: `Bearer ${authToken}` },
      cache: 'no-store',
    });

    if (!res.ok) return null;
    const data = await res.json();
    if (!data || Object.keys(data).length === 0) return null;

    if (isSettingDirty('preferences')) {
      const localPrefs = getPreferences();
      await exportPreferencesToDatabase(localPrefs, authToken);
      return localPrefs;
    }

    const merged = sanitizePreferences({ ...DEFAULT_PREFERENCES, ...data });
    cachedPreferences = merged;
    const scopedKey = getUserStorageKey('appPreferences');
    localStorage.setItem(scopedKey, JSON.stringify(merged));
    clearSettingDirty('preferences');
    applyPreferences(merged);
    window.dispatchEvent(new Event('preferences-updated'));
    return merged;
  } catch {
    return null;
  }
}

/**
 * Exporta TODOS os dados de configurações (Categorias, Contas, Tetos Orçamentários e Preferências)
 * para o MongoDB Atlas de uma só vez.
 */
export async function exportAllToDatabase(token?: string | null): Promise<{
  success: boolean;
  message: string;
  details: { categories?: number; accounts?: number; budgets?: number; preferences?: boolean };
}> {
  const [catRes, accRes, budRes, prefRes] = await Promise.all([
    exportCategoriesToDatabase(undefined, token),
    exportAccountsToDatabase(undefined, token),
    exportBudgetsToDatabase(undefined, token),
    exportPreferencesToDatabase(undefined, token),
  ]);

  const allSuccess = catRes.success && accRes.success && budRes.success && prefRes.success;
  const failedTables: string[] = [];
  if (!catRes.success) failedTables.push('Categorias');
  if (!accRes.success) failedTables.push('Contas');
  if (!budRes.success) failedTables.push('Orçamentos');
  if (!prefRes.success) failedTables.push('Preferências');

  return {
    success: allSuccess,
    message: allSuccess
      ? 'Todas as tabelas (Categorias, Contas, Tetos e Preferências) foram exportadas e sincronizadas com sucesso no MongoDB Atlas!'
      : `Falha parcial ao sincronizar: ${failedTables.join(', ')}. Verifique a conexão e tente novamente.`,
    details: {
      categories: catRes.count,
      accounts: accRes.count,
      budgets: budRes.count,
      preferences: prefRes.success,
    },
  };
}

/**
 * Importa e sincroniza automaticamente todas as tabelas do banco de dados (MongoDB Atlas)
 * para a memória e cache local.
 */
export async function syncAllFromDatabase(token?: string | null): Promise<boolean> {
  try {
    const authToken = token || (typeof window !== 'undefined' ? localStorage.getItem('token') : null);
    if (!authToken) return false;

    const tasks: Promise<unknown>[] = [
      fetchCategoriesFromDatabase(authToken),
      fetchAccountsFromDatabase(authToken),
      fetchBudgetsFromDatabase(authToken),
      fetchPreferencesFromDatabase(authToken),
      fetchNotesFromDatabase(),
      fetchFuturePurchasesFromDatabase(),
      fetchSavingsGoalsFromDatabase(),
      syncFoldersFromDatabase(authToken),
    ];

    if (isSettingDirty('profile') && typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem('user_data');
        if (raw) {
          const parsed = JSON.parse(raw);
          tasks.push(
            updateUserProfile({
              name: parsed.name,
              avatar: parsed.avatar,
              phone: parsed.phone,
              bio: parsed.bio,
              occupation: parsed.occupation,
            })
          );
        }
      } catch {
        // ignore invalid local user_data
      }
    }

    await Promise.allSettled(tasks);

    window.dispatchEvent(new Event('settings-updated'));
    window.dispatchEvent(new Event('preferences-updated'));
    return true;
  } catch (error) {
    console.error('Falha ao sincronizar dados do banco:', error);
    return false;
  }
}

export function resolveCategoryKey(
  rawCategory: string | undefined,
  categories: CustomCategory[] = getCategories()
): string {
  if (!rawCategory) return 'outros';
  const trimmed = String(rawCategory).trim();
  if (!trimmed) return 'outros';
  const lower = trimmed.toLowerCase();

  // 1. Exact match with a category ID
  const byId = categories.find(c => c.id === trimmed) || categories.find(c => c.id.toLowerCase() === lower);
  if (byId) return byId.id;

  // 2. Exact match with a category Label (case-insensitive)
  const byLabel = categories.find(c => c.label.toLowerCase() === lower);
  if (byLabel) return byLabel.id;

  // 3. Match ignoring accents (e.g., 'alimentacao' vs 'alimentação')
  const normalize = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const normLower = normalize(trimmed);
  const byNorm = categories.find(c => normalize(c.label) === normLower || normalize(c.id) === normLower);
  if (byNorm) return byNorm.id;

  // 4. Fallback matching against default categoryLabels
  for (const [key, label] of Object.entries(categoryLabels)) {
    if (key.toLowerCase() === lower || normalize(key) === normLower || label.toLowerCase() === lower || normalize(label) === normLower) {
      const matchInCats = categories.find(c => c.id === key);
      return matchInCats ? matchInCats.id : key;
    }
  }

  return trimmed;
}

export function getCategoryBudget(
  budgets: Record<string, number>,
  catKey: string,
  catLabel?: string
): number {
  if (!budgets) return 0;
  if (typeof budgets[catKey] === 'number') return budgets[catKey];
  if (catLabel && typeof budgets[catLabel] === 'number') return budgets[catLabel];
  const normalized = catKey.toLowerCase();
  for (const [k, v] of Object.entries(budgets)) {
    if (k.toLowerCase() === normalized && typeof v === 'number') return v;
  }
  return 0;
}

export function getCategoryLabel(id: string): string {
  if (!cachedCategories) getCategories();
  const canonical = resolveCategoryKey(id, cachedCategories || []);
  return categoryLabelMap.get(canonical) || categoryLabelMap.get(id) || categoryLabels[id] || id;
}

export function getCategoryColor(id: string): string {
  if (!cachedCategories) getCategories();
  const canonical = resolveCategoryKey(id, cachedCategories || []);
  return categoryColorMap.get(canonical) || categoryColorMap.get(id) || categoryColors[id] || '#8884d8';
}

export function getAccountLabel(id: string): string {
  if (!cachedAccounts) getAccounts();
  return accountLabelMap.get(id) || paymentMethodLabels[id] || id;
}


/* ==========================================================================
   APP PREFERENCES & DESIGN CONFIGURATION
   ========================================================================== */

export interface AppPreferences {
  currency: 'BRL' | 'USD' | 'EUR' | 'GBP';
  privacyMode: boolean;
  accentTheme: string;
  animatedBg: boolean;
  reminderDays: number;
  sessionTimeoutMinutes: number;
  sessionWarningSeconds: number;
  maxSessionHours: number;
}

export const DEFAULT_PREFERENCES: AppPreferences = {
  currency: 'BRL',
  privacyMode: false,
  accentTheme: 'indigo',
  animatedBg: true,
  reminderDays: 3,
  sessionTimeoutMinutes: 30,
  sessionWarningSeconds: 60,
  maxSessionHours: 168,
};

export function sanitizePreferences(raw: any): AppPreferences {
  const validCurrencies = ['BRL', 'USD', 'EUR', 'GBP'] as const;

  return {
    currency: validCurrencies.includes(raw?.currency) ? raw.currency : DEFAULT_PREFERENCES.currency,
    privacyMode: typeof raw?.privacyMode === 'boolean' ? raw.privacyMode : DEFAULT_PREFERENCES.privacyMode,
    accentTheme: normalizeAccentTheme(raw?.accentTheme),
    animatedBg: typeof raw?.animatedBg === 'boolean' ? raw.animatedBg : DEFAULT_PREFERENCES.animatedBg,
    reminderDays:
      typeof raw?.reminderDays === 'number' && !Number.isNaN(raw.reminderDays)
        ? raw.reminderDays
        : DEFAULT_PREFERENCES.reminderDays,
    sessionTimeoutMinutes:
      typeof raw?.sessionTimeoutMinutes === 'number' && !Number.isNaN(raw.sessionTimeoutMinutes)
        ? raw.sessionTimeoutMinutes
        : DEFAULT_PREFERENCES.sessionTimeoutMinutes,
    sessionWarningSeconds:
      typeof raw?.sessionWarningSeconds === 'number' && !Number.isNaN(raw.sessionWarningSeconds)
        ? raw.sessionWarningSeconds
        : DEFAULT_PREFERENCES.sessionWarningSeconds,
    maxSessionHours:
      typeof raw?.maxSessionHours === 'number' && !Number.isNaN(raw.maxSessionHours)
        ? raw.maxSessionHours
        : DEFAULT_PREFERENCES.maxSessionHours,
  };
}

export function getPreferences(): AppPreferences {
  if (cachedPreferences) return cachedPreferences;
  if (typeof window === 'undefined') return DEFAULT_PREFERENCES;
  const scopedKey = getUserStorageKey('appPreferences');
  const saved = localStorage.getItem(scopedKey);
  if (saved) {
    try {
      const parsedPrefs = sanitizePreferences(JSON.parse(saved));
      cachedPreferences = parsedPrefs;
      return parsedPrefs;
    } catch (e) {
      console.error('Failed to parse appPreferences', e);
    }
  }
  cachedPreferences = DEFAULT_PREFERENCES;
  return DEFAULT_PREFERENCES;
}

export function savePreferences(prefs: AppPreferences, syncToDatabase = true) {
  if (typeof window === 'undefined') return;
  const cleanPrefs = sanitizePreferences(prefs);
  cachedPreferences = cleanPrefs;
  const scopedKey = getUserStorageKey('appPreferences');
  localStorage.setItem(scopedKey, JSON.stringify(cleanPrefs));
  markSettingDirty('preferences');
  applyPreferences(cleanPrefs);
  window.dispatchEvent(new Event('preferences-updated'));

  if (syncToDatabase) {
    if (preferencesSyncTimer) clearTimeout(preferencesSyncTimer);
    preferencesSyncTimer = setTimeout(() => {
      preferencesSyncTimer = null;
      const token = localStorage.getItem('token');
      if (token) {
        exportPreferencesToDatabase(getPreferences(), token).catch(() => {});
      } else {
        emitSyncStatus();
      }
    }, 250);
    emitSyncStatus();
  }
}

let themeTransitionTimer: ReturnType<typeof setTimeout> | null = null;

export function triggerThemeTransition() {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.add('theme-transitioning');
  if (themeTransitionTimer) {
    clearTimeout(themeTransitionTimer);
  }
  themeTransitionTimer = setTimeout(() => {
    root.classList.remove('theme-transitioning');
    themeTransitionTimer = null;
  }, 460);
}

export function applyPreferences(prefs = getPreferences()) {
  if (typeof window === 'undefined') return;

  const accent = normalizeAccentTheme(prefs.accentTheme);
  const currentAccent = document.documentElement.getAttribute('data-accent-theme');
  const currentCustomHex = document.documentElement.style.getPropertyValue('--accent-600').trim().toLowerCase();
  const prevEffective = currentAccent === 'custom' ? currentCustomHex : currentAccent;

  if (prevEffective && prevEffective !== accent) {
    triggerThemeTransition();
  }
  applyAccentThemeToRoot(accent);
}

// Apply preferences immediately on module load in the browser
if (typeof window !== 'undefined') {
  try {
    applyPreferences();
  } catch {
    // ignore
  }
}

export function usePreferences() {
  const [preferences, setPrefs] = useState<AppPreferences>(() => getPreferences());

  useEffect(() => {
    applyPreferences(preferences);

    const handleSync = () => {
      cachedPreferences = null;
      const fresh = getPreferences();
      setPrefs(fresh);
      applyPreferences(fresh);
    };
    const handleStorage = (e: StorageEvent) => {
      if (e.key && !e.key.startsWith('appPreferences') && e.key !== 'user_data') {
        return;
      }
      handleSync();
    };
    window.addEventListener('preferences-updated', handleSync);
    window.addEventListener('session-updated', handleSync);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('preferences-updated', handleSync);
      window.removeEventListener('session-updated', handleSync);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const updatePreferences = useCallback((newPrefs: Partial<AppPreferences>) => {
    const current = getPreferences();
    const updated = sanitizePreferences({ ...current, ...newPrefs });
    setPrefs(updated);
    savePreferences(updated);
  }, []);

  return { preferences, updatePreferences };
}

/* Backup & Data Management Utilities */
export function exportBackupData() {
  const storedTxsRaw =
    localStorage.getItem(getUserStorageKey('cached_transactions')) ||
    localStorage.getItem('cached_transactions') ||
    localStorage.getItem('transactions') ||
    '[]';
  let parsedTransactions: unknown[] = [];
  try {
    const parsed = JSON.parse(storedTxsRaw);
    if (Array.isArray(parsed)) parsedTransactions = parsed;
  } catch {
    parsedTransactions = [];
  }

  const storedIncomesRaw =
    localStorage.getItem(getUserStorageKey('cached_incomes')) ||
    localStorage.getItem('cached_incomes') ||
    '[]';
  let parsedIncomes: unknown[] = [];
  try {
    const parsed = JSON.parse(storedIncomesRaw);
    if (Array.isArray(parsed)) parsedIncomes = parsed;
  } catch {
    parsedIncomes = [];
  }

  let profileSnapshot: Record<string, unknown> | null = null;
  try {
    const rawUser = localStorage.getItem('user_data');
    if (rawUser) {
      const u = JSON.parse(rawUser) as Record<string, unknown>;
      profileSnapshot = {
        id: u.id,
        email: u.email,
        name: u.name,
        phone: u.phone,
        occupation: u.occupation,
        bio: u.bio,
        termsAcceptedAt: u.termsAcceptedAt,
        privacyPolicyVersion: u.privacyPolicyVersion,
      };
    }
  } catch {
    profileSnapshot = null;
  }

  const backup = {
    version: '3.0',
    exportDate: new Date().toISOString(),
    lgpdPortabilityExport: true,
    userId: getCurrentUserId(),
    profile: profileSnapshot,
    transactions: parsedTransactions,
    incomes: parsedIncomes,
    folders: getStoredFolders(),
    customCategories: getCategories(),
    customAccounts: getAccounts(),
    user_budgets: getBudgets(),
    appPreferences: getPreferences(),
    notes: getStoredNotes(),
    futurePurchases: getStoredFuturePurchases(),
    savingsGoals: getStoredSavingsGoals(),
  };

  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute('href', url);
  downloadAnchor.setAttribute('download', `planilha-financas-backup-${new Date().toISOString().split('T')[0]}.json`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function importBackupData(jsonString: string): Promise<boolean> {
  try {
    const parsed = JSON.parse(jsonString);
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const isAuthenticated = Boolean(token && token !== 'local-offline-mode');

    const expenseList: any[] = [];
    const incomeList: any[] = [];

    if (parsed.transactions && Array.isArray(parsed.transactions)) {
      parsed.transactions.forEach((item: any) => {
        if (item?.type === 'income') incomeList.push(item);
        else expenseList.push(item);
      });
    }
    if (parsed.incomes && Array.isArray(parsed.incomes)) {
      parsed.incomes.forEach((item: any) => incomeList.push({ ...item, type: 'income' }));
    }

    if (expenseList.length > 0) {
      localStorage.setItem(getUserStorageKey('cached_transactions'), JSON.stringify(expenseList));
    }
    if (incomeList.length > 0) {
      localStorage.setItem(getUserStorageKey('cached_incomes'), JSON.stringify(incomeList));
    }

    if (isAuthenticated && (expenseList.length > 0 || incomeList.length > 0)) {
      await Promise.allSettled([
        expenseList.length > 0
          ? fetch('/api/transactions/bulk', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
              body: JSON.stringify({ items: expenseList }),
            })
          : Promise.resolve(),
        incomeList.length > 0
          ? fetch('/api/incomes/bulk', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
              body: JSON.stringify({ items: incomeList }),
            })
          : Promise.resolve(),
      ]);
      window.dispatchEvent(new Event('transactions-imported'));
    }

    if (parsed.folders && Array.isArray(parsed.folders)) {
      saveStoredFolders(parsed.folders);
    }
    if (parsed.customCategories && Array.isArray(parsed.customCategories)) {
      saveCategories(parsed.customCategories);
    }
    if (parsed.customAccounts && Array.isArray(parsed.customAccounts)) {
      saveAccounts(parsed.customAccounts);
    }
    if (parsed.user_budgets) {
      saveBudgets(parsed.user_budgets);
    }
    if (parsed.appPreferences) {
      savePreferences(parsed.appPreferences);
    }
    if (parsed.notes && Array.isArray(parsed.notes)) {
      saveStoredNotes(parsed.notes);
    }
    if (parsed.futurePurchases && Array.isArray(parsed.futurePurchases)) {
      saveStoredFuturePurchases(parsed.futurePurchases);
    }
    if (parsed.savingsGoals && Array.isArray(parsed.savingsGoals)) {
      saveStoredSavingsGoals(parsed.savingsGoals);
    }
    window.dispatchEvent(new Event('settings-updated'));
    window.dispatchEvent(new Event('preferences-updated'));

    // Sincronização automática de todas as coleções para o banco de dados MongoDB Atlas
    if (isAuthenticated && token) {
      const authHeaders = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };
      const syncTasks: Promise<unknown>[] = [exportAllToDatabase(token).catch(() => {})];

      if (parsed.folders && Array.isArray(parsed.folders)) {
        for (const f of parsed.folders) {
          const folderName = typeof f === 'string' ? f.trim() : String(f?.name || '').trim();
          if (folderName) {
            syncTasks.push(
              fetch('/api/folders', {
                method: 'POST',
                headers: authHeaders,
                body: JSON.stringify({ name: folderName }),
              }).catch(() => {})
            );
          }
        }
      }

      if (parsed.notes && Array.isArray(parsed.notes) && parsed.notes.length > 0) {
        syncTasks.push(
          (async () => {
            const existingRes = await fetch('/api/notes', { headers: { Authorization: `Bearer ${token}` } });
            const existing = existingRes.ok ? await existingRes.json() : [];
            const existingKeys = new Set(
              Array.isArray(existing) ? existing.map((n: any) => `${n.title || ''}|${n.content || ''}`) : []
            );
            for (const note of parsed.notes) {
              const key = `${note?.title || ''}|${note?.content || ''}`;
              if (!existingKeys.has(key)) {
                await fetch('/api/notes', { method: 'POST', headers: authHeaders, body: JSON.stringify(note) }).catch(() => {});
              }
            }
          })().catch(() => {})
        );
      }

      if (parsed.futurePurchases && Array.isArray(parsed.futurePurchases) && parsed.futurePurchases.length > 0) {
        syncTasks.push(
          (async () => {
            const existingRes = await fetch('/api/future-purchases', { headers: { Authorization: `Bearer ${token}` } });
            const existing = existingRes.ok ? await existingRes.json() : [];
            const existingKeys = new Set(
              Array.isArray(existing) ? existing.map((p: any) => `${p.title || ''}|${p.targetDate || ''}|${p.amount || 0}`) : []
            );
            for (const fp of parsed.futurePurchases) {
              const key = `${fp?.title || ''}|${fp?.targetDate || ''}|${fp?.amount || 0}`;
              if (!existingKeys.has(key)) {
                await fetch('/api/future-purchases', { method: 'POST', headers: authHeaders, body: JSON.stringify(fp) }).catch(() => {});
              }
            }
          })().catch(() => {})
        );
      }

      if (parsed.savingsGoals && Array.isArray(parsed.savingsGoals) && parsed.savingsGoals.length > 0) {
        syncTasks.push(
          (async () => {
            const existingRes = await fetch('/api/savings-goals', { headers: { Authorization: `Bearer ${token}` } });
            const existing = existingRes.ok ? await existingRes.json() : [];
            const existingKeys = new Set(
              Array.isArray(existing) ? existing.map((g: any) => `${g.title || ''}|${g.targetAmount || 0}`) : []
            );
            for (const sg of parsed.savingsGoals) {
              const key = `${sg?.title || ''}|${sg?.targetAmount || 0}`;
              if (!existingKeys.has(key)) {
                await fetch('/api/savings-goals', { method: 'POST', headers: authHeaders, body: JSON.stringify(sg) }).catch(() => {});
              }
            }
          })().catch(() => {})
        );
      }

      await Promise.allSettled(syncTasks);
    }

    return true;
  } catch (e) {
    console.error('Failed to import backup JSON', e);
    return false;
  }
}

/**
 * Atualiza os dados de personalização de perfil do usuário (nome, avatar, telefone, bio, ocupação)
 * tanto no MongoDB Atlas quanto no estado local.
 */
export async function updateUserProfile(
  profileData: {
    name?: string;
    avatar?: string;
    phone?: string;
    bio?: string;
    occupation?: string;
  },
  options?: { keepalive?: boolean }
): Promise<{ success: boolean; user?: Record<string, unknown>; error?: string }> {
  const normalizedPayload = {
    ...profileData,
    ...(profileData.avatar !== undefined ? { avatar: normalizeAvatarForStorage(profileData.avatar) } : {}),
  };

  const previousRaw = typeof window !== 'undefined' ? localStorage.getItem('user_data') : null;
  const requestStartTs = Date.now();

  try {
    if (typeof window !== 'undefined') {
      const currentUser = previousRaw ? JSON.parse(previousRaw) : {};
      const optimisticUser = { ...currentUser, ...normalizedPayload };
      localStorage.setItem('user_data', JSON.stringify(optimisticUser));
      markSettingDirty('profile');
      window.dispatchEvent(new CustomEvent('user-profile-updated', { detail: optimisticUser }));
    }

    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (!token) {
      clearSettingDirty('profile', requestStartTs);
      const local = localStorage.getItem('user_data');
      return { success: true, user: local ? JSON.parse(local) : normalizedPayload };
    }

    markSyncStart();
    const body = JSON.stringify(normalizedPayload);
    const res = await fetch('/api/auth/profile', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body,
      keepalive: Boolean(options?.keepalive && body.length < 60_000),
    });

    if (res.status === 401 || res.status === 403) {
      notifySessionExpired();
      markSyncEnd(false, 'Sessão expirada. Faça login novamente.');
      return { success: false, error: 'Sessão expirada. Faça login novamente.' };
    }

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      // Se o servidor rejeitou por erro de validação (4xx), reverte o estado local e limpa dirty_profile
      if (res.status >= 400 && res.status < 500 && typeof window !== 'undefined') {
        clearSettingDirty('profile');
        if (previousRaw) {
          localStorage.setItem('user_data', previousRaw);
          window.dispatchEvent(new CustomEvent('user-profile-updated', { detail: JSON.parse(previousRaw) }));
        }
      }
      const errMsg = data.error || 'Erro ao atualizar perfil';
      markSyncEnd(false, errMsg);
      return { success: false, error: errMsg };
    }

    clearSettingDirty('profile', requestStartTs);
    if (data.user && !isSettingDirty('profile')) {
      localStorage.setItem('user_data', JSON.stringify(data.user));
      window.dispatchEvent(new CustomEvent('user-profile-updated', { detail: data.user }));
    }
    markSyncEnd(true);

    return { success: true, user: data.user };
  } catch (err: unknown) {
    const errMsg = err instanceof Error ? err.message : 'Falha na conexão com o servidor';
    markSyncEnd(false, errMsg);
    return { success: false, error: errMsg };
  }
}

/**
 * Salva o perfil localmente de imediato e agenda sincronização automática (debounced)
 * em nível de módulo — continua sincronizando mesmo se o usuário sair da tela de Configurações.
 */
export function saveProfileAuto(
  profileData: {
    name?: string;
    avatar?: string;
    phone?: string;
    bio?: string;
    occupation?: string;
  },
  delayMs = 450
): void {
  if (typeof window === 'undefined') return;
  const normalizedPayload = {
    ...profileData,
    ...(profileData.avatar !== undefined ? { avatar: normalizeAvatarForStorage(profileData.avatar) } : {}),
  };

  try {
    const previousRaw = localStorage.getItem('user_data');
    const currentUser = previousRaw ? JSON.parse(previousRaw) : {};
    const mergedUser = { ...currentUser, ...normalizedPayload };
    localStorage.setItem('user_data', JSON.stringify(mergedUser));
    markSettingDirty('profile');
    window.dispatchEvent(new CustomEvent('user-profile-updated', { detail: mergedUser }));
  } catch {
    // ignore storage errors
  }

  if (profileSyncTimer) clearTimeout(profileSyncTimer);
  profileSyncTimer = setTimeout(() => {
    profileSyncTimer = null;
    try {
      const raw = localStorage.getItem('user_data');
      const parsed = raw ? JSON.parse(raw) : normalizedPayload;
      void updateUserProfile({
        name: parsed.name ?? '',
        avatar: parsed.avatar ?? '',
        phone: parsed.phone ?? '',
        bio: parsed.bio ?? '',
        occupation: parsed.occupation ?? '',
      });
    } catch {
      void updateUserProfile(normalizedPayload);
    }
  }, delayMs);
  emitSyncStatus();
}

/**
 * Descarrega imediatamente todos os timers de debounce e sincroniza todas as tabelas
 * marcadas como pendentes (dirty) com o banco de dados.
 */
export async function flushPendingSettingsSync(
  token?: string | null,
  options?: { keepalive?: boolean }
): Promise<{ success: boolean; syncedTables: DirtyTable[]; failedTables: DirtyTable[] }> {
  if (typeof window === 'undefined') {
    return { success: true, syncedTables: [], failedTables: [] };
  }

  const pendingTables = new Set<DirtyTable>(getDirtyTables());
  if (categoriesSyncTimer) {
    clearTimeout(categoriesSyncTimer);
    categoriesSyncTimer = null;
    pendingTables.add('categories');
  }
  if (accountsSyncTimer) {
    clearTimeout(accountsSyncTimer);
    accountsSyncTimer = null;
    pendingTables.add('accounts');
  }
  if (budgetsSyncTimer) {
    clearTimeout(budgetsSyncTimer);
    budgetsSyncTimer = null;
    pendingTables.add('budgets');
  }
  if (preferencesSyncTimer) {
    clearTimeout(preferencesSyncTimer);
    preferencesSyncTimer = null;
    pendingTables.add('preferences');
  }
  if (profileSyncTimer) {
    clearTimeout(profileSyncTimer);
    profileSyncTimer = null;
    pendingTables.add('profile');
  }
  if (retrySyncTimer) {
    clearTimeout(retrySyncTimer);
    retrySyncTimer = null;
  }

  const authToken = token || localStorage.getItem('token');
  if (!authToken || pendingTables.size === 0) {
    emitSyncStatus();
    return { success: true, syncedTables: [], failedTables: [] };
  }

  const jobs: Array<{ table: DirtyTable; promise: Promise<{ success: boolean }> }> = [];

  if (pendingTables.has('categories')) {
    jobs.push({ table: 'categories', promise: exportCategoriesToDatabase(getCategories(), authToken, options) });
  }
  if (pendingTables.has('accounts')) {
    jobs.push({ table: 'accounts', promise: exportAccountsToDatabase(getAccounts(), authToken, options) });
  }
  if (pendingTables.has('budgets')) {
    jobs.push({ table: 'budgets', promise: exportBudgetsToDatabase(getBudgets(), authToken, options) });
  }
  if (pendingTables.has('preferences')) {
    jobs.push({ table: 'preferences', promise: exportPreferencesToDatabase(getPreferences(), authToken, options) });
  }
  if (pendingTables.has('profile')) {
    try {
      const raw = localStorage.getItem('user_data');
      if (raw) {
        const parsed = JSON.parse(raw);
        jobs.push({
          table: 'profile',
          promise: updateUserProfile(
            {
              name: parsed.name ?? '',
              avatar: parsed.avatar ?? '',
              phone: parsed.phone ?? '',
              bio: parsed.bio ?? '',
              occupation: parsed.occupation ?? '',
            },
            options
          ),
        });
      }
    } catch {
      // ignore invalid user_data
    }
  }

  const results = await Promise.allSettled(jobs.map((j) => j.promise));
  const syncedTables: DirtyTable[] = [];
  const failedTables: DirtyTable[] = [];

  results.forEach((res, idx) => {
    const table = jobs[idx].table;
    if (res.status === 'fulfilled' && res.value.success) {
      syncedTables.push(table);
    } else {
      failedTables.push(table);
    }
  });

  emitSyncStatus();
  return {
    success: failedTables.length === 0,
    syncedTables,
    failedTables,
  };
}

/**
 * Busca o perfil atualizado do usuário no servidor (respeitando edições locais pendentes)
 * e notifica a interface via evento 'user-profile-updated'.
 */
export async function fetchUserProfileFromDatabase(
  token?: string | null
): Promise<Record<string, unknown> | null> {
  if (typeof window === 'undefined') return null;
  try {
    const authToken = token || localStorage.getItem('token');
    if (!authToken || authToken === 'local-offline-mode') return null;

    if (isSettingDirty('profile')) {
      return null;
    }

    const res = await fetch('/api/auth/profile', {
      headers: { Authorization: `Bearer ${authToken}` },
      cache: 'no-store',
    });

    if (res.status === 401 || res.status === 403) {
      notifySessionExpired();
      return null;
    }
    if (!res.ok) return null;

    const data = await res.json();
    if (!data?.user || typeof data.user !== 'object') return null;

    // Garante que nenhuma edição local começou enquanto a requisição estava em voo
    if (isSettingDirty('profile')) {
      return null;
    }

    localStorage.setItem('user_data', JSON.stringify(data.user));
    clearSettingDirty('profile');
    window.dispatchEvent(new CustomEvent('user-profile-updated', { detail: data.user }));
    return data.user as Record<string, unknown>;
  } catch {
    return null;
  }
}
