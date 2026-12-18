import { useState, useCallback, useEffect } from 'react';
import type { ViewMode } from '../components/Header';
import { getLocalISODate } from '../lib/utils';
import { getPublicPageFromPath } from '../lib/adsense';

export const MONTHS = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

const PERIOD_STORAGE_KEY = 'finance_os_period_state';
const VALID_VIEW_MODES: readonly ViewMode[] = ['month', '7days', '30days', 'custom'];
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isValidViewMode(value: string | null | undefined): value is ViewMode {
  return typeof value === 'string' && (VALID_VIEW_MODES as readonly string[]).includes(value);
}

function isValidIsoDateParam(value: string | null | undefined): value is string {
  if (!value || !ISO_DATE_RE.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

function readInitialPeriod(): {
  viewMode: ViewMode;
  month: number;
  year: number;
  customStartDate: string;
  customEndDate: string;
} {
  const now = new Date();
  const today = getLocalISODate(now);
  const fallback = {
    viewMode: 'month' as ViewMode,
    month: now.getMonth(),
    year: now.getFullYear(),
    customStartDate: today,
    customEndDate: today,
  };

  if (typeof window === 'undefined' || getPublicPageFromPath(window.location.pathname) !== null) {
    return fallback;
  }

  // Suporte único para links antigos com ?view=&month=&year=&from=&to= (limpos da URL em seguida)
  const params = new URLSearchParams(window.location.search);
  const hasUrlPeriodParams =
    params.has('view') || params.has('month') || params.has('year') || params.has('from') || params.has('to');

  if (hasUrlPeriodParams) {
    const rawView = params.get('view');
    const rawMonth = params.get('month');
    const rawYear = params.get('year');
    const rawFrom = params.get('from');
    const rawTo = params.get('to');

    const viewMode = isValidViewMode(rawView) ? rawView : fallback.viewMode;
    let month = fallback.month;
    if (rawMonth !== null && /^\d{1,2}$/.test(rawMonth)) {
      const parsedMonth = Number(rawMonth);
      if (parsedMonth >= 1 && parsedMonth <= 12) month = parsedMonth - 1;
    }
    let year = fallback.year;
    if (rawYear !== null && /^\d{4}$/.test(rawYear)) {
      const parsedYear = Number(rawYear);
      if (parsedYear >= 2000 && parsedYear <= 2100) year = parsedYear;
    }

    return {
      viewMode,
      month,
      year,
      customStartDate: isValidIsoDateParam(rawFrom) ? rawFrom : fallback.customStartDate,
      customEndDate: isValidIsoDateParam(rawTo) ? rawTo : fallback.customEndDate,
    };
  }

  try {
    const stored = sessionStorage.getItem(PERIOD_STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored) as {
        viewMode?: string;
        month?: number;
        year?: number;
        customStartDate?: string;
        customEndDate?: string;
      };
      const month =
        typeof parsed.month === 'number' && Number.isInteger(parsed.month) && parsed.month >= 0 && parsed.month <= 11
          ? parsed.month
          : fallback.month;
      const year =
        typeof parsed.year === 'number' && Number.isInteger(parsed.year) && parsed.year >= 2000 && parsed.year <= 2100
          ? parsed.year
          : fallback.year;
      return {
        viewMode: isValidViewMode(parsed.viewMode) ? parsed.viewMode : fallback.viewMode,
        month,
        year,
        customStartDate: isValidIsoDateParam(parsed.customStartDate)
          ? parsed.customStartDate
          : fallback.customStartDate,
        customEndDate: isValidIsoDateParam(parsed.customEndDate)
          ? parsed.customEndDate
          : fallback.customEndDate,
      };
    }
  } catch {
    // ignora erro de storage
  }

  return fallback;
}

export function useAppPeriod() {
  const [viewMode, setViewMode] = useState<ViewMode>(() => readInitialPeriod().viewMode);
  const [customStartDate, setCustomStartDate] = useState(() => readInitialPeriod().customStartDate);
  const [customEndDate, setCustomEndDate] = useState(() => readInitialPeriod().customEndDate);
  const [monthYear, setMonthYearState] = useState<{ month: number; year: number }>(() => {
    const initial = readInitialPeriod();
    return { month: initial.month, year: initial.year };
  });

  const selectedMonth = monthYear.month;
  const selectedYear = monthYear.year;

  // Mantém a barra de endereços limpa (sem ?view=&month=&year=&from=&to=) e persiste em sessionStorage
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (getPublicPageFromPath(window.location.pathname) !== null) return;

    try {
      sessionStorage.setItem(
        PERIOD_STORAGE_KEY,
        JSON.stringify({
          viewMode,
          month: selectedMonth,
          year: selectedYear,
          customStartDate,
          customEndDate,
        })
      );
    } catch {
      // ignora erro de storage
    }

    const params = new URLSearchParams(window.location.search);
    const periodKeys = ['view', 'month', 'year', 'from', 'to'];
    if (periodKeys.some((k) => params.has(k))) {
      periodKeys.forEach((k) => params.delete(k));
      const nextSearch = params.toString();
      const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
      window.history.replaceState(window.history.state, '', nextUrl);
    }
  }, [viewMode, selectedMonth, selectedYear, customStartDate, customEndDate]);

  const setMonthYear = useCallback((month: number, year: number) => {
    const safeMonth = Math.max(0, Math.min(11, Math.trunc(month)));
    const safeYear = Math.max(2000, Math.min(2100, Math.trunc(year)));
    setViewMode('month');
    setMonthYearState({ month: safeMonth, year: safeYear });
  }, []);

  const handlePrevMonth = useCallback(() => {
    setMonthYearState((prev) =>
      prev.month === 0
        ? { month: 11, year: Math.max(2000, prev.year - 1) }
        : { month: prev.month - 1, year: prev.year }
    );
  }, []);

  const handleNextMonth = useCallback(() => {
    setMonthYearState((prev) =>
      prev.month === 11
        ? { month: 0, year: Math.min(2100, prev.year + 1) }
        : { month: prev.month + 1, year: prev.year }
    );
  }, []);

  const handleResetToCurrentMonth = useCallback(() => {
    const now = new Date();
    setMonthYearState({ month: now.getMonth(), year: now.getFullYear() });
  }, []);

  const resetPeriod = useCallback(() => {
    const now = new Date();
    const today = getLocalISODate(now);
    setMonthYearState({ month: now.getMonth(), year: now.getFullYear() });
    setViewMode('month');
    setCustomStartDate(today);
    setCustomEndDate(today);
    try {
      sessionStorage.removeItem(PERIOD_STORAGE_KEY);
    } catch {
      // ignora
    }
  }, []);

  return {
    viewMode,
    setViewMode,
    customStartDate,
    setCustomStartDate,
    customEndDate,
    setCustomEndDate,
    selectedMonth,
    selectedYear,
    setMonthYear,
    handlePrevMonth,
    handleNextMonth,
    handleResetToCurrentMonth,
    resetPeriod,
  };
}
