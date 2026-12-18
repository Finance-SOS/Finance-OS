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
 * Retorna true quando a receita já pode ser contabilizada no saldo/caixa:
 * - Foi marcada explicitamente como recebida/paga (`tx.isPaid === true`), inclusive antecipadamente; OU
 * - Atingiu sua data de vencimento/recebimento (`tx.date <= today`).
 * Receitas futuras ainda não recebidas (`tx.date > today && !tx.isPaid`) retornam false.
 * Transações que não são receitas retornam false.
 */
export function isIncomeDue(tx: Transaction, referenceDateStr?: string): boolean {
  if (!tx || tx.type !== 'income') return false;
  if (tx.isPaid === true) return true;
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

/**
 * Determina se o usuário realmente alterou o dia de vencimento de uma ocorrência virtual
 * (tratando corretamente recorrências semanais e dias de fim de mês ajustados, ex: dia 31 → 28 em fev).
 */
export function didVirtualOccurrenceDayChange(
  originalDate: string,
  occurrenceDate: string,
  recurrence?: string
): boolean {
  if (!originalDate || !occurrenceDate || originalDate === occurrenceDate) return false;

  if (recurrence === 'semanal') {
    const oParts = originalDate.split('-').map(Number);
    const nParts = occurrenceDate.split('-').map(Number);
    if (oParts.length < 3 || nParts.length < 3 || oParts.some(isNaN) || nParts.some(isNaN)) {
      return false;
    }
    const origNoon = new Date(oParts[0], oParts[1] - 1, oParts[2], 12, 0, 0);
    const nextNoon = new Date(nParts[0], nParts[1] - 1, nParts[2], 12, 0, 0);
    const diffDays = Math.round((nextNoon.getTime() - origNoon.getTime()) / (1000 * 60 * 60 * 24));
    return diffDays % 7 !== 0;
  }

  const origDay = getDayFromDateString(originalDate);
  const expectedDateInMonth = setDayInDateString(occurrenceDate, origDay);
  return occurrenceDate !== expectedDateInMonth;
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
      const startIso = `${startYear}-${String(startMonth + 1).padStart(2, '0')}-${String(startMidnight.getDate()).padStart(2, '0')}`;
      const endIso = `${endYear}-${String(endMonth + 1).padStart(2, '0')}-${String(endMidnight.getDate()).padStart(2, '0')}`;

      for (let m = startM; m <= endM; m++) {
        const y = Math.floor(m / 12);
        const mo = m % 12;
        const dateStr = getSafeDate(y, mo, txDay);
        if (dateStr >= startIso && dateStr <= endIso) {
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
    const startIso = `${startYear}-${String(startMonth + 1).padStart(2, '0')}-${String(startMidnight.getDate()).padStart(2, '0')}`;
    const endIso = `${endYear}-${String(endMonth + 1).padStart(2, '0')}-${String(endMidnight.getDate()).padStart(2, '0')}`;

    for (let m = startM; m <= endM; m++) {
      const y = Math.floor(m / 12);
      const mo = m % 12;
      const monthDiff = (y - txYear) * 12 + (mo - txMonth);
      const inst = baseInst + monthDiff;

      if (inst >= 1 && inst <= tx.totalInstallments) {
        const dateStr = getSafeDate(y, mo, txDay);
        if (dateStr >= startIso && dateStr <= endIso) {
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

const POSTPONED_RECURRENCE_RE = /^postponed:([^:]*):(\d{4}-\d{2})$/;
const SHORT_MONTH_LABELS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

export interface PostponedRecurrenceInfo {
  parentId: string | null;
  originMonth: string; // YYYY-MM
}

export function parsePostponedRecurrence(recurrence?: string): PostponedRecurrenceInfo | null {
  if (!recurrence || typeof recurrence !== 'string') return null;
  const match = POSTPONED_RECURRENCE_RE.exec(recurrence.trim());
  if (!match) return null;
  return {
    parentId: match[1] ? match[1] : null,
    originMonth: match[2],
  };
}

export function buildPostponedRecurrence(parentId: string | null, originMonth: string): string {
  return `postponed:${parentId ?? ''}:${originMonth}`;
}

export function shiftDateByMonths(isoDate: string, monthsDelta: number): string {
  if (!isoDate || typeof isoDate !== 'string') return isoDate;
  const clean = isoDate.split('T')[0];
  const parts = clean.split('-');
  if (parts.length < 3) return isoDate;
  const year = parseInt(parts[0], 10);
  const monthIdx = parseInt(parts[1], 10) - 1;
  const day = parseInt(parts[2], 10);
  if (isNaN(year) || isNaN(monthIdx) || isNaN(day)) return isoDate;
  const totalMonths = year * 12 + monthIdx + monthsDelta;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonthIdx = ((totalMonths % 12) + 12) % 12;
  const maxDay = new Date(targetYear, targetMonthIdx + 1, 0).getDate();
  const safeDay = Math.min(day, maxDay);
  return `${targetYear}-${String(targetMonthIdx + 1).padStart(2, '0')}-${String(safeDay).padStart(2, '0')}`;
}

export function formatMonthShortYear(isoDateOrMonth: string): string {
  if (!isoDateOrMonth || typeof isoDateOrMonth !== 'string') return '';
  const parts = isoDateOrMonth.split('T')[0].split('-');
  if (parts.length < 2) return isoDateOrMonth;
  const year = parseInt(parts[0], 10);
  const monthIdx = parseInt(parts[1], 10) - 1;
  if (isNaN(year) || isNaN(monthIdx) || monthIdx < 0 || monthIdx > 11) return isoDateOrMonth;
  return `${SHORT_MONTH_LABELS[monthIdx]}/${String(year).slice(-2)}`;
}

/**
 * Expande ocorrências no intervalo [start, end] em O(N) e remove projeções virtuais
 * caso já exista um lançamento concreto vinculado à mesma série (recurrence === tx.id)
 * ou um adiamento registrado para aquele mês de origem (`postponed:<parentId>:<YYYY-MM>`).
 */
export function expandAndDeduplicateOccurrences(
  items: Transaction[],
  start: Date,
  end: Date
): Transaction[] {
  const result: Transaction[] = [];
  const concreteDayKeys = new Set<string>();
  const concreteMonthKeys = new Set<string>();

  for (const tx of items) {
    // Registra adiamentos de séries mesmo quando a nova data está fora da janela [start, end]
    if (!tx.originalDate && tx.recurrence) {
      const postponed = parsePostponedRecurrence(tx.recurrence);
      if (postponed?.parentId) {
        concreteMonthKeys.add(`${postponed.parentId}|${postponed.originMonth}`);
      }
    }
    result.push(...getOccurrences(tx, start, end));
  }

  for (const tx of result) {
    if (!tx.originalDate && tx.recurrence) {
      // Itens adiados só suprimem o mês de origem (já registrado acima), nunca o mês destino
      if (parsePostponedRecurrence(tx.recurrence)) continue;
      concreteDayKeys.add(`${tx.recurrence}|${tx.date}`);
      concreteMonthKeys.add(`${tx.recurrence}|${tx.date.substring(0, 7)}`);
    }
  }

  if (concreteDayKeys.size === 0 && concreteMonthKeys.size === 0) return result;

  return result.filter((tx) => {
    if (!tx.originalDate) return true;
    const isWeekly = tx.recurrence === 'semanal';
    const lookupKey = isWeekly
      ? `${tx.id}|${tx.date}`
      : `${tx.id}|${tx.date.substring(0, 7)}`;
    return isWeekly ? !concreteDayKeys.has(lookupKey) : !concreteMonthKeys.has(lookupKey);
  });
}

function getEarliestStartDate(items: Transaction[], maxEnd: Date): Date | null {
  let minIso: string | null = null;
  for (const tx of items) {
    if (!tx?.date || typeof tx.date !== 'string') continue;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(tx.date)) continue;
    if (!minIso || tx.date < minIso) {
      minIso = tx.date;
    }
  }
  if (!minIso) return null;

  const [y, m, d] = minIso.split('-').map(Number);
  if (isNaN(y) || isNaN(m) || isNaN(d)) return null;

  // Guarda contra datas corrompidas muito antigas (ex: ano 0001) limitando a 15 anos antes de maxEnd
  const safeMinYear = Math.max(1970, maxEnd.getFullYear() - 15);
  if (y < safeMinYear) {
    return new Date(safeMinYear, 0, 1, 0, 0, 0, 0);
  }
  return new Date(y, m - 1, d, 0, 0, 0, 0);
}

export interface CarryoverResult {
  carryover: number;
  previousIncome: number;
  previousExpense: number;
}

/**
 * Calcula o saldo remanescente dos meses/períodos estritamente anteriores a `periodStart`:
 * receitas vencidas/recebidas anteriores menos faturas/despesas anteriores.
 */
export function calculatePreviousMonthsCarryover(
  incomes: Transaction[],
  expenses: Transaction[],
  periodStart: Date,
  referenceDateStr?: string
): CarryoverResult {
  if (isNaN(periodStart.getTime())) {
    return { carryover: 0, previousIncome: 0, previousExpense: 0 };
  }

  const prevEnd = new Date(
    periodStart.getFullYear(),
    periodStart.getMonth(),
    periodStart.getDate() - 1,
    23,
    59,
    59,
    999
  );
  const earliest = getEarliestStartDate([...incomes, ...expenses], prevEnd);
  if (!earliest || earliest > prevEnd) {
    return { carryover: 0, previousIncome: 0, previousExpense: 0 };
  }

  const todayIso = referenceDateStr || getLocalISODate();
  const prevIncomes = expandAndDeduplicateOccurrences(incomes, earliest, prevEnd);
  const prevExpenses = expandAndDeduplicateOccurrences(expenses, earliest, prevEnd);

  const previousIncome = Number(
    prevIncomes
      .filter((tx) => isIncomeDue(tx, todayIso))
      .reduce((acc, tx) => acc + (tx.amount || 0), 0)
      .toFixed(2)
  );

  const previousExpense = Number(
    prevExpenses
      .reduce((acc, tx) => acc + (tx.amount || 0), 0)
      .toFixed(2)
  );

  return {
    carryover: Number((previousIncome - previousExpense).toFixed(2)),
    previousIncome,
    previousExpense,
  };
}

/**
 * Calcula o valor real em Caixa hoje:
 * todas as receitas vencidas até hoje (`tx.date <= today`) ou marcadas como recebidas antecipadamente (`isPaid === true`)
 * menos todas as faturas/despesas já marcadas como PAGAS (até hoje ou pagas antecipadamente).
 */
export function calculateCurrentCashBalance(
  incomes: Transaction[],
  expenses: Transaction[],
  referenceDate: Date = new Date()
): number {
  if (incomes.length === 0 && expenses.length === 0) return 0;

  const todayEnd = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
    23,
    59,
    59,
    999
  );
  const todayIso = getLocalISODate(referenceDate);
  const earliest = getEarliestStartDate([...incomes, ...expenses], todayEnd);

  let totalReceivedIncome = 0;
  let totalPaidExpense = 0;

  if (earliest && earliest <= todayEnd) {
    const incomesUpToToday = expandAndDeduplicateOccurrences(incomes, earliest, todayEnd);
    totalReceivedIncome += incomesUpToToday
      .filter((tx) => isIncomeDue(tx, todayIso))
      .reduce((acc, tx) => acc + (tx.amount || 0), 0);

    const expensesUpToToday = expandAndDeduplicateOccurrences(expenses, earliest, todayEnd);
    totalPaidExpense += expensesUpToToday
      .filter((tx) => tx.isPaid === true)
      .reduce((acc, tx) => acc + (tx.amount || 0), 0);
  }

  // Receitas futuras já marcadas explicitamente como recebidas antecipadamente entram no caixa real hoje
  for (const tx of incomes) {
    if (tx.type === 'income' && tx.date && tx.date > todayIso && tx.isPaid === true) {
      totalReceivedIncome += tx.amount || 0;
    }
  }

  // Despesas futuras já marcadas como pagas antecipadamente saem do caixa real hoje
  for (const tx of expenses) {
    if (tx.type !== 'income' && tx.date && tx.date > todayIso && tx.isPaid === true) {
      totalPaidExpense += tx.amount || 0;
    }
  }

  return Number((totalReceivedIncome - totalPaidExpense).toFixed(2));
}

export type DueAlertUrgency = 'overdue' | 'today' | 'soon';

export interface DueAlertsResult {
  upcomingBills: DueAlertItem[];
  upcomingIncomes: DueAlertItem[];
}

export interface DueAlertItem extends Transaction {
  diffDays: number;
  urgency: DueAlertUrgency;
}

export interface DueAlertsSummary {
  upcomingBills: DueAlertItem[];
  upcomingIncomes: DueAlertItem[];
}

function computeDiffDays(isoDate: string, todayMidnight: Date): number | null {
  if (!isoDate || typeof isoDate !== 'string') return null;
  const parts = isoDate.split('-');
  if (parts.length < 3) return null;
  const [y, m, d] = parts.map(Number);
  if (isNaN(y) || isNaN(m) || isNaN(d)) return null;
  const target = new Date(y, m - 1, d);
  target.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - todayMidnight.getTime()) / (1000 * 60 * 60 * 24));
}

/**
 * Retorna faturas vencidas elegíveis para adiamento automático conforme a regra
 * configurada pelo usuário (`month_turn` ou `after_days`), limitando a varredura
 * aos últimos 90 dias para não resgatar lançamentos antigos esquecidos.
 */
/**
 * Indica se uma fatura pode ser adiada para o próximo mês.
 * Faturas fixas/recorrentes (aluguel, internet, assinaturas) já se repetem todo mês e não devem ser adiadas.
 */
export function canPostponeExpense(
  tx: Pick<Transaction, 'type' | 'isPaid' | 'isFixed'> | null | undefined
): boolean {
  return Boolean(tx && tx.type !== 'income' && !tx.isPaid && !tx.isFixed);
}

export interface AutoPostponeCandidate {
  tx: Transaction;
  monthsDelta: number;
  targetDate: string;
}

export function getExpensesToAutoPostpone(
  expenses: Transaction[],
  mode: 'off' | 'month_turn' | 'after_days' = 'off',
  afterDays = 5,
  referenceDate: Date = new Date()
): AutoPostponeCandidate[] {
  if (mode === 'off' || !expenses || expenses.length === 0) return [];

  const todayMidnight = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
    0,
    0,
    0,
    0
  );
  const todayEnd = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
    23,
    59,
    59,
    999
  );
  const windowStart = new Date(todayMidnight);
  windowStart.setDate(windowStart.getDate() - 90);

  const todayYear = todayMidnight.getFullYear();
  const todayMonthIdx = todayMidnight.getMonth();
  const todayMonthSerial = todayYear * 12 + todayMonthIdx;
  const safeDays = Math.max(1, Math.min(30, Math.round(Number(afterDays) || 5)));

  const fixedParentIds = new Set(
    expenses.filter((item) => item.isFixed && item.id).map((item) => item.id)
  );
  const occurrences = expandAndDeduplicateOccurrences(expenses, windowStart, todayEnd);
  const candidates: AutoPostponeCandidate[] = [];

  for (const tx of occurrences) {
    if (!canPostponeExpense(tx) || !tx.date) continue;
    if (tx.recurrence && fixedParentIds.has(tx.recurrence)) continue;
    const cleanDate = tx.date.split('T')[0];
    const parts = cleanDate.split('-');
    if (parts.length < 3) continue;
    const y = parseInt(parts[0], 10);
    const mIdx = parseInt(parts[1], 10) - 1;
    const d = parseInt(parts[2], 10);
    if (isNaN(y) || isNaN(mIdx) || isNaN(d)) continue;

    if (mode === 'month_turn') {
      const txMonthSerial = y * 12 + mIdx;
      if (txMonthSerial < todayMonthSerial) {
        const monthsDelta = todayMonthSerial - txMonthSerial;
        const targetDate = shiftDateByMonths(cleanDate, monthsDelta);
        candidates.push({ tx, monthsDelta, targetDate });
      }
      continue;
    }

    // mode === 'after_days'
    const diffDays = computeDiffDays(cleanDate, todayMidnight);
    if (diffDays === null || diffDays > -safeDays) continue;

    let monthsDelta = 1;
    let targetDate = shiftDateByMonths(cleanDate, monthsDelta);
    while (monthsDelta < 6) {
      const targetDiff = computeDiffDays(targetDate, todayMidnight);
      if (targetDiff === null || targetDiff > -safeDays) break;
      monthsDelta += 1;
      targetDate = shiftDateByMonths(cleanDate, monthsDelta);
    }

    candidates.push({ tx, monthsDelta, targetDate });
  }

  return candidates;
}

/**
 * Retorna as receitas que vencem exatamente hoje e ainda não estão marcadas como pagas/recebidas,
 * para que o sistema altere automaticamente seu status para paga (`isPaid: true`).
 */
export function getIncomesDueTodayToAutoPay(
  incomes: Transaction[],
  referenceDate: Date = new Date()
): Transaction[] {
  if (!incomes || incomes.length === 0) return [];
  const todayStart = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
    0,
    0,
    0,
    0
  );
  const todayEnd = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
    23,
    59,
    59,
    999
  );
  const todayIso = getLocalISODate(referenceDate);

  const todayOccurrences = expandAndDeduplicateOccurrences(incomes, todayStart, todayEnd);
  return todayOccurrences.filter((tx) => tx.type === 'income' && tx.date === todayIso && !tx.isPaid);
}

