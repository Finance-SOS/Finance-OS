import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Header, type AppTab } from '../Header';
import type { Transaction, UserProfile } from '../../types';
import type { PublicPageSlug } from '../../lib/adsense';
import type { AppToastAction, AppToastState, AppToastType } from '../../hooks/useAppToast';
import { getDueAlerts } from '../../lib/dateUtils';
import { formatCurrency } from '../../lib/utils';
import {
  hasCompletedBootstrapSync,
  syncAllFromDatabase,
} from '../../lib/settings/api';
import { usePreferences } from '../../lib/settings';
import {
  hasCompletedLocalOnboarding,
  markLocalOnboardingCompleted,
  shouldAutoStartOnboarding,
} from '../../lib/onboardingTour';
import { useSessionManager } from '../../lib/useSessionManager';
import { useTransactions } from '../../hooks/useTransactions';
import { useRealtimeSync } from '../../hooks/useRealtimeSync';
import { useNativeAndroid } from '../../hooks/useNativeAndroid';
import { useAppPeriod, MONTHS } from '../../hooks/useAppPeriod';
import { useAppModals } from '../../hooks/useAppModals';
import { useAppNavigation } from '../../hooks/useAppNavigation';
import type { SessionLogoutReason } from '../../lib/session';
import type { SaveBalancePayload } from '../header/EditBalanceModal';
import { AppMainContent } from './AppMainContent';
import { AppFooter } from './AppFooter';
import { AppGlobalModals } from './AppGlobalModals';

const TAB_DOCUMENT_TITLES: Record<AppTab, string> = {
  overview: 'Visão Geral | Finance OS',
  transactions: 'Faturas | Finance OS',
  incomes: 'Receitas | Finance OS',
  planning: 'Compras Futuras | Finance OS',
  savings: 'Metas de Economia | Finance OS',
  settings: 'Ajustes | Finance OS',
};

interface AuthenticatedShellProps {
  token: string;
  user: UserProfile | null;
  setUser: (user: UserProfile | null) => void;
  isDark: boolean;
  setIsDark: React.Dispatch<React.SetStateAction<boolean>>;
  handleToggleDark: () => void;
  toast: AppToastState | null;
  showToast: (message: string, type?: AppToastType, action?: AppToastAction) => void;
  dismissToast: () => void;
  handleLogout: (reason?: SessionLogoutReason) => void;
  handleManualLogout: () => void;
  handleSessionExpired: () => void;
  onNavigatePublicPage: (page: PublicPageSlug | null) => void;
}

