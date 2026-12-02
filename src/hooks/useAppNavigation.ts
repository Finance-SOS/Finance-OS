import { useState, useCallback } from 'react';
import type { AppTab } from '../components/Header';
import type { SettingsTab } from '../components/Settings';
import type { TableFilterState } from '../components/layout/AppMainContent';

const DEFAULT_TABLE_FILTER: TableFilterState = {
  status: 'all',
  category: '',
  folder: '',
};

export function useAppNavigation() {
  const [currentTab, setCurrentTab] = useState<AppTab>('overview');
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('perfil');
  const [tableFilter, setTableFilter] = useState<TableFilterState>(DEFAULT_TABLE_FILTER);

  const handleNavigateToTransactions = useCallback((filters?: TableFilterState) => {
    if (filters) {
      setTableFilter({ ...DEFAULT_TABLE_FILTER, ...filters });
    }
    setCurrentTab('transactions');
  }, []);

  const handleNavigateToIncomes = useCallback(() => {
    setCurrentTab('incomes');
  }, []);

  const handleNavigateToPlanning = useCallback(() => {
    setCurrentTab('planning');
  }, []);

  const handleNavigateToSettings = useCallback((tab: SettingsTab = 'perfil') => {
    setSettingsTab(tab);
    setCurrentTab('settings');
  }, []);

  const resetNavigation = useCallback(() => {
    setCurrentTab('overview');
    setTableFilter(DEFAULT_TABLE_FILTER);
  }, []);

  return {
    currentTab,
    setCurrentTab,
    settingsTab,
    tableFilter,
    handleNavigateToTransactions,
    handleNavigateToIncomes,
    handleNavigateToPlanning,
    handleNavigateToSettings,
    resetNavigation,
  };
}