/**
 * Calcula avisos de faturas prestes a vencer/vencendo hoje/atrasadas e receitas prestes a receber/vencendo hoje,
 * inclusive cruzando virada de mês (ex: hoje 30/11 e vencimento em 02/12).
 */
export function getDueAlerts(
  incomes: Transaction[],
  expenses: Transaction[],
  reminderDays = 3,
  referenceDate: Date = new Date()
): DueAlertsSummary {
  const safeReminderDays = Math.max(0, Math.min(60, Math.round(reminderDays)));
  const todayMidnight = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
    0,
    0,
    0,
    0
  );
  const horizonEnd = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate() + safeReminderDays,
    23,
    59,
    59,
    999
  );

  // Busca atrasos recentes (até 180 dias atrás) + janela futura de lembrete
  const lookbackStart = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate() - 180,
    0,
    0,
    0,
    0
  );

  const billOccurrences = expandAndDeduplicateOccurrences(expenses, lookbackStart, horizonEnd);
  const upcomingBills: DueAlertItem[] = [];

  for (const tx of billOccurrences) {
    if (tx.type === 'income' || tx.isPaid) continue;
    const diffDays = computeDiffDays(tx.date, todayMidnight);
    if (diffDays === null || diffDays > safeReminderDays) continue;
    const urgency: DueAlertUrgency = diffDays < 0 ? 'overdue' : diffDays === 0 ? 'today' : 'soon';
    upcomingBills.push({ ...tx, diffDays, urgency });
  }
  upcomingBills.sort((a, b) => a.diffDays - b.diffDays);

  const incomeOccurrences = expandAndDeduplicateOccurrences(incomes, lookbackStart, horizonEnd);
  const upcomingIncomes: DueAlertItem[] = [];

  for (const tx of incomeOccurrences) {
    if (tx.type !== 'income') continue;
    const diffDays = computeDiffDays(tx.date, todayMidnight);
    if (diffDays === null || diffDays > safeReminderDays) continue;

    if (diffDays === 0) {
      // Receita que vence HOJE aparece sempre no aviso (mesmo após marcada como paga automaticamente)
      upcomingIncomes.push({ ...tx, diffDays, urgency: 'today' });
    } else if (diffDays > 0 && !tx.isPaid) {
      // Prestes a receber nos próximos `reminderDays` dias (oculta se o usuário já recebeu antecipadamente)
      upcomingIncomes.push({ ...tx, diffDays, urgency: 'soon' });
    } else if (diffDays < 0 && !tx.isPaid) {
      // Receita vencida em dias anteriores e ainda não marcada como recebida
      upcomingIncomes.push({ ...tx, diffDays, urgency: 'overdue' });
    }
  }
  // Ordena: hoje primeiro, depois prestes a receber (mais próximo), depois vencidas não confirmadas
  const priorityOrder: Record<DueAlertUrgency, number> = { today: 0, soon: 1, overdue: 2 };
  upcomingIncomes.sort((a, b) => {
    if (priorityOrder[a.urgency] !== priorityOrder[b.urgency]) {
      return priorityOrder[a.urgency] - priorityOrder[b.urgency];
    }
    return a.diffDays - b.diffDays;
  });

  return { upcomingBills, upcomingIncomes };
}

