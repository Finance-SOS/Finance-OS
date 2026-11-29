import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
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
  Calculator,
  ShoppingBag,
  PiggyBank,
  ArrowUpRight,
  TrendingUp,
} from 'lucide-react';
import { AppPreferences } from '../lib/settings';
import { resolveAvatarSrc } from '../lib/avatars';
import type { UserProfile } from '../types';
import type { SettingsTab } from './Settings';
import { ThemeSwitch } from './ThemeSwitch';
import { CustomSelect } from './ui/CustomSelect';

export type ViewMode = 'month' | '7days' | '30days' | 'custom';
export type AppTab = 'overview' | 'transactions' | 'incomes' | 'planning' | 'savings' | 'settings';

export interface HeaderProps {
  currentTab: AppTab;
  setCurrentTab: (tab: AppTab) => void;

  isDatabaseConnected: boolean;
  isLoading?: boolean;
  user?: UserProfile | null;
  onNavigateToSettings?: (tab?: SettingsTab) => void;

  preferences: AppPreferences;
  updatePreferences: (updates: Partial<AppPreferences>) => void;
  isDark: boolean;
  setIsDark: React.Dispatch<React.SetStateAction<boolean>>;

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

  onOpenNewTransaction: (type?: 'expense' | 'income') => void;
  onLogout: () => void;
  onToggleNotes?: () => void;
  onToggleCalculator?: () => void;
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
  onToggleCalculator,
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
    { id: 'overview' as const, label: 'Visão Geral', shortLabel: 'Painel', group: 'principal', icon: LayoutDashboard },
    { id: 'transactions' as const, label: 'Faturas', shortLabel: 'Faturas', group: 'principal', icon: ListOrdered },
    { id: 'incomes' as const, label: 'Receitas', shortLabel: 'Receitas', group: 'principal', icon: TrendingUp },
    { id: 'planning' as const, label: 'Compras Futuras', shortLabel: 'Compras', group: 'planejamento', icon: ShoppingBag },
    { id: 'savings' as const, label: 'Metas de Economia', shortLabel: 'Metas', group: 'planejamento', icon: PiggyBank },
    { id: 'settings' as const, label: 'Configurações', shortLabel: 'Ajustes', group: 'sistema', icon: SettingsIcon },
  ];

  const triggerNotes = () => {
    if (onToggleNotes) onToggleNotes();
    else window.dispatchEvent(new CustomEvent('toggle-notes'));
  };

  const triggerCalculator = () => {
    if (onToggleCalculator) onToggleCalculator();
    else window.dispatchEvent(new CustomEvent('toggle-calculator'));
  };

  const renderSidebarItem = (tab: (typeof navTabs)[number]) => {
    const Icon = tab.icon;
    const isActive = currentTab === tab.id;
    return (
      <button
        key={tab.id}
        type="button"
        aria-current={isActive ? 'page' : undefined}
        onClick={() => setCurrentTab(tab.id)}
        className={`relative w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] transition-colors cursor-pointer text-left ${
          isActive
            ? 'bg-zinc-200/75 dark:bg-zinc-800/80 text-zinc-950 dark:text-zinc-50 font-semibold'
            : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200/45 dark:hover:bg-zinc-800/45 hover:text-zinc-900 dark:hover:text-zinc-100 font-medium'
        }`}
      >
        {isActive && (
          <span
            aria-hidden="true"
            className="absolute left-0 top-1.5 bottom-1.5 w-[2.5px] rounded-r-full bg-indigo-600 dark:bg-indigo-400"
          />
        )}
        <Icon
          className={`w-4 h-4 shrink-0 ${
            isActive ? 'text-zinc-900 dark:text-zinc-100 stroke-[2.1]' : 'text-zinc-400 dark:text-zinc-500 stroke-[1.8]'
          }`}
        />
        <span className="truncate">{tab.label}</span>
      </button>
    );
  };

  return (
    <div className="w-full print:hidden">
      {/* 1. DESKTOP FIXED LEFT SIDEBAR (Editorial Ledger Architecture) */}
      <aside className="hidden lg:flex fixed inset-y-0 left-0 w-[240px] z-40 flex-col bg-(--surface-sidebar) border-r border-zinc-200/90 dark:border-zinc-800/85">
        {/* Brand Header */}
        <div className="h-16 px-5 flex items-center justify-between border-b border-zinc-200/70 dark:border-zinc-800/70 shrink-0">
          <button
            type="button"
            onClick={() => setCurrentTab('overview')}
            className="flex items-center gap-2.5 cursor-pointer text-left"
          >
            <span className="w-7 h-7 rounded-md border border-zinc-900 dark:border-zinc-200 flex items-center justify-center font-editorial text-lg leading-none text-zinc-900 dark:text-zinc-100 select-none shrink-0">
              F
            </span>
            <span className="text-[15px] font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
              Finanças
            </span>
          </button>

          <span
            className="inline-flex items-center gap-1.5 text-[10px] font-mono text-zinc-400 dark:text-zinc-500"
            title={isDatabaseConnected ? 'Sincronizado automaticamente com o banco' : 'Usando cache local'}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                isDatabaseConnected ? 'bg-emerald-600 dark:bg-emerald-400' : 'bg-amber-500'
              }`}
            />
            {isDatabaseConnected ? 'Online' : 'Local'}
          </span>
        </div>

        {/* Navigation Groups */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          <div className="space-y-0.5">
            <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-400 dark:text-zinc-500">
              Livro Caixa
            </p>
            {navTabs.filter((t) => t.group === 'principal').map(renderSidebarItem)}
          </div>

          <div className="space-y-0.5">
            <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-400 dark:text-zinc-500">
              Planejamento
            </p>
            {navTabs.filter((t) => t.group === 'planejamento').map(renderSidebarItem)}
          </div>

          <div className="space-y-0.5">
            <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-400 dark:text-zinc-500">
              Ferramentas
            </p>
            <button
              type="button"
              onClick={triggerNotes}
              className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-[13px] font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200/45 dark:hover:bg-zinc-800/45 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <StickyNote className="w-4 h-4 text-zinc-400 dark:text-zinc-500 stroke-[1.8] shrink-0" />
                <span className="truncate">Notas</span>
              </span>
              {notesCount !== undefined && notesCount > 0 && (
                <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-zinc-200/80 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                  {notesCount > 99 ? '99+' : notesCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={triggerCalculator}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200/45 dark:hover:bg-zinc-800/45 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors cursor-pointer"
            >
              <Calculator className="w-4 h-4 text-zinc-400 dark:text-zinc-500 stroke-[1.8] shrink-0" />
              <span>Calculadora</span>
            </button>
          </div>

          <div className="space-y-0.5">
            <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-400 dark:text-zinc-500">
              Conta
            </p>
            {navTabs.filter((t) => t.group === 'sistema').map(renderSidebarItem)}
          </div>
        </nav>

        {/* Sidebar Bottom User Strip */}
        <div className="p-3 border-t border-zinc-200/80 dark:border-zinc-800/80 shrink-0">
          <div className="flex items-center gap-2.5 px-2 py-1.5 rounded-lg">
            <button
              type="button"
              onClick={() => (onNavigateToSettings ? onNavigateToSettings('perfil') : setCurrentTab('settings'))}
              className="flex items-center gap-2.5 flex-1 min-w-0 text-left hover:opacity-85 transition-opacity cursor-pointer"
              title="Abrir perfil"
            >
              <div className="w-8 h-8 rounded-md bg-zinc-900 dark:bg-zinc-200 text-white dark:text-zinc-900 flex items-center justify-center text-xs font-semibold overflow-hidden shrink-0">
                {resolveAvatarSrc(user?.avatar) ? (
                  <img src={resolveAvatarSrc(user?.avatar)!} alt={userDisplayName} className="w-full h-full object-cover" />
                ) : user ? (
                  <span>{userInitial}</span>
                ) : (
                  <User className="w-4 h-4" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate leading-tight">
                  {userDisplayName}
                </p>
                <p className="text-[11px] text-zinc-400 dark:text-zinc-500 truncate mt-0.5">
                  {user?.email || 'Conta ativa'}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={onLogout}
              title="Sair da conta"
              aria-label="Sair da conta"
              className="p-1.5 rounded-md text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* 2. MOBILE TOP HEADER */}
      <nav className="lg:hidden sticky top-0 z-40 pt-safe bg-(--surface-sidebar)/95 border-b border-zinc-200/90 dark:border-zinc-800/85 backdrop-blur-md">
        <div className="w-full px-3.5 sm:px-6 h-14 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setCurrentTab('overview')}
            className="flex items-center gap-2 cursor-pointer shrink-0 text-left"
          >
            <div className="relative w-7 h-7 rounded-md border border-zinc-900 dark:border-zinc-200 flex items-center justify-center font-editorial text-lg leading-none text-zinc-900 dark:text-zinc-100 shrink-0">
              F
              <span
                className={`absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full border border-white dark:border-[#141412] ${
                  isDatabaseConnected ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
            </div>
            <span className="text-[15px] font-semibold text-zinc-900 dark:text-zinc-100 tracking-tight">
              Finanças
            </span>
          </button>

          <div className="flex gap-1.5 items-center shrink-0">
            <button
              type="button"
              onClick={triggerCalculator}
              className="w-8.5 h-8.5 rounded-lg flex items-center justify-center bg-white dark:bg-[#181715] border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 cursor-pointer shrink-0"
              aria-label="Abrir Calculadora"
            >
              <Calculator className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={triggerNotes}
              className="w-8.5 h-8.5 rounded-lg flex items-center justify-center bg-white dark:bg-[#181715] border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 cursor-pointer relative shrink-0"
              aria-label="Abrir Bloco de Notas"
            >
              <StickyNote className="w-4 h-4" />
              {notesCount !== undefined && notesCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-[9px] font-semibold flex items-center justify-center">
                  {notesCount > 9 ? '9+' : notesCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => updatePreferences({ privacyMode: !preferences.privacyMode })}
              className={`w-8.5 h-8.5 rounded-lg flex items-center justify-center border transition-colors cursor-pointer shrink-0 ${
                preferences.privacyMode
                  ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800/60 text-rose-600 dark:text-rose-400'
                  : 'bg-white dark:bg-[#181715] border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300'
              }`}
              aria-label="Alternar modo privacidade"
            >
              {preferences.privacyMode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>

            <ThemeSwitch isDark={isDark} onToggle={() => setIsDark((prev) => !prev)} />

            <div className="relative shrink-0" ref={profileMenuRef}>
              <button
                type="button"
                onClick={() => setIsProfileMenuOpen((prev) => !prev)}
                className="flex items-center gap-1 h-8.5 pl-1 pr-1.5 rounded-lg bg-white dark:bg-[#181715] border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-200 cursor-pointer"
                aria-label="Menu do Perfil"
                aria-expanded={isProfileMenuOpen}
              >
                <div className="w-6 h-6 rounded bg-zinc-900 dark:bg-zinc-200 flex items-center justify-center text-white dark:text-zinc-900 text-[11px] font-semibold overflow-hidden shrink-0">
                  {resolveAvatarSrc(user?.avatar) ? (
                    <img src={resolveAvatarSrc(user?.avatar)!} alt={userDisplayName} className="w-full h-full object-cover" />
                  ) : user ? (
                    <span>{userInitial}</span>
                  ) : (
                    <User className="w-3.5 h-3.5" />
                  )}
                </div>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-zinc-400 transition-transform duration-150 ${
                    isProfileMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <AnimatePresence>
                {isProfileMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={{ duration: 0.12 }}
                    className="absolute right-0 top-full mt-1.5 w-56 rounded-xl bg-white dark:bg-[#181715] border border-zinc-200 dark:border-zinc-800 shadow-lg z-50 p-1.5"
                  >
                    <div className="px-2.5 py-2 mb-1 border-b border-zinc-100 dark:border-zinc-800">
                      <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">{userDisplayName}</p>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate mt-0.5">{user?.email || 'Conta ativa'}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setIsProfileMenuOpen(false);
                        if (onNavigateToSettings) onNavigateToSettings('perfil');
                        else setCurrentTab('settings');
                      }}
                      className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                    >
                      <User className="w-3.5 h-3.5 text-zinc-400" />
                      <span>Meu perfil</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsProfileMenuOpen(false);
                        onLogout();
                      }}
                      className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sair da conta</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </nav>

      {/* 3. EDITORIAL PAGE HEADER & PERIOD CONTROLS */}
      <div className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 pt-5 pb-4 sm:pt-7 sm:pb-6 border-b border-zinc-200/70 dark:border-zinc-800/70 mb-5 sm:mb-7">
        <div className="flex flex-col xl:flex-row justify-between items-start xl:items-end gap-4">
          {/* Editorial Title */}
          <div className="min-w-0">
            <h1 className="font-editorial text-[32px] sm:text-[38px] leading-[1.06] text-zinc-900 dark:text-zinc-100">
              {currentTab === 'overview' && 'Visão geral'}
              {currentTab === 'transactions' && 'Faturas e despesas'}
              {currentTab === 'incomes' && 'Receitas e entradas'}
              {currentTab === 'planning' && 'Compras futuras'}
              {currentTab === 'savings' && 'Metas de economia'}
              {currentTab === 'settings' && 'Configurações'}
            </h1>
            <p className="text-xs sm:text-[13.5px] text-zinc-500 dark:text-zinc-400 mt-1">
              {currentTab === 'overview' && 'Resumo consolidado de entradas, saídas, vencimentos e metas do período.'}
              {currentTab === 'transactions' && 'Controle contas fixas, parcelas, pastas e comprovantes em um só lugar.'}
              {currentTab === 'incomes' && 'Acompanhe salários, recebimentos previstos e receitas recorrentes.'}
              {currentTab === 'planning' && 'Simule o impacto de compras parceladas no seu orçamento futuro.'}
              {currentTab === 'savings' && 'Acompanhe tabelas de depósitos e metas de reserva passo a passo.'}
              {currentTab === 'settings' && 'Gerencie perfil, aparência, categorias, contas bancárias e privacidade.'}
            </p>
          </div>

          {/* Right Controls: Period Switcher + Actions + Desktop Theme/Privacy */}
          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2 w-full xl:w-auto xl:justify-end">
            {currentTab !== 'settings' && currentTab !== 'savings' && (
              <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap sm:flex-nowrap w-full sm:w-auto">
                <CustomSelect
                  value={viewMode}
                  onChange={(val) => setViewMode(val as ViewMode)}
                  icon={<Calendar className="w-3.5 h-3.5 text-zinc-400" />}
                  size="md"
                  className={viewMode === 'month' ? 'w-33 sm:w-auto shrink-0' : 'flex-1 sm:flex-initial'}
                  menuMinWidth={195}
                  options={[
                    { value: 'month', label: 'Mensal' },
                    { value: '7days', label: 'Últimos 7 dias' },
                    { value: '30days', label: 'Últimos 30 dias' },
                    { value: 'custom', label: 'Personalizado' },
                  ]}
                />

                {viewMode === 'month' && (
                  <div className="flex-1 sm:flex-initial flex items-center justify-between gap-0.5 bg-white dark:bg-[#181715] border border-zinc-200 dark:border-zinc-800 rounded-lg p-1 min-w-0">
                    <button
                      type="button"
                      onClick={onPrevMonth}
                      aria-label="Mês anterior"
                      className="p-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-md transition-colors text-zinc-600 dark:text-zinc-300 cursor-pointer shrink-0"
                    >
                      <ChevronLeftIcon className="w-4 h-4" />
                    </button>

                    <span className="flex-1 sm:w-32 text-center text-xs font-semibold capitalize text-zinc-900 dark:text-zinc-100 whitespace-nowrap truncate select-none px-1">
                      {months[selectedMonth]} {selectedYear}
                    </span>

                    <button
                      type="button"
                      onClick={onNextMonth}
                      aria-label="Próximo mês"
                      className="p-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-md transition-colors text-zinc-600 dark:text-zinc-300 cursor-pointer shrink-0"
                    >
                      <ChevronRightIcon className="w-4 h-4" />
                    </button>

                    {!isCurrentMonthActive && onResetToCurrentMonth && (
                      <button
                        type="button"
                        onClick={onResetToCurrentMonth}
                        className="ml-0.5 px-2 py-1 rounded-md bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200/80 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 text-[11px] font-medium flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                        title="Voltar para o mês atual"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span className="hidden sm:inline">Hoje</span>
                      </button>
                    )}
                  </div>
                )}

                {viewMode === 'custom' && (
                  <div className="w-full sm:w-auto grid grid-cols-[1fr_auto_1fr] sm:flex items-center gap-1.5 sm:gap-2 bg-white dark:bg-[#181715] border border-zinc-200 dark:border-zinc-800 rounded-lg px-2.5 sm:px-3 py-1.5">
                    <input
                      type="date"
                      aria-label="Data inicial do período"
                      value={customStartDate}
                      onChange={(e) => setCustomStartDate(e.target.value)}
                      className="min-w-0 bg-transparent text-[11px] sm:text-xs font-medium outline-none text-zinc-800 dark:text-zinc-200 cursor-pointer"
                    />
                    <span className="text-zinc-400 text-[11px] sm:text-xs">até</span>
                    <input
                      type="date"
                      aria-label="Data final do período"
                      value={customEndDate}
                      onChange={(e) => setCustomEndDate(e.target.value)}
                      className="min-w-0 bg-transparent text-[11px] sm:text-xs font-medium outline-none text-zinc-800 dark:text-zinc-200 cursor-pointer"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Action Buttons + Desktop Theme/Privacy Controls */}
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <div className="grid grid-cols-2 sm:flex items-center gap-2 flex-1 sm:flex-initial">
                <button
                  type="button"
                  onClick={() => onOpenNewTransaction('income')}
                  className="flex items-center justify-center gap-1.5 bg-white dark:bg-[#181715] hover:bg-zinc-50 dark:hover:bg-zinc-800/80 hover:border-zinc-300 dark:hover:border-zinc-700 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-800 px-3 sm:px-3.5 h-9 rounded-lg font-medium text-xs transition-colors cursor-pointer whitespace-nowrap"
                  title="Registrar nova receita"
                >
                  <ArrowUpRight className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>Nova receita</span>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenNewTransaction('expense')}
                  className="flex items-center justify-center gap-1.5 bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-950 px-3.5 sm:px-4 h-9 rounded-lg font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap"
                  title="Registrar nova fatura"
                >
                  <PlusIcon className="w-3.5 h-3.5 stroke-[2.3] shrink-0" />
                  <span>Nova fatura</span>
                </button>
              </div>

              {/* Desktop-only Privacy & Theme toggles */}
              <div className="hidden lg:flex items-center gap-1.5 pl-1 border-l border-zinc-200 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => updatePreferences({ privacyMode: !preferences.privacyMode })}
                  className={`w-9 h-9 rounded-lg flex items-center justify-center border transition-colors cursor-pointer shrink-0 ${
                    preferences.privacyMode
                      ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800/60 text-rose-600 dark:text-rose-400'
                      : 'bg-white dark:bg-[#181715] border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 hover:border-zinc-400 dark:hover:border-zinc-600 hover:text-zinc-950 dark:hover:text-white'
                  }`}
                  aria-label="Alternar modo privacidade"
                  title={preferences.privacyMode ? 'Mostrar valores' : 'Ocultar valores'}
                >
                  {preferences.privacyMode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
                <ThemeSwitch isDark={isDark} onToggle={() => setIsDark((prev) => !prev)} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 4. MOBILE FIXED BOTTOM NAVIGATION BAR */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-(--surface-sidebar)/95 backdrop-blur-xl border-t border-zinc-200/90 dark:border-zinc-800/85 px-1 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))]">
        <div className="grid grid-cols-7 items-center max-w-lg mx-auto">
          {navTabs.slice(0, 3).map((tab) => {
            const Icon = tab.icon;
            const isActive = currentTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCurrentTab(tab.id)}
                className={`flex flex-col items-center justify-center py-1 px-0.5 min-w-0 rounded-lg transition-colors cursor-pointer ${
                  isActive
                    ? 'text-zinc-950 dark:text-zinc-50 font-semibold'
                    : 'text-zinc-400 dark:text-zinc-500 font-medium'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'stroke-[2.2]' : 'stroke-[1.8]'}`} />
                <span className="text-[10px] leading-tight mt-0.5 truncate max-w-full">{tab.shortLabel}</span>
              </button>
            );
          })}

          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={() => onOpenNewTransaction(currentTab === 'incomes' ? 'income' : 'expense')}
              className="w-10 h-10 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 flex items-center justify-center active:scale-95 transition-transform cursor-pointer shrink-0"
              aria-label={currentTab === 'incomes' ? 'Nova receita' : 'Nova fatura'}
            >
              <PlusIcon className="w-5 h-5 stroke-[2.3]" />
            </button>
          </div>

          {navTabs.slice(3).map((tab) => {
            const Icon = tab.icon;
            const isActive = currentTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCurrentTab(tab.id)}
                className={`flex flex-col items-center justify-center py-1 px-0.5 min-w-0 rounded-lg transition-colors cursor-pointer ${
                  isActive
                    ? 'text-zinc-950 dark:text-zinc-50 font-semibold'
                    : 'text-zinc-400 dark:text-zinc-500 font-medium'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'stroke-[2.2]' : 'stroke-[1.8]'}`} />
                <span className="text-[10px] leading-tight mt-0.5 truncate max-w-full">{tab.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
