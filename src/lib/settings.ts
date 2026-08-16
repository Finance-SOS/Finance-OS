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

export function getCategories(): CustomCategory[] {
  if (typeof window === 'undefined') return [];
  const saved = localStorage.getItem('customCategories');
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed as CustomCategory[];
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
  return defaults;
}

export function getAccounts(): CustomAccount[] {
  if (typeof window === 'undefined') return [];
  const saved = localStorage.getItem('customAccounts');
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed as CustomAccount[];
    } catch (e) {
      console.error('Failed to parse customAccounts', e);
    }
  }
  const defaults = Object.keys(paymentMethodLabels).map(key => ({
    id: key,
    label: paymentMethodLabels[key]
  }));
  localStorage.setItem('customAccounts', JSON.stringify(defaults));
  return defaults;
}

export function useSettings() {
  const [categories, setCategories] = useState<CustomCategory[]>(() => getCategories());
  const [accounts, setAccounts] = useState<CustomAccount[]>(() => getAccounts());

  useEffect(() => {
    const syncSettings = () => {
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
    setCategories(newCategories);
    localStorage.setItem('customCategories', JSON.stringify(newCategories));
    window.dispatchEvent(new Event('settings-updated'));
  };

  const saveAccounts = (newAccounts: CustomAccount[]) => {
    setAccounts(newAccounts);
    localStorage.setItem('customAccounts', JSON.stringify(newAccounts));
    window.dispatchEvent(new Event('settings-updated'));
  };

  return { categories, accounts, saveCategories, saveAccounts };
}

export function getCategoryLabel(id: string) {
  const cats = getCategories();
  const found = cats.find(c => c.id === id);
  return found ? found.label : (categoryLabels[id] || id);
}

export function getCategoryColor(id: string) {
  const cats = getCategories();
  const found = cats.find(c => c.id === id);
  return found ? found.color : (categoryColors[id] || '#8884d8');
}

export function getAccountLabel(id: string) {
  const accs = getAccounts();
  const found = accs.find(a => a.id === id);
  return found ? found.label : (paymentMethodLabels[id] || id);
}

export interface FontPreset {
  id: string;
  name: string;
  description: string;
  sans: string;
  display: string;
  mono: string;
}

export const FONT_PRESETS: FontPreset[] = [
  {
    id: 'jakarta',
    name: 'Plus Jakarta & Space Grotesk (Modern Fintech)',
    description: 'Tipografia moderna, limpa e de alta legibilidade para finanças.',
    sans: '"Plus Jakarta Sans", sans-serif',
    display: '"Space Grotesk", "Plus Jakarta Sans", sans-serif',
    mono: '"JetBrains Mono", monospace'
  },
  {
    id: 'inter',
    name: 'Inter & JetBrains (Minimalist SaaS)',
    description: 'Estilo limpo, preciso e minimalista (estilo Vercel/Linear).',
    sans: '"Inter", sans-serif',
    display: '"Inter", sans-serif',
    mono: '"JetBrains Mono", monospace'
  },
  {
    id: 'outfit',
    name: 'Outfit & Sora (Vibrante & Geométrico)',
    description: 'Design arredondado, amigável e com personalidade marcante.',
    sans: '"Outfit", sans-serif',
    display: '"Sora", sans-serif',
    mono: '"Space Mono", monospace'
  },
  {
    id: 'space',
    name: 'Space Grotesk (Tech Modern)',
    description: 'Visual futurista e alinhamento numérico impecável.',
    sans: '"Space Grotesk", sans-serif',
    display: '"Space Grotesk", sans-serif',
    mono: '"JetBrains Mono", monospace'
  },
  {
    id: 'montserrat',
    name: 'Roboto & Montserrat (Editorial Clássico)',
    description: 'Fontes sólidas com contraste e hierarquia marcantes.',
    sans: '"Roboto", sans-serif',
    display: '"Montserrat", sans-serif',
    mono: '"JetBrains Mono", monospace'
  },
  {
    id: 'dmsans',
    name: 'DM Sans & Fira Code (Pro Fintech)',
    description: 'Usado por fintechs globais como Stripe. Design limpo e moderno.',
    sans: '"DM Sans", sans-serif',
    display: '"DM Sans", sans-serif',
    mono: '"Fira Code", monospace'
  },
  {
    id: 'poppins',
    name: 'Poppins & Lexend (Máxima Legibilidade)',
    description: 'Fonte desenhada para alta clareza visual e conforto de leitura.',
    sans: '"Poppins", sans-serif',
    display: '"Lexend", sans-serif',
    mono: '"JetBrains Mono", monospace'
  },
  {
    id: 'urbanist',
    name: 'Urbanist & Manrope (Futurista Elegante)',
    description: 'Proporções geométricas refinadas para dashboards minimalistas.',
    sans: '"Urbanist", sans-serif',
    display: '"Manrope", sans-serif',
    mono: '"Fira Code", monospace'
  }
];

export function applyFontPreset(presetId: string) {
  if (typeof window === 'undefined') return;
  const preset = FONT_PRESETS.find(p => p.id === presetId) || FONT_PRESETS[0];
  document.documentElement.style.setProperty('--font-app-sans', preset.sans);
  document.documentElement.style.setProperty('--font-app-display', preset.display);
  document.documentElement.style.setProperty('--font-app-mono', preset.mono);
  localStorage.setItem('selectedFontPreset', preset.id);
  window.dispatchEvent(new Event('font-updated'));
}

export function getSelectedFontPreset(): string {
  if (typeof window === 'undefined') return 'jakarta';
  return localStorage.getItem('selectedFontPreset') || 'jakarta';
}

/* ==========================================================================
   APP PREFERENCES & LIQUID GLASS CONFIGURATION
   ========================================================================== */

export interface AppPreferences {
  currency: 'BRL' | 'USD' | 'EUR' | 'GBP';
  privacyMode: boolean;
  blurLevel: 'high' | 'medium' | 'low';
  accentTheme: 'indigo' | 'emerald' | 'cyan' | 'rose' | 'amber';
  animatedBg: boolean;
  reminderDays: number;
}

export const DEFAULT_PREFERENCES: AppPreferences = {
  currency: 'BRL',
  privacyMode: false,
  blurLevel: 'high',
  accentTheme: 'indigo',
  animatedBg: true,
  reminderDays: 3,
};

export function getPreferences(): AppPreferences {
  if (typeof window === 'undefined') return DEFAULT_PREFERENCES;
  const saved = localStorage.getItem('appPreferences');
  if (saved) {
    try {
      return { ...DEFAULT_PREFERENCES, ...JSON.parse(saved) };
    } catch (e) {
      console.error('Failed to parse appPreferences', e);
    }
  }
  return DEFAULT_PREFERENCES;
}

export function savePreferences(prefs: AppPreferences) {
  if (typeof window === 'undefined') return;
  localStorage.setItem('appPreferences', JSON.stringify(prefs));
  applyPreferences(prefs);
  window.dispatchEvent(new Event('preferences-updated'));
}

export function applyPreferences(prefs = getPreferences()) {
  if (typeof window === 'undefined') return;
  
  // Set accent theme attribute
  document.documentElement.setAttribute('data-accent-theme', prefs.accentTheme);
  
  // Set glass blur level
  const blurMap = { high: '24px', medium: '12px', low: '4px' };
  document.documentElement.style.setProperty('--glass-blur-amount', blurMap[prefs.blurLevel] || '24px');
  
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
    selectedFontPreset: localStorage.getItem('selectedFontPreset') || 'jakarta'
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
    if (parsed.selectedFontPreset) {
      localStorage.setItem('selectedFontPreset', parsed.selectedFontPreset);
      applyFontPreset(parsed.selectedFontPreset);
    }
    window.dispatchEvent(new Event('settings-updated'));
    window.dispatchEvent(new Event('preferences-updated'));
    return true;
  } catch (e) {
    console.error('Failed to import backup JSON', e);
    return false;
  }
}