export interface InstallmentPayoffSummary {
  seriesId: string;
  baseTx: Transaction;
  seriesRecords: Transaction[];
  allOccurrences: Transaction[];
  paidOccurrences: Transaction[];
  unpaidOccurrences: Transaction[];
  totalInstallments: number;
  paidCount: number;
  unpaidCount: number;
  paidAmount: number;
  remainingAmount: number;
}

const SERIES_OBJECT_ID_RE = /^[a-fA-F0-9]{24}$/;

function isInstallmentSeriesRef(rec: string | undefined): rec is string {
  if (!rec) return false;
  const trimmed = rec.trim();
  return SERIES_OBJECT_ID_RE.test(trimmed) || trimmed.startsWith('series:');
}

/**
 * Calcula o resumo completo de uma compra parcelada para quitação de dívida:
 * parcelas já pagas, parcelas em aberto (concretas + projeções futuras) e saldo devedor restante.
 * Retorna null se o lançamento não for uma compra parcelada (totalInstallments <= 1) ou se não tiver série válida.
 */
export function getInstallmentPayoffSummary(
  targetTx: Transaction,
  allExpenses: Transaction[]
): InstallmentPayoffSummary | null {
  if (!targetTx || targetTx.type === 'income' || targetTx.isFixed) return null;

  const targetPostponed = parsePostponedRecurrence(targetTx.recurrence);
  const seriesId = isInstallmentSeriesRef(targetTx.recurrence)
    ? targetTx.recurrence
    : targetPostponed?.parentId || targetTx.id;
  const seriesRecords = allExpenses.filter(
    (item) =>
      item.type !== 'income' &&
      (item.id === seriesId ||
        item.recurrence === seriesId ||
        parsePostponedRecurrence(item.recurrence)?.parentId === seriesId)
  );

  const baseTx =
    seriesRecords.find((item) => item.id === seriesId) ||
    seriesRecords.find(
      (item) =>
        (item.totalInstallments || 1) > 1 &&
        !isInstallmentSeriesRef(item.recurrence) &&
        !parsePostponedRecurrence(item.recurrence)
    ) ||
    (targetTx.totalInstallments && targetTx.totalInstallments > 1 ? targetTx : null);

  if (!baseTx || !baseTx.totalInstallments || baseTx.totalInstallments <= 1 || !baseTx.date) {
    return null;
  }

  const baseInst = baseTx.currentInstallment || 1;
  const totalInst = baseTx.totalInstallments;
  const monthsForward = Math.max(0, totalInst - baseInst);
  const lastProjectedIso = addMonthsToDateString(baseTx.date, monthsForward);

  const allDates = [baseTx.date, lastProjectedIso, ...seriesRecords.map((r) => r.date)].filter(
    (d): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)
  );
  if (allDates.length === 0) return null;

  allDates.sort();
  const minIso = allDates[0];
  const maxIso = allDates[allDates.length - 1];
  const [minY, minM] = minIso.split('-').map(Number);
  const [maxY, maxM] = maxIso.split('-').map(Number);

  const spanStart = new Date(minY, minM - 1, 1, 0, 0, 0, 0);
  const spanEnd = new Date(maxY, maxM, 0, 23, 59, 59, 999);

  const sourceRecords = seriesRecords.length > 0 ? seriesRecords : [baseTx];
  const allOccurrences = expandAndDeduplicateOccurrences(sourceRecords, spanStart, spanEnd).sort((a, b) =>
    a.date.localeCompare(b.date)
  );

  const paidOccurrences = allOccurrences.filter((o) => o.isPaid === true);
  const unpaidOccurrences = allOccurrences.filter((o) => !o.isPaid);

  const paidAmount = Number(paidOccurrences.reduce((sum, o) => sum + (o.amount || 0), 0).toFixed(2));
  const remainingAmount = Number(unpaidOccurrences.reduce((sum, o) => sum + (o.amount || 0), 0).toFixed(2));

  return {
    seriesId,
    baseTx,
    seriesRecords: sourceRecords,
    allOccurrences,
    paidOccurrences,
    unpaidOccurrences,
    totalInstallments: totalInst,
    paidCount: paidOccurrences.length,
    unpaidCount: unpaidOccurrences.length,
    paidAmount,
    remainingAmount,
  };
}

