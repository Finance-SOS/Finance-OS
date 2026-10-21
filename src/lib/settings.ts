import { useState, useEffect } from 'react';
import { categoryColors, categoryLabels, paymentMethodLabels } from './constants';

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
  };

  const saveAccounts = (newAccounts: CustomAccount[]) => {
    updateAccountCache(newAccounts);
    setAccounts(newAccounts);
    localStorage.setItem('customAccounts', JSON.stringify(newAccounts));
    window.dispatchEvent(new Event('settings-updated'));
  };

  return { categories, accounts, saveCategories, saveAccounts };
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

export function importBackupData(jsonString: string): boolean {
  try {
    const parsed = JSON.parse(jsonString);
    if (parsed.transactions && Array.isArray(parsed.transactions)) {
      localStorage.setItem('transactions', JSON.stringify(parsed.transactions));
    }
    if (parsed.customCategories && Array.isArray(parsed.customCategories)) {
      localStorage.setItem('customCategories', JSON.stringify(parsed.customCategories));
    }
    if (parsed.customAccounts && Array.isArray(parsed.customAccounts)) {
      localStorage.setItem('customAccounts', JSON.stringify(parsed.customAccounts));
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
    return true;
  } catch (e) {
    console.error('Failed to import backup JSON', e);
    return false;
  }
}

