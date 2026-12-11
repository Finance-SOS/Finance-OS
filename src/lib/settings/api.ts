import {
  categoryLabels,
  paymentMethodLabels,
  paymentMethodColors,
} from '../constants';
import { fetchNotesFromDatabase } from '../notes';
import { fetchFuturePurchasesFromDatabase } from '../futurePurchases';
import { fetchSavingsGoalsFromDatabase } from '../savingsGoals';
import { syncFoldersFromDatabase } from '../folders';
import { notifySessionExpired } from '../session';
import type {
  CustomCategory,
  CustomAccount,
  AppPreferences,
  DirtyTable,
} from './types';
import {
  clearSettingDirty,
  isSettingDirty,
  getDirtyTables,
  emitSyncStatus,
  markSyncStart,
  markSyncEnd,
  drainPendingTimers,
  registerFlushPendingHandler,
  registerTableSyncExporter,
} from './syncStatus';
import {
  getUserStorageKey,
  getCategories,
  getAccounts,
  getBudgets,
  updateCategoryCache,
  updateAccountCache,
  setCachedBudgets,
  sanitizeCategoryKeywords,
} from './storage';
import {
  DEFAULT_PREFERENCES,
  sanitizePreferences,
  getPreferences,
  applyPreferences,
  setCachedPreferences,
} from './preferences';
import { updateUserProfile } from './profile';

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
      keywords: sanitizeCategoryKeywords(cat.keywords),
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
    if (typeof window !== 'undefined' && localStorage.getItem('token') !== authToken) return null;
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
      ...(Array.isArray(d.keywords) ? { keywords: sanitizeCategoryKeywords(d.keywords) } : {}),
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
    if (typeof window !== 'undefined' && localStorage.getItem('token') !== authToken) return null;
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
    if (typeof window !== 'undefined' && localStorage.getItem('token') !== authToken) return null;

    if (isSettingDirty('budgets')) {
      const localBudgets = getBudgets();
      await exportBudgetsToDatabase(localBudgets, authToken);
      return localBudgets;
    }

    const map = data.budgets || {};
    setCachedBudgets(map);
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
    if (typeof window !== 'undefined' && localStorage.getItem('token') !== authToken) return null;
    if (!data || Object.keys(data).length === 0) return null;

    if (isSettingDirty('preferences')) {
      const localPrefs = getPreferences();
      await exportPreferencesToDatabase(localPrefs, authToken);
      return localPrefs;
    }

    const merged = sanitizePreferences({ ...DEFAULT_PREFERENCES, ...data });
    setCachedPreferences(merged);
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
  for (const table of drainPendingTimers()) {
    pendingTables.add(table);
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

// Register sync handlers so lower-level modules can trigger debounced/retry syncs without circular imports
registerFlushPendingHandler(() => flushPendingSettingsSync());
registerTableSyncExporter('categories', (token) => exportCategoriesToDatabase(getCategories(), token));
registerTableSyncExporter('accounts', (token) => exportAccountsToDatabase(getAccounts(), token));
registerTableSyncExporter('budgets', (token) => exportBudgetsToDatabase(getBudgets(), token));
registerTableSyncExporter('preferences', (token) => exportPreferencesToDatabase(getPreferences(), token));