const PT_MONTHS_FULL = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
] as const;

const PT_MONTHS_SHORT = [
  'Jan',
  'Fev',
  'Mar',
  'Abr',
  'Mai',
  'Jun',
  'Jul',
  'Ago',
  'Set',
  'Out',
  'Nov',
  'Dez',
] as const;

export interface InstallmentRemainingInfo {
  remainingAmount: number;
  paidAmount: number;
  totalAmount: number;
  unpaidCount: number;
  paidCount: number;
  totalInstallments: number;
  progressPercent: number;
}

/**
 * Calcula quanto ainda falta pagar de uma fatura parcelada (valor restante, parcelas em aberto,
 * valor já pago e progresso %). Usa o resumo real da série (`payoffSummary`) quando disponível,
 * ou estima com precisão a partir dos campos da própria parcela (`currentInstallment`, `totalInstallments`, `amount`, `isPaid`).
 */
export function getInstallmentRemainingInfo(
  tx: Pick<
    Transaction,
    'amount' | 'totalAmount' | 'isPaid' | 'isFixed' | 'recurrence' | 'currentInstallment' | 'totalInstallments'
  >,
  payoffSummary?: InstallmentPayoffSummary | null,
): InstallmentRemainingInfo | null {
  if (!tx || tx.isFixed) return null;
  if (!tx.totalInstallments || tx.totalInstallments <= 1) return null;

  const isSettled = typeof tx.recurrence === 'string' && tx.recurrence.toLowerCase() === 'quitado';
  const totalInst = Math.max(2, Math.round(payoffSummary?.totalInstallments || tx.totalInstallments));
  const installmentAmount = Number.isFinite(tx.amount) ? Math.max(0, tx.amount) : 0;

  if (isSettled) {
    const totalAmt = Number(
      (tx.totalAmount && tx.totalAmount > 0 ? tx.totalAmount : installmentAmount * totalInst).toFixed(2)
    );
    return {
      remainingAmount: 0,
      paidAmount: totalAmt,
      totalAmount: totalAmt,
      unpaidCount: 0,
      paidCount: totalInst,
      totalInstallments: totalInst,
      progressPercent: 100,
    };
  }

  if (payoffSummary) {
    const paidCount = Math.max(0, payoffSummary.paidCount);
    const unpaidCount = Math.max(0, payoffSummary.unpaidCount);
    const totalCount = Math.max(1, paidCount + unpaidCount);
    const paidAmount = Number(Math.max(0, payoffSummary.paidAmount).toFixed(2));
    const remainingAmount = Number(Math.max(0, payoffSummary.remainingAmount).toFixed(2));
    const totalAmount = Number((paidAmount + remainingAmount).toFixed(2));
    const progressPercent = Math.min(100, Math.max(0, Math.round((paidCount / totalCount) * 100)));

    return {
      remainingAmount,
      paidAmount,
      totalAmount,
      unpaidCount,
      paidCount,
      totalInstallments: totalInst,
      progressPercent,
    };
  }

  const currentInst = Math.max(1, Math.min(totalInst, Math.round(tx.currentInstallment || 1)));
  // Se a parcela atual já está paga, faltam apenas as futuras (total - current); senão inclui a atual (total - current + 1)
  const unpaidCount = tx.isPaid ? Math.max(0, totalInst - currentInst) : Math.max(0, totalInst - currentInst + 1);
  const paidCount = Math.max(0, totalInst - unpaidCount);
  const remainingAmount = Number((unpaidCount * installmentAmount).toFixed(2));
  const paidAmount = Number((paidCount * installmentAmount).toFixed(2));
  const totalAmount = Number(
    (tx.totalAmount && tx.totalAmount >= paidAmount + remainingAmount
      ? tx.totalAmount
      : paidAmount + remainingAmount
    ).toFixed(2)
  );
  const progressPercent = Math.min(100, Math.max(0, Math.round((paidCount / totalInst) * 100)));

  return {
    remainingAmount,
    paidAmount,
    totalAmount,
    unpaidCount,
    paidCount,
    totalInstallments: totalInst,
    progressPercent,
  };
}

