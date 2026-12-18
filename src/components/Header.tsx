import React, { useState, useEffect, useRef } from 'react';
import {
  Eye,
  EyeOff,
  StickyNote,
  Calculator,
  Wallet,
  Landmark,
  Pencil,
  Search,
} from 'lucide-react';
import { AppPreferences } from '../lib/settings';
import { formatCurrency } from '../lib/utils';
import type { DueAlertItem } from '../lib/dateUtils';
import { resolveAvatarSrc } from '../lib/avatars';
import type { Transaction, UserProfile } from '../types';
import type { SettingsTab } from './Settings';
import { ThemeSwitch } from './ThemeSwitch';
import {
  formatHeaderDate,
  getPageMeta,
  type AppTab,
  type ViewMode,
} from './header/headerUtils';
import { HeaderNavigation } from './header/HeaderNavigation';
import { AlertsPopover } from './header/AlertsPopover';
import { UserProfileMenu } from './header/UserProfileMenu';
import { HeaderHero } from './header/HeaderHero';
import { MobileMenu } from './header/MobileMenu';

export type { ViewMode, AppTab };

export interface HeaderProps {
  currentTab: AppTab;
  setCurrentTab: (tab: AppTab) => void;

  isDatabaseConnected: boolean;
  isLoading?: boolean;
  showCashSkeleton?: boolean;
  isOfflineCacheMode?: boolean;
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
  onToggleBot?: () => void;
  notesCount?: number;
  currentCashBalance?: number;
  onEditCashBalance?: () => void;
  upcomingBills?: DueAlertItem[];
  upcomingIncomes?: DueAlertItem[];
  onNavigateToTransactions?: (filters?: { status?: string; category?: string; folder?: string }) => void;
  onNavigateToIncomes?: () => void;
  onQuickPayTransaction?: (tx: Transaction) => void;
  onOpenCommandPalette?: () => void;
}

