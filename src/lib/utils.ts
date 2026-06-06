import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(value: number) {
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