export function AuthenticatedShell({
  token,
  user,
  setUser,
  isDark,
  setIsDark,
  handleToggleDark,
  toast,
  showToast,
  dismissToast,
  handleLogout,
  handleManualLogout,
  handleSessionExpired,
  onNavigatePublicPage,
}: AuthenticatedShellProps) {
  const period = useAppPeriod();
  const modals = useAppModals();
  const navigation = useAppNavigation();

  // Atualiza o título da aba do navegador conforme a seção ativa do painel
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.title = TAB_DOCUMENT_TITLES[navigation.currentTab] || 'Finance OS';
  }, [navigation.currentTab]);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [allowOfflineCacheView, setAllowOfflineCacheView] = useState(false);
  const [isOnboardingTourOpen, setIsOnboardingTourOpen] = useState(false);
  const [isBootstrapSynced, setIsBootstrapSynced] = useState(() => hasCompletedBootstrapSync(token));
  const hasAutoTriggeredTourRef = useRef(false);

  const { preferences, updatePreferences } = usePreferences();

  const {
    showWarningModal,
    countdownSeconds,
    extendSession,
    forceLogout,
  } = useSessionManager({
    token,
    preferences,
    onLogout: handleLogout,
  });

  const handleForceLogout = useCallback(() => {
    forceLogout('manual');
  }, [forceLogout]);

  const tx = useTransactions({
    token,
    onSessionExpired: handleSessionExpired,
    showToast,
    selectedMonth: period.selectedMonth,
    selectedYear: period.selectedYear,
    viewMode: period.viewMode,
    customStartDate: period.customStartDate,
    customEndDate: period.customEndDate,
    cashBalanceAdjustment: preferences.cashBalanceAdjustment ?? 0,
    cashBalanceMode: preferences.cashBalanceMode ?? 'auto',
    manualCashBalance: preferences.manualCashBalance ?? 0,
    autoPostponeOverdue: preferences.autoPostponeOverdue ?? 'off',
    autoPostponeAfterDays: preferences.autoPostponeAfterDays ?? 5,
  });

  useEffect(() => {
    if (tx.isDatabaseConnected && allowOfflineCacheView) {
      setAllowOfflineCacheView(false);
    }
  }, [tx.isDatabaseConnected, allowOfflineCacheView]);

  // Se o banco reconectar após falha no carregamento inicial, aplica imediatamente as configurações do servidor
  useEffect(() => {
    if (hasCompletedBootstrapSync(token)) {
      setIsBootstrapSynced(true);
      return;
    }
    if (tx.isDatabaseConnected) {
      syncAllFromDatabase(token)
        .then(() => setIsBootstrapSynced(true))
        .catch(() => {});
    }
  }, [tx.isDatabaseConnected, token]);

  // Escuta conclusão de sincronização inicial iniciada pelo hook de auth
  useEffect(() => {
    if (isBootstrapSynced) return;
    const handleBootstrapUpdate = () => {
      if (hasCompletedBootstrapSync(token)) {
        setIsBootstrapSynced(true);
      }
    };
    window.addEventListener('preferences-updated', handleBootstrapUpdate);
    return () => window.removeEventListener('preferences-updated', handleBootstrapUpdate);
  }, [isBootstrapSynced, token]);

  // Inicia o tutorial guiado automaticamente na primeira visita após o painel carregar
  useEffect(() => {
    if (hasAutoTriggeredTourRef.current) return;
    const shouldStart = shouldAutoStartOnboarding({
      onboardingCompletedPref: Boolean(preferences.onboardingCompleted),
      localCompleted: hasCompletedLocalOnboarding(),
      isLoading: tx.isLoading,
      isBootstrapSynced,
      allowOfflineCacheView,
    });
    if (!shouldStart) return;
    if (modals.isModalOpen || modals.isBalanceModalOpen || isCommandPaletteOpen || showWarningModal) {
      return;
    }

    hasAutoTriggeredTourRef.current = true;
    const timer = window.setTimeout(() => {
      navigation.setCurrentTab('overview');
      setIsOnboardingTourOpen(true);
    }, 480);
    return () => window.clearTimeout(timer);
  }, [
    preferences.onboardingCompleted,
    tx.isLoading,
    isBootstrapSynced,
    allowOfflineCacheView,
    modals.isModalOpen,
    modals.isBalanceModalOpen,
    isCommandPaletteOpen,
    showWarningModal,
    navigation.setCurrentTab,
  ]);

  const handleFinishOnboardingTour = useCallback(() => {
    setIsOnboardingTourOpen(false);
    markLocalOnboardingCompleted();
    if (!preferences.onboardingCompleted) {
      updatePreferences({ onboardingCompleted: true });
    }
  }, [preferences.onboardingCompleted, updatePreferences]);

  const handleStartOnboardingTour = useCallback(() => {
    setIsCommandPaletteOpen(false);
    modals.resetModals({ includeWidgets: true });
    navigation.setCurrentTab('overview');
    setIsOnboardingTourOpen(true);
  }, [modals.resetModals, navigation.setCurrentTab]);

  const handleRetryConnection = useCallback(() => {
    void tx.retryDatabaseConnection();
  }, [tx.retryDatabaseConnection]);

  const handleAllowOfflineCacheView = useCallback(() => {
    setAllowOfflineCacheView(true);
  }, []);

  const hasLocalCache = tx.expenses.length > 0 || tx.incomes.length > 0;
  const isWaitingForDatabase = (tx.isLoading || !tx.isDatabaseConnected) && !allowOfflineCacheView;

  const handleSaveBalance = useCallback(
    (payload: SaveBalancePayload) => {
      const previous = {
        cashBalanceMode: preferences.cashBalanceMode ?? 'auto',
        manualCashBalance: preferences.manualCashBalance ?? 0,
        cashBalanceAdjustment: preferences.cashBalanceAdjustment ?? 0,
      };
      updatePreferences({
        cashBalanceMode: payload.mode,
        manualCashBalance: payload.manualBalance,
        cashBalanceAdjustment: payload.adjustment,
      });
      showToast(
        payload.mode === 'manual'
          ? `Caixa fixado em ${formatCurrency(payload.targetBalance)} (modo manual).`
          : payload.adjustment === 0
            ? `Caixa restaurado para o modo automático (${formatCurrency(payload.targetBalance)}).`
            : `Caixa atualizado para ${formatCurrency(payload.targetBalance)} (automático).`,
        'success',
        {
          label: 'Desfazer',
          onClick: () => updatePreferences(previous),
        }
      );
    },
    [
      preferences.cashBalanceMode,
      preferences.manualCashBalance,
      preferences.cashBalanceAdjustment,
      updatePreferences,
      showToast,
    ]
  );

  const dueAlerts = useMemo(
    () => getDueAlerts(tx.incomes, tx.expenses, preferences.reminderDays ?? 3),
    [tx.incomes, tx.expenses, preferences.reminderDays]
  );

  // Sincronização automática contínua entre dispositivos (Desktop <-> Mobile)
  useRealtimeSync({
    token,
    onSessionExpired: handleSessionExpired,
    refreshTransactionsAndIncomes: tx.refreshTransactionsAndIncomes,
  });

  const handleOpenCommandPalette = useCallback(() => {
    setIsCommandPaletteOpen(true);
  }, []);

  const handleCloseCommandPalette = useCallback(() => {
    setIsCommandPaletteOpen(false);
  }, []);

  const handleClosePublicPage = useCallback(() => {
    onNavigatePublicPage(null);
  }, [onNavigatePublicPage]);

  const handleNavigateHome = useCallback(() => {
    navigation.setCurrentTab('overview');
  }, [navigation.setCurrentTab]);

  // Integração nativa Android (Capacitor): StatusBar Edge-to-Edge, SplashScreen, Teclado, Botão Voltar e Sync ao retornar
  useNativeAndroid({
    isDark,
    isAuthenticated: true,
    publicPage: null,
    onClosePublicPage: handleClosePublicPage,
    currentTab: navigation.currentTab,
    onNavigateHome: handleNavigateHome,
    isCommandPaletteOpen,
    onCloseCommandPalette: handleCloseCommandPalette,
    isModalOpen: modals.isModalOpen,
    onCloseModal: modals.handleCloseModal,
    isBotOpen: modals.isBotOpen,
    onCloseBot: modals.handleCloseBot,
    isCalculatorOpen: modals.isCalculatorOpen,
    onCloseCalculator: modals.handleCloseCalculator,
    isNotesOpen: modals.isNotesOpen,
    onCloseNotes: modals.handleCloseNotes,
    onShowToast: showToast,
  });

  // Atalhos globais de teclado: Ctrl/Cmd+K (Paleta de Comandos) e N (Nova Fatura)
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
        return;
      }

      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (
        modals.isModalOpen ||
        modals.isBalanceModalOpen ||
        isCommandPaletteOpen ||
        showWarningModal ||
        isOnboardingTourOpen
      ) {
        return;
      }

      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      const isEditable =
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        Boolean(target?.isContentEditable);
      if (isEditable) return;

      if (e.key.toLowerCase() === 'n') {
        e.preventDefault();
        modals.handleOpenNewTransaction('expense');
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [
    modals.isModalOpen,
    modals.isBalanceModalOpen,
    modals.handleOpenNewTransaction,
    isCommandPaletteOpen,
    showWarningModal,
    isOnboardingTourOpen,
  ]);

  const handleTogglePrivacy = useCallback(() => {
    updatePreferences({ ...preferences, privacyMode: !preferences.privacyMode });
  }, [preferences, updatePreferences]);

  const handleSelectTransactionFromSearch = useCallback(
    (selectedTx: Transaction) => {
      if (selectedTx.date && /^\d{4}-\d{2}-\d{2}/.test(selectedTx.date)) {
        const [y, m] = selectedTx.date.split('-').map(Number);
        if (!isNaN(y) && !isNaN(m)) {
          period.setMonthYear(m - 1, y);
        }
      }
      if (selectedTx.type === 'income') {
        navigation.handleNavigateToIncomes();
      } else {
        navigation.handleNavigateToTransactions({ status: 'all', category: '', folder: '' });
      }
    },
    [period.setMonthYear, navigation.handleNavigateToIncomes, navigation.handleNavigateToTransactions]
  );

  return (
    <div className="min-h-dvh bg-(--surface-canvas) text-zinc-900 dark:text-zinc-100 relative overflow-x-hidden antialiased flex flex-col">
      {/* Atmospheric Teal Hero Backdrop (Velora Style) */}
      <div
        aria-hidden="true"
        className={`velora-hero-backdrop absolute inset-x-0 top-0 pointer-events-none z-0 transition-[height] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          navigation.currentTab === 'overview'
            ? 'h-135 sm:h-122.5 lg:h-113.75'
            : 'h-77.5 sm:h-72.5 lg:h-66.25'
        }`}
      />

      <Header
        currentTab={navigation.currentTab}
        setCurrentTab={navigation.setCurrentTab}
        isDatabaseConnected={tx.isDatabaseConnected}
        isLoading={tx.isLoading || tx.isReconnecting}
        showCashSkeleton={isWaitingForDatabase}
        isOfflineCacheMode={allowOfflineCacheView && !tx.isDatabaseConnected}
        user={user}
        onNavigateToSettings={navigation.handleNavigateToSettings}
        preferences={preferences}
        updatePreferences={updatePreferences}
        isDark={isDark}
        setIsDark={setIsDark}
        viewMode={period.viewMode}
        setViewMode={period.setViewMode}
        selectedMonth={period.selectedMonth}
        selectedYear={period.selectedYear}
        months={MONTHS}
        onPrevMonth={period.handlePrevMonth}
        onNextMonth={period.handleNextMonth}
        onResetToCurrentMonth={period.handleResetToCurrentMonth}
        customStartDate={period.customStartDate}
        setCustomStartDate={period.setCustomStartDate}
        customEndDate={period.customEndDate}
        setCustomEndDate={period.setCustomEndDate}
        onOpenNewTransaction={modals.handleOpenNewTransaction}
        onLogout={handleManualLogout}
        onToggleNotes={modals.handleToggleNotes}
        onToggleCalculator={modals.handleToggleCalculator}
        onToggleBot={modals.handleToggleBot}
        onStartOnboardingTour={handleStartOnboardingTour}
        notesCount={modals.notesCount}
        currentCashBalance={tx.currentCashBalance}
        onEditCashBalance={modals.handleOpenBalanceModal}
        upcomingBills={dueAlerts.upcomingBills}
        upcomingIncomes={dueAlerts.upcomingIncomes}
        onNavigateToTransactions={navigation.handleNavigateToTransactions}
        onNavigateToIncomes={navigation.handleNavigateToIncomes}
        onQuickPayTransaction={tx.handleUpdateTransaction}
        onOpenCommandPalette={handleOpenCommandPalette}
      />

      <AppMainContent
        currentTab={navigation.currentTab}
        settingsTab={navigation.settingsTab}
        onSettingsTabChange={navigation.setSettingsTab}
        tableFilter={navigation.tableFilter}
        isLoading={tx.isLoading}
        isReconnecting={tx.isReconnecting}
        isDatabaseConnected={tx.isDatabaseConnected}
        hasLocalCache={hasLocalCache}
        allowOfflineCacheView={allowOfflineCacheView}
        onAllowOfflineCacheView={handleAllowOfflineCacheView}
        onRetryConnection={handleRetryConnection}
        transactions={tx.transactions}
        expenses={tx.expenses}
        filteredTransactions={tx.filteredTransactions}
        filteredExpenses={tx.filteredExpenses}
        filteredIncomes={tx.filteredIncomes}
        currentMonthIncome={tx.currentMonthIncome}
        currentMonthExpense={tx.currentMonthExpense}
        previousMonthsCarryover={tx.previousMonthsCarryover}
        dashboardIncomeWithCarryover={tx.dashboardIncomeWithCarryover}
        dashboardBalanceWithCarryover={tx.dashboardBalanceWithCarryover}
        previousMonthsAverageExpense={tx.previousMonthsAverageExpense}
        selectedMonth={period.selectedMonth}
        selectedYear={period.selectedYear}
        viewMode={period.viewMode}
        customStartDate={period.customStartDate}
        customEndDate={period.customEndDate}
        user={user}
        onUpdateUser={setUser}
        onLogout={handleManualLogout}
        onNavigatePublicPage={onNavigatePublicPage}
        onNavigateToTransactions={navigation.handleNavigateToTransactions}
        onNavigateToIncomes={navigation.handleNavigateToIncomes}
        onNavigateToPlanning={navigation.handleNavigateToPlanning}
        onOpenNewTransaction={modals.handleOpenNewTransaction}
        onOpenNewIncome={modals.handleOpenNewIncome}
        onSaveTransaction={tx.handleSaveTransaction}
        onUpdateTransaction={tx.handleUpdateTransaction}
        onPostponeTransaction={tx.handlePostponeToNextMonth}
        onBulkPostpone={tx.handleBulkPostponeToNextMonth}
        onDeleteTransaction={tx.handleDeleteTransaction}
        onDuplicateTransaction={tx.handleDuplicateTransaction}
        onBulkDelete={tx.handleBulkDelete}
        onBulkUpdate={tx.handleBulkUpdate}
        onBulkChangeDueDay={tx.handleBulkChangeDueDay}
        onBulkImport={tx.handleBulkImportTransactions}
        onPayoffInstallmentDebt={tx.handlePayoffInstallmentDebt}
        onRenameFolder={tx.handleRenameFolder}
        onDeleteFolder={tx.handleDeleteFolder}
        showToast={showToast}
        dueAlerts={dueAlerts}
      />

      <AppFooter onNavigatePublicPage={onNavigatePublicPage} />

      <AppGlobalModals
        isModalOpen={modals.isModalOpen}
        modalInitialType={modals.modalInitialType}
        transactions={tx.transactions}
        expenses={tx.expenses}
        incomes={tx.incomes}
        filteredExpenses={tx.filteredExpenses}
        filteredIncomes={tx.filteredIncomes}
        currentMonthIncome={tx.currentMonthIncome}
        currentMonthExpense={tx.currentMonthExpense}
        calculatedCashBalance={tx.calculatedCashBalance}
        currentCashBalance={tx.currentCashBalance}
        cashBalanceAdjustment={preferences.cashBalanceAdjustment ?? 0}
        cashBalanceMode={preferences.cashBalanceMode ?? 'auto'}
        dashboardBalanceWithCarryover={tx.dashboardBalanceWithCarryover}
        selectedMonth={period.selectedMonth}
        selectedYear={period.selectedYear}
        upcomingBills={dueAlerts.upcomingBills}
        upcomingIncomes={dueAlerts.upcomingIncomes}
        user={user}
        onCloseModal={modals.handleCloseModal}
        onSaveTransaction={tx.handleSaveTransaction}
        showWarningModal={showWarningModal}
        countdownSeconds={countdownSeconds}
        totalWarningSeconds={preferences.sessionWarningSeconds || 60}
        onExtendSession={extendSession}
        onForceLogout={handleForceLogout}
        toast={toast}
        onDismissToast={dismissToast}
        isNotesOpen={modals.isNotesOpen}
        onCloseNotes={modals.handleCloseNotes}
        isCalculatorOpen={modals.isCalculatorOpen}
        onCloseCalculator={modals.handleCloseCalculator}
        isBotOpen={modals.isBotOpen}
        onToggleBot={modals.handleToggleBot}
        onCloseBot={modals.handleCloseBot}
        isBalanceModalOpen={modals.isBalanceModalOpen}
        onOpenBalanceModal={modals.handleOpenBalanceModal}
        onCloseBalanceModal={modals.handleCloseBalanceModal}
        onSaveBalance={handleSaveBalance}
        onNavigatePublicPage={onNavigatePublicPage}
        isCommandPaletteOpen={isCommandPaletteOpen}
        onCloseCommandPalette={handleCloseCommandPalette}
        isDark={isDark}
        privacyMode={Boolean(preferences.privacyMode)}
        onNavigateTab={navigation.setCurrentTab}
        onOpenNewTransaction={modals.handleOpenNewTransaction}
        onToggleDark={handleToggleDark}
        onTogglePrivacy={handleTogglePrivacy}
        onOpenCalculator={modals.handleToggleCalculator}
        onOpenNotes={modals.handleToggleNotes}
        onSelectTransactionFromSearch={handleSelectTransactionFromSearch}
        isOnboardingTourOpen={isOnboardingTourOpen}
        onCompleteOnboardingTour={handleFinishOnboardingTour}
        onSkipOnboardingTour={handleFinishOnboardingTour}
        onStartOnboardingTour={handleStartOnboardingTour}
      />
    </div>
  );
}
