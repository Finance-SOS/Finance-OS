import { useState, useCallback } from 'react';
import type { ViewMode } from '../components/Header';
import { getLocalISODate } from '../lib/utils';

export const MONTHS = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

export function useAppPeriod() {
  const [viewMode, setViewMode] = useState<ViewMode>('month');
  const [customStartDate, setCustomStartDate] = useState(getLocalISODate());
  const [customEndDate, setCustomEndDate] = useState(getLocalISODate());
  const [selectedMonth, setSelectedMonth] = useState(() => new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState(() => new Date().getFullYear());

  const handlePrevMonth = useCallback(() => {
    setSelectedMonth((prevMonth) => {
      if (prevMonth === 0) {
        setSelectedYear((prevYear) => prevYear - 1);
        return 11;
      }
      return prevMonth - 1;
    });
  }, []);

  const handleNextMonth = useCallback(() => {
    setSelectedMonth((prevMonth) => {
      if (prevMonth === 11) {
        setSelectedYear((prevYear) => prevYear + 1);
        return 0;
      }
      return prevMonth + 1;
    });
  }, []);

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
    handlePrevMonth,
    handleNextMonth,
    handleResetToCurrentMonth,
    resetPeriod,
  };
}
