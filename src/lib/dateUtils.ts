import { Transaction } from '../types';
import { getLocalISODate } from './utils';

/**
 * Gera uma chave estável e única para cada linha/ocorrência renderizada na UI
 * (evita colisão quando a mesma recorrência aparece várias vezes em períodos multi-mês ou semanais).
 */
export function getTransactionKey(tx: Pick<Transaction, 'id' | 'date' | 'originalDate'>): string {
  return tx.originalDate ? `${tx.id}__${tx.date}` : tx.id;
}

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

export function addMonthsToDateString(dateStr: string, monthOffset: number): string {
  if (!dateStr || typeof dateStr !== 'string') return dateStr;
  const parts = dateStr.split('-');
  if (parts.length < 3) return dateStr;
  const y = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10) - 1;
  const d = parseInt(parts[2], 10);
  if (isNaN(y) || isNaN(m) || isNaN(d)) return dateStr;

  const totalMonths = y * 12 + m + monthOffset;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonth = ((totalMonths % 12) + 12) % 12;
  const maxDays = new Date(targetYear, targetMonth + 1, 0).getDate();
  const safeDay = Math.min(d, maxDays);
  return `${targetYear}-${String(targetMonth + 1).padStart(2, '0')}-${String(safeDay).padStart(2, '0')}`;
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
  if (isNaN(start.getTime()) || isNaN(end.getTime())) return [];

  const startMidnight = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  const endMidnight = new Date(end.getFullYear(), end.getMonth(), end.getDate());
  if (startMidnight > endMidnight) return [];

  const parts = tx.date.split('-');
  if (parts.length < 3) return [];

  const txYear = parseInt(parts[0], 10);
  const txMonth = parseInt(parts[1], 10) - 1; // 0-indexed
  const txDay = parseInt(parts[2], 10);
  if (isNaN(txYear) || isNaN(txMonth) || isNaN(txDay)) return [];

  const occurrences: Transaction[] = [];

  const startYear = startMidnight.getFullYear();
  const startMonth = startMidnight.getMonth();
  const endYear = endMidnight.getFullYear();
  const endMonth = endMidnight.getMonth();

  const getSafeDate = (y: number, m: number, d: number) => {
    const maxDays = new Date(y, m + 1, 0).getDate();
    const safeDay = d > maxDays ? maxDays : d;
    return `${y}-${String(m + 1).padStart(2, '0')}-${String(safeDay).padStart(2, '0')}`;
  };

  const isConcreteSibling =
    tx.recurrence &&
    tx.recurrence !== tx.id &&
    !['mensal', 'semanal', 'anual'].includes(tx.recurrence);

  if (isConcreteSibling) {
    const dateObj = new Date(tx.date + 'T00:00:00');
    if (dateObj >= startMidnight && dateObj <= endMidnight) {
      occurrences.push(tx);
    }
  } else if (tx.isFixed) {
    if (tx.recurrence === 'semanal') {
      const cursor = new Date(txYear, txMonth, txDay, 12, 0, 0);
      const startNoon = new Date(startYear, startMonth, startMidnight.getDate(), 12, 0, 0);
      const endNoon = new Date(endYear, endMonth, endMidnight.getDate(), 12, 0, 0);

      if (cursor < startNoon) {
        const diffDays = Math.floor((startNoon.getTime() - cursor.getTime()) / (1000 * 60 * 60 * 24));
        const weeksToSkip = Math.floor(diffDays / 7);
        if (weeksToSkip > 0) {
          cursor.setDate(cursor.getDate() + weeksToSkip * 7);
        }
        while (cursor < startNoon) {
          cursor.setDate(cursor.getDate() + 7);
        }
      }

      while (cursor <= endNoon) {
        const y = cursor.getFullYear();
        const mo = cursor.getMonth();
        const d = cursor.getDate();
        const dateStr = `${y}-${String(mo + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        if (dateStr === tx.date) {
          occurrences.push(tx);
        } else {
          const isFuture = dateStr > tx.date;
          occurrences.push({
            ...tx,
            originalDate: tx.date,
            date: dateStr,
            isFixed: true,
            isPaid: isFuture ? false : (tx.isPaid ?? false),
          });
        }
        cursor.setDate(cursor.getDate() + 7);
      }
    } else if (tx.recurrence === 'anual') {
      const firstYear = Math.max(startYear, txYear);
      for (let y = firstYear; y <= endYear; y++) {
        const dateStr = getSafeDate(y, txMonth, txDay);
        const dateObj = new Date(dateStr + 'T00:00:00');
        if (dateObj >= startMidnight && dateObj <= endMidnight) {
          const isFutureYear = y > txYear;
          if (dateStr === tx.date) {
            occurrences.push(tx);
          } else {
            occurrences.push({
              ...tx,
              originalDate: tx.date,
              date: dateStr,
              isFixed: true,
              isPaid: isFutureYear ? false : (tx.isPaid ?? false),
            });
          }
        }
      }
    } else {
      // Default: monthly ('mensal')
      const startM = Math.max(startYear * 12 + startMonth, txYear * 12 + txMonth);
      const endM = endYear * 12 + endMonth;

      for (let m = startM; m <= endM; m++) {
        const y = Math.floor(m / 12);
        const mo = m % 12;
        const dateStr = getSafeDate(y, mo, txDay);
        const dateObj = new Date(dateStr + 'T00:00:00');
        if (dateObj >= startMidnight && dateObj <= endMidnight) {
          const isFutureMonth = y > txYear || (y === txYear && mo > txMonth);
          if (dateStr === tx.date) {
            occurrences.push(tx);
          } else {
            occurrences.push({
              ...tx,
              originalDate: tx.date,
              date: dateStr,
              isFixed: true,
              isPaid: isFutureMonth ? false : (tx.isPaid ?? false),
            });
          }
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
        if (dateObj >= startMidnight && dateObj <= endMidnight) {
          const isFutureMonth = y > txYear || (y === txYear && mo > txMonth);
          if (dateStr === tx.date) {
            occurrences.push(tx);
          } else {
            occurrences.push({
              ...tx,
              originalDate: tx.date,
              originalCurrentInstallment: tx.currentInstallment,
              date: dateStr,
              currentInstallment: inst,
              isPaid: isFutureMonth ? false : (tx.isPaid ?? false),
            });
          }
        }
      }
    }
  } else {
    const dateObj = new Date(tx.date + 'T00:00:00');
    if (dateObj >= startMidnight && dateObj <= endMidnight) {
      occurrences.push(tx);
    }
  }

  return occurrences;
}

/**
 * Expande ocorrências no intervalo [start, end] em O(N) e remove projeções virtuais
 * caso já exista um lançamento concreto vinculado à mesma série (recurrence === tx.id).
 */
export function expandAndDeduplicateOccurrences(
  items: Transaction[],
  start: Date,
  end: Date
): Transaction[] {
  const result: Transaction[] = [];
  for (const tx of items) {
    result.push(...getOccurrences(tx, start, end));
  }

  const concreteDayKeys = new Set<string>();
  const concreteMonthKeys = new Set<string>();

  for (const tx of result) {
    if (!tx.originalDate && tx.recurrence) {
      concreteDayKeys.add(`${tx.recurrence}|${tx.date}`);
      concreteMonthKeys.add(`${tx.recurrence}|${tx.date.substring(0, 7)}`);
    }
  }

  if (concreteDayKeys.size === 0) return result;

  return result.filter((tx) => {
    if (!tx.originalDate) return true;
    const isWeekly = tx.recurrence === 'semanal';
    const lookupKey = isWeekly
      ? `${tx.id}|${tx.date}`
      : `${tx.id}|${tx.date.substring(0, 7)}`;
    return isWeekly ? !concreteDayKeys.has(lookupKey) : !concreteMonthKeys.has(lookupKey);
  });
}
