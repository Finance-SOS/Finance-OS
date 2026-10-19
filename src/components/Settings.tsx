import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  useSettings, 
  CustomCategory, 
  CustomAccount, 
  usePreferences,
  exportBackupData,
  importBackupData
} from '../lib/settings';
import { categoryLabels, categoryColors } from '../lib/constants';
import { formatCurrency } from '../lib/utils';
import { Transaction } from '../types';
import { 
  PlusIcon, 
  Trash2, 
  SaveIcon, 
  Check, 
  Utensils, 
  Car, 
  Home, 
  Film, 
  HeartPulse, 
  GraduationCap, 
  Shirt, 
  PawPrint, 
  Sofa, 
  Landmark, 
  TrendingUp, 
  Laptop, 
  Sparkles, 
  Gift, 
  CircleEllipsis, 
  Briefcase, 
  Coffee, 
  Music, 
  ShoppingBag, 
  Plane, 
  Gamepad2, 
  Wrench, 
  Scissors, 
  Zap,
  Eye,
  EyeOff,
  Globe,
  SlidersHorizontal,
  Download,
  Upload,
  RotateCcw,
  Bell,
  Sparkle,
  Palette,
  CreditCard,
  Target,
  Database,
  Layers,
  Search,
  X,
  AlertTriangle,
  Wallet,
  PiggyBank,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Timer,
  Activity,
  LogOut,
  Lock
} from 'lucide-react';
import { getSessionInfo, formatDuration, formatTimeAgo, clearSession, SessionInfo } from '../lib/session';

const ICON_OPTIONS = [
  { name: 'Utensils', icon: Utensils, label: 'Alimentação' },
  { name: 'Car', icon: Car, label: 'Transporte' },
  { name: 'Home', icon: Home, label: 'Moradia' },
  { name: 'Film', icon: Film, label: 'Lazer' },
  { name: 'HeartPulse', icon: HeartPulse, label: 'Saúde' },
  { name: 'GraduationCap', icon: GraduationCap, label: 'Educação' },
  { name: 'Shirt', icon: Shirt, label: 'Vestuário' },
  { name: 'PawPrint', icon: PawPrint, label: 'Pets' },
  { name: 'Sofa', icon: Sofa, label: 'Casa' },
  { name: 'Landmark', icon: Landmark, label: 'Finanças' },
  { name: 'TrendingUp', icon: TrendingUp, label: 'Investimentos' },
  { name: 'Laptop', icon: Laptop, label: 'Tecnologia' },
  { name: 'Sparkles', icon: Sparkles, label: 'Beleza' },
  { name: 'Gift', icon: Gift, label: 'Presentes' },
  { name: 'Briefcase', icon: Briefcase, label: 'Trabalho' },
  { name: 'Coffee', icon: Coffee, label: 'Café' },
  { name: 'Music', icon: Music, label: 'Música' },
  { name: 'ShoppingBag', icon: ShoppingBag, label: 'Compras' },
  { name: 'Plane', icon: Plane, label: 'Viagem' },
  { name: 'Gamepad2', icon: Gamepad2, label: 'Games' },
  { name: 'Wrench', icon: Wrench, label: 'Serviços' },
  { name: 'Scissors', icon: Scissors, label: 'Cuidados' },
  { name: 'Zap', icon: Zap, label: 'Energia' },
  { name: 'CircleEllipsis', icon: CircleEllipsis, label: 'Outros' },
];

const PRESET_COLORS = [
  '#6366f1', // Indigo
  '#8b5cf6', // Violet
  '#a855f7', // Purple
  '#ec4899', // Pink
  '#f43f5e', // Rose
  '#ef4444', // Red
  '#f97316', // Orange
  '#f59e0b', // Amber
  '#10b981', // Emerald
  '#14b8a6', // Teal
  '#06b6d4', // Cyan
  '#3b82f6', // Blue
  '#64748b', // Slate
];

const ACCOUNT_SUGGESTIONS = [
  'Nubank',
  'Itaú',
  'Inter',
  'Bradesco',
  'Santander',
  'C6 Bank',
  'Carteira (Dinheiro)',
  'XP Investimentos',
  'BTG Pactual',
  'Banco do Brasil'
];

type SettingsTab = 'visual' | 'geral' | 'seguranca' | 'categorias' | 'contas' | 'orcamentos' | 'dados';

interface SettingsProps {
  transactions?: Transaction[];
  onLogout?: () => void;
}

