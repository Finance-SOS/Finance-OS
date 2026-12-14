import { useState, useEffect } from 'react';
import {
  categoryColors,
  categoryLabels,
  paymentMethodLabels,
  paymentMethodColors,
} from '../constants';
import { getUserScopedStorageKey } from '../session';
import {
  SETTINGS_STORAGE_PREFIXES,
  type CustomCategory,
  type CustomAccount,
} from './types';
import {
  markSettingDirty,
  emitSyncStatus,
  scheduleDebouncedSync,
  triggerTableSyncExporter,
  resetSyncRuntimeState,
} from './syncStatus';
import { clearPreferencesMemoryCache } from './preferences';
import { resetProfileRollbackSnapshot } from './profile';

// In-memory cache to prevent blocking synchronous localStorage reads and JSON.parse in render loops
let cachedCategories: CustomCategory[] | null = null;
let cachedAccounts: CustomAccount[] | null = null;
let cachedBudgets: Record<string, number> | null = null;
const categoryLabelMap = new Map<string, string>();
const categoryColorMap = new Map<string, string>();
const accountLabelMap = new Map<string, string>();

/**
 * Retorna uma chave do localStorage atrelada ao usuário atual.
 */
export function getUserStorageKey(baseKey: string): string {
  return getUserScopedStorageKey(baseKey);
}

/**
 * Limpa apenas os caches em memória para forçar releitura do localStorage
 * sem cancelar timers de sincronização pendentes nem zerar o status de sync.
 */
function clearSettingsMemoryCache(): void {
  cachedCategories = null;
  cachedAccounts = null;
  cachedBudgets = null;
  clearPreferencesMemoryCache();
  categoryLabelMap.clear();
  categoryColorMap.clear();
  accountLabelMap.clear();
}

/**
 * Invalida todos os caches em memória e cancela timers pendentes de sincronização
 * para evitar vazamento ou envio com token de outra sessão após logout/troca de usuário.
 */
export function invalidateSettingsCache(): void {
  resetSyncRuntimeState();
  resetProfileRollbackSnapshot();
  clearSettingsMemoryCache();
  emitSyncStatus();
}

export function updateCategoryCache(cats: CustomCategory[]): void {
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

export function updateAccountCache(accs: CustomAccount[]): void {
  cachedAccounts = accs;
  accountLabelMap.clear();
  Object.keys(paymentMethodLabels).forEach(k => {
    accountLabelMap.set(k, paymentMethodLabels[k]);
  });
  accs.forEach(a => {
    accountLabelMap.set(a.id, a.label);
  });
}

export function setCachedBudgets(budgets: Record<string, number>): void {
  cachedBudgets = { ...budgets };
}

const MAX_CATEGORY_KEYWORDS = 50;
const MAX_CATEGORY_KEYWORD_LENGTH = 50;

export function sanitizeCategoryKeywords(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim().slice(0, MAX_CATEGORY_KEYWORD_LENGTH).trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
    if (result.length >= MAX_CATEGORY_KEYWORDS) break;
  }
  return result;
}

function normalizeCustomCategory(cat: CustomCategory): CustomCategory {
  const normalized: CustomCategory = {
    id: cat.id,
    label: cat.label,
    color: cat.color,
    ...(cat.icon !== undefined ? { icon: cat.icon } : {}),
  };
  if (Array.isArray(cat.keywords)) {
    normalized.keywords = sanitizeCategoryKeywords(cat.keywords);
  }
  return normalized;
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
        const normalized = parsed.map((c: CustomCategory) => normalizeCustomCategory(c));
        updateCategoryCache(normalized);
        return normalized;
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
  const normalized = newCategories.map((c) => normalizeCustomCategory(c));
  updateCategoryCache(normalized);
  const scopedKey = getUserStorageKey('customCategories');
  localStorage.setItem(scopedKey, JSON.stringify(normalized));
  markSettingDirty('categories');
  window.dispatchEvent(new Event('settings-updated'));

  if (syncToDatabase) {
    scheduleDebouncedSync('categories', 350, () => {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      triggerTableSyncExporter('categories', token);
    });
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
    scheduleDebouncedSync('accounts', 350, () => {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      triggerTableSyncExporter('accounts', token);
    });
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
    scheduleDebouncedSync('budgets', 350, () => {
      const token = localStorage.getItem('token');
      triggerTableSyncExporter('budgets', token);
    });
  }
}

export function useSettings() {
  const [categories, setCategories] = useState<CustomCategory[]>(() => getCategories());
  const [accounts, setAccounts] = useState<CustomAccount[]>(() => getAccounts());

  useEffect(() => {
    const updateIfChanged = () => {
      const nextCats = getCategories();
      const nextAccs = getAccounts();
      setCategories((prev) =>
        JSON.stringify(prev) === JSON.stringify(nextCats) ? prev : nextCats
      );
      setAccounts((prev) =>
        JSON.stringify(prev) === JSON.stringify(nextAccs) ? prev : nextAccs
      );
    };
    const syncLocalSettings = () => {
      clearSettingsMemoryCache();
      updateIfChanged();
    };
    const syncOnSessionChange = () => {
      invalidateSettingsCache();
      updateIfChanged();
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