export function Header({
  currentTab,
  setCurrentTab,
  isDatabaseConnected,
  isLoading = false,
  showCashSkeleton = false,
  isOfflineCacheMode = false,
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
  onToggleBot,
  notesCount,
  currentCashBalance = 0,
  onEditCashBalance,
  upcomingBills = [],
  upcomingIncomes = [],
  onNavigateToTransactions,
  onNavigateToIncomes,
  onQuickPayTransaction,
  onOpenCommandPalette,
}: HeaderProps) {
  const now = new Date();
  const isCurrentMonthActive = selectedMonth === now.getMonth() && selectedYear === now.getFullYear();

  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isAlertsMenuOpen, setIsAlertsMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const alertsMenuRef = useRef<HTMLDivElement>(null);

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

  const triggerNotes = () => {
    if (onToggleNotes) onToggleNotes();
    else window.dispatchEvent(new CustomEvent('toggle-notes'));
  };

  const triggerCalculator = () => {
    if (onToggleCalculator) onToggleCalculator();
    else window.dispatchEvent(new CustomEvent('toggle-calculator'));
  };

  const activeMeta = getPageMeta(currentTab, userFirstName);

  return (
    <header className="w-full relative z-30 print:hidden">
      {/* 1. TOP FLOATING NAVIGATION BAR (Velora Style) */}
      <div className="w-full max-w-340 mx-auto px-3 sm:px-6 lg:px-8 pt-safe">
        <div className="h-15 sm:h-18 flex items-center justify-between gap-2 lg:gap-3">
          {/* Brand Identity */}
          <button
            type="button"
            onClick={() => setCurrentTab('overview')}
            className="flex items-center gap-2 sm:gap-2.5 cursor-pointer text-left shrink-0 group"
          >
            <span className="w-8 h-8 sm:w-9.5 sm:h-9.5 rounded-full bg-white text-indigo-800 flex items-center justify-center shadow-md shadow-black/10 group-hover:scale-105 transition-transform shrink-0">
              <Wallet className="w-4 h-4 sm:w-4.5 sm:h-4.5 stroke-[2.2]" />
            </span>
            <div className="leading-tight">
              <span className="block text-[14px] sm:text-[16px] font-semibold tracking-tight text-white">
                Finanças
              </span>
              <span className="hidden sm:block text-[9px] font-semibold uppercase tracking-[0.2em] text-white/65">
                FINANCE OS
              </span>
            </div>
          </button>

          {/* Center Translucent Pill Navigation (Desktop) */}
          <HeaderNavigation currentTab={currentTab} setCurrentTab={setCurrentTab} />

          {/* Right Utility Controls + Caixa Pill + Avatar Menu */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => (onEditCashBalance ? onEditCashBalance() : setCurrentTab('overview'))}
              disabled={showCashSkeleton}
              title={
                showCashSkeleton
                  ? 'Aguardando conexão com o banco de dados'
                  : 'Clique para editar o saldo atual (Caixa)'
              }
              className="hidden 2xl:inline-flex items-center gap-2 pl-2 pr-3 h-9 rounded-full bg-white/14 hover:bg-white/24 border border-white/25 backdrop-blur-md transition-all cursor-pointer disabled:cursor-wait shrink-0 group"
            >
              <span
                className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 border ${
                  showCashSkeleton
                    ? 'bg-white/15 border-white/25 text-white/70'
                    : currentCashBalance >= 0
                      ? 'bg-emerald-400/25 border-emerald-300/40 text-emerald-200'
                      : 'bg-rose-400/25 border-rose-300/40 text-rose-200'
                }`}
              >
                <Landmark className="w-3.5 h-3.5" />
              </span>
              <span className="text-[10.5px] font-medium uppercase tracking-wider text-white/75">
                Caixa
              </span>
              {showCashSkeleton ? (
                <span
                  aria-hidden="true"
                  className="inline-block w-20 h-3.5 rounded-full skeleton-shimmer-glass"
                />
              ) : (
                <span
                  className={`text-xs font-semibold font-mono-numbers whitespace-nowrap ${
                    currentCashBalance >= 0 ? 'text-white' : 'text-rose-200'
                  }`}
                >
                  {formatCurrency(currentCashBalance)}
                </span>
              )}
              {!showCashSkeleton && onEditCashBalance && (
                <Pencil className="w-3 h-3 text-white/55 group-hover:text-white transition-colors shrink-0" />
              )}
            </button>

            <button
              type="button"
              onClick={triggerCalculator}
              className="hidden sm:flex w-9 h-9 rounded-full items-center justify-center bg-white/12 hover:bg-white/22 border border-white/20 text-white/90 hover:text-white backdrop-blur-md transition-colors cursor-pointer shrink-0"
              aria-label="Abrir Calculadora"
              title="Calculadora rápida"
            >
              <Calculator className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={triggerNotes}
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center bg-white/12 hover:bg-white/22 border border-white/20 text-white/90 hover:text-white backdrop-blur-md transition-colors cursor-pointer relative shrink-0"
              aria-label="Abrir Bloco de Notas"
              title="Bloco de notas"
            >
              <StickyNote className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              {notesCount !== undefined && notesCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-emerald-400 text-indigo-950 text-[9px] font-bold flex items-center justify-center shadow-xs">
                  {notesCount > 9 ? '9+' : notesCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => updatePreferences({ privacyMode: !preferences.privacyMode })}
              className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center border backdrop-blur-md transition-colors cursor-pointer shrink-0 ${
                preferences.privacyMode
                  ? 'bg-rose-500/30 border-rose-300/50 text-white'
                  : 'bg-white/12 hover:bg-white/22 border-white/20 text-white/90 hover:text-white'
              }`}
              aria-label="Alternar modo privacidade"
              title={preferences.privacyMode ? 'Mostrar valores' : 'Ocultar valores'}
            >
              {preferences.privacyMode ? (
                <EyeOff className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              ) : (
                <Eye className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              )}
            </button>

            {onOpenCommandPalette && (
              <button
                type="button"
                onClick={onOpenCommandPalette}
                className="h-8 w-8 sm:h-9 sm:w-9 xl:w-auto xl:px-2.5 rounded-full flex items-center justify-center gap-1.5 bg-white/12 hover:bg-white/22 border border-white/20 text-white/90 hover:text-white backdrop-blur-md transition-colors cursor-pointer shrink-0"
                aria-label="Abrir busca global (Ctrl+K)"
                title="Busca rápida e comandos (Ctrl+K)"
              >
                <Search className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                <kbd className="hidden xl:inline-flex items-center px-1.5 py-0.5 rounded-md bg-white/15 border border-white/20 text-[10px] font-semibold font-mono leading-none text-white/90 whitespace-nowrap">
                  Ctrl K
                </kbd>
              </button>
            )}

            <ThemeSwitch variant="glass" isDark={isDark} onToggle={() => setIsDark((prev) => !prev)} />

            {/* Due Alerts Notification Bell (Velora Style) */}
            <AlertsPopover
              isOpen={isAlertsMenuOpen}
              onToggle={() => {
                setIsAlertsMenuOpen((prev) => !prev);
                setIsProfileMenuOpen(false);
              }}
              onClose={() => setIsAlertsMenuOpen(false)}
              menuRef={alertsMenuRef}
              upcomingBills={upcomingBills}
              upcomingIncomes={upcomingIncomes}
              onNavigateToIncomes={onNavigateToIncomes}
              onNavigateToTransactions={onNavigateToTransactions}
              onQuickPayTransaction={onQuickPayTransaction}
              setCurrentTab={setCurrentTab}
            />

            {/* Profile Avatar Dropdown */}
            <UserProfileMenu
              isOpen={isProfileMenuOpen}
              onToggle={() => setIsProfileMenuOpen((prev) => !prev)}
              onClose={() => setIsProfileMenuOpen(false)}
              menuRef={profileMenuRef}
              user={user}
              userDisplayName={userDisplayName}
              userInitial={userInitial}
              avatarSrc={avatarSrc}
              onNavigateToSettings={onNavigateToSettings}
              onOpenCalculator={triggerCalculator}
              onOpenBot={onToggleBot}
              setCurrentTab={setCurrentTab}
              onLogout={onLogout}
            />
          </div>
        </div>
      </div>

      {/* 2. ATMOSPHERIC HERO GREETING & PERIOD/ACTION CONTROLS */}
      <HeaderHero
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        isDatabaseConnected={isDatabaseConnected}
        isLoading={isLoading}
        showCashSkeleton={showCashSkeleton}
        isOfflineCacheMode={isOfflineCacheMode}
        formattedDate={formatHeaderDate(now)}
        currentCashBalance={currentCashBalance}
        onEditCashBalance={onEditCashBalance}
        title={activeMeta.title}
        subtitle={activeMeta.subtitle}
        viewMode={viewMode}
        setViewMode={setViewMode}
        selectedMonth={selectedMonth}
        selectedYear={selectedYear}
        months={months}
        isCurrentMonthActive={isCurrentMonthActive}
        onPrevMonth={onPrevMonth}
        onNextMonth={onNextMonth}
        onResetToCurrentMonth={onResetToCurrentMonth}
        customStartDate={customStartDate}
        setCustomStartDate={setCustomStartDate}
        customEndDate={customEndDate}
        setCustomEndDate={setCustomEndDate}
        onOpenNewTransaction={onOpenNewTransaction}
      />

      {/* 3. MOBILE FIXED BOTTOM NAVIGATION BAR */}
      <MobileMenu
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        onOpenNewTransaction={onOpenNewTransaction}
      />
    </header>
  );
}
