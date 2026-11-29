import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  useSettings, 
  CustomCategory, 
  CustomAccount, 
  usePreferences,
  importBackupData,
  resolveCategoryKey,
  getCategoryBudget,
  exportBudgetsToDatabase,
  exportCategoriesToDatabase,
  exportAccountsToDatabase,
  exportPreferencesToDatabase,
  fetchBudgetsFromDatabase,
  getBudgets,
  saveBudgets,
  savePreferences,
  updateUserProfile,
  markSettingDirty
} from '../lib/settings';
import { APP_INFO } from '../lib/constants';
import { expandAndDeduplicateOccurrences } from '../lib/dateUtils';
import { resolveAvatarSrc } from '../lib/avatars';
import { generateClientId, getSessionInfo, clearSession, SessionInfo } from '../lib/session';
import { Transaction, UserProfile } from '../types';
import { 
  SaveIcon, 
  Palette, 
  CreditCard, 
  Target, 
  Database, 
  Layers, 
  ShieldCheck, 
  CheckCircle2, 
  LogOut,
  Loader2,
  AlertCircle
} from 'lucide-react';

import { 
  SettingsTab, 
  PRESET_COLORS, 
  ICON_OPTIONS, 
  COLOR_PALETTE_GROUPS, 
  ACCOUNT_SUGGESTIONS 
} from './settings/settingsConstants';
import { ColorPickerModal } from './settings/ColorPickerModal';
import { IconPickerModal } from './settings/IconPickerModal';
import { AparenciaTab } from './settings/tabs/AparenciaTab';
import { CategoriasTab } from './settings/tabs/CategoriasTab';
import { ContasTab } from './settings/tabs/ContasTab';
import { OrcamentosTab } from './settings/tabs/OrcamentosTab';
import { SegurancaTab } from './settings/tabs/SegurancaTab';
import { DadosTab } from './settings/tabs/DadosTab';
import { PerfilTab } from './settings/tabs/PerfilTab';
import { User } from 'lucide-react';

// Re-exports for backwards compatibility
export { ICON_OPTIONS, COLOR_PALETTE_GROUPS, ACCOUNT_SUGGESTIONS };
export type { SettingsTab };

interface SettingsProps {
  transactions?: Transaction[];
  filteredTransactions?: Transaction[];
  onLogout?: () => void;
  currentUser?: UserProfile | null;
  onUpdateUser?: (updatedUser: UserProfile) => void;
  initialTab?: SettingsTab;
  isDatabaseConnected?: boolean;
}

