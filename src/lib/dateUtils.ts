import { Transaction } from '../types';
import { getLocalISODate } from './utils';

/**
 * Retorna true se a receita já venceu (sua data de vencimento/recebimento é hoje ou anterior),
 * ou se foi marcada explicitamente como paga/recebida (isPaid).
 * Transações que não são receitas retornam false.
 */
export function isIncomeDue(tx: Transaction, referenceDateStr?: string): boolean {
  if (!tx || tx.type !== 'income') return false;
  if (tx.isPaid) return true;
  const today = referenceDateStr || getLocalISODate();
  if (!tx.date) return false;
  return tx.date <= today;
}

export function setDayInDateString(dateStr: string, targetDay: number): string {
  if (!dateStr || typeof dateStr !== 'string') return dateStr;
  const parts = dateStr.split('-');
  if (parts.length < 3) return dateStr;
  const y = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10);
  if (isNaN(y) || isNaN(m)) return dateStr;
  const clampedTarget = Math.max(1, Math.min(31, Math.round(targetDay)));
  const maxDays = new Date(y, m, 0).getDate();
  const safeDay = Math.min(clampedTarget, maxDays);
  return `${y}-${String(m).padStart(2, '0')}-${String(safeDay).padStart(2, '0')}`;
}

export function getDayFromDateString(dateStr: string): number {
  if (!dateStr || typeof dateStr !== 'string') return 1;
  const parts = dateStr.split('-');
  if (parts.length < 3) return 1;
  const d = parseInt(parts[2], 10);
  return isNaN(d) ? 1 : d;
}

export function getOccurrences(tx: Transaction, start: Date, end: Date): Transaction[] {
  if (!tx || !tx.date || typeof tx.date !== 'string') return [];
  const parts = tx.date.split('-');
  if (parts.length < 3) return [];
  
  const txYear = parseInt(parts[0], 10);
  const txMonth = parseInt(parts[1], 10) - 1; // 0-indexed
  let txDay = parseInt(parts[2], 10);

  const occurrences: Transaction[] = [];

  const startYear = start.getFullYear();
  const startMonth = start.getMonth();
  const endYear = end.getFullYear();
  const endMonth = end.getMonth();

  // Helper to safely format date considering month max days
  const getSafeDate = (y: number, m: number, d: number) => {
    const maxDays = new Date(y, m + 1, 0).getDate();
    const safeDay = d > maxDays ? maxDays : d;
    return `${y}-${String(m + 1).padStart(2, '0')}-${String(safeDay).padStart(2, '0')}`;
  };

  const isConcreteSibling = tx.recurrence && tx.recurrence !== tx.id && !['mensal', 'semanal', 'anual'].includes(tx.recurrence);

  if (isConcreteSibling) {
    const dateObj = new Date(tx.date + 'T00:00:00');
    if (dateObj >= start && dateObj <= end) {
      occurrences.push(tx);
    }
  } else if (tx.isFixed) {
    // Generate occurrence for every month between start and end that is >= tx start date
    const startM = Math.max(startYear * 12 + startMonth, txYear * 12 + txMonth);
    const endM = endYear * 12 + endMonth;
    
    for (let m = startM; m <= endM; m++) {
      const y = Math.floor(m / 12);
      const mo = m % 12;
      const dateStr = getSafeDate(y, mo, txDay);
      const dateObj = new Date(dateStr + 'T00:00:00'); // local midnight
      if (dateObj >= start && dateObj <= end) {
        const isFutureMonth = (y > txYear) || (y === txYear && mo > txMonth);
        if (dateStr === tx.date) {
          occurrences.push(tx);
        } else {
          occurrences.push({ 
            ...tx, 
            originalDate: tx.date, 
            date: dateStr,
            isFixed: true,
            isPaid: isFutureMonth ? false : (tx.isPaid ?? false)
          });
        }
      }
    }
  } else if (tx.totalInstallments && tx.totalInstallments > 1) {
    const baseInst = tx.currentInstallment || 1;
    const startM = Math.max(startYear * 12 + startMonth, txYear * 12 + txMonth);
    const endM = endYear * 12 + endMonth;

    for (let m = startM; m <= endM; m++) {
      const y = Math.floor(m / 12);
      const mo = m % 12;
      const monthDiff = (y - txYear) * 12 + (mo - txMonth);
      const inst = baseInst + monthDiff;
      
      if (inst >= 1 && inst <= tx.totalInstallments) {
        const dateStr = getSafeDate(y, mo, txDay);
        const dateObj = new Date(dateStr + 'T00:00:00');
        if (dateObj >= start && dateObj <= end) {
          const isFutureMonth = (y > txYear) || (y === txYear && mo > txMonth);
          if (dateStr === tx.date) {
            occurrences.push(tx);
          } else {
            occurrences.push({ 
              ...tx, 
              originalDate: tx.date, 
              originalCurrentInstallment: tx.currentInstallment,
              date: dateStr, 
              currentInstallment: inst,
              isPaid: isFutureMonth ? false : (tx.isPaid ?? false)
            });
          }
        }
      }
    }
  } else if (tx.recurrence) {
    const dateObj = new Date(tx.date + 'T00:00:00');
    if (dateObj >= start && dateObj <= end) {
      occurrences.push(tx);
    }
  } else {
    // Single occurrence
    const dateObj = new Date(tx.date + 'T00:00:00');
    if (dateObj >= start && dateObj <= end) {
      occurrences.push(tx);
    }
  }

  return occurrences;
}
