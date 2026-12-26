import { useState, useEffect, useCallback } from 'react';
import { normalizeAccentTheme, applyAccentThemeToRoot } from '../accentPalette';
import { getUserScopedStorageKey } from '../session';
import type { AppPreferences } from './types';
import {
  markSettingDirty,
  scheduleDebouncedSync,
  triggerTableSyncExporter,
} from './syncStatus';

/* ==========================================================================
   APP PREFERENCES & DESIGN CONFIGURATION
   ========================================================================== */

export const DEFAULT_PREFERENCES: AppPreferences = {
  currency: 'BRL',
  privacyMode: false,
  accentTheme: 'indigo',
  animatedBg: true,
  reminderDays: 3,
  autoPostponeOverdue: 'off',
  autoPostponeAfterDays: 5,
  sessionTimeoutMinutes: 30,
  sessionWarningSeconds: 60,
  maxSessionHours: 168,
  cashBalanceAdjustment: 0,
  cashBalanceMode: 'auto',
  manualCashBalance: 0,
  onboardingCompleted: false,
};

let cachedPreferences: AppPreferences | null = null;
let themeTransitionTimer: ReturnType<typeof setTimeout> | null = null;

export function setCachedPreferences(prefs: AppPreferences): void {
  cachedPreferences = prefs;
}

export function clearPreferencesMemoryCache(): void {
  cachedPreferences = null;
}

export function sanitizePreferences(raw: any): AppPreferences {
  const validCurrencies = ['BRL', 'USD', 'EUR', 'GBP'] as const;
  const validAutoPostpone = ['off', 'month_turn', 'after_days'] as const;

  return {
    currency: validCurrencies.includes(raw?.currency) ? raw.currency : DEFAULT_PREFERENCES.currency,
    privacyMode: typeof raw?.privacyMode === 'boolean' ? raw.privacyMode : DEFAULT_PREFERENCES.privacyMode,
    accentTheme: normalizeAccentTheme(raw?.accentTheme),
    animatedBg: typeof raw?.animatedBg === 'boolean' ? raw.animatedBg : DEFAULT_PREFERENCES.animatedBg,
    reminderDays:
      typeof raw?.reminderDays === 'number' && !Number.isNaN(raw.reminderDays)
        ? raw.reminderDays
        : DEFAULT_PREFERENCES.reminderDays,
    autoPostponeOverdue: validAutoPostpone.includes(raw?.autoPostponeOverdue)
      ? raw.autoPostponeOverdue
      : DEFAULT_PREFERENCES.autoPostponeOverdue,
    autoPostponeAfterDays:
      typeof raw?.autoPostponeAfterDays === 'number' && Number.isFinite(raw.autoPostponeAfterDays)
        ? Math.max(1, Math.min(30, Math.round(raw.autoPostponeAfterDays)))
        : DEFAULT_PREFERENCES.autoPostponeAfterDays,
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
    cashBalanceAdjustment:
      typeof raw?.cashBalanceAdjustment === 'number' && Number.isFinite(raw.cashBalanceAdjustment)
        ? Number(Math.max(-999_999_999.99, Math.min(999_999_999.99, raw.cashBalanceAdjustment)).toFixed(2))
        : DEFAULT_PREFERENCES.cashBalanceAdjustment,
    cashBalanceMode:
      raw?.cashBalanceMode === 'manual' || raw?.cashBalanceMode === 'auto'
        ? raw.cashBalanceMode
        : DEFAULT_PREFERENCES.cashBalanceMode,
    manualCashBalance:
      typeof raw?.manualCashBalance === 'number' && Number.isFinite(raw.manualCashBalance)
        ? Number(Math.max(-999_999_999.99, Math.min(999_999_999.99, raw.manualCashBalance)).toFixed(2))
        : DEFAULT_PREFERENCES.manualCashBalance,
    onboardingCompleted:
      typeof raw?.onboardingCompleted === 'boolean'
        ? raw.onboardingCompleted
        : DEFAULT_PREFERENCES.onboardingCompleted,
  };
}

export function getPreferences(): AppPreferences {
  if (cachedPreferences) return cachedPreferences;
  if (typeof window === 'undefined') return DEFAULT_PREFERENCES;
  const scopedKey = getUserScopedStorageKey('appPreferences');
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
  const scopedKey = getUserScopedStorageKey('appPreferences');
  localStorage.setItem(scopedKey, JSON.stringify(cleanPrefs));
  markSettingDirty('preferences');
  applyPreferences(cleanPrefs);
  window.dispatchEvent(new Event('preferences-updated'));

  if (syncToDatabase) {
    scheduleDebouncedSync('preferences', 250, () => {
      const token = localStorage.getItem('token');
      triggerTableSyncExporter('preferences', token);
    });
  }
}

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

  if (prefs.animatedBg === false) {
    document.documentElement.setAttribute('data-reduced-motion', 'true');
  } else {
    document.documentElement.removeAttribute('data-reduced-motion');
  }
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
      setPrefs((prev) => (JSON.stringify(prev) === JSON.stringify(fresh) ? prev : fresh));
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
