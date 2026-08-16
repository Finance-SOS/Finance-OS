import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(value: number, overrideCurrency?: string) {
  if (typeof window !== 'undefined') {
    const savedPrefs = localStorage.getItem('appPreferences');
    if (savedPrefs) {
      try {
        const parsed = JSON.parse(savedPrefs);
        if (parsed.privacyMode) {
          return 'R$ •••••';
        }
        const currency = overrideCurrency || parsed.currency || 'BRL';
        const locale = currency === 'BRL' ? 'pt-BR' : currency === 'USD' ? 'en-US' : currency === 'EUR' ? 'de-DE' : 'en-GB';
        return new Intl.NumberFormat(locale, {
          style: 'currency',
          currency,
        }).format(value);
      } catch (e) {
        // Fallback below
      }
    }
  }

  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

export function formatDate(dateString: string) {
  const parts = dateString.split('-');
  if (parts.length === 3) {
    const [year, month, _day] = parts;
    return `${month}/${year.slice(-2)}`;
  }
  return new Intl.DateTimeFormat('pt-BR', {
    month: '2-digit',
    year: '2-digit'
  }).format(new Date(dateString));
}

export function getLocalISODate(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
