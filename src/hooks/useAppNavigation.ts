import { useState, useCallback, useEffect } from 'react';
import type { AppTab } from '../components/Header';
import type { SettingsTab } from '../components/Settings';
import type { TableFilterState } from '../components/layout/AppMainContent';
import { getPublicPageFromPath } from '../lib/adsense';

const DEFAULT_TABLE_FILTER: TableFilterState = {
  status: 'all',
  category: '',
  folder: '',
};

const VALID_APP_TABS: readonly AppTab[] = [
  'overview',
  'transactions',
  'incomes',
  'planning',
  'savings',
  'settings',
];

const VALID_SETTINGS_TABS: readonly SettingsTab[] = [
  'perfil',
  'aparencia',
  'categorias',
  'contas',
  'orcamentos',
  'seguranca',
  'dados',
];

function isValidAppTab(value: string | null): value is AppTab {
  return value !== null && (VALID_APP_TABS as readonly string[]).includes(value);
}

function isValidSettingsTab(value: string | null): value is SettingsTab {
  return value !== null && (VALID_SETTINGS_TABS as readonly string[]).includes(value);
}

function readNavigationFromUrl(): { tab: AppTab; stab: SettingsTab } {
  if (typeof window === 'undefined' || getPublicPageFromPath(window.location.pathname) !== null) {
    return { tab: 'overview', stab: 'perfil' };
  }
  const params = new URLSearchParams(window.location.search);
  const rawTab = params.get('tab');
  const rawStab = params.get('stab');
  return {
    tab: isValidAppTab(rawTab) ? rawTab : 'overview',
    stab: isValidSettingsTab(rawStab) ? rawStab : 'perfil',
  };
}

export function useAppNavigation() {
  const [currentTab, setCurrentTab] = useState<AppTab>(() => readNavigationFromUrl().tab);
  const [settingsTab, setSettingsTab] = useState<SettingsTab>(() => readNavigationFromUrl().stab);
  const [tableFilter, setTableFilter] = useState<TableFilterState>(DEFAULT_TABLE_FILTER);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (getPublicPageFromPath(window.location.pathname) !== null) return;

    const params = new URLSearchParams(window.location.search);
    if (currentTab === 'overview') {
      params.delete('tab');
    } else {
      params.set('tab', currentTab);
    }

    if (currentTab === 'settings') {
      params.set('stab', settingsTab);
    } else {
      params.delete('stab');
    }

    const nextSearch = params.toString();
    const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
    const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;

    if (nextUrl !== currentUrl) {
      window.history.replaceState(window.history.state, '', nextUrl);
    }
  }, [currentTab, settingsTab]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePopState = () => {
      if (getPublicPageFromPath(window.location.pathname) !== null) return;
      const { tab, stab } = readNavigationFromUrl();
      setCurrentTab(tab);
      setSettingsTab(stab);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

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
    setSettingsTab('perfil');
    setTableFilter(DEFAULT_TABLE_FILTER);
  }, []);

  return {
    currentTab,
    setCurrentTab,
    settingsTab,
    setSettingsTab,
    tableFilter,
    handleNavigateToTransactions,
    handleNavigateToIncomes,
    handleNavigateToPlanning,
    handleNavigateToSettings,
    resetNavigation,
  };
}
