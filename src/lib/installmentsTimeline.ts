import { Transaction } from '../types';
import {
  addMonthsToDateString,
  expandAndDeduplicateOccurrences,
  getTransactionEndMonthInfo,
  parsePostponedRecurrence,
} from './dateUtils';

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

export interface ActiveInstallmentSummary {
  id: string;
  description: string;
  category: string;
  installmentAmount: number;
  currentInstallment: number;
  totalInstallments: number;
  remainingInstallments: number;
  remainingAmount: number;
  endMonthKey: string;
  endMonthShort: string;
  endMonthLong: string;
  progressPercent: number;
}

export interface MonthlyCommitmentPoint {
  monthKey: string;
  monthLabel: string;
  monthShortYear: string;
  fullLabel: string;
  installmentsTotal: number;
  fixedTotal: number;
  totalCommitted: number;
  endingCount: number;
  endingAmount: number;
  endingDescriptions: string[];
}

export interface NextReliefMonthSummary {
  monthKey: string;
  monthLabel: string;
  monthShortYear: string;
  fullLabel: string;
  freedAmount: number;
  endingCount: number;
  endingDescriptions: string[];
}

export interface InstallmentsTimelineReport {
  points: MonthlyCommitmentPoint[];
  activeInstallments: ActiveInstallmentSummary[];
  totalRemainingDebt: number;
  currentMonthInstallmentsTotal: number;
  currentMonthFixedTotal: number;
  currentMonthTotalCommitted: number;
  hasAnyFixedExpenses: boolean;
  hasAnyActiveInstallments: boolean;
  nextReliefMonth: NextReliefMonthSummary | null;
}

const NON_SERIES_RECURRENCES = new Set(['mensal', 'semanal', 'anual', 'quitado']);
const MAX_INSTALLMENTS_SAFETY_CAP = 600;

function isSettledRecurrence(recurrence?: string): boolean {
  return typeof recurrence === 'string' && recurrence.toLowerCase() === 'quitado';
}

function roundCurrency(value: number): number {
  return Number((Number.isFinite(value) ? value : 0).toFixed(2));
}

function formatMonthMeta(year: number, monthIndex: number) {
  const safeMonth = ((monthIndex % 12) + 12) % 12;
  const monthKey = `${year}-${String(safeMonth + 1).padStart(2, '0')}`;
  const shortName = PT_MONTHS_SHORT[safeMonth];
  const fullName = PT_MONTHS_FULL[safeMonth];
  return {
    monthKey,
    monthLabel: `${shortName}/${String(year).slice(-2)}`,
    monthShortYear: `${shortName}/${year}`,
    fullLabel: `${fullName} de ${year}`,
  };
}

function parseIsoYearMonth(isoDate: string): { year: number; monthIndex: number } | null {
  if (!isoDate || typeof isoDate !== 'string') return null;
  const parts = isoDate.split('-');
  if (parts.length < 2) return null;
  const year = parseInt(parts[0], 10);
  const monthIndex = parseInt(parts[1], 10) - 1;
  if (isNaN(year) || isNaN(monthIndex) || monthIndex < 0 || monthIndex > 11) return null;
  return { year, monthIndex };
}

function getCanonicalSeriesId(tx: Transaction): string {
  const postponed = parsePostponedRecurrence(tx.recurrence);
  if (postponed) {
    return postponed.parentId || tx.id;
  }
  if (
    tx.recurrence &&
    tx.recurrence !== tx.id &&
    !NON_SERIES_RECURRENCES.has(tx.recurrence.toLowerCase())
  ) {
    return tx.recurrence;
  }
  return tx.id;
}

function isFixedOccurrence(tx: Transaction, parentById: Map<string, Transaction>): boolean {
  if (isSettledRecurrence(tx.recurrence)) return false;
  if (parsePostponedRecurrence(tx.recurrence)) return false;
  if (tx.isFixed) return true;
  if (
    tx.recurrence &&
    tx.recurrence !== tx.id &&
    !NON_SERIES_RECURRENCES.has(tx.recurrence.toLowerCase())
  ) {
    const parent = parentById.get(tx.recurrence);
    if (parent?.isFixed) return true;
  }
  return false;
}

