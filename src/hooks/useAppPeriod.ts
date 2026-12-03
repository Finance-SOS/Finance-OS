import { useState, useCallback, useEffect } from 'react';
import type { ViewMode } from '../components/Header';
import { getLocalISODate } from '../lib/utils';
import { getPublicPageFromPath } from '../lib/adsense';

export const MONTHS = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

const VALID_VIEW_MODES: readonly ViewMode[] = ['month', '7days', '30days', 'custom'];

function isValidViewMode(value: string | null): value is ViewMode {
  return value !== null && (VALID_VIEW_MODES as readonly string[]).includes(value);
}

function readPeriodFromUrl(): {
  viewMode: ViewMode;
  selectedMonth: number;
  selectedYear: number;
} {
  const now = new Date();
  const fallback = {
    viewMode: 'month' as ViewMode,
    selectedMonth: now.getMonth(),
    selectedYear: now.getFullYear(),
  };

  if (typeof window === 'undefined' || getPublicPageFromPath(window.location.pathname) !== null) {
    return fallback;
  }

  const params = new URLSearchParams(window.location.search);
  const rawView = params.get('view');
  const rawMonth = params.get('month');
  const rawYear = params.get('year');

  const viewMode = isValidViewMode(rawView) ? rawView : fallback.viewMode;

  let selectedMonth = fallback.selectedMonth;
  if (rawMonth !== null && /^\d{1,2}$/.test(rawMonth)) {
    const parsedMonth = Number(rawMonth);
    if (parsedMonth >= 1 && parsedMonth <= 12) {
      selectedMonth = parsedMonth - 1;
    }
  }

  let selectedYear = fallback.selectedYear;
  if (rawYear !== null && /^\d{4}$/.test(rawYear)) {
    const parsedYear = Number(rawYear);
    if (parsedYear >= 2000 && parsedYear <= 2100) {
      selectedYear = parsedYear;
    }
  }

  return { viewMode, selectedMonth, selectedYear };
}

export function useAppPeriod() {
  const [viewMode, setViewMode] = useState<ViewMode>(() => readPeriodFromUrl().viewMode);
  const [customStartDate, setCustomStartDate] = useState(getLocalISODate());
  const [customEndDate, setCustomEndDate] = useState(getLocalISODate());
  const [selectedMonth, setSelectedMonth] = useState(() => readPeriodFromUrl().selectedMonth);
  const [selectedYear, setSelectedYear] = useState(() => readPeriodFromUrl().selectedYear);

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
  }, [viewMode, selectedMonth, selectedYear]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePopState = () => {
      if (getPublicPageFromPath(window.location.pathname) !== null) return;
      const next = readPeriodFromUrl();
      setViewMode(next.viewMode);
      setSelectedMonth(next.selectedMonth);
      setSelectedYear(next.selectedYear);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const setMonthYear = useCallback((month: number, year: number) => {
    const safeMonth = Math.max(0, Math.min(11, Math.trunc(month)));
    const safeYear = Math.max(2000, Math.min(2100, Math.trunc(year)));
    setViewMode('month');
    setSelectedMonth(safeMonth);
    setSelectedYear(safeYear);
  }, []);

  const handlePrevMonth = useCallback(() => {
    if (selectedMonth === 0) {
      setSelectedMonth(11);
      setSelectedYear((prevYear) => prevYear - 1);
    } else {
      setSelectedMonth((prevMonth) => prevMonth - 1);
    }
  }, [selectedMonth]);

  const handleNextMonth = useCallback(() => {
    if (selectedMonth === 11) {
      setSelectedMonth(0);
      setSelectedYear((prevYear) => prevYear + 1);
    } else {
      setSelectedMonth((prevMonth) => prevMonth + 1);
    }
  }, [selectedMonth]);

  const handleResetToCurrentMonth = useCallback(() => {
    const now = new Date();
    setSelectedMonth(now.getMonth());
    setSelectedYear(now.getFullYear());
  }, []);

  const resetPeriod = useCallback(() => {
    const now = new Date();
    setSelectedMonth(now.getMonth());
    setSelectedYear(now.getFullYear());
    setViewMode('month');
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