export function Settings({ 
  transactions = [], 
  filteredTransactions = [], 
  onLogout,
  currentUser: propCurrentUser,
  onUpdateUser,
  initialTab = 'perfil',
  isDatabaseConnected,
}: SettingsProps) {
  const { categories, accounts, saveCategories, saveAccounts } = useSettings();
  const { preferences, updatePreferences } = usePreferences();
  
  const [activeTab, setActiveTab] = useState<SettingsTab>(() => initialTab || 'perfil');

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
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

  const [savedSuccess, setSavedSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isEditingCatsOrAccsRef = useRef(false);
  const isEditingProfileRef = useRef(false);
  const lastProfileUserIdRef = useRef<string | undefined>(propCurrentUser?.id);

  // Estado compartilhado de edição de perfil
  const [editingProfile, setEditingProfile] = useState<{
    name: string;
    avatar: string;
    phone: string;
    bio: string;
    occupation: string;
  }>(() => ({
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

  const profileSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const savedSuccessTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (profileSaveTimerRef.current) clearTimeout(profileSaveTimerRef.current);
      if (savedSuccessTimerRef.current) clearTimeout(savedSuccessTimerRef.current);
    };
  }, []);

  const handleProfileChange = (updates: Partial<typeof editingProfile>) => {
    isEditingProfileRef.current = true;
    const next = { ...editingProfile, ...updates };
    setEditingProfile(next);
    setSaveError(null);
    setHasUnsavedChanges(true);

    try {
      const stored = localStorage.getItem('user_data');
      const parsed = stored ? JSON.parse(stored) : (propCurrentUser || {});
      const mergedUser = { ...parsed, ...next };
      localStorage.setItem('user_data', JSON.stringify(mergedUser));
      markSettingDirty('profile');
    } catch {
      // ignore storage errors
    }

    if (profileSaveTimerRef.current) {
      clearTimeout(profileSaveTimerRef.current);
    }
    profileSaveTimerRef.current = setTimeout(() => {
      updateUserProfile(next)
        .then((res) => {
          isEditingProfileRef.current = false;
          if (res.success && res.user && onUpdateUser) {
            onUpdateUser(res.user as unknown as UserProfile);
          } else if (!res.success && res.error) {
            setSaveError(res.error);
          }
        })
        .catch(() => {
          isEditingProfileRef.current = false;
        });
    }, 400);
  };

  // Auto-fetch fresh budgets from database on mount and keep in sync with background updates
  useEffect(() => {
    fetchBudgetsFromDatabase().then(dbBudgets => {
      if (dbBudgets !== null) {
        setBudgets(dbBudgets);
      }
    }).catch(() => {});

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

    txsToUse.forEach(tx => {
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
    editingCats.forEach(cat => {
      const ceiling = getCategoryBudget(budgets, cat.id, cat.label);
      if (ceiling > 0) {
        totalCeiling += ceiling;
        totalSpent += (currentMonthSpent[cat.id] || (cat.label ? currentMonthSpent[cat.label] : 0) || 0);
      }
    });
    return {
      totalCeiling,
      totalSpent,
      remaining: Math.max(0, totalCeiling - totalSpent),
      percentage: totalCeiling > 0 ? Math.min(Math.round((totalSpent / totalCeiling) * 100), 100) : 0
    };
  }, [budgets, currentMonthSpent, editingCats]);

  const handleSave = async () => {
    const validCats = editingCats.filter(c => c.label.trim() !== '');
    const validAccs = editingAccs.filter(a => a.label.trim() !== '');
    isEditingCatsOrAccsRef.current = false;
    setEditingCats(validCats);
    setEditingAccs(validAccs);

    setIsSaving(true);
    setSaveError(null);
    try {
      saveCategories(validCats, false);
      saveAccounts(validAccs, false);
      saveBudgets(budgets, false);
      savePreferences(preferences, false);

      const token = localStorage.getItem('token');
      const syncJobs: Array<{ label: string; promise: Promise<{ success: boolean; error?: string; message?: string; user?: Record<string, unknown> }> }> = [];

      if (token) {
        syncJobs.push(
          { label: 'Categorias', promise: exportCategoriesToDatabase(validCats, token) },
          { label: 'Contas', promise: exportAccountsToDatabase(validAccs, token) },
          { label: 'Orçamentos', promise: exportBudgetsToDatabase(budgets, token) },
          { label: 'Preferências', promise: exportPreferencesToDatabase(preferences, token) }
        );
      }

      syncJobs.push({ label: 'Perfil', promise: updateUserProfile(editingProfile) });

      const results = await Promise.allSettled(syncJobs.map((j) => j.promise));
      const failures: string[] = [];

      results.forEach((res, idx) => {
        const job = syncJobs[idx];
        if (res.status === 'rejected') {
          failures.push(job.label);
        } else if (!res.value.success) {
          failures.push(`${job.label}: ${res.value.error || res.value.message || 'falha'}`);
        } else if (job.label === 'Perfil' && res.value.user && onUpdateUser) {
          isEditingProfileRef.current = false;
          onUpdateUser(res.value.user as unknown as UserProfile);
        }
      });

      if (failures.length > 0) {
        setSaveError(`Não foi possível sincronizar: ${failures.join(' • ')}`);
        setSavedSuccess(false);
      } else {
        setSavedSuccess(true);
        setHasUnsavedChanges(false);
        if (savedSuccessTimerRef.current) clearTimeout(savedSuccessTimerRef.current);
        savedSuccessTimerRef.current = setTimeout(() => setSavedSuccess(false), 2800);
      }
    } catch (err) {
      console.error('Erro na sincronização síncrona com o banco:', err);
      setSaveError('Erro inesperado ao sincronizar com o servidor.');
    } finally {
      setIsSaving(false);
    }
  };

  const addCategory = () => {
    isEditingCatsOrAccsRef.current = false;
    const id = generateClientId('cat');
    const randomColor = PRESET_COLORS[Math.floor(Math.random() * PRESET_COLORS.length)];
    const newCat: CustomCategory = { 
      id, 
      label: 'Nova Categoria', 
      color: randomColor, 
      icon: 'CircleEllipsis' 
    };
    const nextCats = [newCat, ...editingCats];
    setEditingCats(nextCats);
    saveCategories(nextCats.filter(c => c.label.trim() !== ''));
    setHasUnsavedChanges(true);
  };

  const removeCategory = (id: string) => {
    isEditingCatsOrAccsRef.current = false;
    const nextCats = editingCats.filter(c => c.id !== id);
    setEditingCats(nextCats);
    saveCategories(nextCats.filter(c => c.label.trim() !== ''));
    if (id in budgets) {
      const nextBudgets = { ...budgets };
      delete nextBudgets[id];
      setBudgets(nextBudgets);
      saveBudgets(nextBudgets);
    }
    setHasUnsavedChanges(true);
  };

  const updateCategory = (id: string, field: keyof CustomCategory, value: string) => {
    const nextCats = editingCats.map(c => c.id === id ? { ...c, [field]: value } : c);
    const hasEmptyLabel = nextCats.some(c => c.label.trim() === '');
    isEditingCatsOrAccsRef.current = hasEmptyLabel;
    setEditingCats(nextCats);
    if (!hasEmptyLabel) {
      saveCategories(nextCats);
    }
    setHasUnsavedChanges(true);
  };

  const addAccount = (label: string = '') => {
    isEditingCatsOrAccsRef.current = false;
    const id = generateClientId('acc');
    const nextAccs = [...editingAccs, { id, label: label || 'Nova Conta' }];
    setEditingAccs(nextAccs);
    saveAccounts(nextAccs.filter(a => a.label.trim() !== ''));
    setHasUnsavedChanges(true);
  };

  const removeAccount = (id: string) => {
    isEditingCatsOrAccsRef.current = false;
    const nextAccs = editingAccs.filter(a => a.id !== id);
    setEditingAccs(nextAccs);
    saveAccounts(nextAccs.filter(a => a.label.trim() !== ''));
    setHasUnsavedChanges(true);
  };

  const updateAccount = (id: string, label: string) => {
    const nextAccs = editingAccs.map(a => a.id === id ? { ...a, label } : a);
    const hasEmptyLabel = nextAccs.some(a => a.label.trim() === '');
    isEditingCatsOrAccsRef.current = hasEmptyLabel;
    setEditingAccs(nextAccs);
    if (!hasEmptyLabel) {
      saveAccounts(nextAccs);
    }
    setHasUnsavedChanges(true);
  };

  const updateBudget = (catKey: string, value: string) => {
    const num = parseFloat(value);
    const normalizedKey = catKey.trim().toLowerCase();
    const catObj = editingCats.find(c => c.id === catKey || c.id.toLowerCase() === normalizedKey);
    const updated = { ...budgets };

    delete updated[catKey];
    delete updated[normalizedKey];
    if (catObj?.label) {
      delete updated[catObj.label];
      delete updated[catObj.label.toLowerCase()];
    }
    Object.keys(updated).forEach(k => {
      if (k.toLowerCase() === normalizedKey) {
        delete updated[k];
      }
    });

    if (!isNaN(num) && num > 0) {
      updated[normalizedKey] = num;
    }
    setBudgets(updated);
    setHasUnsavedChanges(true);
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
          setStatusMessage({ text: 'Backup importado e sincronizado com sucesso! Recarregando...', type: 'success' });
          setTimeout(() => window.location.reload(), 1200);
        } else {
          setStatusMessage({ text: 'Falha ao importar o arquivo de backup. Verifique a formatação do JSON.', type: 'error' });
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
    return editingCats.filter(c => c.label.toLowerCase().includes(q));
  }, [editingCats, categorySearch]);

  const allAvailableCategoryKeys = useMemo(() => {
    const keys = editingCats.map(c => c.id);
    Object.keys(budgets).forEach(bKey => {
      if (budgets[bKey] > 0 && !keys.includes(bKey)) {
        keys.push(bKey);
      }
    });
    return keys;
  }, [editingCats, budgets]);

  // Sidebar navigation menu definition with sections
  const NAV_SECTIONS = [
    {
      groupTitle: 'Conta & Perfil',
      items: [
        {
          id: 'perfil' as SettingsTab,
          label: 'Meu Perfil',
          desc: 'Foto, nome e dados pessoais',
          icon: User,
        },
      ]
    },
    {
      groupTitle: 'Preferências & Sistema',
      items: [
        {
          id: 'aparencia' as SettingsTab,
          label: 'Aparência & Moeda',
          desc: 'Temas, moeda e privacidade',
          icon: Palette,
        },
        {
          id: 'seguranca' as SettingsTab,
          label: 'Sessão & Segurança',
          desc: 'Tempo limite e inatividade',
          icon: ShieldCheck,
        },
      ]
    },
    {
      groupTitle: 'Gestão Financeira',
      items: [
        {
          id: 'categorias' as SettingsTab,
          label: 'Categorias de Gastos',
          desc: 'Cores, ícones e títulos',
          icon: Layers,
          badge: editingCats.length,
        },
        {
          id: 'contas' as SettingsTab,
          label: 'Contas & Bancos',
          desc: 'Métodos de pagamento',
          icon: CreditCard,
          badge: editingAccs.length,
        },
        {
          id: 'orcamentos' as SettingsTab,
          label: 'Tetos & Metas',
          desc: 'Limites de gastos mensais',
          icon: Target,
        },
      ]
    },
    {
      groupTitle: 'Armazenamento & Dados',
      items: [
        {
          id: 'dados' as SettingsTab,
          label: 'Backup & Restauração',
          desc: 'Exportar, importar e reset',
          icon: Database,
        },
      ]
    }
  ];

  const selectedCategoryForColor = editingCats.find(c => c.id === colorPickerCatId) || null;
  const selectedCategoryForIcon = editingCats.find(c => c.id === iconPickerCatId) || null;

  return (
    <div className="flex flex-col gap-4 sm:gap-6 w-full max-w-6xl mx-auto pb-8 sm:pb-16 animate-in fade-in slide-in-from-bottom-2 relative antialiased">
      
      {/* Toast Notification */}
      {savedSuccess && (
        <div className="fixed bottom-20 lg:bottom-6 left-3 right-3 sm:left-auto sm:right-6 z-50 flex items-center justify-center gap-2.5 bg-emerald-600 text-white font-semibold text-xs px-5 py-3.5 rounded-2xl shadow-2xl animate-in slide-in-from-bottom-4 backdrop-blur-xl">
          <CheckCircle2 className="w-4 h-4 stroke-[2.5] shrink-0" />
          <span>Configurações salvas com sucesso!</span>
        </div>
      )}

      {/* Top Banner Header */}
      <div className="bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl p-4 sm:p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 sm:gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-base sm:text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
              Preferências da conta
            </h1>
            <span className="text-[11px] px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-[#1e212a] text-zinc-500 dark:text-zinc-400 font-mono">
              v{APP_INFO.version}
            </span>
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Personalize aparência, categorias, contas, limites mensais e segurança.
          </p>
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          {hasUnsavedChanges && (
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 text-xs font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
              Alterações pendentes
            </span>
          )}

          <button 
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className={`w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 rounded-xl font-medium text-xs transition-colors cursor-pointer shrink-0 ${
              savedSuccess 
                ? 'bg-emerald-600 text-white'
                : 'bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-60'
            }`}
            title="Salvar alterações"
          >
            {isSaving ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Salvando...</span>
              </>
            ) : savedSuccess ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Salvo</span>
              </>
            ) : (
              <>
                <SaveIcon className="w-3.5 h-3.5" />
                <span>Salvar alterações</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* MOBILE / TABLET HORIZONTAL PILL NAVIGATION (< lg) */}
      <div className="lg:hidden bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl p-1.5 shadow-2xs">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {NAV_SECTIONS.flatMap(s => s.items).map(item => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-[#1c1f27]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{item.label}</span>
                {typeof item.badge === 'number' && (
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Two-Column Layout (Sidebar + Content) */}
      <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-6 items-start">
        
        {/* SIDEBAR NAVIGATION (Desktop lg+) */}
        <aside className="hidden lg:block lg:sticky lg:top-6 space-y-4">
          <div className="bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl p-3.5 shadow-sm space-y-5">
            {NAV_SECTIONS.map((section, idx) => (
              <div key={idx} className="space-y-1">
                <div className="px-3 pt-1 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                  {section.groupTitle}
                </div>
                <div className="space-y-1">
                  {section.items.map(item => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveTab(item.id)}
                        className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-left transition-all cursor-pointer border ${
                          isActive
                            ? 'bg-indigo-600 text-white shadow-md border-indigo-500/40 ring-1 ring-white/20'
                            : 'bg-transparent hover:bg-zinc-50 dark:hover:bg-[#1f232c]/60 border-transparent text-zinc-700 dark:text-zinc-300'
                        }`}
                      >
                        <div className={`p-1.5 rounded-xl shrink-0 ${
                          isActive 
                            ? 'bg-white/20 text-white' 
                            : 'bg-zinc-100 dark:bg-[#1c2028] text-zinc-500 dark:text-zinc-400'
                        }`}>
                          <Icon className="w-4 h-4 stroke-[2.2]" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-semibold truncate">{item.label}</div>
                          <div className={`text-[10px] truncate ${isActive ? 'text-indigo-100' : 'text-zinc-400 dark:text-zinc-500'}`}>
                            {item.desc}
                          </div>
                        </div>
                        {typeof item.badge === 'number' && (
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-bold shrink-0 ${
                            isActive 
                              ? 'bg-white/20 text-white' 
                              : 'bg-zinc-100 dark:bg-[#1c2028] text-zinc-600 dark:text-zinc-400'
                          }`}>
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            {/* Quick Session Info Card in Sidebar */}
            {currentUser && (
              <div className="pt-3 border-t border-zinc-200/60 dark:border-[#242730] px-2 flex items-center justify-between">
                <div className="flex items-center gap-2.5 min-w-0 pr-2">
                  <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white text-xs font-semibold shrink-0 overflow-hidden">
                    {resolveAvatarSrc(currentUser.avatar) ? (
                      <img src={resolveAvatarSrc(currentUser.avatar)!} alt="Avatar" className="w-full h-full object-cover" />
                    ) : (
                      <span>{(currentUser.name?.[0] || currentUser.email?.[0] || 'U').toUpperCase()}</span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 truncate">
                      {currentUser.name || currentUser.email?.split('@')[0] || 'Usuário'}
                    </div>
                    <div className="text-[10px] text-zinc-400 dark:text-zinc-500 truncate">
                      {currentUser.email}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleTerminateSession}
                  aria-label="Encerrar sessão"
                  className="p-2 text-zinc-400 hover:text-rose-500 hover:bg-rose-500/10 rounded-xl transition-all cursor-pointer shrink-0"
                  title="Encerrar Sessão"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Software Version Info Card in Sidebar */}
            <div className="pt-3 border-t border-zinc-200/60 dark:border-[#242730] px-2 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400">Versão {APP_INFO.version}</span>
              </div>
              <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-[#1c2028] text-zinc-600 dark:text-zinc-400">
                Build {APP_INFO.build}
              </span>
            </div>
          </div>
        </aside>

        {/* RIGHT MAIN CONTENT AREA */}
        <div className="space-y-6 min-w-0">
          {saveError && (
            <div role="alert" className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{saveError}</span>
            </div>
          )}
          {statusMessage && (
            <div role={statusMessage.type === 'error' ? 'alert' : 'status'} className={`p-3.5 rounded-2xl border text-xs font-semibold flex items-center gap-2 ${
              statusMessage.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400'
            }`}>
              <span>{statusMessage.text}</span>
            </div>
          )}
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 12, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.99 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              className="space-y-6"
            >
              {activeTab === 'perfil' && (
                <PerfilTab 
                  currentUser={currentUser} 
                  profileData={editingProfile}
                  onProfileChange={handleProfileChange}
                  onUpdateUser={onUpdateUser} 
                  setHasUnsavedChanges={setHasUnsavedChanges} 
                  onSave={handleSave}
                  isSavingGlobal={isSaving}
                />
              )}

              {activeTab === 'aparencia' && (
                <AparenciaTab 
                  preferences={preferences} 
                  updatePreferences={updatePreferences} 
                  setHasUnsavedChanges={setHasUnsavedChanges} 
                />
              )}

              {activeTab === 'categorias' && (
                <CategoriasTab
                  categories={editingCats}
                  filteredCategories={filteredCats}
                  search={categorySearch}
                  onSearchChange={setCategorySearch}
                  onAddCategory={addCategory}
                  onRemoveCategory={removeCategory}
                  onUpdateCategory={updateCategory}
                  onOpenColorPicker={setColorPickerCatId}
                  onOpenIconPicker={setIconPickerCatId}
                />
              )}

              {activeTab === 'contas' && (
                <ContasTab
                  accounts={editingAccs}
                  onAddAccount={addAccount}
                  onRemoveAccount={removeAccount}
                  onUpdateAccount={updateAccount}
                />
              )}

              {activeTab === 'orcamentos' && (
                <OrcamentosTab
                  budgets={budgets}
                  onUpdateBudget={updateBudget}
                  currentMonthSpent={currentMonthSpent}
                  budgetSummary={budgetSummary}
                  allCategoryKeys={allAvailableCategoryKeys}
                  categories={editingCats}
                />
              )}

              {activeTab === 'seguranca' && (
                <SegurancaTab
                  sessionInfo={sessionInfo}
                  currentUser={currentUser}
                  preferences={preferences}
                  updatePreferences={updatePreferences}
                  setHasUnsavedChanges={setHasUnsavedChanges}
                  onTerminateSession={handleTerminateSession}
                />
              )}

              {activeTab === 'dados' && (
                <DadosTab
                  onImportFile={handleImportFile}
                  onResetWorkspace={handleResetWorkspace}
                  showResetConfirm={showResetConfirm}
                  setShowResetConfirm={setShowResetConfirm}
                  fileInputRef={fileInputRef}
                  isDatabaseConnected={isDatabaseConnected}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Modal de confirmação de encerramento de sessão (substitui window.confirm) */}
      {showLogoutConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="logout-confirm-title"
          onClick={() => setShowLogoutConfirm(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl max-w-sm w-full p-5 shadow-2xl space-y-4"
          >
            <h3 id="logout-confirm-title" className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Encerrar sessão ativa?
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Você precisará informar suas credenciais novamente para acessar sua conta.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowLogoutConfirm(false)}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-zinc-100 dark:bg-[#1c2028] text-zinc-700 dark:text-zinc-300 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmTerminateSession}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
              >
                Encerrar Sessão
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Icon Picker Modal */}
      {iconPickerCatId && (
        <IconPickerModal
          category={selectedCategoryForIcon}
          onClose={() => setIconPickerCatId(null)}
          onSelectIcon={(iconName) => {
            updateCategory(iconPickerCatId, 'icon', iconName);
            setIconPickerCatId(null);
          }}
        />
      )}

      {/* Floating Color Picker Modal (Visual Palettes) */}
      {colorPickerCatId && (
        <ColorPickerModal
          category={selectedCategoryForColor}
          onClose={() => setColorPickerCatId(null)}
          onSelectColor={(colorHex) => {
            updateCategory(colorPickerCatId, 'color', colorHex);
          }}
        />
      )}

    </div>
  );
}
