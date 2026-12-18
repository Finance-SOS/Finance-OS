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

const NAV_STORAGE_KEY = 'finance_os_nav_state';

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

function isValidAppTab(value: string | null | undefined): value is AppTab {
  return typeof value === 'string' && (VALID_APP_TABS as readonly string[]).includes(value);
}

function isValidSettingsTab(value: string | null | undefined): value is SettingsTab {
  return typeof value === 'string' && (VALID_SETTINGS_TABS as readonly string[]).includes(value);
}

function readInitialNavigation(): { tab: AppTab; stab: SettingsTab } {
  const fallback: { tab: AppTab; stab: SettingsTab } = { tab: 'overview', stab: 'perfil' };
  if (typeof window === 'undefined' || getPublicPageFromPath(window.location.pathname) !== null) {
    return fallback;
  }

  // Suporte único para links antigos com ?tab=&stab= (removidos da barra do navegador logo após montar)
  const params = new URLSearchParams(window.location.search);
  const rawTab = params.get('tab');
  const rawStab = params.get('stab');
  if (isValidAppTab(rawTab) || isValidSettingsTab(rawStab)) {
    return {
      tab: isValidAppTab(rawTab) ? rawTab : 'overview',
      stab: isValidSettingsTab(rawStab) ? rawStab : 'perfil',
    };
  }

  try {
    const stored = sessionStorage.getItem(NAV_STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored) as { tab?: string; stab?: string };
      return {
        tab: isValidAppTab(parsed.tab) ? parsed.tab : 'overview',
        stab: isValidSettingsTab(parsed.stab) ? parsed.stab : 'perfil',
      };
    }
  } catch {
    // ignora erro de storage
  }

  return fallback;
}

export function useAppNavigation() {
  const [currentTab, setCurrentTab] = useState<AppTab>(() => readInitialNavigation().tab);
  const [settingsTab, setSettingsTab] = useState<SettingsTab>(() => readInitialNavigation().stab);
  const [tableFilter, setTableFilter] = useState<TableFilterState>(DEFAULT_TABLE_FILTER);

  // Mantém a barra de endereços do navegador limpa (sem ?tab= ou ?stab=) e persiste em sessionStorage
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (getPublicPageFromPath(window.location.pathname) !== null) return;

    try {
      sessionStorage.setItem(NAV_STORAGE_KEY, JSON.stringify({ tab: currentTab, stab: settingsTab }));
    } catch {
      // ignora erro de storage
    }

    const params = new URLSearchParams(window.location.search);
    if (params.has('tab') || params.has('stab')) {
      params.delete('tab');
      params.delete('stab');
      const nextSearch = params.toString();
      const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
      window.history.replaceState(window.history.state, '', nextUrl);
    }
  }, [currentTab, settingsTab]);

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
    try {
      sessionStorage.removeItem(NAV_STORAGE_KEY);
    } catch {
      // ignora
    }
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
