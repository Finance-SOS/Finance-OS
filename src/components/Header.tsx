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
  StickyNote,
  Calculator,
  ShoppingBag,
  PiggyBank,
  ArrowUpRight,
  TrendingUp,
  Wallet,
  Landmark,
  Bell,
  Check,
  CheckCircle2,
  Clock,
  AlertCircle,
} from 'lucide-react';
import { AppPreferences } from '../lib/settings';
import { formatCurrency } from '../lib/utils';
import { formatFullDate } from '../lib/categoryIcons';
import { getTransactionKey, type DueAlertItem } from '../lib/dateUtils';
import { resolveAvatarSrc } from '../lib/avatars';
import type { Transaction, UserProfile } from '../types';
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
  currentCashBalance?: number;
  upcomingBills?: DueAlertItem[];
  upcomingIncomes?: DueAlertItem[];
  onNavigateToTransactions?: (filters?: { status?: string; category?: string; folder?: string }) => void;
  onNavigateToIncomes?: () => void;
  onQuickPayTransaction?: (tx: Transaction) => void;
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Bom dia';
  if (hour < 18) return 'Boa tarde';
  return 'Boa noite';
}

function formatHeaderDate(date: Date): string {
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
      .format(date)
      .replace(/\.$/, '');
  } catch {
    return date.toLocaleDateString('pt-BR');
  }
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
  currentCashBalance = 0,
  upcomingBills = [],
  upcomingIncomes = [],
  onNavigateToTransactions,
  onNavigateToIncomes,
  onQuickPayTransaction,
}: HeaderProps) {
  const now = new Date();
  const isCurrentMonthActive = selectedMonth === now.getMonth() && selectedYear === now.getFullYear();

  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isAlertsMenuOpen, setIsAlertsMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const alertsMenuRef = useRef<HTMLDivElement>(null);

  const totalAlertsCount = upcomingBills.length + upcomingIncomes.length;
  const hasUrgentAlert =
    upcomingBills.some((b) => b.urgency === 'overdue' || b.urgency === 'today') ||
    upcomingIncomes.some((i) => i.urgency === 'today');

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) {
        setIsProfileMenuOpen(false);
      }
      if (alertsMenuRef.current && !alertsMenuRef.current.contains(event.target as Node)) {
        setIsAlertsMenuOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsProfileMenuOpen(false);
        setIsAlertsMenuOpen(false);
      }
    }
    if (isProfileMenuOpen || isAlertsMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isProfileMenuOpen, isAlertsMenuOpen]);

  const userInitial = (user?.name?.[0] || user?.email?.[0] || 'U').toUpperCase();
  const userDisplayName = user?.name || user?.email?.split('@')[0] || 'Usuário';
  const userFirstName = userDisplayName.split(' ')[0];
  const avatarSrc = resolveAvatarSrc(user?.avatar);

  const navTabs = [
    { id: 'overview' as const, label: 'Visão Geral', shortLabel: 'Painel', icon: LayoutDashboard },
    { id: 'transactions' as const, label: 'Faturas', shortLabel: 'Faturas', icon: ListOrdered },
    { id: 'incomes' as const, label: 'Receitas', shortLabel: 'Receitas', icon: TrendingUp },
    { id: 'planning' as const, label: 'Compras', shortLabel: 'Compras', icon: ShoppingBag },
    { id: 'savings' as const, label: 'Metas', shortLabel: 'Metas', icon: PiggyBank },
    { id: 'settings' as const, label: 'Ajustes', shortLabel: 'Ajustes', icon: SettingsIcon },
  ];

  const triggerNotes = () => {
    if (onToggleNotes) onToggleNotes();
    else window.dispatchEvent(new CustomEvent('toggle-notes'));
  };

  const triggerCalculator = () => {
    if (onToggleCalculator) onToggleCalculator();
    else window.dispatchEvent(new CustomEvent('toggle-calculator'));
  };

  const pageMeta: Record<AppTab, { title: string; subtitle: string }> = {
    overview: {
      title: 'Visão Financeira',
      subtitle: `${getGreeting()}, ${userFirstName} — veja como estão seu caixa, vencimentos e metas agora.`,
    },
    transactions: {
      title: 'Faturas e Despesas',
      subtitle: 'Controle contas fixas, parcelas, pastas e comprovantes em um só lugar.',
    },
    incomes: {
      title: 'Receitas e Entradas',
      subtitle: 'Acompanhe salários, recebimentos previstos e entradas recorrentes.',
    },
    planning: {
      title: 'Compras Futuras',
      subtitle: 'Simule o impacto de compras parceladas no seu orçamento dos próximos meses.',
    },
    savings: {
      title: 'Metas de Economia',
      subtitle: 'Acompanhe reservas, desafios de depósito e objetivos passo a passo.',
    },
    settings: {
      title: 'Configurações',
      subtitle: 'Gerencie perfil, aparência, categorias, contas bancárias e privacidade.',
    },
  };

  const activeMeta = pageMeta[currentTab];

  return (
    <header className="w-full relative z-30 print:hidden">
      {/* 1. TOP FLOATING NAVIGATION BAR (Velora Style) */}
      <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pt-safe">
        <div className="h-16 sm:h-[74px] flex items-center justify-between gap-3">
          {/* Brand Identity */}
          <button
            type="button"
            onClick={() => setCurrentTab('overview')}
            className="flex items-center gap-2.5 sm:gap-3 cursor-pointer text-left shrink-0 group"
          >
            <span className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white text-[#144350] flex items-center justify-center shadow-md shadow-black/10 group-hover:scale-105 transition-transform shrink-0">
              <Wallet className="w-4.5 h-4.5 sm:w-5 sm:h-5 stroke-[2.2]" />
            </span>
            <div className="leading-tight">
              <span className="block text-[15px] sm:text-[17px] font-semibold tracking-tight text-white">
                Finanças
              </span>
              <span className="hidden sm:block text-[9.5px] font-semibold uppercase tracking-[0.2em] text-white/65">
                FINANCE OS
              </span>
            </div>
          </button>

          {/* Center Translucent Pill Navigation (Desktop) */}
          <nav
            aria-label="Navegação principal"
            className="hidden lg:flex items-center gap-1 p-1.5 rounded-full bg-white/12 border border-white/20 backdrop-blur-md shadow-sm"
          >
            {navTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = currentTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => setCurrentTab(tab.id)}
                  className={`relative flex items-center gap-2 px-3.5 xl:px-4 py-2 rounded-full text-[13px] transition-all cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-white text-[#123842] font-semibold shadow-sm'
                      : 'text-white/80 hover:text-white hover:bg-white/10 font-medium'
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isActive ? 'text-[#156773] stroke-[2.3]' : 'text-white/75 stroke-[1.9]'
                    }`}
                  />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Utility Controls + Caixa Pill + Avatar Menu */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCurrentTab('overview')}
              title="Caixa atual: receitas no vencimento até hoje menos faturas já pagas"
              className="hidden xl:inline-flex items-center gap-2 pl-2 pr-3.5 h-9 rounded-full bg-white/14 hover:bg-white/22 border border-white/25 backdrop-blur-md transition-all cursor-pointer shrink-0"
            >
              <span
                className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 border ${
                  currentCashBalance >= 0
                    ? 'bg-emerald-400/25 border-emerald-300/40 text-emerald-200'
                    : 'bg-rose-400/25 border-rose-300/40 text-rose-200'
                }`}
              >
                <Landmark className="w-3.5 h-3.5" />
              </span>
              <span className="text-[10.5px] font-medium uppercase tracking-wider text-white/75">
                Caixa
              </span>
              <span
                className={`text-xs font-semibold font-mono-numbers whitespace-nowrap ${
                  currentCashBalance >= 0 ? 'text-white' : 'text-rose-200'
                }`}
              >
                {formatCurrency(currentCashBalance)}
              </span>
            </button>

            <button
              type="button"
              onClick={triggerCalculator}
              className="w-9 h-9 rounded-full flex items-center justify-center bg-white/12 hover:bg-white/22 border border-white/20 text-white/90 hover:text-white backdrop-blur-md transition-colors cursor-pointer shrink-0"
              aria-label="Abrir Calculadora"
              title="Calculadora rápida"
            >
              <Calculator className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={triggerNotes}
              className="w-9 h-9 rounded-full flex items-center justify-center bg-white/12 hover:bg-white/22 border border-white/20 text-white/90 hover:text-white backdrop-blur-md transition-colors cursor-pointer relative shrink-0"
              aria-label="Abrir Bloco de Notas"
              title="Bloco de notas"
            >
              <StickyNote className="w-4 h-4" />
              {notesCount !== undefined && notesCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-emerald-400 text-[#0b272e] text-[9px] font-bold flex items-center justify-center shadow-xs">
                  {notesCount > 9 ? '9+' : notesCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => updatePreferences({ privacyMode: !preferences.privacyMode })}
              className={`w-9 h-9 rounded-full flex items-center justify-center border backdrop-blur-md transition-colors cursor-pointer shrink-0 ${
                preferences.privacyMode
                  ? 'bg-rose-500/30 border-rose-300/50 text-white'
                  : 'bg-white/12 hover:bg-white/22 border-white/20 text-white/90 hover:text-white'
              }`}
              aria-label="Alternar modo privacidade"
              title={preferences.privacyMode ? 'Mostrar valores' : 'Ocultar valores'}
            >
              {preferences.privacyMode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>

            <ThemeSwitch variant="glass" isDark={isDark} onToggle={() => setIsDark((prev) => !prev)} />

            {/* Due Alerts Notification Bell (Velora Style) */}
            <div className="relative shrink-0" ref={alertsMenuRef}>
              <button
                type="button"
                onClick={() => {
                  setIsAlertsMenuOpen((prev) => !prev);
                  setIsProfileMenuOpen(false);
                }}
                className={`w-9 h-9 rounded-full flex items-center justify-center border backdrop-blur-md transition-colors cursor-pointer relative shrink-0 ${
                  isAlertsMenuOpen
                    ? 'bg-white text-[#144350] border-white'
                    : 'bg-white/12 hover:bg-white/22 border-white/20 text-white/90 hover:text-white'
                }`}
                aria-label="Avisos de vencimentos e recebimentos"
                aria-expanded={isAlertsMenuOpen}
                title={
                  totalAlertsCount > 0
                    ? `${totalAlertsCount} aviso(s) de vencimento/recebimento`
                    : 'Avisos de vencimentos'
                }
              >
                <Bell className="w-4 h-4" />
                {totalAlertsCount > 0 && (
                  <span
                    className={`absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full text-[9px] font-bold flex items-center justify-center shadow-xs ${
                      hasUrgentAlert
                        ? 'bg-rose-500 text-white'
                        : 'bg-amber-400 text-[#122a33]'
                    }`}
                  >
                    {totalAlertsCount > 9 ? '9+' : totalAlertsCount}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {isAlertsMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.97 }}
                    transition={{ duration: 0.14 }}
                    className="fixed sm:absolute right-3 sm:right-0 top-16 sm:top-full sm:mt-2 w-[calc(100vw-1.5rem)] sm:w-96 max-w-sm rounded-2xl bg-white dark:bg-[#121e24] border border-zinc-200/90 dark:border-white/12 shadow-2xl shadow-black/20 z-50 overflow-hidden"
                  >
                    <div className="px-4 py-3 border-b border-zinc-100 dark:border-white/8 flex items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                          Avisos de Vencimento
                        </p>
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                          Faturas prestes a vencer e receitas a receber
                        </p>
                      </div>
                      {totalAlertsCount > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-teal-50 dark:bg-teal-950/60 text-[#156773] dark:text-teal-300 text-[10.5px] font-semibold font-mono-numbers">
                          {totalAlertsCount}
                        </span>
                      )}
                    </div>

                    <div className="max-h-96 overflow-y-auto p-2.5 space-y-3">
                      {totalAlertsCount === 0 ? (
                        <div className="py-8 text-center">
                          <CheckCircle2 className="w-7 h-7 text-emerald-500 mx-auto mb-2 opacity-80" />
                          <p className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                            Tudo em dia!
                          </p>
                          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                            Nenhuma fatura ou receita próxima do vencimento.
                          </p>
                        </div>
                      ) : (
                        <>
                          {upcomingIncomes.length > 0 && (
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between px-1.5">
                                <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                                  Receitas ({upcomingIncomes.length})
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setIsAlertsMenuOpen(false);
                                    if (onNavigateToIncomes) onNavigateToIncomes();
                                    else setCurrentTab('incomes');
                                  }}
                                  className="text-[10.5px] font-medium text-[#156773] dark:text-teal-300 hover:underline cursor-pointer"
                                >
                                  Ver receitas
                                </button>
                              </div>

                              {upcomingIncomes.slice(0, 5).map((item) => {
                                const badge =
                                  item.urgency === 'today'
                                    ? item.isPaid
                                      ? 'Vence hoje · Paga'
                                      : 'Vence hoje'
                                    : item.urgency === 'soon'
                                      ? item.diffDays === 1
                                        ? 'Vai receber amanhã'
                                        : `Vai receber em ${item.diffDays}d`
                                      : `Venceu há ${Math.abs(item.diffDays)}d`;

                                return (
                                  <div
                                    key={getTransactionKey(item)}
                                    className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200/70 dark:border-emerald-800/35"
                                  >
                                    <div className="min-w-0">
                                      <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                                        {item.description}
                                      </p>
                                      <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                                        <span
                                          className={`inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
                                            item.urgency === 'today'
                                              ? 'bg-emerald-500/20 text-emerald-800 dark:text-emerald-300'
                                              : item.urgency === 'soon'
                                                ? 'bg-sky-500/20 text-sky-800 dark:text-sky-300'
                                                : 'bg-amber-500/20 text-amber-800 dark:text-amber-300'
                                          }`}
                                        >
                                          {item.urgency === 'today' && item.isPaid ? (
                                            <CheckCircle2 className="w-2.5 h-2.5" />
                                          ) : (
                                            <Clock className="w-2.5 h-2.5" />
                                          )}
                                          {badge}
                                        </span>
                                        <span className="text-[10px] font-mono-numbers text-zinc-500 dark:text-zinc-400">
                                          {formatFullDate(item.date)}
                                        </span>
                                      </div>
                                    </div>
                                    <span className="text-xs font-bold font-mono-numbers text-emerald-600 dark:text-emerald-400 shrink-0">
                                      +{formatCurrency(item.amount)}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {upcomingBills.length > 0 && (
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between px-1.5">
                                <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                                  Faturas ({upcomingBills.length})
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setIsAlertsMenuOpen(false);
                                    if (onNavigateToTransactions) onNavigateToTransactions({ status: 'pending' });
                                    else setCurrentTab('transactions');
                                  }}
                                  className="text-[10.5px] font-medium text-[#156773] dark:text-teal-300 hover:underline cursor-pointer"
                                >
                                  Ver pendentes
                                </button>
                              </div>

                              {upcomingBills.slice(0, 5).map((item) => {
                                const badge =
                                  item.urgency === 'overdue'
                                    ? `Atrasada há ${Math.abs(item.diffDays)}d`
                                    : item.urgency === 'today'
                                      ? 'Vence hoje'
                                      : item.diffDays === 1
                                        ? 'Vai vencer amanhã'
                                        : `Vai vencer em ${item.diffDays}d`;

                                return (
                                  <div
                                    key={getTransactionKey(item)}
                                    className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-zinc-50 dark:bg-white/[0.04] border border-zinc-200/80 dark:border-white/8"
                                  >
                                    <div className="min-w-0">
                                      <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                                        {item.description}
                                      </p>
                                      <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                                        <span
                                          className={`inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
                                            item.urgency === 'overdue'
                                              ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                                              : 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                                          }`}
                                        >
                                          <AlertCircle className="w-2.5 h-2.5" />
                                          {badge}
                                        </span>
                                        <span className="text-[10px] font-mono-numbers text-zinc-500 dark:text-zinc-400">
                                          {formatFullDate(item.date)}
                                        </span>
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-1.5 shrink-0">
                                      <span className="text-xs font-bold font-mono-numbers text-zinc-900 dark:text-zinc-100">
                                        {formatCurrency(item.amount)}
                                      </span>
                                      {onQuickPayTransaction && (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const { diffDays: _d, urgency: _u, ...tx } = item;
                                            onQuickPayTransaction({ ...tx, isPaid: true });
                                          }}
                                          title="Marcar fatura como paga"
                                          className="w-6.5 h-6.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center transition-colors cursor-pointer"
                                        >
                                          <Check className="w-3.5 h-3.5" />
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Profile Avatar Dropdown */}
            <div className="relative shrink-0" ref={profileMenuRef}>
              <button
                type="button"
                onClick={() => setIsProfileMenuOpen((prev) => !prev)}
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-full ring-2 ring-white/45 hover:ring-white/80 bg-white/20 text-white flex items-center justify-center text-xs font-bold overflow-hidden transition-all cursor-pointer shadow-sm"
                aria-label="Menu do Perfil"
                aria-expanded={isProfileMenuOpen}
                title={userDisplayName}
              >
                {avatarSrc ? (
                  <img src={avatarSrc} alt={userDisplayName} className="w-full h-full object-cover" />
                ) : user ? (
                  <span>{userInitial}</span>
                ) : (
                  <User className="w-4 h-4" />
                )}
              </button>

              <AnimatePresence>
                {isProfileMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.97 }}
                    transition={{ duration: 0.14 }}
                    className="absolute right-0 top-full mt-2 w-60 rounded-2xl bg-white dark:bg-[#121e24] border border-zinc-200/90 dark:border-white/12 shadow-xl shadow-black/15 z-50 p-1.5"
                  >
                    <div className="px-3 py-2.5 mb-1 border-b border-zinc-100 dark:border-white/8">
                      <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                        {userDisplayName}
                      </p>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                        {user?.email || 'Conta ativa'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setIsProfileMenuOpen(false);
                        if (onNavigateToSettings) onNavigateToSettings('perfil');
                        else setCurrentTab('settings');
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/8 cursor-pointer transition-colors"
                    >
                      <User className="w-3.5 h-3.5 text-zinc-400" />
                      <span>Meu perfil</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsProfileMenuOpen(false);
                        if (onNavigateToSettings) onNavigateToSettings('aparencia');
                        else setCurrentTab('settings');
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/8 cursor-pointer transition-colors"
                    >
                      <SettingsIcon className="w-3.5 h-3.5 text-zinc-400" />
                      <span>Aparência e preferências</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsProfileMenuOpen(false);
                        onLogout();
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer transition-colors mt-0.5"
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
      </div>

      {/* 2. ATMOSPHERIC HERO GREETING & PERIOD/ACTION CONTROLS */}
      <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pt-2 pb-5 sm:pt-3 sm:pb-6">
        <div className="flex flex-col xl:flex-row justify-between items-start xl:items-end gap-4">
          {/* Left: Live Status Pill + Mobile/Tablet Caixa Pill + Airy Title + Greeting */}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/12 border border-white/20 backdrop-blur-md text-[11px] font-medium text-white/90">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isDatabaseConnected
                      ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]'
                      : 'bg-amber-400'
                  }`}
                />
                <span>{isDatabaseConnected ? 'Ao vivo' : 'Cache local'}</span>
                <span className="text-white/40">•</span>
                <span className="capitalize">{formatHeaderDate(now)}</span>
              </div>

              <button
                type="button"
                onClick={() => setCurrentTab('overview')}
                title="Caixa atual: receitas no vencimento até hoje menos faturas já pagas"
                className="inline-flex xl:hidden items-center gap-1.5 px-3 py-1 rounded-full bg-white/16 hover:bg-white/24 border border-white/25 backdrop-blur-md text-[11px] transition-colors cursor-pointer"
              >
                <Landmark
                  className={`w-3 h-3 shrink-0 ${
                    currentCashBalance >= 0 ? 'text-emerald-300' : 'text-rose-300'
                  }`}
                />
                <span className="text-white/75 font-medium">Caixa:</span>
                <span
                  className={`font-semibold font-mono-numbers ${
                    currentCashBalance >= 0 ? 'text-white' : 'text-rose-200'
                  }`}
                >
                  {formatCurrency(currentCashBalance)}
                </span>
              </button>
            </div>

            <h1 className="mt-2.5 text-[28px] sm:text-[38px] font-normal tracking-[-0.025em] leading-[1.08] text-white">
              {activeMeta.title}
            </h1>
            <p className="text-xs sm:text-[13.5px] text-white/75 mt-1.5 max-w-2xl">
              {activeMeta.subtitle}
            </p>
          </div>

          {/* Right: Period Controls + Signature Pill Actions */}
          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 w-full xl:w-auto xl:justify-end">
            {currentTab !== 'settings' && currentTab !== 'savings' && (
              <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap w-full sm:w-auto">
                <CustomSelect
                  value={viewMode}
                  onChange={(val) => setViewMode(val as ViewMode)}
                  icon={<Calendar className="w-3.5 h-3.5" />}
                  size="md"
                  variant="glass"
                  className={viewMode === 'month' ? 'w-32 sm:w-auto shrink-0' : 'flex-1 sm:flex-initial'}
                  menuMinWidth={195}
                  options={[
                    { value: 'month', label: 'Mensal' },
                    { value: '7days', label: 'Últimos 7 dias' },
                    { value: '30days', label: 'Últimos 30 dias' },
                    { value: 'custom', label: 'Personalizado' },
                  ]}
                />

                {viewMode === 'month' && (
                  <div className="flex-1 sm:flex-initial flex items-center justify-between gap-0.5 bg-white/12 border border-white/22 backdrop-blur-md rounded-full p-1 min-w-0 text-white">
                    <button
                      type="button"
                      onClick={onPrevMonth}
                      aria-label="Mês anterior"
                      className="w-7 h-7 flex items-center justify-center hover:bg-white/15 rounded-full transition-colors text-white/85 hover:text-white cursor-pointer shrink-0"
                    >
                      <ChevronLeftIcon className="w-4 h-4" />
                    </button>

                    <span className="flex-1 sm:w-32 text-center text-xs font-medium capitalize text-white whitespace-nowrap truncate select-none px-1">
                      {months[selectedMonth]} {selectedYear}
                    </span>

                    <button
                      type="button"
                      onClick={onNextMonth}
                      aria-label="Próximo mês"
                      className="w-7 h-7 flex items-center justify-center hover:bg-white/15 rounded-full transition-colors text-white/85 hover:text-white cursor-pointer shrink-0"
                    >
                      <ChevronRightIcon className="w-4 h-4" />
                    </button>

                    {!isCurrentMonthActive && onResetToCurrentMonth && (
                      <button
                        type="button"
                        onClick={onResetToCurrentMonth}
                        className="mr-0.5 px-2.5 py-1 rounded-full bg-white/18 hover:bg-white/28 text-white text-[11px] font-medium flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                        title="Voltar para o mês atual"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span className="hidden sm:inline">Hoje</span>
                      </button>
                    )}
                  </div>
                )}

                {viewMode === 'custom' && (
                  <div className="w-full sm:w-auto grid grid-cols-[1fr_auto_1fr] sm:flex items-center gap-1.5 sm:gap-2 bg-white/12 border border-white/22 backdrop-blur-md rounded-full px-3.5 py-1.5 text-white">
                    <input
                      type="date"
                      aria-label="Data inicial do período"
                      value={customStartDate}
                      onChange={(e) => setCustomStartDate(e.target.value)}
                      className="min-w-0 bg-transparent text-[11px] sm:text-xs font-medium outline-none text-white cursor-pointer [color-scheme:dark]"
                    />
                    <span className="text-white/60 text-[11px] sm:text-xs">até</span>
                    <input
                      type="date"
                      aria-label="Data final do período"
                      value={customEndDate}
                      onChange={(e) => setCustomEndDate(e.target.value)}
                      className="min-w-0 bg-transparent text-[11px] sm:text-xs font-medium outline-none text-white cursor-pointer [color-scheme:dark]"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Signature Velora Action Pills */}
            <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => onOpenNewTransaction('income')}
                className="flex items-center justify-center gap-1.5 bg-white/12 hover:bg-white/22 border border-white/25 text-white backdrop-blur-md px-4 h-10 rounded-full font-medium text-xs transition-all cursor-pointer whitespace-nowrap"
                title="Registrar nova receita"
              >
                <ArrowUpRight className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                <span>Nova Receita</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenNewTransaction('expense')}
                className="flex items-center justify-between sm:justify-center gap-2.5 bg-white hover:bg-slate-50 text-[#123842] pl-4 pr-1.5 h-10 rounded-full font-semibold text-xs shadow-lg shadow-black/10 transition-all cursor-pointer whitespace-nowrap active:scale-[0.98]"
                title="Registrar nova fatura"
              >
                <span>Nova Fatura</span>
                <span className="w-7 h-7 rounded-full bg-[#156773] text-white flex items-center justify-center shrink-0">
                  <PlusIcon className="w-3.5 h-3.5 stroke-[2.5]" />
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 3. MOBILE FIXED BOTTOM NAVIGATION BAR */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/92 dark:bg-[#0f1a20]/95 backdrop-blur-xl border-t border-zinc-200/80 dark:border-white/10 px-1.5 pt-1.5 pb-[max(0.45rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(12,38,46,0.08)]">
        <div className="grid grid-cols-7 items-center max-w-lg mx-auto">
          {navTabs.slice(0, 3).map((tab) => {
            const Icon = tab.icon;
            const isActive = currentTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCurrentTab(tab.id)}
                className={`flex flex-col items-center justify-center py-1 px-0.5 min-w-0 rounded-xl transition-colors cursor-pointer ${
                  isActive
                    ? 'text-[#156773] dark:text-teal-300 font-semibold'
                    : 'text-zinc-400 dark:text-zinc-500 font-medium'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'stroke-[2.3]' : 'stroke-[1.8]'}`} />
                <span className="text-[10px] leading-tight mt-0.5 truncate max-w-full">{tab.shortLabel}</span>
              </button>
            );
          })}

          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={() => onOpenNewTransaction(currentTab === 'incomes' ? 'income' : 'expense')}
              className="w-11 h-11 rounded-full bg-[#156773] hover:bg-[#11555f] text-white shadow-md shadow-[#156773]/30 flex items-center justify-center active:scale-95 transition-transform cursor-pointer shrink-0"
              aria-label={currentTab === 'incomes' ? 'Nova receita' : 'Nova fatura'}
            >
              <PlusIcon className="w-5 h-5 stroke-[2.4]" />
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
                    ? 'text-[#156773] dark:text-teal-300 font-semibold'
                    : 'text-zinc-400 dark:text-zinc-500 font-medium'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'stroke-[2.3]' : 'stroke-[1.8]'}`} />
                <span className="text-[10px] leading-tight mt-0.5 truncate max-w-full">{tab.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
}
