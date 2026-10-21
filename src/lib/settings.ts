import { useState, useEffect } from 'react';
import { categoryColors, categoryLabels, paymentMethodLabels, categoryKeywords } from './constants';

export interface CustomCategory {
  id: string;
  label: string;
  color: string;
  icon?: string;
}

export interface CustomAccount {
  id: string;
  label: string;
}

// In-memory cache to prevent blocking synchronous localStorage reads and JSON.parse in render loops
let cachedCategories: CustomCategory[] | null = null;
let cachedAccounts: CustomAccount[] | null = null;
let categoryLabelMap = new Map<string, string>();
let categoryColorMap = new Map<string, string>();
let accountLabelMap = new Map<string, string>();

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
  const saved = localStorage.getItem('customCategories');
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
  const defaults = Object.keys(categoryLabels).map(key => ({
    id: key,
    label: categoryLabels[key],
    color: categoryColors[key] || '#6b7280'
  }));
  localStorage.setItem('customCategories', JSON.stringify(defaults));
  updateCategoryCache(defaults);
  return defaults;
}

export function getAccounts(): CustomAccount[] {
  if (cachedAccounts) return cachedAccounts;
  if (typeof window === 'undefined') return [];
  const saved = localStorage.getItem('customAccounts');
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        updateAccountCache(parsed as CustomAccount[]);
        return parsed as CustomAccount[];
      }
    } catch (e) {
      console.error('Failed to parse customAccounts', e);
    }
  }
  const defaults = Object.keys(paymentMethodLabels).map(key => ({
    id: key,
    label: paymentMethodLabels[key]
  }));
  localStorage.setItem('customAccounts', JSON.stringify(defaults));
  updateAccountCache(defaults);
  return defaults;
}

export function useSettings() {
  const [categories, setCategories] = useState<CustomCategory[]>(() => getCategories());
  const [accounts, setAccounts] = useState<CustomAccount[]>(() => getAccounts());

  useEffect(() => {
    const syncSettings = () => {
      cachedCategories = null;
      cachedAccounts = null;
      setCategories(getCategories());
      setAccounts(getAccounts());
    };
    window.addEventListener('settings-updated', syncSettings);
    window.addEventListener('storage', syncSettings);
    return () => {
      window.removeEventListener('settings-updated', syncSettings);
      window.removeEventListener('storage', syncSettings);
    };
  }, []);

  const saveCategories = (newCategories: CustomCategory[]) => {
    updateCategoryCache(newCategories);
    setCategories(newCategories);
    localStorage.setItem('customCategories', JSON.stringify(newCategories));
    window.dispatchEvent(new Event('settings-updated'));

    // Sincronização em segundo plano com o banco de dados MongoDB Atlas
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (token) {
      exportCategoriesToDatabase(newCategories, token).catch(() => {});
    }
  };

  const saveAccounts = (newAccounts: CustomAccount[]) => {
    updateAccountCache(newAccounts);
    setAccounts(newAccounts);
    localStorage.setItem('customAccounts', JSON.stringify(newAccounts));
    window.dispatchEvent(new Event('settings-updated'));

    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (token) {
      exportAccountsToDatabase(newAccounts, token).catch(() => {});
    }
  };

  return { categories, accounts, saveCategories, saveAccounts };
}

/**
 * Exporta categorias locais diretamente para a tabela 'categories' no banco de dados MongoDB Atlas.
 */
