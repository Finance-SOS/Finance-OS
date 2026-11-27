import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { getPreferences } from './settings';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(value: number, overrideCurrency?: string) {
  if (typeof window !== 'undefined') {
    try {
      const prefs = getPreferences();
      const currency = overrideCurrency || prefs.currency || 'BRL';
      if (prefs.privacyMode) {
        const symbol = currency === 'USD' ? '$' : currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : 'R$';
        return `${symbol} •••••`;
      }
      const locale = currency === 'BRL' ? 'pt-BR' : currency === 'USD' ? 'en-US' : currency === 'EUR' ? 'de-DE' : 'en-GB';
      return new Intl.NumberFormat(locale, {
        style: 'currency',
        currency,
      }).format(value);
    } catch {
      // Fallback below
    }
  }

  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

export function formatDate(dateString: string) {
  if (!dateString || typeof dateString !== 'string') return '-';
  const parts = dateString.split('-');
  if (parts.length === 3) {
    const [year, month] = parts;
    return `${month}/${year.slice(-2)}`;
  }
  const parsed = new Date(dateString);
  if (isNaN(parsed.getTime())) return dateString;
  return new Intl.DateTimeFormat('pt-BR', {
    month: '2-digit',
    year: '2-digit'
  }).format(parsed);
}

export function getLocalISODate(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
