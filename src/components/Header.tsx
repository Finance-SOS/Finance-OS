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
    { id: 'overview' as const, label: 'Visão Geral', shortLabel: 'Painel', icon: LayoutDashboard },
    { id: 'transactions' as const, label: 'Faturas', compactLabel: 'Faturas', shortLabel: 'Faturas', icon: ListOrdered },
    { id: 'incomes' as const, label: 'Receitas', compactLabel: 'Receitas', shortLabel: 'Receitas', icon: TrendingUp },
    { id: 'planning' as const, label: 'Compras Futuras', compactLabel: 'Compras', shortLabel: 'Compras', icon: ShoppingBag },
    { id: 'savings' as const, label: 'Metas', compactLabel: 'Metas', shortLabel: 'Metas', icon: PiggyBank },
    { id: 'settings' as const, label: 'Configurações', shortLabel: 'Ajustes', icon: SettingsIcon },
  ];

  return (
    <div className="w-full print:hidden">
      {/* 1. TOP NAVBAR */}
      <nav className="sticky top-0 z-40 pt-safe bg-white/90 dark:bg-[#0e1015]/95 border-b border-zinc-200/90 dark:border-[#22252e] shadow-[0_1px_3px_rgba(15,23,42,0.04)] dark:shadow-none backdrop-blur-md">
        <div className="w-full max-w-350 mx-auto px-3.5 sm:px-6 lg:px-8 h-14 sm:h-15 flex items-center justify-between gap-2 sm:gap-4">

          {/* Left: Clean Brand Mark & Subtle Sync Indicator */}
          <div className="flex items-center gap-2.5 sm:gap-3.5 shrink-0">
            <button
              type="button"
              onClick={() => setCurrentTab('overview')}
              className="flex items-center gap-2 sm:gap-2.5 cursor-pointer group shrink-0 text-left"
            >
              <div className="relative w-8 h-8 rounded-lg bg-indigo-600 dark:bg-zinc-100 flex items-center justify-center text-white dark:text-zinc-900 shadow-xs shadow-indigo-600/20 dark:shadow-none shrink-0">
                <WalletIcon className="w-4 h-4 stroke-[2.2]" />
                <span
                  className={`xl:hidden absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-white dark:border-[#0e1015] ${
                    isDatabaseConnected ? 'bg-emerald-500' : 'bg-amber-500'
                  }`}
                  title={isDatabaseConnected ? 'Sincronizado' : 'Offline'}
                />
              </div>
              <span className="text-[15px] font-semibold text-zinc-900 dark:text-zinc-100 tracking-tight whitespace-nowrap">
                Finanças
              </span>
            </button>

            <span className="hidden xl:inline-block h-4 w-px bg-zinc-200 dark:bg-[#262933]" />

            <div
              className="hidden xl:flex items-center gap-1.5 text-[11px] font-medium text-zinc-500 dark:text-zinc-400 whitespace-nowrap shrink-0"
              title={isDatabaseConnected ? 'Dados sincronizados com o banco' : 'Usando cache local'}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                  isDatabaseConnected ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
              <span>{isDatabaseConnected ? 'Sincronizado' : 'Offline'}</span>
            </div>
          </div>

          {/* Center: Clean Segmented Desktop Navigation */}
          <div className="hidden lg:flex items-center gap-1 shrink-0">
            {navTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = currentTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => setCurrentTab(tab.id)}
                  className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
                    isActive
                      ? 'text-indigo-700 dark:text-white bg-indigo-50/90 dark:bg-[#1c1f27] border-indigo-200/70 dark:border-transparent shadow-2xs dark:shadow-none'
                      : 'text-zinc-600 dark:text-zinc-400 border-transparent hover:text-zinc-900 dark:hover:text-zinc-200 hover:bg-zinc-100/80 dark:hover:bg-[#171a21]'
                  }`}
                  title={tab.label}
                >
                  <Icon
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isActive ? 'text-indigo-600 dark:text-indigo-400 stroke-[2.2]' : 'stroke-[1.9]'
                    }`}
                  />
                  {tab.compactLabel ? (
                    <>
                      <span className="2xl:hidden">{tab.compactLabel}</span>
                      <span className="hidden 2xl:inline">{tab.label}</span>
                    </>
                  ) : (
                    <span>{tab.label}</span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Right Controls: Calculator (mobile), Notes, Privacy, Theme, Profile */}
          <div className="flex gap-1 sm:gap-1.5 items-center shrink-0">
            <button
              type="button"
              onClick={() => {
                if (onToggleCalculator) {
                  onToggleCalculator();
                } else {
                  window.dispatchEvent(new CustomEvent('toggle-calculator'));
                }
              }}
              className="lg:hidden w-8.5 h-8.5 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center bg-white dark:bg-[#181b21] border border-zinc-200 dark:border-[#2a2d37] text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-[#20242c] hover:text-zinc-900 dark:hover:text-white transition-colors cursor-pointer shrink-0"
              aria-label="Abrir Calculadora"
              title="Calculadora"
            >
              <Calculator className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                if (onToggleNotes) {
                  onToggleNotes();
                } else {
                  window.dispatchEvent(new CustomEvent('toggle-notes'));
                }
              }}
              className="w-8.5 h-8.5 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center bg-white dark:bg-[#181b21] border border-zinc-200 dark:border-[#2a2d37] text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-[#20242c] hover:text-zinc-900 dark:hover:text-white transition-colors cursor-pointer relative shrink-0"
              aria-label="Abrir Bloco de Notas"
              title="Notas"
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
              className={`w-8.5 h-8.5 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center border transition-colors cursor-pointer shrink-0 ${
                preferences.privacyMode
                  ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800/60 text-rose-600 dark:text-rose-400'
                  : 'bg-white dark:bg-[#181b21] border-zinc-200 dark:border-[#2a2d37] text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-[#20242c] hover:text-zinc-900 dark:hover:text-white'
              }`}
              aria-label="Alternar modo privacidade"
              title={preferences.privacyMode ? 'Mostrar valores' : 'Ocultar valores'}
            >
              {preferences.privacyMode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>

            <ThemeSwitch isDark={isDark} onToggle={() => setIsDark(prev => !prev)} />

            {/* Profile Menu */}
            <div className="relative shrink-0 ml-0.5" ref={profileMenuRef}>
              <button
                type="button"
                onClick={() => setIsProfileMenuOpen(prev => !prev)}
                className="flex items-center gap-2 h-9 pl-1.5 pr-2 rounded-lg bg-white dark:bg-[#181b21] border border-zinc-200 dark:border-[#2a2d37] hover:bg-zinc-50 dark:hover:bg-[#20242c] text-zinc-700 dark:text-zinc-200 transition-colors cursor-pointer whitespace-nowrap"
                aria-label="Menu do Perfil"
                aria-expanded={isProfileMenuOpen}
                title={userDisplayName}
              >
                <div className="w-6 h-6 rounded-md bg-zinc-900 dark:bg-zinc-200 flex items-center justify-center text-white dark:text-zinc-900 text-[11px] font-semibold overflow-hidden shrink-0">
                  {resolveAvatarSrc(user?.avatar) ? (
                    <img src={resolveAvatarSrc(user?.avatar)!} alt={userDisplayName} className="w-full h-full object-cover" />
                  ) : user ? (
                    <span>{userInitial}</span>
                  ) : (
                    <User className="w-3.5 h-3.5" />
                  )}
                </div>
                <span className="hidden sm:inline text-xs font-medium text-zinc-800 dark:text-zinc-200 truncate max-w-28 xl:max-w-36">
                  {userDisplayName}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 shrink-0 text-zinc-400 transition-transform duration-150 ${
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
                    className="absolute right-0 top-full mt-1.5 w-60 rounded-xl bg-white dark:bg-[#14161b] border border-zinc-200 dark:border-[#272a34] shadow-lg shadow-black/8 dark:shadow-black/40 z-50 p-1.5"
                  >
                    <div className="px-2.5 py-2 mb-1 border-b border-zinc-100 dark:border-[#22252e]">
                      <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                        {userDisplayName}
                      </p>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                        {user?.email || 'Conta local'}
                      </p>
                    </div>

                    <div className="space-y-0.5">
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
                        className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-[#1e212a] transition-colors cursor-pointer"
                      >
                        <User className="w-3.5 h-3.5 text-zinc-400" />
                        <span>Meu perfil</span>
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
                        className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-[#1e212a] transition-colors cursor-pointer"
                      >
                        <SettingsIcon className="w-3.5 h-3.5 text-zinc-400" />
                        <span>Configurações</span>
                      </button>
                    </div>

                    <div className="border-t border-zinc-100 dark:border-[#22252e] my-1" />

                    <button
                      type="button"
                      onClick={() => {
                        setIsProfileMenuOpen(false);
                        onLogout();
                      }}
                      className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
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

      {/* 2. SUB-HEADER DE CONTEXTO & AÇÕES */}
      <div className="w-full max-w-350 mx-auto px-3.5 sm:px-6 lg:px-8 pt-3.5 pb-2.5 sm:pt-6 sm:pb-4">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3 sm:gap-4">
          {/* Page Title */}
          <div className="min-w-0">
            <h2 className="text-lg sm:text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
              {currentTab === 'overview' && 'Visão geral'}
              {currentTab === 'transactions' && 'Faturas'}
              {currentTab === 'incomes' && 'Receitas'}
              {currentTab === 'planning' && 'Compras futuras'}
              {currentTab === 'savings' && 'Metas de economia'}
              {currentTab === 'settings' && 'Configurações'}
            </h2>
            <p className="text-[11px] sm:text-[13px] text-zinc-500 dark:text-zinc-400 mt-0.5 line-clamp-1 sm:line-clamp-none">
              {currentTab === 'overview' && 'Acompanhe receitas, despesas, vencimentos e limites do período.'}
              {currentTab === 'transactions' && 'Gerencie despesas, faturas, parcelas, pastas e comprovantes.'}
              {currentTab === 'incomes' && 'Controle salários, entradas, vencimentos e receitas recorrentes separadamente.'}
              {currentTab === 'planning' && 'Simule compras parceladas nos próximos meses antes de comprar.'}
              {currentTab === 'savings' && 'Escolha uma tabela de depósitos e marque cada valor guardado.'}
              {currentTab === 'settings' && 'Preferências de conta, aparência, categorias, contas e backup.'}
            </p>
          </div>

          {/* Right Toolbar Controls */}
          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2 w-full lg:w-auto sm:justify-between lg:justify-end">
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
                  <div className="flex-1 sm:flex-initial flex items-center justify-between gap-0.5 bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#272a34] rounded-xl p-1 shadow-2xs dark:shadow-none min-w-0">
                    <button
                      type="button"
                      onClick={onPrevMonth}
                      aria-label="Mês anterior"
                      className="p-1.5 hover:bg-zinc-100 dark:hover:bg-[#1e212a] rounded-lg transition-colors text-zinc-600 dark:text-zinc-300 cursor-pointer shrink-0"
                      title="Mês anterior"
                    >
                      <ChevronLeftIcon className="w-4 h-4" />
                    </button>

                    <span className="flex-1 sm:w-30 text-center text-xs font-semibold capitalize text-zinc-900 dark:text-zinc-100 whitespace-nowrap truncate select-none px-1">
                      {months[selectedMonth]} {selectedYear}
                    </span>

                    <button
                      type="button"
                      onClick={onNextMonth}
                      aria-label="Próximo mês"
                      className="p-1.5 hover:bg-zinc-100 dark:hover:bg-[#1e212a] rounded-lg transition-colors text-zinc-600 dark:text-zinc-300 cursor-pointer shrink-0"
                      title="Próximo mês"
                    >
                      <ChevronRightIcon className="w-4 h-4" />
                    </button>

                    {!isCurrentMonthActive && onResetToCurrentMonth && (
                      <button
                        type="button"
                        onClick={onResetToCurrentMonth}
                        className="ml-0.5 px-2 py-1 rounded-lg bg-zinc-100 dark:bg-[#20232c] hover:bg-zinc-200/80 dark:hover:bg-[#292d38] text-zinc-700 dark:text-zinc-200 text-[11px] font-medium flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                        title="Voltar para o mês atual"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span className="hidden sm:inline">Hoje</span>
                      </button>
                    )}
                  </div>
                )}

                {viewMode === 'custom' && (
                  <div className="w-full sm:w-auto grid grid-cols-[1fr_auto_1fr] sm:flex items-center gap-1.5 sm:gap-2 bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#272a34] rounded-xl px-2.5 sm:px-3 py-1.5">
                    <input
                      type="date"
                      aria-label="Data inicial do período"
                      value={customStartDate}
                      onChange={e => setCustomStartDate(e.target.value)}
                      className="min-w-0 bg-transparent text-[11px] sm:text-xs font-medium outline-none text-zinc-800 dark:text-zinc-200 cursor-pointer"
                    />
                    <span className="text-zinc-400 text-[11px] sm:text-xs">até</span>
                    <input
                      type="date"
                      aria-label="Data final do período"
                      value={customEndDate}
                      onChange={e => setCustomEndDate(e.target.value)}
                      className="min-w-0 bg-transparent text-[11px] sm:text-xs font-medium outline-none text-zinc-800 dark:text-zinc-200 cursor-pointer"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Action Buttons */}
            <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => onOpenNewTransaction('income')}
                className="flex items-center justify-center gap-1.5 bg-white dark:bg-[#181b21] hover:bg-emerald-50/70 dark:hover:bg-[#20242c] hover:border-emerald-300/80 dark:hover:border-[#363a47] active:scale-[0.99] text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-[#2b2f3a] shadow-2xs dark:shadow-none px-3 sm:px-3.5 py-2 rounded-xl font-medium text-xs transition-all cursor-pointer whitespace-nowrap"
                title="Registrar nova receita"
              >
                <ArrowUpRight className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>Nova receita</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenNewTransaction('expense')}
                className="flex items-center justify-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 active:scale-[0.99] text-white px-3.5 sm:px-4 py-2 rounded-xl font-medium text-xs transition-all cursor-pointer whitespace-nowrap shadow-xs"
                title="Novo lançamento"
              >
                <PlusIcon className="w-3.5 h-3.5 stroke-[2.5] shrink-0" />
                <span>Nova fatura</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 3. MOBILE FIXED BOTTOM NAVIGATION BAR */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#0e1015]/95 backdrop-blur-xl border-t border-zinc-200/90 dark:border-[#22252e] px-1 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] shadow-[0_-4px_18px_rgba(15,23,42,0.07)] dark:shadow-none">
        <div className="grid grid-cols-7 items-center max-w-lg mx-auto">
          {navTabs.slice(0, 3).map((tab) => {
            const Icon = tab.icon;
            const isActive = currentTab === tab.id;
            const isIncomeTab = tab.id === 'incomes';
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCurrentTab(tab.id)}
                className={`flex flex-col items-center justify-center py-1 px-0.5 min-w-0 rounded-xl transition-colors cursor-pointer ${
                  isActive
                    ? isIncomeTab
                      ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                      : 'text-indigo-600 dark:text-indigo-400 font-semibold'
                    : 'text-zinc-500 dark:text-zinc-400 font-medium active:text-zinc-800 dark:active:text-zinc-200'
                }`}
              >
                <span
                  className={`flex items-center justify-center px-2.5 py-0.5 rounded-full transition-colors ${
                    isActive
                      ? isIncomeTab
                        ? 'bg-emerald-500/12 dark:bg-emerald-500/20'
                        : 'bg-indigo-500/12 dark:bg-indigo-500/20'
                      : ''
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                </span>
                <span className="text-[10px] leading-tight mt-0.5 truncate max-w-full">{tab.shortLabel}</span>
              </button>
            );
          })}

          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={() => onOpenNewTransaction(currentTab === 'incomes' ? 'income' : 'expense')}
              className={`w-10.5 h-10.5 -mt-3.5 rounded-2xl text-white flex items-center justify-center shadow-md border-2 border-white dark:border-[#0e1015] active:scale-95 transition-transform cursor-pointer shrink-0 ${
                currentTab === 'incomes' ? 'bg-emerald-600 shadow-emerald-600/25' : 'bg-indigo-600 shadow-indigo-600/25'
              }`}
              aria-label={currentTab === 'incomes' ? 'Nova receita' : 'Nova fatura'}
            >
              <PlusIcon className="w-5 h-5 stroke-[2.6]" />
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
                className={`flex flex-col items-center justify-center py-1 px-0.5 min-w-0 rounded-xl transition-colors cursor-pointer ${
                  isActive
                    ? 'text-indigo-600 dark:text-indigo-400 font-semibold'
                    : 'text-zinc-500 dark:text-zinc-400 font-medium active:text-zinc-800 dark:active:text-zinc-200'
                }`}
              >
                <span
                  className={`flex items-center justify-center px-2.5 py-0.5 rounded-full transition-colors ${
                    isActive ? 'bg-indigo-500/12 dark:bg-indigo-500/20' : ''
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                </span>
                <span className="text-[10px] leading-tight mt-0.5 truncate max-w-full">{tab.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
