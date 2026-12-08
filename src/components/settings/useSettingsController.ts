import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  useSettings,
  CustomCategory,
  CustomAccount,
  usePreferences,
  useSettingsSyncStatus,
  importBackupData,
  resolveCategoryKey,
  getCategoryBudget,
  fetchBudgetsFromDatabase,
  getBudgets,
  saveBudgets,
  saveProfileAuto,
  flushPendingSettingsSync,
} from '../../lib/settings';
import { sanitizeCategoryKeywords } from '../../lib/settings/storage';
import { expandAndDeduplicateOccurrences } from '../../lib/dateUtils';
import { generateClientId, getSessionInfo, clearSession, SessionInfo } from '../../lib/session';
import { Transaction, UserProfile } from '../../types';
import { SettingsTab, PRESET_COLORS } from './settingsConstants';

export interface EditingProfileState {
  name: string;
  avatar: string;
  phone: string;
  bio: string;
  occupation: string;
}

export interface SettingsStatusMessage {
  text: string;
  type: 'success' | 'error';
}

export interface UseSettingsControllerParams {
  transactions?: Transaction[];
  filteredTransactions?: Transaction[];
  onLogout?: () => void;
  propCurrentUser?: UserProfile | null;
  onUpdateUser?: (updatedUser: UserProfile) => void;
  initialTab?: SettingsTab;
  onTabChange?: (tab: SettingsTab) => void;
}

