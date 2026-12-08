import { useState, useCallback, useEffect } from 'react';
import type { ViewMode } from '../components/Header';
import { getLocalISODate } from '../lib/utils';
import { getPublicPageFromPath } from '../lib/adsense';

export const MONTHS = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

const VALID_VIEW_MODES: readonly ViewMode[] = ['month', '7days', '30days', 'custom'];
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isValidViewMode(value: string | null): value is ViewMode {
  return value !== null && (VALID_VIEW_MODES as readonly string[]).includes(value);
}

function isValidIsoDateParam(value: string | null): value is string {
  if (!value || !ISO_DATE_RE.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

function readPeriodFromUrl(): {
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

  const params = new URLSearchParams(window.location.search);
  const rawView = params.get('view');
  const rawMonth = params.get('month');
  const rawYear = params.get('year');
  const rawFrom = params.get('from');
  const rawTo = params.get('to');

  const viewMode = isValidViewMode(rawView) ? rawView : fallback.viewMode;

  let month = fallback.month;
  if (rawMonth !== null && /^\d{1,2}$/.test(rawMonth)) {
    const parsedMonth = Number(rawMonth);
    if (parsedMonth >= 1 && parsedMonth <= 12) {
      month = parsedMonth - 1;
    }
  }

  let year = fallback.year;
  if (rawYear !== null && /^\d{4}$/.test(rawYear)) {
    const parsedYear = Number(rawYear);
    if (parsedYear >= 2000 && parsedYear <= 2100) {
      year = parsedYear;
    }
  }

  const customStartDate = isValidIsoDateParam(rawFrom) ? rawFrom : fallback.customStartDate;
  const customEndDate = isValidIsoDateParam(rawTo) ? rawTo : fallback.customEndDate;

  return { viewMode, month, year, customStartDate, customEndDate };
}

export function useAppPeriod() {
  const [viewMode, setViewMode] = useState<ViewMode>(() => readPeriodFromUrl().viewMode);
  const [customStartDate, setCustomStartDate] = useState(() => readPeriodFromUrl().customStartDate);
  const [customEndDate, setCustomEndDate] = useState(() => readPeriodFromUrl().customEndDate);
  const [monthYear, setMonthYearState] = useState<{ month: number; year: number }>(() => {
    const initial = readPeriodFromUrl();
    return { month: initial.month, year: initial.year };
  });

  const selectedMonth = monthYear.month;
  const selectedYear = monthYear.year;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (getPublicPageFromPath(window.location.pathname) !== null) return;

    const params = new URLSearchParams(window.location.search);
    const now = new Date();

    if (viewMode === 'month') {
      params.delete('view');
    } else {
      params.set('view', viewMode);
    }

    if (viewMode === 'custom') {
      if (isValidIsoDateParam(customStartDate)) params.set('from', customStartDate);
      if (isValidIsoDateParam(customEndDate)) params.set('to', customEndDate);
    } else {
      params.delete('from');
      params.delete('to');
    }

    if (selectedMonth === now.getMonth() && selectedYear === now.getFullYear()) {
      params.delete('month');
      params.delete('year');
    } else {
      params.set('month', String(selectedMonth + 1));
      params.set('year', String(selectedYear));
    }

    const nextSearch = params.toString();
    const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
    const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;

    if (nextUrl !== currentUrl) {
      window.history.replaceState(window.history.state, '', nextUrl);
    }
  }, [viewMode, selectedMonth, selectedYear, customStartDate, customEndDate]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePopState = () => {
      if (getPublicPageFromPath(window.location.pathname) !== null) return;
      const next = readPeriodFromUrl();
      setViewMode(next.viewMode);
      setMonthYearState({ month: next.month, year: next.year });
      setCustomStartDate(next.customStartDate);
      setCustomEndDate(next.customEndDate);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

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
