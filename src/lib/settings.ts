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

export function useSettings() {
  const [categories, setCategories] = useState<CustomCategory[]>([]);
  const [accounts, setAccounts] = useState<CustomAccount[]>([]);

  useEffect(() => {
    const savedCategories = localStorage.getItem('customCategories');
    if (savedCategories) {
      setCategories(JSON.parse(savedCategories));
    } else {
      const defaults = Object.keys(categoryLabels).map(key => ({
        id: key,
        label: categoryLabels[key],
        color: categoryColors[key] || '#6b7280'
      }));
      setCategories(defaults);
      localStorage.setItem('customCategories', JSON.stringify(defaults));
    }

    const savedAccounts = localStorage.getItem('customAccounts');
    if (savedAccounts) {
      setAccounts(JSON.parse(savedAccounts));
    } else {
      const defaults = Object.keys(paymentMethodLabels).map(key => ({
        id: key,
        label: paymentMethodLabels[key]
      }));
      setAccounts(defaults);
      localStorage.setItem('customAccounts', JSON.stringify(defaults));
    }
  }, []);

  const saveCategories = (newCategories: CustomCategory[]) => {
    setCategories(newCategories);
    localStorage.setItem('customCategories', JSON.stringify(newCategories));
  };

  const saveAccounts = (newAccounts: CustomAccount[]) => {
    setAccounts(newAccounts);
    localStorage.setItem('customAccounts', JSON.stringify(newAccounts));
  };

  return { categories, accounts, saveCategories, saveAccounts };
}

export function getCategories() {
  if (typeof window === 'undefined') return [];
  const saved = localStorage.getItem('customCategories');
  if (saved) return JSON.parse(saved) as CustomCategory[];
  return Object.keys(categoryLabels).map(key => ({
    id: key,
    label: categoryLabels[key],
    color: categoryColors[key] || '#6b7280'
  }));
}

export function getAccounts() {
  if (typeof window === 'undefined') return [];
  const saved = localStorage.getItem('customAccounts');
  if (saved) return JSON.parse(saved) as CustomAccount[];
  return Object.keys(paymentMethodLabels).map(key => ({
    id: key,
    label: paymentMethodLabels[key]
  }));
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