export interface TransactionEndMonthInfo {
  kind: 'installment' | 'fixed' | 'single';
  endDateIso: string | null;
  endMonthShort: string | null;
  endMonthLong: string | null;
  remainingAfterCurrent: number | null;
  headline: string;
  detail: string;
  compactBadge: string;
}

function formatMonthYearFromIso(isoDate: string): { short: string; long: string } | null {
  if (!isoDate || typeof isoDate !== 'string') return null;
  const parts = isoDate.split('-');
  if (parts.length < 2) return null;
  const year = parseInt(parts[0], 10);
  const monthIdx = parseInt(parts[1], 10) - 1;
  if (isNaN(year) || isNaN(monthIdx) || monthIdx < 0 || monthIdx > 11) return null;
  return {
    short: `${PT_MONTHS_SHORT[monthIdx]}/${year}`,
    long: `${PT_MONTHS_FULL[monthIdx]} de ${year}`,
  };
}

/**
 * Calcula até qual mês/ano uma fatura vai (parcelada, fixa/recorrente ou à vista)
 * para exibição em tooltips e badges de previsão de término.
 */
export function getTransactionEndMonthInfo(
  tx: Pick<Transaction, 'date' | 'isFixed' | 'recurrence' | 'currentInstallment' | 'totalInstallments'>,
): TransactionEndMonthInfo | null {
  if (!tx) return null;

  if (tx.recurrence && tx.recurrence.toLowerCase() === 'quitado') {
    const formatted = formatMonthYearFromIso(tx.date);
    if (!formatted) return null;
    return {
      kind: 'single',
      endDateIso: tx.date,
      endMonthShort: formatted.short,
      endMonthLong: formatted.long,
      remainingAfterCurrent: 0,
      headline: `Parcelamento quitado (${formatted.long})`,
      detail: 'Dívida encerrada antecipadamente',
      compactBadge: 'Quitado',
    };
  }

  if (tx.totalInstallments && tx.totalInstallments > 1) {
    const total = Math.max(1, Math.round(tx.totalInstallments));
    const current = Math.max(1, Math.min(total, Math.round(tx.currentInstallment || 1)));
    const remainingAfterCurrent = Math.max(0, total - current);
    const endDateIso = addMonthsToDateString(tx.date, remainingAfterCurrent);
    const formatted = formatMonthYearFromIso(endDateIso);
    if (!formatted) return null;

    if (remainingAfterCurrent === 0) {
      return {
        kind: 'installment',
        endDateIso,
        endMonthShort: formatted.short,
        endMonthLong: formatted.long,
        remainingAfterCurrent: 0,
        headline: `Termina em ${formatted.long}`,
        detail: `Última parcela (${current}/${total})`,
        compactBadge: `Última · ${formatted.short}`,
      };
    }

    return {
      kind: 'installment',
      endDateIso,
      endMonthShort: formatted.short,
      endMonthLong: formatted.long,
      remainingAfterCurrent,
      headline: `Vai até ${formatted.long}`,
      detail: `Parcela ${current}/${total} · ${
        remainingAfterCurrent === 1 ? 'falta 1 mês' : `faltam ${remainingAfterCurrent} meses`
      }`,
      compactBadge: `Até ${formatted.short}`,
    };
  }

  if (tx.isFixed) {
    const freqLabel =
      tx.recurrence === 'semanal'
        ? 'Recorrência semanal'
        : tx.recurrence === 'anual'
          ? 'Recorrência anual'
          : 'Recorrência mensal';

    return {
      kind: 'fixed',
      endDateIso: null,
      endMonthShort: null,
      endMonthLong: null,
      remainingAfterCurrent: null,
      headline: 'Fatura recorrente (sem mês de término)',
      detail: freqLabel,
      compactBadge: 'Sem término',
    };
  }

  const formatted = formatMonthYearFromIso(tx.date);
  if (!formatted) return null;

  return {
    kind: 'single',
    endDateIso: tx.date,
    endMonthShort: formatted.short,
    endMonthLong: formatted.long,
    remainingAfterCurrent: 0,
    headline: `Vai até ${formatted.long}`,
    detail: 'Pagamento único (à vista)',
    compactBadge: `Até ${formatted.short}`,
  };
}
