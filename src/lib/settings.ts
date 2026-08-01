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
