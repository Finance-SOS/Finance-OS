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
import { getOccurrences } from '../lib/dateUtils';
import { Transaction } from '../types';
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
  Loader2
} from 'lucide-react';
import { getSessionInfo, clearSession, SessionInfo } from '../lib/session';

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
  currentUser?: any;
  onUpdateUser?: (updatedUser: any) => void;
  initialTab?: SettingsTab;
}

export function Settings({ 
  transactions = [], 
  filteredTransactions = [], 
  onLogout,
  currentUser: propCurrentUser,
  onUpdateUser,
  initialTab = 'perfil'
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
  const [isSaving, setIsSaving] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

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
    if (propCurrentUser) {
      setEditingProfile({
        name: propCurrentUser.name || '',
        avatar: propCurrentUser.avatar || '',
        phone: propCurrentUser.phone || '',
        bio: propCurrentUser.bio || '',
        occupation: propCurrentUser.occupation || '',
      });
    }
  }, [propCurrentUser]);

  const profileSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (profileSaveTimerRef.current) {
        clearTimeout(profileSaveTimerRef.current);
      }
    };
  }, []);

  const handleProfileChange = (updates: Partial<typeof editingProfile>) => {
    setEditingProfile(prev => {
      const next = { ...prev, ...updates };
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
          .then(res => {
            if (res?.user && onUpdateUser) onUpdateUser(res.user);
          })
          .catch(() => {});
      }, 400);
      return next;
    });
    setHasUnsavedChanges(true);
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
    window.addEventListener('settings-updated', syncBudgets);
    window.addEventListener('session-updated', syncBudgets);
    window.addEventListener('storage', syncBudgets);
    return () => {
      window.removeEventListener('settings-updated', syncBudgets);
      window.removeEventListener('session-updated', syncBudgets);
      window.removeEventListener('storage', syncBudgets);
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

  const currentUser = useMemo(() => {
    if (propCurrentUser) return propCurrentUser;
    try {
      const s = localStorage.getItem('user_data');
      return s ? JSON.parse(s) : null;
    } catch {
      return null;
    }
  }, [propCurrentUser]);

  const handleTerminateSession = () => {
    if (window.confirm('Deseja realmente encerrar a sua sessão ativa agora?')) {
      if (onLogout) {
        onLogout();
      } else {
        clearSession('manual');
        window.location.reload();
      }
    }
  };

  useEffect(() => {
    setEditingCats(categories);
    setEditingAccs(accounts);
  }, [categories, accounts]);

  // Current month expenditure by category for budget monitoring
  const currentMonthSpent = useMemo(() => {
    const totals: Record<string, number> = {};

    let txsToUse = filteredTransactions;
    if (!txsToUse || txsToUse.length === 0) {
      const now = new Date();
      const start = new Date(now.getFullYear(), now.getMonth(), 1);
      const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
      const occs: Transaction[] = [];
      transactions.forEach(tx => {
        occs.push(...getOccurrences(tx, start, end));
      });
      txsToUse = occs;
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

    setIsSaving(true);
    try {
      // 1. Salva localmente de forma imediata atrelado ao usuário (sem disparar sync duplicado)
      saveCategories(validCats, false);
      saveAccounts(validAccs, false);
      saveBudgets(budgets, false);
      savePreferences(preferences, false);

      // 2. Envia de forma síncrona diretamente para o MongoDB Atlas para persistir de vez
      const token = localStorage.getItem('token');
      const promises: Promise<any>[] = [];

      if (token) {
        promises.push(
          exportCategoriesToDatabase(validCats, token),
          exportAccountsToDatabase(validAccs, token),
          exportBudgetsToDatabase(budgets, token),
          exportPreferencesToDatabase(preferences, token)
        );
      }

      // 3. Salva e sincroniza o perfil do usuário no MongoDB Atlas
      promises.push(updateUserProfile(editingProfile));

      const results = await Promise.allSettled(promises);
      const profileResult = results[results.length - 1];
      if (profileResult.status === 'fulfilled' && profileResult.value?.user) {
        if (onUpdateUser) onUpdateUser(profileResult.value.user);
      }

      setSavedSuccess(true);
      setHasUnsavedChanges(false);
    } catch (err) {
      console.error('Erro na sincronização síncrona com o banco:', err);
      setSavedSuccess(true);
      setHasUnsavedChanges(false);
    } finally {
      setIsSaving(false);
      setTimeout(() => setSavedSuccess(false), 2800);
    }
  };

  const addCategory = () => {
    const id = `cat_${Math.random().toString(36).substring(2, 8)}`;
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
    const nextCats = editingCats.filter(c => c.id !== id);
    setEditingCats(nextCats);
    saveCategories(nextCats.filter(c => c.label.trim() !== ''));
    setBudgets(prev => {
      if (!(id in prev)) return prev;
      const copy = { ...prev };
      delete copy[id];
      saveBudgets(copy);
      return copy;
    });
    setHasUnsavedChanges(true);
  };

  const updateCategory = (id: string, field: keyof CustomCategory, value: string) => {
    const nextCats = editingCats.map(c => c.id === id ? { ...c, [field]: value } : c);
    setEditingCats(nextCats);
    const validCats = nextCats.filter(c => c.label.trim() !== '');
    if (validCats.length > 0) {
      saveCategories(validCats);
    }
    setHasUnsavedChanges(true);
  };

  const addAccount = (label: string = '') => {
    const id = `acc_${Math.random().toString(36).substring(2, 8)}`;
    const nextAccs = [...editingAccs, { id, label: label || 'Nova Conta' }];
    setEditingAccs(nextAccs);
    saveAccounts(nextAccs.filter(a => a.label.trim() !== ''));
    setHasUnsavedChanges(true);
  };

  const removeAccount = (id: string) => {
    const nextAccs = editingAccs.filter(a => a.id !== id);
    setEditingAccs(nextAccs);
    saveAccounts(nextAccs.filter(a => a.label.trim() !== ''));
    setHasUnsavedChanges(true);
  };

  const updateAccount = (id: string, label: string) => {
    const nextAccs = editingAccs.map(a => a.id === id ? { ...a, label } : a);
    setEditingAccs(nextAccs);
    const validAccs = nextAccs.filter(a => a.label.trim() !== '');
    if (validAccs.length > 0) {
      saveAccounts(validAccs);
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
          alert('Backup importado e sincronizado com o banco de dados com sucesso! A página será atualizada.');
          window.location.reload();
        } else {
          alert('Falha ao importar o arquivo de backup. Verifique a formatação do JSON.');
        }
      }
    };
    reader.readAsText(file);
  };

  const handleResetWorkspace = () => {
    localStorage.clear();
    alert('Planilha resetada para o padrão inicial!');
    window.location.reload();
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
        <div className="fixed bottom-20 lg:bottom-6 left-3 right-3 sm:left-auto sm:right-6 z-50 flex items-center justify-center gap-2.5 bg-emerald-600 text-white font-black text-xs px-5 py-3.5 rounded-2xl shadow-2xl animate-in slide-in-from-bottom-4 border-t border-white/40 backdrop-blur-xl">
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
          <div className="bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 rounded-3xl p-3.5 shadow-sm space-y-5">
            {NAV_SECTIONS.map((section, idx) => (
              <div key={idx} className="space-y-1">
                <div className="px-3 pt-1 pb-1.5 text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-zinc-500">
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
                            ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/25 border-indigo-500/40 ring-1 ring-white/20'
                            : 'bg-transparent hover:bg-slate-50 dark:hover:bg-slate-800/60 border-transparent text-slate-700 dark:text-zinc-300'
                        }`}
                      >
                        <div className={`p-1.5 rounded-xl shrink-0 ${
                          isActive 
                            ? 'bg-white/20 text-white' 
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-zinc-400'
                        }`}>
                          <Icon className="w-4 h-4 stroke-[2.2]" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-black truncate">{item.label}</div>
                          <div className={`text-[10px] truncate ${isActive ? 'text-indigo-100' : 'text-slate-400 dark:text-zinc-500'}`}>
                            {item.desc}
                          </div>
                        </div>
                        {typeof item.badge === 'number' && (
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-bold shrink-0 ${
                            isActive 
                              ? 'bg-white/20 text-white' 
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-zinc-400'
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
              <div className="pt-3 border-t border-slate-200/60 dark:border-slate-800/80 px-2 flex items-center justify-between">
                <div className="flex items-center gap-2.5 min-w-0 pr-2">
                  <div className="w-8 h-8 rounded-xl bg-linear-to-tr from-indigo-600 via-indigo-500 to-violet-600 flex items-center justify-center text-white text-xs font-black shadow-xs shrink-0 overflow-hidden">
                    {currentUser.avatar ? (
                      <img src={currentUser.avatar} alt="Avatar" className="w-full h-full object-cover" />
                    ) : (
                      <span>{(currentUser.name?.[0] || currentUser.email?.[0] || 'U').toUpperCase()}</span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-black text-slate-800 dark:text-zinc-200 truncate">
                      {currentUser.name || currentUser.email?.split('@')[0] || 'Usuário'}
                    </div>
                    <div className="text-[10px] text-slate-400 dark:text-zinc-500 truncate">
                      {currentUser.email}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleTerminateSession}
                  className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 rounded-xl transition-all cursor-pointer shrink-0"
                  title="Encerrar Sessão"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Software Version Info Card in Sidebar */}
            <div className="pt-3 border-t border-slate-200/60 dark:border-slate-800/80 px-2 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-[11px] font-bold text-slate-500 dark:text-zinc-400">Versão {APP_INFO.version}</span>
              </div>
              <span className="text-[10px] font-mono font-black px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-zinc-400">
                Build {APP_INFO.build}
              </span>
            </div>
          </div>
        </aside>

        {/* RIGHT MAIN CONTENT AREA */}
        <main className="space-y-6 min-w-0">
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
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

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