export function Settings({ transactions = [], onLogout }: SettingsProps) {
  const { categories, accounts, saveCategories, saveAccounts } = useSettings();
  const { preferences, updatePreferences } = usePreferences();
  
  const [activeTab, setActiveTab] = useState<SettingsTab>('visual');
  const [editingCats, setEditingCats] = useState<CustomCategory[]>(() => categories);
  const [editingAccs, setEditingAccs] = useState<CustomAccount[]>(() => accounts);
  const [categorySearch, setCategorySearch] = useState('');
  
  // Icon picker modal state
  const [iconPickerCatId, setIconPickerCatId] = useState<string | null>(null);
  
  // Budgets state
  const [budgets, setBudgets] = useState<Record<string, number>>(() => {
    try {
      const saved = localStorage.getItem('user_budgets');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [savedSuccess, setSavedSuccess] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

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
    try {
      const s = localStorage.getItem('user_data');
      return s ? JSON.parse(s) : null;
    } catch {
      return null;
    }
  }, []);

  const remainingInactivityMs = useMemo(() => {
    if (!sessionInfo.lastActivity || !preferences.sessionTimeoutMinutes) return null;
    const timeoutMs = preferences.sessionTimeoutMinutes * 60 * 1000;
    const elapsed = Date.now() - sessionInfo.lastActivity;
    return Math.max(0, timeoutMs - elapsed);
  }, [sessionInfo.lastActivity, preferences.sessionTimeoutMinutes]);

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
    const now = new Date();
    const currentMonthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const totals: Record<string, number> = {};

    transactions.forEach(tx => {
      if (tx.date && tx.date.startsWith(currentMonthPrefix) && tx.type === 'expense') {
        const cat = tx.category || 'outros';
        totals[cat] = (totals[cat] || 0) + (Number(tx.amount) || 0);
      }
    });

    return totals;
  }, [transactions]);

  const handleSave = () => {
    const validCats = editingCats.filter(c => c.label.trim() !== '');
    const validAccs = editingAccs.filter(a => a.label.trim() !== '');
    saveCategories(validCats);
    saveAccounts(validAccs);
    localStorage.setItem('user_budgets', JSON.stringify(budgets));
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2800);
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
    setEditingCats([newCat, ...editingCats]);
  };

  const removeCategory = (id: string) => {
    setEditingCats(editingCats.filter(c => c.id !== id));
  };

  const updateCategory = (id: string, field: keyof CustomCategory, value: string) => {
    setEditingCats(editingCats.map(c => c.id === id ? { ...c, [field]: value } : c));
  };

  const addAccount = (label: string = '') => {
    const id = `acc_${Math.random().toString(36).substring(2, 8)}`;
    setEditingAccs([...editingAccs, { id, label: label || 'Nova Conta' }]);
  };

  const removeAccount = (id: string) => {
    setEditingAccs(editingAccs.filter(a => a.id !== id));
  };

  const updateAccount = (id: string, label: string) => {
    setEditingAccs(editingAccs.map(a => a.id === id ? { ...a, label } : a));
  };

  const updateBudget = (catKey: string, value: string) => {
    const num = parseFloat(value);
    const updated = { ...budgets };
    if (!isNaN(num) && num > 0) {
      updated[catKey] = num;
    } else {
      delete updated[catKey];
    }
    setBudgets(updated);
    localStorage.setItem('user_budgets', JSON.stringify(updated));
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content && importBackupData(content)) {
        alert('Backup importado com sucesso! A página será atualizada.');
        window.location.reload();
      } else {
        alert('Falha ao importar o arquivo de backup. Verifique a formatação do JSON.');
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
    const keys = Object.keys(categoryLabels);
    editingCats.forEach(c => {
      if (!keys.includes(c.id)) keys.push(c.id);
    });
    return keys;
  }, [editingCats]);

  return (
    <div className="flex flex-col gap-6 w-full max-w-5xl mx-auto pb-12 animate-in fade-in slide-in-from-bottom-3 relative antialiased">
      
      {/* Toast Notification */}
      {savedSuccess && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 bg-emerald-600 text-white font-black text-xs px-5 py-3.5 rounded-2xl shadow-2xl animate-in slide-in-from-bottom-4 border-t border-white/40 backdrop-blur-xl">
          <CheckCircle2 className="w-4 h-4 stroke-[2.5]" />
          <span>Configurações salvas com sucesso!</span>
        </div>
      )}

      {/* Header */}
      <div className="bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <div className="p-2 rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-600 dark:text-indigo-400">
              <SlidersHorizontal className="w-5 h-5 stroke-[2.5]" />
            </div>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-zinc-100">
              Configurações
            </h2>
          </div>
          <p className="text-xs font-bold text-slate-500 dark:text-zinc-400">
            Personalize a aparência, categorias, contas bancárias, orçamentos e gerencie backups.
          </p>
        </div>

        <button 
          onClick={handleSave}
          className="flex items-center justify-center gap-2 bg-linear-to-r from-indigo-600 via-indigo-500 to-violet-600 hover:from-indigo-500 hover:to-violet-500 active:scale-[0.98] text-white px-5 py-3 rounded-2xl font-black text-xs uppercase tracking-wider transition-all shadow-lg shadow-indigo-500/30 border-t border-white/40 cursor-pointer self-start sm:self-auto shrink-0"
        >
          <SaveIcon className="w-4 h-4 stroke-[2.5]" />
          <span>Salvar Alterações</span>
        </button>
      </div>

      {/* Navigation Tabs Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 max-w-full no-scrollbar">
        {[
          { id: 'visual' as SettingsTab, label: 'Aparência', icon: Palette },
          { id: 'geral' as SettingsTab, label: 'Preferências', icon: Globe },
          { id: 'seguranca' as SettingsTab, label: 'Sessão & Regras', icon: ShieldCheck },
          { id: 'categorias' as SettingsTab, label: `Categorias (${editingCats.length})`, icon: Layers },
          { id: 'contas' as SettingsTab, label: `Contas (${editingAccs.length})`, icon: CreditCard },
          { id: 'orcamentos' as SettingsTab, label: 'Tetos de Gastos', icon: Target },
          { id: 'dados' as SettingsTab, label: 'Backup & Dados', icon: Database },
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-black transition-all cursor-pointer shrink-0 border ${
                isActive
                  ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/25 border-t border-white/40 ring-1 ring-white/20'
                  : 'bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-slate-700 shadow-xs'
              }`}
            >
              <Icon className="w-4 h-4 stroke-[2.2]" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB CONTENT: 1. Visual & Aparência */}
      {activeTab === 'visual' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in">
          {/* Accent Color Theme */}
          <div className="bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 md:col-span-2 shadow-xs space-y-4">
            <div className="flex items-center gap-3 pb-3 border-b border-slate-200/50 dark:border-white/10">
              <div className="p-2.5 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-600 dark:text-indigo-400">
                <Palette className="w-5 h-5 stroke-[2.5]" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-zinc-100">Tema de Cor de Acento</h3>
                <p className="text-[11px] font-bold text-slate-500 dark:text-zinc-400">Personaliza os realces visuais da iluminação e botões</p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {[
                { id: 'indigo', label: 'Índigo Real', desc: 'Moderno & Fintech', bg: 'bg-indigo-600' },
                { id: 'emerald', label: 'Esmeralda', desc: 'Orgânico & Financeiro', bg: 'bg-emerald-500' },
                { id: 'cyan', label: 'Ciano Neón', desc: 'Vibrante & Tecnológico', bg: 'bg-cyan-500' },
                { id: 'rose', label: 'Rosa Elétrico', desc: 'Elegante & Quente', bg: 'bg-rose-500' },
                { id: 'amber', label: 'Âmbar Dourado', desc: 'Premium & Sofisticado', bg: 'bg-amber-500' },
              ].map(t => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => updatePreferences({ accentTheme: t.id as any })}
                  className={`p-4 rounded-2xl text-center flex flex-col items-center gap-2.5 transition-all cursor-pointer border ${
                    preferences.accentTheme === t.id
                      ? 'bg-indigo-500/10 dark:bg-indigo-950/30 border-2 border-indigo-600 shadow-sm scale-102'
                      : 'bg-slate-50 dark:bg-[#0d1424] border border-slate-200 dark:border-slate-800 opacity-85 hover:opacity-100 hover:scale-102'
                  }`}
                >
                  <div className={`w-8 h-8 rounded-full ${t.bg} border-2 border-white/70 shadow-md flex items-center justify-center`}>
                    {preferences.accentTheme === t.id && <Check className="w-4 h-4 text-white stroke-3" />}
                  </div>
                  <div>
                    <span className="text-xs font-black block text-slate-900 dark:text-zinc-100">{t.label}</span>
                    <span className="text-[10px] font-bold text-slate-500 dark:text-zinc-400 block mt-0.5">{t.desc}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Clean Layout Mode */}
          <div className="bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 md:col-span-2 shadow-xs flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-600 dark:text-indigo-400">
                <Sparkle className="w-5 h-5 stroke-[2.5]" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-zinc-100">Layout Minimalista Neo-Fintech</h3>
                <p className="text-[11px] font-bold text-slate-500 dark:text-zinc-400">Superfícies sólidas de alto contraste, alta legibilidade e performance otimizada</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-black px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                Ativo
              </span>
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT: 2. Geral & Preferências */}
      {activeTab === 'geral' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in">
          {/* Currency Selection */}
          <div className="bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-3 pb-3 border-b border-slate-200/50 dark:border-white/10">
              <div className="p-2.5 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-600 dark:text-indigo-400">
                <Globe className="w-5 h-5 stroke-[2.5]" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-zinc-100">Moeda Principal</h3>
                <p className="text-[11px] font-bold text-slate-500 dark:text-zinc-400">Moeda padrão exibida nas faturas e relatórios</p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { id: 'BRL', label: 'Real (R$)' },
                { id: 'USD', label: 'Dólar ($)' },
                { id: 'EUR', label: 'Euro (€)' },
                { id: 'GBP', label: 'Libra (£)' },
              ].map(c => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => updatePreferences({ currency: c.id as any })}
                  className={`py-3 text-xs font-black rounded-xl transition-all cursor-pointer border ${
                    preferences.currency === c.id
                      ? 'bg-indigo-600 text-white shadow-md border-t border-white/40'
                      : 'bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-zinc-300 hover:bg-white dark:hover:bg-slate-700'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          {/* Reminder Days Stepper */}
          <div className="bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-3 pb-3 border-b border-slate-200/50 dark:border-white/10">
              <div className="p-2.5 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-400">
                <Bell className="w-5 h-5 stroke-[2.5]" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-zinc-100">Alerta de Vencimento</h3>
                <p className="text-[11px] font-bold text-slate-500 dark:text-zinc-400">Antecedência em dias para destacar faturas em amarelo</p>
              </div>
            </div>

            <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-1 rounded-2xl">
              {[3, 5, 7, 10].map(days => (
                <button
                  key={days}
                  type="button"
                  onClick={() => updatePreferences({ reminderDays: days })}
                  className={`flex-1 py-2.5 text-xs font-black rounded-xl transition-all cursor-pointer ${
                    preferences.reminderDays === days
                      ? 'bg-indigo-600 text-white shadow-xs border-t border-white/40'
                      : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {days} dias
                </button>
              ))}
            </div>
          </div>

          {/* Privacy Mode Toggle */}
          <div className="bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 md:col-span-2 shadow-xs flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-600 dark:text-indigo-400">
                {preferences.privacyMode ? <EyeOff className="w-5 h-5 text-rose-500" /> : <Eye className="w-5 h-5 text-indigo-500" />}
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-zinc-100">Modo Privacidade (Ocultar Valores)</h3>
                <p className="text-[11px] font-bold text-slate-500 dark:text-zinc-400">
                  Substitui todos os saldos por <code className="text-indigo-600 dark:text-indigo-400 font-mono font-bold">R$ •••••••</code>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => updatePreferences({ privacyMode: !preferences.privacyMode })}
              className={`w-14 h-7 rounded-full transition-all relative p-1 cursor-pointer shrink-0 ${
                preferences.privacyMode ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-zinc-700'
              }`}
            >
              <div className={`w-5 h-5 rounded-full bg-white shadow-md transition-all ${preferences.privacyMode ? 'translate-x-7' : 'translate-x-0'}`} />
            </button>
          </div>
        </div>
      )}

      {/* TAB CONTENT: Sessão & Regras de Segurança */}
      {activeTab === 'seguranca' && (
        <div className="space-y-6 animate-in fade-in">
          {/* Card 1: Status da Sessão Ativa em Tempo Real */}
          <div className="bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200/50 dark:border-white/10">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400">
                  <ShieldCheck className="w-5 h-5 stroke-[2.5]" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-black text-slate-900 dark:text-zinc-100">Status da Sessão Atual</h3>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                      Conectado
                    </span>
                  </div>
                  <p className="text-[11px] font-bold text-slate-500 dark:text-zinc-400">
                    Monitoramento contínuo de segurança e atividade financeira
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleTerminateSession}
                className="flex items-center gap-2 px-4 py-2.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/30 rounded-xl text-xs font-black transition-all cursor-pointer self-start sm:self-auto shrink-0 shadow-xs active:scale-[0.98]"
              >
                <LogOut className="w-4 h-4 stroke-[2.5]" />
                <span>Encerrar Esta Sessão</span>
              </button>
            </div>

            {/* Grid with Session Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {/* Stat 1: Conta Logada */}
              <div className="bg-slate-50 dark:bg-[#0d1424] p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
                <div className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-zinc-500 mb-1">
                  Usuário Autenticado
                </div>
                <div className="text-sm font-extrabold text-slate-900 dark:text-white truncate" title={currentUser?.email || 'Usuário Atual'}>
                  {currentUser?.email || 'Usuário Ativo'}
                </div>
                <div className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> Token JWT Ativo
                </div>
              </div>

              {/* Stat 2: Tempo Conectado */}
              <div className="bg-slate-50 dark:bg-[#0d1424] p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
                <div className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-zinc-500 mb-1">
                  Tempo Desta Sessão
                </div>
                <div className="text-sm font-extrabold text-slate-900 dark:text-white font-mono">
                  {formatDuration(sessionInfo.elapsedMs)}
                </div>
                <div className="text-[10px] font-semibold text-slate-500 dark:text-zinc-400 mt-1">
                  Iniciada {sessionInfo.startTime ? new Date(sessionInfo.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'recentemente'}
                </div>
              </div>

              {/* Stat 3: Última Interação */}
              <div className="bg-slate-50 dark:bg-[#0d1424] p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
                <div className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-zinc-500 mb-1">
                  Última Interação
                </div>
                <div className="text-sm font-extrabold text-indigo-600 dark:text-indigo-400">
                  {formatTimeAgo(sessionInfo.lastActivity)}
                </div>
                <div className="text-[10px] font-semibold text-slate-500 dark:text-zinc-400 mt-1">
                  Mouse, teclado ou toque
                </div>
              </div>

              {/* Stat 4: Tempo até Inatividade */}
              <div className="bg-slate-50 dark:bg-[#0d1424] p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
                <div className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-zinc-500 mb-1">
                  Limite por Inatividade
                </div>
                <div className="text-sm font-extrabold text-amber-600 dark:text-amber-400 font-mono">
                  {remainingInactivityMs !== null ? formatDuration(remainingInactivityMs) : 'Desativado'}
                </div>
                <div className="text-[10px] font-semibold text-slate-500 dark:text-zinc-400 mt-1">
                  {preferences.sessionTimeoutMinutes ? `${preferences.sessionTimeoutMinutes} min configurados` : 'Sem timeout automático'}
                </div>
              </div>
            </div>
          </div>

          {/* Card 2: Regra de Tempo Limite por Inatividade */}
          <div className="bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-3 pb-3 border-b border-slate-200/50 dark:border-white/10">
              <div className="p-2.5 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-600 dark:text-indigo-400">
                <Clock className="w-5 h-5 stroke-[2.5]" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-zinc-100">
                  Tempo Limite por Inatividade
                </h3>
                <p className="text-[11px] font-bold text-slate-500 dark:text-zinc-400">
                  Encerra a sessão automaticamente caso nenhuma interação seja detectada pelo mouse ou teclado
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {[
                { value: 15, label: '15 Minutos', tag: 'Alta Segurança' },
                { value: 30, label: '30 Minutos', tag: 'Recomendado' },
                { value: 60, label: '1 Hora', tag: 'Padrão' },
                { value: 120, label: '2 Horas', tag: 'Estendido' },
                { value: 240, label: '4 Horas', tag: 'Trabalho Longo' },
                { value: 0, label: 'Desativado', tag: 'Sem Limite' },
              ].map(opt => {
                const isSelected = preferences.sessionTimeoutMinutes === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => updatePreferences({ sessionTimeoutMinutes: opt.value })}
                    className={`p-3 rounded-2xl flex flex-col items-center justify-center text-center transition-all cursor-pointer border ${
                      isSelected
                        ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/25 border-t border-white/40 ring-1 ring-white/20'
                        : 'bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-zinc-300 hover:bg-white dark:hover:bg-slate-700'
                    }`}
                  >
                    <span className="text-xs font-black">{opt.label}</span>
                    <span className={`text-[10px] font-bold mt-1 px-1.5 py-0.5 rounded-md ${
                      isSelected ? 'bg-white/20 text-white' : 'bg-slate-200/50 dark:bg-white/10 text-slate-500 dark:text-zinc-400'
                    }`}>
                      {opt.tag}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Card 3: Regra de Aviso Prévio e Contagem Regressiva & Duração Máxima */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
              <div className="flex items-center gap-3 pb-3 border-b border-slate-200/50 dark:border-white/10">
                <div className="p-2.5 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-400">
                  <Timer className="w-5 h-5 stroke-[2.5]" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 dark:text-zinc-100">
                    Aviso Prévio de Expiração
                  </h3>
                  <p className="text-[11px] font-bold text-slate-500 dark:text-zinc-400">
                    Tempo de contagem regressiva no alerta antes do encerramento automático
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {[
                  { value: 30, label: '30 Segundos' },
                  { value: 60, label: '1 Minuto (Padrão)' },
                  { value: 120, label: '2 Minutos' },
                ].map(opt => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => updatePreferences({ sessionWarningSeconds: opt.value })}
                    className={`py-3 px-2 text-xs font-black rounded-xl transition-all cursor-pointer border text-center ${
                      preferences.sessionWarningSeconds === opt.value
                        ? 'bg-indigo-600 text-white shadow-md border-t border-white/40'
                        : 'bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-zinc-300 hover:bg-white dark:hover:bg-slate-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Card 4: Duração Máxima da Sessão */}
            <div className="bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
              <div className="flex items-center gap-3 pb-3 border-b border-slate-200/50 dark:border-white/10">
                <div className="p-2.5 rounded-2xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-600 dark:text-cyan-400">
                  <Activity className="w-5 h-5 stroke-[2.5]" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 dark:text-zinc-100">
                    Duração Máxima da Sessão
                  </h3>
                  <p className="text-[11px] font-bold text-slate-500 dark:text-zinc-400">
                    Tempo total contínuo permitido antes de exigir nova autenticação
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { value: 12, label: '12 Horas' },
                  { value: 24, label: '24 Horas' },
                  { value: 168, label: '7 Dias (Padrão)' },
                  { value: 720, label: '30 Dias' },
                ].map(opt => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => updatePreferences({ maxSessionHours: opt.value })}
                    className={`py-3 px-2 text-xs font-black rounded-xl transition-all cursor-pointer border text-center ${
                      preferences.maxSessionHours === opt.value
                        ? 'bg-indigo-600 text-white shadow-md border-t border-white/40'
                        : 'bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-zinc-300 hover:bg-white dark:hover:bg-slate-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT: 3. Categorias */}
      {activeTab === 'categorias' && (
        <div className="bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4 animate-in fade-in">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200/50 dark:border-white/10">
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-zinc-100 flex items-center gap-2">
                <span>Categorias de Lançamento</span>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 font-mono">
                  {editingCats.length}
                </span>
              </h3>
              <p className="text-[11px] font-bold text-slate-500 dark:text-zinc-400">
                Adicione, personalize ícones, cores e títulos das categorias
              </p>
            </div>

            <div className="flex items-center gap-2">
              {/* Search Bar */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={categorySearch}
                  onChange={e => setCategorySearch(e.target.value)}
                  placeholder="Buscar categoria..."
                  className="pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-[#0a0f1d] border border-slate-300 dark:border-slate-700 rounded-xl outline-none font-bold text-slate-800 dark:text-zinc-100 w-40 sm:w-48 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                />
              </div>

              <button 
                onClick={addCategory} 
                className="flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-black transition-all cursor-pointer shadow-md"
              >
                <PlusIcon className="w-4 h-4 stroke-[2.5]" />
                <span>Nova</span>
              </button>
            </div>
          </div>

          {/* Categories Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-115 overflow-y-auto pr-1">
            {filteredCats.map(cat => {
              const SelectedIcon = ICON_OPTIONS.find(opt => opt.name === (cat.icon || 'CircleEllipsis'))?.icon || CircleEllipsis;

              return (
                <div key={cat.id} className="bg-slate-50 dark:bg-[#0d1424] p-3 rounded-2xl flex items-center gap-3 border border-slate-200 dark:border-slate-800 hover:border-indigo-400/40 transition-all">
                  {/* Color Picker with Native Swatch */}
                  <div className="relative shrink-0">
                    <input 
                      type="color" 
                      value={cat.color}
                      onChange={e => updateCategory(cat.id, 'color', e.target.value)}
                      className="w-10 h-10 rounded-xl cursor-pointer border-0 bg-transparent p-0 shadow-sm"
                      title="Escolher Cor"
                    />
                  </div>

                  {/* Icon Button */}
                  <button
                    type="button"
                    onClick={() => setIconPickerCatId(cat.id)}
                    style={{ color: cat.color }}
                    className="flex items-center justify-center w-10 h-10 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 cursor-pointer shrink-0 transition-transform active:scale-95 shadow-xs"
                    title="Mudar Ícone"
                  >
                    <SelectedIcon className="w-5 h-5 stroke-[2.2]" />
                  </button>

                  {/* Category Name */}
                  <input 
                    type="text" 
                    value={cat.label}
                    onChange={e => updateCategory(cat.id, 'label', e.target.value)}
                    placeholder="Nome da Categoria"
                    className="flex-1 min-w-0 bg-white dark:bg-[#0a0f1d] border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-black text-slate-800 dark:text-zinc-100 outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                  />

                  {/* Delete Button */}
                  <button 
                    onClick={() => removeCategory(cat.id)} 
                    className="p-2 text-slate-400 hover:text-rose-500 transition-colors shrink-0 cursor-pointer rounded-xl hover:bg-rose-500/10"
                    title="Excluir Categoria"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}

            {filteredCats.length === 0 && (
              <div className="col-span-full py-8 text-center text-xs font-bold text-slate-500 dark:text-zinc-400">
                Nenhuma categoria encontrada para "{categorySearch}".
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB CONTENT: 4. Contas & Cartões */}
      {activeTab === 'contas' && (
        <div className="bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4 animate-in fade-in">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200/50 dark:border-white/10">
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-zinc-100 flex items-center gap-2">
                <span>Contas, Bancos e Cartões</span>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 font-mono">
                  {editingAccs.length}
                </span>
              </h3>
              <p className="text-[11px] font-bold text-slate-500 dark:text-zinc-400">
                Cadastre seus métodos de pagamento e contas bancárias
              </p>
            </div>

            <button 
              onClick={() => addAccount()} 
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-black transition-all cursor-pointer shadow-md self-start sm:self-auto"
            >
              <PlusIcon className="w-4 h-4 stroke-[2.5]" />
              <span>Nova Conta</span>
            </button>
          </div>

          {/* Quick Suggestions Chips */}
          <div className="space-y-1.5">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
              Sugestões Rápidas:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {ACCOUNT_SUGGESTIONS.filter(s => !editingAccs.some(a => a.label.toLowerCase() === s.toLowerCase())).slice(0, 6).map(s => (
                <button
                  key={s}
                  type="button"
                  onClick={() => addAccount(s)}
                  className="px-2.5 py-1 rounded-xl text-[11px] font-extrabold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-indigo-500/50 text-slate-700 dark:text-zinc-300 transition-all cursor-pointer flex items-center gap-1 shadow-xs"
                >
                  <PlusIcon className="w-3 h-3 text-indigo-500" />
                  <span>{s}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Accounts List */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-115 overflow-y-auto pr-1">
            {editingAccs.map(acc => (
              <div key={acc.id} className="bg-slate-50 dark:bg-[#0d1424] p-3 rounded-2xl flex items-center gap-2.5 border border-slate-200 dark:border-slate-800 hover:border-indigo-400/40 transition-all">
                <div className="w-9 h-9 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
                  <Wallet className="w-4 h-4" />
                </div>
                
                <input 
                  type="text" 
                  value={acc.label}
                  onChange={e => updateAccount(acc.id, e.target.value)}
                  placeholder="Nome da conta (ex: Nubank, Itaú)"
                  className="flex-1 min-w-0 bg-white dark:bg-[#0a0f1d] border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-black text-slate-800 dark:text-zinc-100 outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 shadow-xs"
                />

                <button 
                  onClick={() => removeAccount(acc.id)} 
                  className="p-2 text-slate-400 hover:text-rose-500 transition-colors cursor-pointer rounded-xl hover:bg-rose-500/10 shrink-0"
                  title="Excluir Conta"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}

            {editingAccs.length === 0 && (
              <div className="col-span-full py-8 text-center text-xs font-bold text-slate-500 dark:text-zinc-400">
                Nenhuma conta cadastrada. Clique em "Nova Conta" ou use uma sugestão acima.
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB CONTENT: 5. Tetos & Orçamentos */}
      {activeTab === 'orcamentos' && (
        <div className="bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4 animate-in fade-in">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200/50 dark:border-white/10">
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-zinc-100 flex items-center gap-2">
                <span>Tetos de Gastos Mensais</span>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-mono font-bold">
                  Orçamento
                </span>
              </h3>
              <p className="text-[11px] font-bold text-slate-500 dark:text-zinc-400">
                Defina o limite máximo de despesas que deseja ter por categoria a cada mês
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-115 overflow-y-auto pr-1">
            {allAvailableCategoryKeys.map(catKey => {
              const label = categoryLabels[catKey] || editingCats.find(c => c.id === catKey)?.label || catKey;
              const color = categoryColors[catKey] || editingCats.find(c => c.id === catKey)?.color || '#6366f1';
              const budgetVal = budgets[catKey] || 0;
              const spent = currentMonthSpent[catKey] || 0;
              const percent = budgetVal > 0 ? Math.min(Math.round((spent / budgetVal) * 100), 100) : 0;
              const isOverBudget = budgetVal > 0 && spent > budgetVal;

              return (
                <div key={catKey} className="bg-slate-50 dark:bg-[#0d1424] p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: color }} />
                      <span className="text-xs font-black text-slate-900 dark:text-zinc-100">{label}</span>
                    </div>
                    {isOverBudget && (
                      <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" /> Limite Estourado
                      </span>
                    )}
                  </div>

                  {/* Ceiling Input */}
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-400">Teto:</span>
                    <input
                      type="number"
                      step="any"
                      placeholder="Sem limite (R$ 0,00)"
                      value={budgets[catKey] || ''}
                      onChange={e => updateBudget(catKey, e.target.value)}
                      className="flex-1 bg-white dark:bg-[#0a0f1d] border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs font-black text-slate-800 dark:text-zinc-100 outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 shadow-xs"
                    />
                  </div>

                  {/* Progress Bar if budget set */}
                  {budgetVal > 0 && (
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] font-bold text-slate-500 dark:text-zinc-400">
                        <span>Gasto no mês: {formatCurrency(spent)}</span>
                        <span>{percent}%</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-200/60 dark:bg-zinc-800 overflow-hidden">
                        <div 
                          className={`h-full rounded-full transition-all duration-500 ${isOverBudget ? 'bg-rose-500' : 'bg-emerald-500'}`}
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB CONTENT: 6. Backup & Dados */}
      {activeTab === 'dados' && (
        <div className="bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4 animate-in fade-in">
          <div className="flex items-center gap-3 pb-3 border-b border-slate-200/50 dark:border-white/10">
            <div className="p-2.5 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-600 dark:text-indigo-400">
              <Database className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-zinc-100">Gerenciamento de Dados & Backup</h3>
              <p className="text-[11px] font-bold text-slate-500 dark:text-zinc-400">Exporte, importe ou restaure as informações da sua planilha</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Export JSON Backup */}
            <div className="bg-slate-50 dark:bg-[#0d1424] border border-slate-200 dark:border-slate-800 p-4 rounded-2xl space-y-3 flex flex-col justify-between">
              <div>
                <p className="text-xs font-black text-slate-900 dark:text-zinc-100 flex items-center gap-1.5">
                  <Download className="w-4 h-4 text-indigo-500" /> Exportar Backup JSON
                </p>
                <p className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 mt-1">
                  Baixe um arquivo seguro com todas as suas faturas, categorias, contas e orçamentos.
                </p>
              </div>
              <button
                type="button"
                onClick={exportBackupData}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-indigo-600 dark:text-indigo-300 rounded-xl text-xs font-black transition-all cursor-pointer shadow-xs"
              >
                <Download className="w-4 h-4" /> Exportar Arquivo
              </button>
            </div>

            {/* Import JSON Backup */}
            <div className="bg-slate-50 dark:bg-[#0d1424] border border-slate-200 dark:border-slate-800 p-4 rounded-2xl space-y-3 flex flex-col justify-between">
              <div>
                <p className="text-xs font-black text-slate-900 dark:text-zinc-100 flex items-center gap-1.5">
                  <Upload className="w-4 h-4 text-indigo-500" /> Importar Backup
                </p>
                <p className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 mt-1">
                  Restaure seus lançamentos enviando um arquivo de backup em JSON previamente salvo.
                </p>
              </div>
              <input
                type="file"
                accept=".json"
                ref={fileInputRef}
                onChange={handleImportFile}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-zinc-200 rounded-xl text-xs font-black transition-all cursor-pointer shadow-xs"
              >
                <Upload className="w-4 h-4" /> Selecionar Arquivo
              </button>
            </div>

            {/* Reset Workspace */}
            <div className="bg-slate-50 dark:bg-[#0d1424] border border-slate-200 dark:border-slate-800 p-4 rounded-2xl space-y-3 flex flex-col justify-between">
              <div>
                <p className="text-xs font-black text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                  <RotateCcw className="w-4 h-4" /> Restaurar Padrões
                </p>
                <p className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 mt-1">
                  Limpa dados locais e reinicia a planilha ao estado original de fábrica.
                </p>
              </div>
              {showResetConfirm ? (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleResetWorkspace}
                    className="flex-1 py-2 bg-rose-600 text-white rounded-xl text-xs font-black hover:bg-rose-700 transition-all cursor-pointer shadow-xs"
                  >
                    Confirmar
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowResetConfirm(false)}
                    className="flex-1 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-zinc-400 rounded-xl text-xs font-extrabold cursor-pointer shadow-xs"
                  >
                    Cancelar
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowResetConfirm(true)}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-3 bg-rose-500/15 border border-rose-500/30 text-rose-700 dark:text-rose-300 rounded-xl text-xs font-black transition-all hover:bg-rose-500/25 cursor-pointer shadow-xs"
                >
                  <RotateCcw className="w-4 h-4" /> Redefinir Dados
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Floating Icon Picker Modal */}
      {iconPickerCatId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 rounded-3xl max-w-sm w-full p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200/50 dark:border-white/10">
              <h3 className="text-sm font-black text-slate-900 dark:text-zinc-100 flex items-center gap-2">
                <Palette className="w-4 h-4 text-indigo-500" />
                <span>Escolher Ícone</span>
              </h3>
              <button
                type="button"
                onClick={() => setIconPickerCatId(null)}
                className="p-1 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-4 gap-2 max-h-60 overflow-y-auto p-1">
              {ICON_OPTIONS.map(opt => {
                const Icon = opt.icon;
                const currentCat = editingCats.find(c => c.id === iconPickerCatId);
                const isSelected = currentCat?.icon === opt.name;

                return (
                  <button
                    key={opt.name}
                    type="button"
                    onClick={() => {
                      if (iconPickerCatId) {
                        updateCategory(iconPickerCatId, 'icon', opt.name);
                        setIconPickerCatId(null);
                      }
                    }}
                    className={`flex flex-col items-center gap-1.5 p-2.5 rounded-2xl transition-all cursor-pointer border ${
                      isSelected
                        ? 'bg-indigo-600 text-white shadow-md border-indigo-400'
                        : 'bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-zinc-300 hover:border-indigo-400/50'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span className="text-[10px] font-bold truncate max-w-full">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