function isInstallmentOccurrence(tx: Transaction, parentById: Map<string, Transaction>): boolean {
  if (isSettledRecurrence(tx.recurrence)) return false;
  if (isFixedOccurrence(tx, parentById)) return false;
  return Boolean(tx.totalInstallments && tx.totalInstallments > 1);
}

/**
 * Projeta os compromissos futuros (parcelamentos + despesas fixas/recorrentes) nos próximos
 * `horizonMonths` meses a partir de `(startYear, startMonth)` (mês 0-indexado), identificando
 * quando cada parcelamento termina e quanto de orçamento mensal será liberado.
 */
export function buildInstallmentsTimeline(
  allExpenses: Transaction[],
  startYear: number,
  startMonth: number,
  horizonMonths = 12
): InstallmentsTimelineReport {
  const safeHorizon = Math.max(1, Math.min(60, Math.round(horizonMonths || 12)));
  const expenses = Array.isArray(allExpenses)
    ? allExpenses.filter((tx) => tx && tx.type !== 'income' && typeof tx.date === 'string')
    : [];

  const parentById = new Map<string, Transaction>();
  for (const tx of expenses) {
    if (tx.id) parentById.set(tx.id, tx);
  }

  // 1. Pré-inicializa os pontos mensais no horizonte [startMonth .. startMonth + safeHorizon - 1]
  const points: MonthlyCommitmentPoint[] = [];
  const pointsByKey = new Map<string, MonthlyCommitmentPoint>();

  for (let i = 0; i < safeHorizon; i++) {
    const cursor = new Date(startYear, startMonth + i, 1);
    const meta = formatMonthMeta(cursor.getFullYear(), cursor.getMonth());
    const point: MonthlyCommitmentPoint = {
      monthKey: meta.monthKey,
      monthLabel: meta.monthLabel,
      monthShortYear: meta.monthShortYear,
      fullLabel: meta.fullLabel,
      installmentsTotal: 0,
      fixedTotal: 0,
      totalCommitted: 0,
      endingCount: 0,
      endingAmount: 0,
      endingDescriptions: [],
    };
    points.push(point);
    pointsByKey.set(meta.monthKey, point);
  }

  const horizonStart = new Date(startYear, startMonth, 1, 0, 0, 0, 0);
  const horizonEnd = new Date(startYear, startMonth + safeHorizon, 0, 23, 59, 59, 999);

  if (expenses.length === 0) {
    return {
      points,
      activeInstallments: [],
      totalRemainingDebt: 0,
      currentMonthInstallmentsTotal: 0,
      currentMonthFixedTotal: 0,
      currentMonthTotalCommitted: 0,
      hasAnyFixedExpenses: false,
      hasAnyActiveInstallments: false,
      nextReliefMonth: null,
    };
  }

  // 2. Expande e deduplica todas as despesas no horizonte do gráfico (sem dupla contagem)
  const horizonOccurrences = expandAndDeduplicateOccurrences(expenses, horizonStart, horizonEnd);
  let hasAnyFixedExpenses = false;

  for (const occ of horizonOccurrences) {
    const monthKey = occ.date.substring(0, 7);
    const bucket = pointsByKey.get(monthKey);
    if (!bucket) continue;

    const amount = Number(occ.amount) || 0;

    if (isFixedOccurrence(occ, parentById)) {
      hasAnyFixedExpenses = true;
      bucket.fixedTotal += amount;
    } else if (isInstallmentOccurrence(occ, parentById)) {
      bucket.installmentsTotal += amount;
      const totalInst = Math.max(1, Math.round(occ.totalInstallments || 1));
      const currentInst = Math.max(1, Math.round(occ.currentInstallment || 1));
      if (currentInst === totalInst) {
        bucket.endingCount += 1;
        bucket.endingAmount += amount;
        bucket.endingDescriptions.push(occ.description || 'Parcelamento');
      }
    }
  }

  for (const point of points) {
    point.installmentsTotal = roundCurrency(point.installmentsTotal);
    point.fixedTotal = roundCurrency(point.fixedTotal);
    point.totalCommitted = roundCurrency(point.installmentsTotal + point.fixedTotal);
    point.endingAmount = roundCurrency(point.endingAmount);
  }

  // 3. Expande somente séries parceladas até a última parcela existente (mesmo além do horizonte de 6/12m)
  const installmentSources = expenses.filter((tx) => {
    if (isSettledRecurrence(tx.recurrence)) return false;
    if (isFixedOccurrence(tx, parentById)) return false;
    if (tx.totalInstallments && tx.totalInstallments > 1) return true;
    const parent = tx.recurrence ? parentById.get(tx.recurrence) : undefined;
    return Boolean(
      parent &&
        !isSettledRecurrence(parent.recurrence) &&
        !parent.isFixed &&
        parent.totalInstallments &&
        parent.totalInstallments > 1
    );
  });

  let maxInstallmentEnd = horizonEnd;
  for (const tx of installmentSources) {
    if (!tx.totalInstallments || tx.totalInstallments <= 1) continue;
    const total = Math.min(MAX_INSTALLMENTS_SAFETY_CAP, Math.max(1, Math.round(tx.totalInstallments)));
    const current = Math.max(1, Math.min(total, Math.round(tx.currentInstallment || 1)));
    const endIso = addMonthsToDateString(tx.date, Math.max(0, total - current));
    const parsed = parseIsoYearMonth(endIso);
    if (!parsed) continue;
    const candidateEnd = new Date(parsed.year, parsed.monthIndex + 1, 0, 23, 59, 59, 999);
    if (candidateEnd > maxInstallmentEnd) {
      maxInstallmentEnd = candidateEnd;
    }
  }

  const allFutureInstallmentOccs =
    installmentSources.length > 0
      ? expandAndDeduplicateOccurrences(installmentSources, horizonStart, maxInstallmentEnd).filter((occ) =>
          isInstallmentOccurrence(occ, parentById)
        )
      : [];

  // Agrupa por série canônica para evitar duplicação entre registro pai e parcelas concretas
  const seriesMap = new Map<string, Transaction[]>();
  for (const occ of allFutureInstallmentOccs) {
    const seriesId = getCanonicalSeriesId(occ);
    const list = seriesMap.get(seriesId);
    if (list) {
      list.push(occ);
    } else {
      seriesMap.set(seriesId, [occ]);
    }
  }

  const activeInstallments: ActiveInstallmentSummary[] = [];

  for (const [seriesId, occs] of seriesMap.entries()) {
    occs.sort((a, b) => {
      const dateCmp = a.date.localeCompare(b.date);
      if (dateCmp !== 0) return dateCmp;
      return (a.currentInstallment || 1) - (b.currentInstallment || 1);
    });

    const firstOcc = occs[0];
    const lastOcc = occs[occs.length - 1];
    const totalInstallments = Math.max(
      1,
      Math.round(firstOcc.totalInstallments || lastOcc.totalInstallments || 1)
    );
    const currentInstallment = Math.max(
      1,
      Math.min(totalInstallments, Math.round(firstOcc.currentInstallment || 1))
    );

    const endInfo = getTransactionEndMonthInfo({
      date: firstOcc.date,
      isFixed: false,
      recurrence: firstOcc.recurrence,
      currentInstallment,
      totalInstallments,
    });

    const fallbackEndParsed = parseIsoYearMonth(lastOcc.date);
    const fallbackMeta = fallbackEndParsed
      ? formatMonthMeta(fallbackEndParsed.year, fallbackEndParsed.monthIndex)
      : formatMonthMeta(startYear, startMonth);

    const endMonthKey = endInfo?.endDateIso
      ? endInfo.endDateIso.substring(0, 7)
      : fallbackMeta.monthKey;
    const endMonthShort = endInfo?.endMonthShort || fallbackMeta.monthShortYear;
    const endMonthLong = endInfo?.endMonthLong || fallbackMeta.fullLabel;

    const unpaidOccs = occs.filter((o) => !o.isPaid);
    const remainingInstallments = unpaidOccs.length;
    const remainingAmount = roundCurrency(
      unpaidOccs.reduce((sum, o) => sum + (Number(o.amount) || 0), 0)
    );
    const installmentAmount = roundCurrency(Number(firstOcc.amount) || 0);
    const progressPercent = Math.min(
      100,
      Math.max(0, Math.round((currentInstallment / totalInstallments) * 100))
    );

    activeInstallments.push({
      id: seriesId,
      description: firstOcc.description || 'Parcelamento',
      category: firstOcc.category || 'outros',
      installmentAmount,
      currentInstallment,
      totalInstallments,
      remainingInstallments,
      remainingAmount,
      endMonthKey,
      endMonthShort,
      endMonthLong,
      progressPercent,
    });
  }

  // Ordena pelo término mais próximo primeiro; desempata por maior valor mensal
  activeInstallments.sort((a, b) => {
    const endCmp = a.endMonthKey.localeCompare(b.endMonthKey);
    if (endCmp !== 0) return endCmp;
    if (b.installmentAmount !== a.installmentAmount) {
      return b.installmentAmount - a.installmentAmount;
    }
    return a.description.localeCompare(b.description);
  });

  const totalRemainingDebt = roundCurrency(
    activeInstallments.reduce((sum, item) => sum + item.remainingAmount, 0)
  );

  // 4. Próximo mês de alívio (primeiro mês em que >= 1 parcelamento termina e libera orçamento no mês seguinte)
  let nextReliefMonth: NextReliefMonthSummary | null = null;
  const firstEndingPoint = points.find((p) => p.endingCount > 0);

  if (firstEndingPoint) {
    nextReliefMonth = {
      monthKey: firstEndingPoint.monthKey,
      monthLabel: firstEndingPoint.monthLabel,
      monthShortYear: firstEndingPoint.monthShortYear,
      fullLabel: firstEndingPoint.fullLabel,
      freedAmount: firstEndingPoint.endingAmount,
      endingCount: firstEndingPoint.endingCount,
      endingDescriptions: [...firstEndingPoint.endingDescriptions],
    };
  } else if (activeInstallments.length > 0) {
    const soonestKey = activeInstallments[0].endMonthKey;
    const endingTogether = activeInstallments.filter((item) => item.endMonthKey === soonestKey);
    const parsed = parseIsoYearMonth(`${soonestKey}-01`);
    const meta = parsed
      ? formatMonthMeta(parsed.year, parsed.monthIndex)
      : {
          monthKey: soonestKey,
          monthLabel: activeInstallments[0].endMonthShort,
          monthShortYear: activeInstallments[0].endMonthShort,
          fullLabel: activeInstallments[0].endMonthLong,
        };

    nextReliefMonth = {
      monthKey: meta.monthKey,
      monthLabel: meta.monthLabel,
      monthShortYear: meta.monthShortYear,
      fullLabel: meta.fullLabel,
      freedAmount: roundCurrency(
        endingTogether.reduce((sum, item) => sum + item.installmentAmount, 0)
      ),
      endingCount: endingTogether.length,
      endingDescriptions: endingTogether.map((item) => item.description),
    };
  }

  const firstPoint = points[0];

  return {
    points,
    activeInstallments,
    totalRemainingDebt,
    currentMonthInstallmentsTotal: firstPoint?.installmentsTotal ?? 0,
    currentMonthFixedTotal: firstPoint?.fixedTotal ?? 0,
    currentMonthTotalCommitted: firstPoint?.totalCommitted ?? 0,
    hasAnyFixedExpenses,
    hasAnyActiveInstallments: activeInstallments.length > 0,
    nextReliefMonth,
  };
}
