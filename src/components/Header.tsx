import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  WalletIcon, 
  PlusIcon, 
  Eye, 
  EyeOff, 
  LogOut, 
  LayoutDashboard, 
  ListOrdered, 
  SettingsIcon, 
  ChevronLeftIcon, 
  ChevronRightIcon, 
  Calendar,
  RotateCcw,
  User,
  ChevronDown,
  StickyNote,
  ShoppingBag,
  PiggyBank,
  ArrowUpRight
} from 'lucide-react';
import { AppPreferences } from '../lib/settings';
import { ThemeSwitch } from './ThemeSwitch';
import { CustomSelect } from './ui/CustomSelect';

export type ViewMode = 'month' | '7days' | '30days' | 'custom';

export interface HeaderProps {
  // Navigation Tabs
  currentTab: 'overview' | 'transactions' | 'planning' | 'savings' | 'settings';
  setCurrentTab: (tab: 'overview' | 'transactions' | 'planning' | 'savings' | 'settings') => void;

  // System & User Status
  isDatabaseConnected: boolean;
  isLoading?: boolean;
  user?: { email?: string; name?: string; avatar?: string; occupation?: string; phone?: string; bio?: string } | null;
  onNavigateToSettings?: (tab?: any) => void;

  // Preferences & Appearance
  preferences: AppPreferences;
  updatePreferences: (updates: Partial<AppPreferences>) => void;
  isDark: boolean;
  setIsDark: React.Dispatch<React.SetStateAction<boolean>>;

  // Date / Period Controls
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  selectedMonth: number;
  selectedYear: number;
  months: string[];
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onResetToCurrentMonth?: () => void;
  customStartDate: string;
  setCustomStartDate: (date: string) => void;
  customEndDate: string;
  setCustomEndDate: (date: string) => void;

  // Main Actions
  onOpenNewTransaction: (type?: 'expense' | 'income') => void;
  onLogout: () => void;
  onToggleNotes?: () => void;
  notesCount?: number;
}

