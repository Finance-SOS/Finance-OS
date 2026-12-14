import { getPreferences } from './settings';

export function getCurrencySymbol(overrideCurrency?: string): string {
  const currency =
    overrideCurrency ||
    (typeof window !== 'undefined' ? getPreferences().currency : 'BRL') ||
    'BRL';
  if (currency === 'USD') return '$';
  if (currency === 'EUR') return '€';
  if (currency === 'GBP') return '£';
  return 'R$';
}

const currencyFormatterCache = new Map<string, Intl.NumberFormat>();

function getCurrencyFormatter(locale: string, currency: string): Intl.NumberFormat {
  const key = `${locale}:${currency}`;
  let formatter = currencyFormatterCache.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
    });
    currencyFormatterCache.set(key, formatter);
  }
  return formatter;
}

const defaultDateFormatter = new Intl.DateTimeFormat('pt-BR', {
  month: '2-digit',
  year: '2-digit',
});

export function formatCurrency(value: number, overrideCurrency?: string): string {
  const safeVal = Number.isFinite(value) ? value : 0;
  if (typeof window !== 'undefined') {
    try {
      const prefs = getPreferences();
      const currency = overrideCurrency || prefs.currency || 'BRL';
      if (prefs.privacyMode) {
        return `${getCurrencySymbol(currency)} •••••`;
      }
      const locale =
        currency === 'BRL'
          ? 'pt-BR'
          : currency === 'USD'
            ? 'en-US'
            : currency === 'EUR'
              ? 'de-DE'
              : 'en-GB';
      return getCurrencyFormatter(locale, currency).format(safeVal);
    } catch {
      // Fallback below
    }
  }

  return getCurrencyFormatter('pt-BR', 'BRL').format(safeVal);
}

/**
 * Formata valores resumidos para eixos de gráficos respeitando a moeda configurada e o Modo Privacidade.
 */
export function formatCompactCurrency(value: number, overrideCurrency?: string): string {
  const symbol = getCurrencySymbol(overrideCurrency);
  if (typeof window !== 'undefined') {
    try {
      const prefs = getPreferences();
      if (prefs.privacyMode) {
        return `${symbol} •••`;
      }
    } catch {
      // ignore
    }
  }

  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1_000_000) {
    return `${sign}${symbol}${(abs / 1_000_000).toFixed(1)}M`;
  }
  if (abs >= 1000) {
    return `${sign}${symbol}${(abs / 1000).toFixed(1)}k`;
  }
  return `${sign}${symbol}${Math.round(abs)}`;
}

export function formatDate(dateString: string): string {
  if (!dateString || typeof dateString !== 'string') return '-';
  const parts = dateString.split('-');
  if (parts.length === 3) {
    const [year, month] = parts;
    return `${month}/${year.slice(-2)}`;
  }
  const parsed = new Date(dateString);
  if (isNaN(parsed.getTime())) return dateString;
  return defaultDateFormatter.format(parsed);
}

export function getLocalISODate(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
