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