export function useSettingsController({
  transactions = [],
  filteredTransactions = [],
  onLogout,
  propCurrentUser,
  onUpdateUser,
  initialTab = 'perfil',
  onTabChange,
}: UseSettingsControllerParams) {
  const { categories, accounts, saveCategories, saveAccounts } = useSettings();
  const { preferences, updatePreferences } = usePreferences();

  const [activeTab, setActiveTabState] = useState<SettingsTab>(() => initialTab || 'perfil');

  const onTabChangeRef = useRef(onTabChange);
  onTabChangeRef.current = onTabChange;

  const setActiveTab = (tab: SettingsTab) => {
    setActiveTabState(tab);
    onTabChangeRef.current?.(tab);
  };

  useEffect(() => {
    if (initialTab) {
      setActiveTabState(initialTab);
    }
  }, [initialTab]);

  const [editingCats, setEditingCats] = useState<CustomCategory[]>(() => categories);
  const [editingAccs, setEditingAccs] = useState<CustomAccount[]>(() => accounts);
  const [categorySearch, setCategorySearch] = useState('');

  // Icon and Color picker modal states
  const [iconPickerCatId, setIconPickerCatId] = useState<string | null>(null);
  const [colorPickerCatId, setColorPickerCatId] = useState<string | null>(null);

  // Budgets state
  const [budgets, setBudgets] = useState<Record<string, number>>(() => getBudgets());

  const syncStatus = useSettingsSyncStatus();
  const [statusMessage, setStatusMessage] = useState<SettingsStatusMessage | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isEditingCatsOrAccsRef = useRef(false);
  const isEditingProfileRef = useRef(false);
  const profileTypingResetRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastProfileUserIdRef = useRef<string | undefined>(propCurrentUser?.id);

  // Estado compartilhado de edição de perfil
  const [editingProfile, setEditingProfile] = useState<EditingProfileState>(() => ({
    name: propCurrentUser?.name || '',
    avatar: propCurrentUser?.avatar || '',
    phone: propCurrentUser?.phone || '',
    bio: propCurrentUser?.bio || '',
    occupation: propCurrentUser?.occupation || '',
  }));

  useEffect(() => {
    if (!propCurrentUser) return;
    // Não sobrescreve campos enquanto o usuário está digitando (exceto se mudou de conta)
    if (isEditingProfileRef.current && lastProfileUserIdRef.current === propCurrentUser.id) {
      return;
    }
    lastProfileUserIdRef.current = propCurrentUser.id;
    setEditingProfile({
      name: propCurrentUser.name || '',
      avatar: propCurrentUser.avatar || '',
      phone: propCurrentUser.phone || '',
      bio: propCurrentUser.bio || '',
      occupation: propCurrentUser.occupation || '',
    });
  }, [propCurrentUser]);

  // Ao desmontar a tela de Configurações, garante envio imediato de qualquer debounce pendente
  useEffect(() => {
    return () => {
      if (profileTypingResetRef.current) clearTimeout(profileTypingResetRef.current);
      void flushPendingSettingsSync();
    };
  }, []);

  const handleProfileChange = (updates: Partial<EditingProfileState>) => {
    isEditingProfileRef.current = true;
    const next = { ...editingProfile, ...updates };
    setEditingProfile(next);

    if (onUpdateUser && propCurrentUser) {
      onUpdateUser({ ...propCurrentUser, ...next });
    }

    saveProfileAuto(next);

    if (profileTypingResetRef.current) clearTimeout(profileTypingResetRef.current);
    profileTypingResetRef.current = setTimeout(() => {
      isEditingProfileRef.current = false;
    }, 900);
  };

  // Auto-fetch fresh budgets from database on mount and keep in sync with background updates
  useEffect(() => {
    fetchBudgetsFromDatabase()
      .then((dbBudgets) => {
        if (dbBudgets !== null) {
          setBudgets(dbBudgets);
        }
      })
      .catch(() => {});

    const syncBudgets = () => {
      setBudgets(getBudgets());
    };
    const handleStorage = (e: StorageEvent) => {
      if (e.key && !e.key.startsWith('user_budgets') && e.key !== 'user_data') return;
      syncBudgets();
    };
    window.addEventListener('settings-updated', syncBudgets);
    window.addEventListener('session-updated', syncBudgets);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('settings-updated', syncBudgets);
      window.removeEventListener('session-updated', syncBudgets);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  // Session state for active session tab
  const [sessionInfo, setSessionInfo] = useState<SessionInfo>(() => getSessionInfo());

  useEffect(() => {
    if (activeTab !== 'seguranca') return;
    setSessionInfo(getSessionInfo());
    const interval = setInterval(() => {
      setSessionInfo(getSessionInfo());
    }, 1000);
    return () => clearInterval(interval);
  }, [activeTab]);

  const currentUser = useMemo<UserProfile | null>(() => {
    if (propCurrentUser) return propCurrentUser;
    try {
      const s = localStorage.getItem('user_data');
      return s ? (JSON.parse(s) as UserProfile) : null;
    } catch {
      return null;
    }
  }, [propCurrentUser]);

  const confirmTerminateSession = () => {
    setShowLogoutConfirm(false);
    if (onLogout) {
      onLogout();
    } else {
      clearSession('manual');
      window.location.reload();
    }
  };

  const handleTerminateSession = () => {
    setShowLogoutConfirm(true);
  };

  useEffect(() => {
    // Não apaga rascunhos com nome temporariamente vazio enquanto o usuário digita
    if (isEditingCatsOrAccsRef.current) return;
    setEditingCats(categories);
    setEditingAccs(accounts);
  }, [categories, accounts]);

  // Current month expenditure by category for budget monitoring (com deduplicação)
  const currentMonthSpent = useMemo(() => {
    const totals: Record<string, number> = {};

    let txsToUse = filteredTransactions;
    if (!txsToUse || txsToUse.length === 0) {
      const now = new Date();
      const start = new Date(now.getFullYear(), now.getMonth(), 1);
      const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
      txsToUse = expandAndDeduplicateOccurrences(transactions, start, end);
    }

    txsToUse.forEach((tx) => {
      if (tx.type === 'income') return;
      const catKey = resolveCategoryKey(tx.category, editingCats);
      totals[catKey] = (totals[catKey] || 0) + (Number(tx.amount) || 0);
    });

    return totals;
  }, [transactions, filteredTransactions, editingCats]);

  // Total monthly budget vs Total spent
  const budgetSummary = useMemo(() => {
    let totalCeiling = 0;
    let totalSpent = 0;
    editingCats.forEach((cat) => {
      const ceiling = getCategoryBudget(budgets, cat.id, cat.label);
      if (ceiling > 0) {
        totalCeiling += ceiling;
        totalSpent += currentMonthSpent[cat.id] || (cat.label ? currentMonthSpent[cat.label] : 0) || 0;
      }
    });
    return {
      totalCeiling,
      totalSpent,
      remaining: Math.max(0, totalCeiling - totalSpent),
      percentage: totalCeiling > 0 ? Math.min(Math.round((totalSpent / totalCeiling) * 100), 100) : 0,
    };
  }, [budgets, currentMonthSpent, editingCats]);

  const addCategory = () => {
    isEditingCatsOrAccsRef.current = false;
    const id = generateClientId('cat');
    const randomColor = PRESET_COLORS[Math.floor(Math.random() * PRESET_COLORS.length)];
    const newCat: CustomCategory = {
      id,
      label: 'Nova Categoria',
      color: randomColor,
      icon: 'CircleEllipsis',
      keywords: [],
    };
    const nextCats = [newCat, ...editingCats];
    setEditingCats(nextCats);
    saveCategories(nextCats.filter((c) => c.label.trim() !== ''));
  };

  const removeCategory = (id: string) => {
    isEditingCatsOrAccsRef.current = false;
    const nextCats = editingCats.filter((c) => c.id !== id);
    setEditingCats(nextCats);
    saveCategories(nextCats.filter((c) => c.label.trim() !== ''));
    if (id in budgets) {
      const nextBudgets = { ...budgets };
      delete nextBudgets[id];
      setBudgets(nextBudgets);
      saveBudgets(nextBudgets);
    }
  };

  const updateCategory = (id: string, field: keyof CustomCategory, value: string) => {
    const nextCats = editingCats.map((c) => (c.id === id ? { ...c, [field]: value } : c));
    const hasEmptyLabel = nextCats.some((c) => c.label.trim() === '');
    isEditingCatsOrAccsRef.current = hasEmptyLabel;
    setEditingCats(nextCats);
    if (!hasEmptyLabel) {
      saveCategories(nextCats);
    }
  };

  const updateCategoryKeywords = (id: string, keywords: string[]) => {
    const sanitized = sanitizeCategoryKeywords(keywords);
    const nextCats = editingCats.map((c) => (c.id === id ? { ...c, keywords: sanitized } : c));
    const hasEmptyLabel = nextCats.some((c) => c.label.trim() === '');
    isEditingCatsOrAccsRef.current = hasEmptyLabel;
    setEditingCats(nextCats);
    if (!hasEmptyLabel) {
      saveCategories(nextCats);
    }
  };

  const addAccount = (label: string = '') => {
    isEditingCatsOrAccsRef.current = false;
    const id = generateClientId('acc');
    const nextAccs = [...editingAccs, { id, label: label || 'Nova Conta' }];
    setEditingAccs(nextAccs);
    saveAccounts(nextAccs.filter((a) => a.label.trim() !== ''));
  };

  const removeAccount = (id: string) => {
    isEditingCatsOrAccsRef.current = false;
    const nextAccs = editingAccs.filter((a) => a.id !== id);
    setEditingAccs(nextAccs);
    saveAccounts(nextAccs.filter((a) => a.label.trim() !== ''));
  };

  const updateAccount = (id: string, label: string) => {
    const nextAccs = editingAccs.map((a) => (a.id === id ? { ...a, label } : a));
    const hasEmptyLabel = nextAccs.some((a) => a.label.trim() === '');
    isEditingCatsOrAccsRef.current = hasEmptyLabel;
    setEditingAccs(nextAccs);
    if (!hasEmptyLabel) {
      saveAccounts(nextAccs);
    }
  };

  const updateBudget = (catKey: string, value: string) => {
    const num = parseFloat(value);
    const normalizedKey = catKey.trim().toLowerCase();
    const catObj = editingCats.find((c) => c.id === catKey || c.id.toLowerCase() === normalizedKey);
    const updated = { ...budgets };

    delete updated[catKey];
    delete updated[normalizedKey];
    if (catObj?.label) {
      delete updated[catObj.label];
      delete updated[catObj.label.toLowerCase()];
    }
    Object.keys(updated).forEach((k) => {
      if (k.toLowerCase() === normalizedKey) {
        delete updated[k];
      }
    });

    if (!isNaN(num) && num > 0) {
      updated[normalizedKey] = num;
    }
    setBudgets(updated);
    saveBudgets(updated);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (event) => {
      const content = event.target?.result as string;
      if (content) {
        const success = await importBackupData(content);
        if (success) {
          setStatusMessage({
            text: 'Backup importado e sincronizado com sucesso! Recarregando...',
            type: 'success',
          });
          setTimeout(() => window.location.reload(), 1200);
        } else {
          setStatusMessage({
            text: 'Falha ao importar o arquivo de backup. Verifique a formatação do JSON.',
            type: 'error',
          });
        }
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleResetWorkspace = () => {
    // Remove apenas caches locais de dados, preservando tema e sessão se desejado — ou encerra sessão limpa
    const preservedTheme = localStorage.getItem('theme');
    clearSession('manual');
    localStorage.clear();
    if (preservedTheme) localStorage.setItem('theme', preservedTheme);
    setStatusMessage({ text: 'Cache local redefinido! Recarregando...', type: 'success' });
    setTimeout(() => window.location.reload(), 900);
  };

  // Filtered categories
  const filteredCats = useMemo(() => {
    if (!categorySearch.trim()) return editingCats;
    const q = categorySearch.toLowerCase();
    return editingCats.filter(
      (c) =>
        c.label.toLowerCase().includes(q) ||
        (c.keywords || []).some((kw) => kw.toLowerCase().includes(q))
    );
  }, [editingCats, categorySearch]);

  const allAvailableCategoryKeys = useMemo(() => {
    const keys = editingCats.map((c) => c.id);
    Object.keys(budgets).forEach((bKey) => {
      if (budgets[bKey] > 0 && !keys.includes(bKey)) {
        keys.push(bKey);
      }
    });
    return keys;
  }, [editingCats, budgets]);

  const selectedCategoryForColor = editingCats.find((c) => c.id === colorPickerCatId) || null;
  const selectedCategoryForIcon = editingCats.find((c) => c.id === iconPickerCatId) || null;

  const lastSyncedTimeLabel = syncStatus.lastSyncedAt
    ? new Date(syncStatus.lastSyncedAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
    : null;

  const retryPendingSync = () => {
    void flushPendingSettingsSync();
  };

  return {
    preferences,
    updatePreferences,
    activeTab,
    setActiveTab,
    editingCats,
    editingAccs,
    categorySearch,
    setCategorySearch,
    iconPickerCatId,
    setIconPickerCatId,
    colorPickerCatId,
    setColorPickerCatId,
    budgets,
    syncStatus,
    statusMessage,
    showResetConfirm,
    setShowResetConfirm,
    showLogoutConfirm,
    setShowLogoutConfirm,
    fileInputRef,
    editingProfile,
    handleProfileChange,
    sessionInfo,
    currentUser,
    confirmTerminateSession,
    handleTerminateSession,
    currentMonthSpent,
    budgetSummary,
    addCategory,
    removeCategory,
    updateCategory,
    updateCategoryKeywords,
    addAccount,
    removeAccount,
    updateAccount,
    updateBudget,
    handleImportFile,
    handleResetWorkspace,
    filteredCats,
    allAvailableCategoryKeys,
    selectedCategoryForColor,
    selectedCategoryForIcon,
    lastSyncedTimeLabel,
    retryPendingSync,
  };
}