export function Header({
  currentTab,
  setCurrentTab,
  isDatabaseConnected,
  user,
  onNavigateToSettings,
  preferences,
  updatePreferences,
  isDark,
  setIsDark,
  viewMode,
  setViewMode,
  selectedMonth,
  selectedYear,
  months,
  onPrevMonth,
  onNextMonth,
  onResetToCurrentMonth,
  customStartDate,
  setCustomStartDate,
  customEndDate,
  setCustomEndDate,
  onOpenNewTransaction,
  onLogout,
  onToggleNotes,
  notesCount,
}: HeaderProps) {
  const now = new Date();
  const isCurrentMonthActive = selectedMonth === now.getMonth() && selectedYear === now.getFullYear();

  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) {
        setIsProfileMenuOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsProfileMenuOpen(false);
      }
    }

    if (isProfileMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isProfileMenuOpen]);

  const userInitial = (user?.name?.[0] || user?.email?.[0] || 'U').toUpperCase();
  const userDisplayName = user?.name || user?.email?.split('@')[0] || 'Usuário';

  const navTabs = [
    { id: 'overview' as const, label: 'Visão Geral', shortLabel: 'Painel', icon: LayoutDashboard, shortcut: '1' },
    { id: 'transactions' as const, label: 'Faturas & Lançamentos', compactLabel: 'Faturas', shortLabel: 'Faturas', icon: ListOrdered, shortcut: '2' },
    { id: 'planning' as const, label: 'Compras Futuras', compactLabel: 'Compras', shortLabel: 'Planejar', icon: ShoppingBag, shortcut: '3' },
    { id: 'savings' as const, label: 'Metas de Economia', compactLabel: 'Metas', shortLabel: 'Metas', icon: PiggyBank, shortcut: '4' },
    { id: 'settings' as const, label: 'Configurações', shortLabel: 'Ajustes', icon: SettingsIcon, shortcut: '5' },
  ];

  return (
    <div className="w-full print:hidden">
      {/* 1. TOP NAVBAR (Sticky Glassmorphism — Single-line aligned) */}
      <nav className="sticky top-0 z-40 bg-white/90 dark:bg-[#090e1a]/90 border-b border-slate-200/80 dark:border-slate-800/80 shadow-xs backdrop-blur-xl transition-colors">
        <div className="w-full max-w-350 mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          
          {/* Left: Brand & Connection Status */}
          <div className="flex items-center gap-3 sm:gap-3.5 shrink-0">
            <div 
              onClick={() => setCurrentTab('overview')}
              className="flex items-center gap-2.5 cursor-pointer group shrink-0"
            >
              <div className="btn-shimmer relative w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-linear-to-tr from-indigo-600 via-indigo-500 to-violet-600 flex items-center justify-center text-white shadow-md shadow-indigo-500/30 group-hover:scale-105 group-hover:-rotate-3 transition-all duration-300 ring-1 ring-white/25 shrink-0">
                <WalletIcon className="w-5 h-5 drop-shadow-xs group-hover:scale-110 transition-transform duration-300" />
                <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-white/80 blur-[1px] opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
              <div className="whitespace-nowrap">
                <div className="flex items-center gap-1.5">
                  <h1 className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight leading-none group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                    Finanças
                  </h1>
                  <span className="hidden sm:inline-block px-1.5 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider bg-linear-to-r from-indigo-500/15 to-violet-500/15 text-indigo-600 dark:text-indigo-400 border border-indigo-500/25 shadow-2xs">
                    Pro
                  </span>
                </div>
                <p className="text-[11px] font-bold text-slate-400 dark:text-zinc-500 hidden sm:block tracking-wide mt-0.5 whitespace-nowrap">
                  Gestão Inteligente & Previsões
                </p>
              </div>
            </div>

            {/* Database Connection Indicator */}
            <div className="hidden xl:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-linear-to-b from-white to-slate-50/90 dark:from-slate-800/90 dark:to-slate-900/90 border border-slate-200/90 dark:border-slate-700/80 text-[11px] font-bold shadow-xs whitespace-nowrap shrink-0">
              {isDatabaseConnected ? (
                <>
                  <span className="relative flex h-2 w-2 shrink-0">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500 shadow-xs shadow-emerald-500/50"></span>
                  </span>
                  <span className="text-emerald-700 dark:text-emerald-400">Sincronizado</span>
                </>
              ) : (
                <>
                  <span className="relative flex h-2 w-2 shrink-0">
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
                  </span>
                  <span className="text-amber-700 dark:text-amber-400">Modo Local</span>
                </>
              )}
            </div>
          </div>

          {/* Center: Desktop Navigation Tabs */}
          <div className="hidden lg:flex items-center bg-slate-100/95 dark:bg-slate-900/95 border border-slate-200/90 dark:border-slate-800/90 p-1 rounded-2xl shadow-inner shrink-0">
            <div className="flex items-center gap-1 relative">
              {navTabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = currentTab === tab.id;
                const isSettings = tab.id === 'settings';
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setCurrentTab(tab.id)}
                    className={`header-nav-tab relative flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0 group ${
                      isActive 
                        ? 'text-indigo-600 dark:text-white' 
                        : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100'
                    }`}
                    title={`${tab.label} (Atalho: ${tab.shortcut})`}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="headerActiveTab"
                        className="absolute inset-0 bg-linear-to-b from-white to-slate-50/95 dark:from-slate-800 dark:to-slate-800/90 border border-slate-200/90 dark:border-slate-700/90 rounded-xl shadow-sm shadow-indigo-500/10 dark:shadow-black/40 overflow-hidden"
                        transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                      >
                        <div className="absolute inset-x-3 top-0 h-[2px] bg-linear-to-r from-transparent via-indigo-500 to-transparent opacity-80" />
                      </motion.div>
                    )}
                    <span className="relative z-10 flex items-center gap-1.5 whitespace-nowrap">
                      <Icon
                        className={`w-3.5 h-3.5 stroke-[2.3] shrink-0 transition-transform duration-300 ${
                          isSettings ? 'nav-icon-settings' : 'nav-icon-default'
                        } ${isActive ? 'text-indigo-600 dark:text-indigo-400 drop-shadow-2xs' : ''}`}
                      />
                      {tab.compactLabel ? (
                        <>
                          <span className="2xl:hidden">{tab.compactLabel}</span>
                          <span className="hidden 2xl:inline">{tab.label}</span>
                        </>
                      ) : (
                        <span>{tab.label}</span>
                      )}
                      <kbd
                        className={`hidden xl:inline-flex items-center justify-center min-w-4 h-4 px-1 rounded-md text-[9px] font-mono font-black transition-all ${
                          isActive
                            ? 'bg-indigo-500/15 text-indigo-600 dark:bg-indigo-500/25 dark:text-indigo-300 border border-indigo-500/25 shadow-2xs'
                            : 'bg-slate-200/70 dark:bg-slate-800 text-slate-400 dark:text-zinc-500 group-hover:text-slate-600 dark:group-hover:text-zinc-300'
                        }`}
                      >
                        {tab.shortcut}
                      </kbd>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Controls: Notes, Privacy, Theme, Profile Dropdown */}
          <div className="flex gap-2 items-center shrink-0">
            {/* Quick Notes 3D Animated Button */}
            <button 
              type="button"
              onClick={() => {
                if (onToggleNotes) {
                  onToggleNotes();
                } else {
                  window.dispatchEvent(new CustomEvent('toggle-notes'));
                }
              }}
              className="header-tactile-btn header-notes-btn w-9 h-9 rounded-xl flex items-center justify-center bg-linear-to-b from-amber-50/90 via-white to-amber-50/40 dark:from-slate-800 dark:via-slate-800/90 dark:to-amber-950/20 border border-amber-200/90 dark:border-amber-500/30 text-amber-600 dark:text-amber-400 hover:border-amber-400 dark:hover:border-amber-400/60 hover:shadow-md hover:shadow-amber-500/15 cursor-pointer relative group shrink-0"
              aria-label="Abrir Bloco de Notas"
              title="Bloco de Notas & Lembretes (Atalho: O)"
            >
              {/* Subtle corner fold visual */}
              <span className="absolute top-0 right-0 w-2 h-2 bg-linear-to-bl from-amber-300/60 to-transparent dark:from-amber-400/30 rounded-tr-xl pointer-events-none" />
              <StickyNote className="notes-icon-svg w-4 h-4 text-amber-500 dark:text-amber-400 drop-shadow-2xs transition-transform" />
              {notesCount !== undefined && notesCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-4 h-4 px-1 rounded-full bg-linear-to-r from-amber-500 to-orange-500 text-white text-[9px] font-black flex items-center justify-center shadow-sm shadow-amber-500/40 border border-white dark:border-slate-900 animate-bounce">
                  {notesCount > 9 ? '9+' : notesCount}
                </span>
              )}
            </button>

            {/* Quick Privacy Mode 3D Interactive Toggle Button */}
            <button 
              type="button"
              onClick={() => updatePreferences({ privacyMode: !preferences.privacyMode })}
              className={`header-tactile-btn header-privacy-btn h-9 px-2.5 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer border shrink-0 ${
                preferences.privacyMode 
                  ? 'header-privacy-active bg-linear-to-b from-rose-500/20 to-rose-600/15 dark:from-rose-500/25 dark:to-rose-950/40 border-rose-400/60 dark:border-rose-500/50 text-rose-600 dark:text-rose-300' 
                  : 'bg-linear-to-b from-white to-slate-50/90 dark:from-slate-800 dark:to-slate-800/80 border-slate-200/90 dark:border-slate-700 text-slate-700 dark:text-zinc-300 hover:border-indigo-300 dark:hover:border-indigo-500/40 hover:shadow-md hover:shadow-indigo-500/10'
              }`}
              aria-label="Alternar Modo Privacidade"
              title={preferences.privacyMode ? "Modo Privacidade Ativo: Valores ocultados (Atalho: P)" : "Ocultar Valores Sensíveis (Atalho: P)"}
            >
              <AnimatePresence mode="wait" initial={false}>
                {preferences.privacyMode ? (
                  <motion.span
                    key="eye-off"
                    initial={{ scale: 0.5, rotate: -25, opacity: 0 }}
                    animate={{ scale: 1, rotate: 0, opacity: 1 }}
                    exit={{ scale: 0.5, rotate: 25, opacity: 0 }}
                    transition={{ duration: 0.2, ease: 'easeOut' }}
                    className="flex items-center gap-1"
                  >
                    <EyeOff className="w-4 h-4 text-rose-500 dark:text-rose-400 drop-shadow-2xs" />
                    <span className="hidden 2xl:inline text-[10px] font-black uppercase tracking-wider text-rose-600 dark:text-rose-300">
                      Oculto
                    </span>
                  </motion.span>
                ) : (
                  <motion.span
                    key="eye-open"
                    initial={{ scale: 0.5, rotate: 25, opacity: 0 }}
                    animate={{ scale: 1, rotate: 0, opacity: 1 }}
                    exit={{ scale: 0.5, rotate: -25, opacity: 0 }}
                    transition={{ duration: 0.2, ease: 'easeOut' }}
                    className="flex items-center gap-1"
                  >
                    <Eye className="privacy-eye-open w-4 h-4 text-indigo-600 dark:text-indigo-400 drop-shadow-2xs" />
                  </motion.span>
                )}
              </AnimatePresence>
              <span
                className={`w-1.5 h-1.5 rounded-full transition-colors ${
                  preferences.privacyMode
                    ? 'bg-rose-500 shadow-xs shadow-rose-500'
                    : 'bg-emerald-500/80'
                }`}
              />
            </button>

            {/* Dark Mode Toggle Switch */}
            <ThemeSwitch
              isDark={isDark}
              onToggle={() => setIsDark(prev => !prev)}
            />

            {/* Profile Menu Trigger & Dropdown */}
            <div className="relative shrink-0" ref={profileMenuRef}>
              <button
                type="button"
                onClick={() => setIsProfileMenuOpen(prev => !prev)}
                className={`header-tactile-btn flex items-center gap-2 h-9 p-1 sm:pl-1.5 sm:pr-2.5 rounded-xl border cursor-pointer whitespace-nowrap group ${
                  isProfileMenuOpen
                    ? 'bg-linear-to-b from-indigo-50 to-white dark:from-indigo-950/70 dark:to-slate-900 border-indigo-400/70 dark:border-indigo-500/60 text-indigo-600 dark:text-indigo-300 ring-2 ring-indigo-500/20'
                    : 'bg-linear-to-b from-white to-slate-50/90 dark:from-slate-800 dark:to-slate-800/85 border-slate-200/90 dark:border-slate-700 text-slate-700 dark:text-zinc-200 hover:border-indigo-300 dark:hover:border-indigo-500/40 hover:shadow-md hover:shadow-indigo-500/10'
                }`}
                aria-label="Menu do Perfil"
                aria-expanded={isProfileMenuOpen}
                title={userDisplayName}
              >
                <div className="relative shrink-0">
                  <div className="w-7 h-7 rounded-lg bg-linear-to-tr from-indigo-600 via-indigo-500 to-violet-600 p-[1.5px] shadow-xs shadow-indigo-500/30 group-hover:scale-105 transition-transform">
                    <div className="w-full h-full rounded-[6px] bg-indigo-600 flex items-center justify-center text-white text-xs font-black overflow-hidden">
                      {user?.avatar ? (
                        <img src={user.avatar} alt={userDisplayName} className="w-full h-full object-cover" />
                      ) : user ? (
                        <span>{userInitial}</span>
                      ) : (
                        <User className="w-3.5 h-3.5" />
                      )}
                    </div>
                  </div>
                  <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-800 pointer-events-none"></span>
                </div>
                <span className="hidden sm:inline text-xs font-extrabold text-slate-700 dark:text-zinc-100 truncate max-w-28 xl:max-w-40 group-hover:text-indigo-600 dark:group-hover:text-indigo-300 transition-colors" title={userDisplayName}>
                  {userDisplayName}
                </span>
                <div className={`w-5 h-5 rounded-lg flex items-center justify-center bg-slate-100 dark:bg-slate-700/70 group-hover:bg-indigo-500/10 transition-colors ${isProfileMenuOpen ? 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400' : ''}`}>
                  <ChevronDown className={`w-3.5 h-3.5 shrink-0 text-slate-400 dark:text-zinc-400 transition-transform duration-300 ${isProfileMenuOpen ? 'rotate-180 text-indigo-500' : 'group-hover:text-indigo-500'}`} />
                </div>
              </button>

              {/* Dropdown Menu */}
              <AnimatePresence>
                {isProfileMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.95 }}
                    transition={{ duration: 0.15, ease: 'easeOut' }}
                    className="absolute right-0 top-full mt-2 w-64 rounded-2xl bg-white/95 dark:bg-[#0f172a]/95 backdrop-blur-xl border border-slate-200/90 dark:border-slate-800 shadow-xl shadow-slate-900/10 dark:shadow-black/50 z-50 p-2 overflow-hidden"
                  >
                    {/* User Info Card */}
                    <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700/60 mb-1">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-linear-to-tr from-indigo-600 via-indigo-500 to-violet-600 flex items-center justify-center text-white text-sm font-black shadow-xs shrink-0 overflow-hidden">
                          {user?.avatar ? (
                            <img src={user.avatar} alt={userDisplayName} className="w-full h-full object-cover" />
                          ) : (
                            <span>{userInitial}</span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {userDisplayName}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-zinc-400 truncate">
                            {user?.email || 'Usuário Local'}
                          </p>
                        </div>
                      </div>
                      <div className="mt-2 pt-2 border-t border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between text-[10px] font-semibold text-slate-500 dark:text-zinc-400">
                        <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-bold">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                          Conectado
                        </span>
                        <span className="px-1.5 py-0.5 rounded-md bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 font-bold uppercase tracking-wider text-[9px] border border-indigo-500/20">
                          Pro
                        </span>
                      </div>
                    </div>

                    {/* Navigation Links */}
                    <div className="py-1 space-y-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          setIsProfileMenuOpen(false);
                          if (onNavigateToSettings) {
                            onNavigateToSettings('perfil');
                          } else {
                            setCurrentTab('settings');
                          }
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 hover:text-indigo-600 transition-colors cursor-pointer group"
                      >
                        <User className="w-4 h-4 text-slate-400 dark:text-zinc-400 group-hover:text-indigo-500 transition-colors" />
                        <span>Meu Perfil</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setIsProfileMenuOpen(false);
                          if (onNavigateToSettings) {
                            onNavigateToSettings('aparencia');
                          } else {
                            setCurrentTab('settings');
                          }
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors cursor-pointer"
                      >
                        <SettingsIcon className="w-4 h-4 text-slate-400 dark:text-zinc-400" />
                        <span>Configurações</span>
                      </button>
                    </div>

                    <div className="border-t border-slate-100 dark:border-slate-800 my-1"></div>

                    {/* Logout Button */}
                    <button
                      type="button"
                      onClick={() => {
                        setIsProfileMenuOpen(false);
                        onLogout();
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-700 dark:hover:text-rose-300 transition-colors cursor-pointer group"
                    >
                      <LogOut className="w-4 h-4 text-rose-500 group-hover:translate-x-0.5 transition-transform" />
                      <span>Sair</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

        </div>
      </nav>

      {/* 2. SUB-HEADER DE CONTEXTO & AÇÕES */}
      <div className="w-full max-w-350 mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-7 pb-3">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          
          {/* Section Title & Subtitle */}
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white drop-shadow-xs">
                {currentTab === 'overview' && 'Painel Geral'}
                {currentTab === 'transactions' && 'Faturas & Lançamentos'}
                {currentTab === 'planning' && 'Previsão de Compras Futuras'}
                {currentTab === 'savings' && 'Metas de Economia'}
                {currentTab === 'settings' && 'Preferências & Sistema'}
              </h2>
              {currentTab !== 'settings' && currentTab !== 'savings' && viewMode === 'month' && (
                <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 whitespace-nowrap">
                  <Calendar className="w-3 h-3" />
                  {months[selectedMonth]} {selectedYear}
                </span>
              )}
            </div>
            <p className="text-xs font-bold text-slate-500 dark:text-zinc-400 mt-0.5">
              {currentTab === 'overview' && 'Resumo executivo consolidado, projeções e indicadores financeiros'}
              {currentTab === 'transactions' && 'Gerencie despesas, receitas, parcelamentos e status de pagamento'}
              {currentTab === 'planning' && 'Planeje aquisições, simule parcelamentos nos próximos meses e converta em fatura'}
              {currentTab === 'savings' && 'Use pré-tabelas prontas ou personalizadas e clique nos blocos conforme guardar cada quantia'}
              {currentTab === 'settings' && 'Personalize aparência, categorias, bancos, tetos e políticas de sessão'}
            </p>
          </div>

          {/* Right Toolbar Controls (Period Filters & Quick Action Buttons) */}
          <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto justify-between lg:justify-end">
            
            {/* Period Navigator */}
            {currentTab !== 'settings' && currentTab !== 'savings' && (
              <div className="flex items-center gap-2 flex-wrap">
                {/* View Mode Dropdown */}
                <CustomSelect
                  value={viewMode}
                  onChange={(val) => setViewMode(val as ViewMode)}
                  icon={<Calendar className="w-3.5 h-3.5 text-indigo-500" />}
                  size="md"
                  menuMinWidth={205}
                  options={[
                    { value: 'month', label: 'Visão Mensal', dotColor: '#6366f1' },
                    { value: '7days', label: 'Últimos 7 dias', dotColor: '#10b981' },
                    { value: '30days', label: 'Últimos 30 dias', dotColor: '#3b82f6' },
                    { value: 'custom', label: 'Período Customizado', dotColor: '#f59e0b' },
                  ]}
                />

                {/* Monthly Stepper (< Mês Ano >) */}
                {viewMode === 'month' && (
                  <div className="flex items-center gap-1 bg-linear-to-b from-white to-slate-50/90 dark:from-slate-800/90 dark:to-slate-900 border border-slate-200/90 dark:border-slate-700/90 rounded-2xl p-1 shadow-xs">
                    <button 
                      type="button"
                      onClick={onPrevMonth} 
                      className="p-1.5 hover:bg-indigo-50 dark:hover:bg-slate-800 hover:text-indigo-600 dark:hover:text-indigo-400 active:scale-90 rounded-xl transition-all text-slate-700 dark:text-zinc-300 cursor-pointer group"
                      title="Mês Anterior"
                    >
                      <ChevronLeftIcon className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
                    </button>
                    
                    <span className="w-32 text-center text-xs font-black capitalize text-slate-900 dark:text-white whitespace-nowrap tracking-wide select-none">
                      {months[selectedMonth]} {selectedYear}
                    </span>

                    <button 
                      type="button"
                      onClick={onNextMonth} 
                      className="p-1.5 hover:bg-indigo-50 dark:hover:bg-slate-800 hover:text-indigo-600 dark:hover:text-indigo-400 active:scale-90 rounded-xl transition-all text-slate-700 dark:text-zinc-300 cursor-pointer group"
                      title="Próximo Mês"
                    >
                      <ChevronRightIcon className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                    </button>

                    {/* Quick Jump Back to Today / Current Month */}
                    {!isCurrentMonthActive && onResetToCurrentMonth && (
                      <button
                        type="button"
                        onClick={onResetToCurrentMonth}
                        className="ml-0.5 px-2.5 py-1 rounded-xl bg-linear-to-r from-indigo-500/15 to-violet-500/15 hover:from-indigo-500/25 hover:to-violet-500/25 border border-indigo-500/25 text-indigo-600 dark:text-indigo-300 text-[10px] font-black flex items-center gap-1 transition-all cursor-pointer whitespace-nowrap group"
                        title="Voltar para o mês atual"
                      >
                        <RotateCcw className="w-3 h-3 group-hover:-rotate-90 transition-transform duration-300" />
                        <span className="hidden sm:inline">Hoje</span>
                      </button>
                    )}
                  </div>
                )}

                {/* Custom Date Range Inputs */}
                {viewMode === 'custom' && (
                  <div className="flex items-center gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-1.5 px-3 shadow-xs">
                    <input 
                      type="date" 
                      value={customStartDate}
                      onChange={e => setCustomStartDate(e.target.value)}
                      className="bg-transparent text-xs font-bold outline-none text-slate-800 dark:text-zinc-200 cursor-pointer"
                    />
                    <span className="text-slate-400 dark:text-zinc-500 text-xs font-bold">até</span>
                    <input 
                      type="date" 
                      value={customEndDate}
                      onChange={e => setCustomEndDate(e.target.value)}
                      className="bg-transparent text-xs font-bold outline-none text-slate-800 dark:text-zinc-200 cursor-pointer"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Quick Action Buttons (+ Receita & + Nova Fatura) */}
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => onOpenNewTransaction('income')}
                className="header-tactile-btn btn-shimmer hidden sm:flex items-center justify-center gap-1.5 bg-linear-to-b from-emerald-50 to-emerald-100/70 dark:from-emerald-950/60 dark:to-emerald-900/40 hover:from-emerald-100 hover:to-emerald-200/70 dark:hover:from-emerald-900/70 dark:hover:to-emerald-800/50 text-emerald-700 dark:text-emerald-300 border border-emerald-300/80 dark:border-emerald-500/40 hover:shadow-md hover:shadow-emerald-500/15 px-4 py-2.5 rounded-2xl font-black text-xs cursor-pointer shrink-0 whitespace-nowrap group"
                title="Registrar nova receita ou salário"
              >
                <span className="w-5 h-5 rounded-lg bg-emerald-500/15 dark:bg-emerald-400/20 flex items-center justify-center group-hover:bg-emerald-500 group-hover:text-white transition-colors">
                  <ArrowUpRight className="w-3.5 h-3.5 stroke-[2.5] text-emerald-600 dark:text-emerald-300 group-hover:text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                </span>
                <span>+ Receita</span>
              </button>

              <button 
                type="button"
                onClick={() => onOpenNewTransaction('expense')} 
                className="btn-shimmer flex items-center justify-center gap-2 bg-linear-to-r from-indigo-600 via-indigo-500 to-violet-600 hover:from-indigo-500 hover:via-indigo-500 hover:to-violet-500 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97] text-white px-5 py-2.5 rounded-2xl font-black text-xs uppercase tracking-wider transition-all duration-300 shadow-lg shadow-indigo-500/30 hover:shadow-xl hover:shadow-indigo-500/45 border-t border-white/40 ring-1 ring-indigo-500/30 cursor-pointer shrink-0 whitespace-nowrap group"
                title="Criar novo lançamento ou fatura (Atalho: N)"
              >
                <span className="w-5 h-5 rounded-lg bg-white/20 flex items-center justify-center group-hover:rotate-90 group-hover:scale-110 transition-transform duration-300">
                  <PlusIcon className="w-3.5 h-3.5 stroke-3" />
                </span>
                <span>Nova Fatura</span>
                <kbd className="hidden sm:inline-block ml-0.5 px-1.5 py-0.5 text-[9px] bg-black/20 border border-white/20 rounded-md font-mono font-black shadow-inner">
                  N
                </kbd>
              </button>
            </div>

          </div>
        </div>
      </div>

      {/* 3. MOBILE FIXED BOTTOM NAVIGATION BAR */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#0b101c]/95 backdrop-blur-xl border-t border-slate-200/80 dark:border-slate-800/80 px-1.5 py-1.5 shadow-2xl">
        <div className="flex items-center justify-around max-w-lg mx-auto">
          {navTabs.slice(0, 2).map((tab) => {
            const Icon = tab.icon;
            const isActive = currentTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCurrentTab(tab.id)}
                className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'text-indigo-600 dark:text-indigo-400 font-black'
                    : 'text-slate-500 dark:text-zinc-400 font-bold'
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.5]' : 'stroke-2'}`} />
                <span className="text-[10px] mt-0.5">{tab.shortLabel}</span>
              </button>
            );
          })}

          {/* Central Floating Action Button (+) */}
          <button
            type="button"
            onClick={() => onOpenNewTransaction('expense')}
            className="w-11 h-11 -mt-4 rounded-2xl bg-linear-to-tr from-indigo-600 to-violet-600 text-white flex items-center justify-center shadow-lg shadow-indigo-500/35 border-2 border-white dark:border-[#0b101c] active:scale-95 transition-transform cursor-pointer shrink-0"
            aria-label="Nova Fatura"
          >
            <PlusIcon className="w-5 h-5 stroke-3" />
          </button>

          {navTabs.slice(2).map((tab) => {
            const Icon = tab.icon;
            const isActive = currentTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCurrentTab(tab.id)}
                className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'text-indigo-600 dark:text-indigo-400 font-black'
                    : 'text-slate-500 dark:text-zinc-400 font-bold'
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.5]' : 'stroke-2'}`} />
                <span className="text-[10px] mt-0.5">{tab.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