export async function exportCategoriesToDatabase(
  customCats: CustomCategory[] = getCategories(),
  token?: string | null
): Promise<{ success: boolean; message: string; count?: number }> {
  try {
    const authToken = token || (typeof window !== 'undefined' ? localStorage.getItem('token') : null);
    if (!authToken) {
      return { success: false, message: 'Usuário não autenticado para sincronizar com o banco.' };
    }

    const payload = customCats.map(cat => ({
      id: cat.id,
      label: cat.label,
      color: cat.color,
      icon: cat.icon,
      isDefault: Object.prototype.hasOwnProperty.call(categoryLabels, cat.id),
      keywords: categoryKeywords[cat.id] || [],
    }));

    const res = await fetch('/api/categories/sync', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ categories: payload }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Erro ao sincronizar categorias com o banco.');
    }

    const data = await res.json();
    return {
      success: true,
      message: data.message || `${payload.length} categorias exportadas com sucesso para a tabela do banco!`,
      count: data.totalCount || payload.length,
    };
  } catch (error: any) {
    console.error('Falha ao exportar categorias para o banco de dados:', error);
    return {
      success: false,
      message: error.message || 'Falha ao conectar com o banco de dados.',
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

    const res = await fetch('/api/categories', {
      headers: {
        Authorization: `Bearer ${authToken}`,
      },
    });

    if (!res.ok) return null;
    const data = await res.json();
    if (!Array.isArray(data) || data.length === 0) return null;

    const loadedCats: CustomCategory[] = data.map((d: any) => ({
      id: d.categoryId || d.id,
      label: d.label,
      color: d.color,
      icon: d.icon,
    }));

    updateCategoryCache(loadedCats);
    localStorage.setItem('customCategories', JSON.stringify(loadedCats));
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
  token?: string | null
): Promise<{ success: boolean; message: string; count?: number }> {
  try {
    const authToken = token || (typeof window !== 'undefined' ? localStorage.getItem('token') : null);
    if (!authToken) {
      return { success: false, message: 'Usuário não autenticado para sincronizar com o banco.' };
    }

    const payload = customAccs.map(acc => ({
      id: acc.id,
      label: acc.label,
      isDefault: Object.prototype.hasOwnProperty.call(paymentMethodLabels, acc.id),
    }));

    const res = await fetch('/api/accounts/sync', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ accounts: payload }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Erro ao sincronizar contas com o banco.');
    }

    const data = await res.json();
    return {
      success: true,
      message: data.message || `${payload.length} contas bancárias exportadas com sucesso!`,
      count: data.totalCount || payload.length,
    };
  } catch (error: any) {
    console.error('Falha ao exportar contas para o banco de dados:', error);
    return {
      success: false,
      message: error.message || 'Falha ao conectar com o banco de dados.',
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

    const res = await fetch('/api/accounts', {
      headers: { Authorization: `Bearer ${authToken}` },
    });

    if (!res.ok) return null;
    const data = await res.json();
    if (!Array.isArray(data) || data.length === 0) return null;

    const loadedAccs: CustomAccount[] = data.map((d: any) => ({
      id: d.accountId || d.id,
      label: d.label,
    }));

    updateAccountCache(loadedAccs);
    localStorage.setItem('customAccounts', JSON.stringify(loadedAccs));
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
  budgetsMap: Record<string, number> = {},
  token?: string | null
): Promise<{ success: boolean; message: string; count?: number }> {
  try {
    const authToken = token || (typeof window !== 'undefined' ? localStorage.getItem('token') : null);
    if (!authToken) {
      return { success: false, message: 'Usuário não autenticado para sincronizar orçamentos.' };
    }

    const budgetsToUse = Object.keys(budgetsMap).length > 0
      ? budgetsMap
      : (() => {
          try {
            const saved = localStorage.getItem('user_budgets');
            return saved ? JSON.parse(saved) : {};
          } catch {
            return {};
          }
        })();

    const res = await fetch('/api/budgets/sync', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ budgets: budgetsToUse }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Erro ao sincronizar orçamentos.');
    }

    const data = await res.json();
    return {
      success: true,
      message: data.message || 'Tetos orçamentários exportados com sucesso!',
      count: data.totalCount || Object.keys(budgetsToUse).length,
    };
  } catch (error: any) {
    console.error('Falha ao exportar orçamentos para o banco:', error);
    return {
      success: false,
      message: error.message || 'Falha ao sincronizar orçamentos.',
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

    const res = await fetch('/api/budgets', {
      headers: { Authorization: `Bearer ${authToken}` },
    });

    if (!res.ok) return null;
    const data = await res.json();
    const map = data.budgets || {};
    localStorage.setItem('user_budgets', JSON.stringify(map));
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
  token?: string | null
): Promise<{ success: boolean; message: string }> {
  try {
    const authToken = token || (typeof window !== 'undefined' ? localStorage.getItem('token') : null);
    if (!authToken) {
      return { success: false, message: 'Usuário não autenticado.' };
    }

    const res = await fetch('/api/preferences', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify(prefs),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Erro ao sincronizar preferências.');
    }

    return {
      success: true,
      message: 'Preferências salvas com sucesso no banco de dados!',
    };
  } catch (error: any) {
    console.error('Falha ao exportar preferências para o banco:', error);
    return {
      success: false,
      message: error.message || 'Falha ao sincronizar preferências.',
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

    const res = await fetch('/api/preferences', {
      headers: { Authorization: `Bearer ${authToken}` },
    });

    if (!res.ok) return null;
    const data = await res.json();
    if (!data || Object.keys(data).length === 0) return null;

    const merged = { ...DEFAULT_PREFERENCES, ...data };
    savePreferences(merged);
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

  return {
    success: allSuccess,
    message: allSuccess
      ? 'Todas as tabelas (Categorias, Contas, Tetos e Preferências) foram exportadas e sincronizadas com sucesso no MongoDB Atlas!'
      : 'Tabelas sincronizadas no banco.',
    details: {
      categories: catRes.count,
      accounts: accRes.count,
      budgets: budRes.count,
      preferences: prefRes.success,
    },
  };
}

/**
 * Importa e sincroniza automaticamente todas as 4 tabelas do banco de dados (MongoDB Atlas)
 * para a memória e cache local, sem precisar clicar em nada.
 */
export async function syncAllFromDatabase(token?: string | null): Promise<boolean> {
  try {
    const authToken = token || (typeof window !== 'undefined' ? localStorage.getItem('token') : null);
    if (!authToken) return false;

    await Promise.allSettled([
      fetchCategoriesFromDatabase(authToken),
      fetchAccountsFromDatabase(authToken),
      fetchBudgetsFromDatabase(authToken),
      fetchPreferencesFromDatabase(authToken),
    ]);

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
  accentTheme: 'indigo' | 'emerald' | 'cyan' | 'rose' | 'amber';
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

let cachedPreferences: AppPreferences | null = null;

export function getPreferences(): AppPreferences {
  if (cachedPreferences) return cachedPreferences;
  if (typeof window === 'undefined') return DEFAULT_PREFERENCES;
  const saved = localStorage.getItem('appPreferences');
  if (saved) {
    try {
      const parsedPrefs = { ...DEFAULT_PREFERENCES, ...JSON.parse(saved) };
      cachedPreferences = parsedPrefs;
      return parsedPrefs;
    } catch (e) {
      console.error('Failed to parse appPreferences', e);
    }
  }
  cachedPreferences = DEFAULT_PREFERENCES;
  return DEFAULT_PREFERENCES;
}

export function savePreferences(prefs: AppPreferences) {
  if (typeof window === 'undefined') return;
  cachedPreferences = prefs;
  localStorage.setItem('appPreferences', JSON.stringify(prefs));
  applyPreferences(prefs);
  window.dispatchEvent(new Event('preferences-updated'));

  const token = localStorage.getItem('token');
  if (token) {
    exportPreferencesToDatabase(prefs, token).catch(() => {});
  }
}

export function applyPreferences(prefs = getPreferences()) {
  if (typeof window === 'undefined') return;
  
  // Set accent theme attribute
  document.documentElement.setAttribute('data-accent-theme', prefs.accentTheme);
  
  // Set animated bg toggle
  if (prefs.animatedBg) {
    document.documentElement.classList.remove('disable-liquid-bg');
  } else {
    document.documentElement.classList.add('disable-liquid-bg');
  }
}

export function usePreferences() {
  const [preferences, setPrefs] = useState<AppPreferences>(() => getPreferences());

  useEffect(() => {
    applyPreferences(preferences);

    const handleSync = () => {
      cachedPreferences = null;
      setPrefs(getPreferences());
    };
    window.addEventListener('preferences-updated', handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener('preferences-updated', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, []);

  const updatePreferences = (newPrefs: Partial<AppPreferences>) => {
    const updated = { ...preferences, ...newPrefs };
    setPrefs(updated);
    savePreferences(updated);
  };

  return { preferences, updatePreferences };
}

/* Backup & Data Management Utilities */
export function exportBackupData() {
  const backup = {
    version: '2.0',
    exportDate: new Date().toISOString(),
    transactions: JSON.parse(localStorage.getItem('transactions') || '[]'),
    customCategories: JSON.parse(localStorage.getItem('customCategories') || '[]'),
    customAccounts: JSON.parse(localStorage.getItem('customAccounts') || '[]'),
    user_budgets: JSON.parse(localStorage.getItem('user_budgets') || '{}'),
    appPreferences: JSON.parse(localStorage.getItem('appPreferences') || '{}'),
  };

  const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backup, null, 2));
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute("href", dataStr);
  downloadAnchor.setAttribute("download", `planilha-financas-backup-${new Date().toISOString().split('T')[0]}.json`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
}

export async function importBackupData(jsonString: string): Promise<boolean> {
  try {
    const parsed = JSON.parse(jsonString);
    if (parsed.transactions && Array.isArray(parsed.transactions)) {
      localStorage.setItem('transactions', JSON.stringify(parsed.transactions));
      localStorage.setItem('cached_transactions', JSON.stringify(parsed.transactions));
    }
    if (parsed.customCategories && Array.isArray(parsed.customCategories)) {
      localStorage.setItem('customCategories', JSON.stringify(parsed.customCategories));
      updateCategoryCache(parsed.customCategories);
    }
    if (parsed.customAccounts && Array.isArray(parsed.customAccounts)) {
      localStorage.setItem('customAccounts', JSON.stringify(parsed.customAccounts));
      updateAccountCache(parsed.customAccounts);
    }
    if (parsed.user_budgets) {
      localStorage.setItem('user_budgets', JSON.stringify(parsed.user_budgets));
    }
    if (parsed.appPreferences) {
      localStorage.setItem('appPreferences', JSON.stringify(parsed.appPreferences));
      applyPreferences(parsed.appPreferences);
    }
    window.dispatchEvent(new Event('settings-updated'));
    window.dispatchEvent(new Event('preferences-updated'));

    // Sincronização automática para o banco de dados MongoDB Atlas
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (token) {
      await exportAllToDatabase(token).catch(() => {});
    }

    return true;
  } catch (e) {
    console.error('Failed to import backup JSON', e);
    return false;
  }
}

