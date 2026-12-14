import { useCallback, useEffect, useMemo, useState, Suspense } from 'react';
import { Header } from './components/Header';
import type { Transaction } from './types';
import { lazyWithRetry } from './lib/chunkRecovery';
import { getDueAlerts } from './lib/dateUtils';
import { formatCurrency } from './lib/utils';
import { usePreferences } from './lib/settings';
import { useSessionManager } from './lib/useSessionManager';
import { useTransactions } from './hooks/useTransactions';
import { useRealtimeSync } from './hooks/useRealtimeSync';
import { useNativeAndroid } from './hooks/useNativeAndroid';
import { usePublicLegalRoute } from './hooks/usePublicLegalRoute';
import { useAppToast } from './hooks/useAppToast';
import { useAppTheme } from './hooks/useAppTheme';
import { useAppPeriod, MONTHS } from './hooks/useAppPeriod';
import { useAppModals } from './hooks/useAppModals';
import { useAppNavigation } from './hooks/useAppNavigation';
import { useAppAuth } from './hooks/useAppAuth';
import { CookieConsentBanner } from './components/ui/CookieConsentBanner';
import { AppLoadingFallback } from './components/layout/AppLoadingFallback';
import { AppMainContent } from './components/layout/AppMainContent';
import { AppFooter } from './components/layout/AppFooter';
import { AppGlobalModals } from './components/layout/AppGlobalModals';

const Auth = lazyWithRetry(() => import('./components/Auth').then((m) => ({ default: m.Auth })));
const PublicLegalPage = lazyWithRetry(() =>
  import('./components/PublicLegalPage').then((m) => ({ default: m.PublicLegalPage }))
);

export default function App() {
  const { publicPage, handleNavigatePublicPage } = usePublicLegalRoute();
  const { toast, showToast, dismissToast } = useAppToast();
  const { isDark, setIsDark, handleToggleDark } = useAppTheme();
  const period = useAppPeriod();
  const modals = useAppModals();
  const navigation = useAppNavigation();
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);

  const handleResetForLogin = useCallback(() => {
    navigation.resetNavigation();
    modals.resetModals();
    period.resetPeriod();
    setIsCommandPaletteOpen(false);
  }, [navigation.resetNavigation, modals.resetModals, period.resetPeriod]);

  const handleResetForLogout = useCallback(() => {
    navigation.resetNavigation();
    modals.resetModals({ includeWidgets: true });
    period.resetPeriod();
    setIsCommandPaletteOpen(false);
  }, [navigation.resetNavigation, modals.resetModals, period.resetPeriod]);

  const {
    token,
    user,
    setUser,
    handleLogin,
    handleLogout,
    handleManualLogout,
    handleSessionExpired,
  } = useAppAuth({
    onResetForLogin: handleResetForLogin,
    onResetForLogout: handleResetForLogout,
  });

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
  });

  const handleSaveBalanceAdjustment = useCallback(
    (newAdjustment: number, targetBalance: number) => {
      const previousAdjustment = preferences.cashBalanceAdjustment ?? 0;
      updatePreferences({ cashBalanceAdjustment: newAdjustment });
      showToast(
        newAdjustment === 0
          ? `Saldo atual restaurado para ${formatCurrency(targetBalance)}.`
          : `Saldo atual atualizado para ${formatCurrency(targetBalance)}.`,
        'success',
        {
          label: 'Desfazer',
          onClick: () => updatePreferences({ cashBalanceAdjustment: previousAdjustment }),
        }
      );
    },
    [preferences.cashBalanceAdjustment, updatePreferences, showToast]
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

  // Integração nativa Android (Capacitor): StatusBar Edge-to-Edge, SplashScreen, Teclado, Botão Voltar e Sync ao retornar
  useNativeAndroid({
    isDark,
    isAuthenticated: Boolean(token),
    publicPage,
    onClosePublicPage: () => handleNavigatePublicPage(null),
    currentTab: navigation.currentTab,
    onNavigateHome: () => navigation.setCurrentTab('overview'),
    isCommandPaletteOpen,
    onCloseCommandPalette: () => setIsCommandPaletteOpen(false),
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
    if (!token || publicPage) return;

    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
        return;
      }

      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (modals.isModalOpen || modals.isBalanceModalOpen || isCommandPaletteOpen || showWarningModal) return;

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
  }, [token, publicPage, modals.isModalOpen, modals.isBalanceModalOpen, modals.handleOpenNewTransaction, isCommandPaletteOpen, showWarningModal]);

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
    [period.setMonthYear, navigation.handleNavigateToIncomes, navigation.handleNavigateToTransactions],
  );

  if (publicPage) {
    return (
      <>
        <Suspense fallback={<AppLoadingFallback variant="fullscreen" />}>
          <PublicLegalPage
            page={publicPage}
            onNavigate={handleNavigatePublicPage}
            isDark={isDark}
            onToggleDark={handleToggleDark}
          />
        </Suspense>
        <CookieConsentBanner onOpenPublicPage={handleNavigatePublicPage} />
      </>
    );
  }

  if (!token) {
    return (
      <>
        <Suspense fallback={<AppLoadingFallback variant="fullscreen" />}>
          <Auth
            onLogin={handleLogin}
            isDark={isDark}
            onToggleDark={handleToggleDark}
            onOpenPublicPage={handleNavigatePublicPage}
          />
        </Suspense>
        <CookieConsentBanner onOpenPublicPage={handleNavigatePublicPage} />
      </>
    );
  }

  return (
    <div className="min-h-dvh bg-(--surface-canvas) text-zinc-900 dark:text-zinc-100 relative overflow-x-hidden antialiased flex flex-col">
      {/* Atmospheric Teal Hero Backdrop (Velora Style) */}
      <div
        aria-hidden="true"
        className={`velora-hero-backdrop absolute inset-x-0 top-0 pointer-events-none z-0 transition-all duration-300 ${
          navigation.currentTab === 'overview'
            ? 'h-135 sm:h-122.5 lg:h-113.75'
            : 'h-77.5 sm:h-72.5 lg:h-66.25'
        }`}
      />

      <Header
        currentTab={navigation.currentTab}
        setCurrentTab={navigation.setCurrentTab}
        isDatabaseConnected={tx.isDatabaseConnected}
        isLoading={tx.isLoading}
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
        notesCount={modals.notesCount}
        currentCashBalance={tx.currentCashBalance}
        onEditCashBalance={modals.handleOpenBalanceModal}
        upcomingBills={dueAlerts.upcomingBills}
        upcomingIncomes={dueAlerts.upcomingIncomes}
        onNavigateToTransactions={navigation.handleNavigateToTransactions}
        onNavigateToIncomes={navigation.handleNavigateToIncomes}
        onQuickPayTransaction={tx.handleUpdateTransaction}
        onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
      />

      <AppMainContent
        currentTab={navigation.currentTab}
        settingsTab={navigation.settingsTab}
        onSettingsTabChange={navigation.setSettingsTab}
        tableFilter={navigation.tableFilter}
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
        onNavigatePublicPage={handleNavigatePublicPage}
        onNavigateToTransactions={navigation.handleNavigateToTransactions}
        onNavigateToIncomes={navigation.handleNavigateToIncomes}
        onNavigateToPlanning={navigation.handleNavigateToPlanning}
        onOpenNewTransaction={modals.handleOpenNewTransaction}
        onOpenNewIncome={modals.handleOpenNewIncome}
        onSaveTransaction={tx.handleSaveTransaction}
        onUpdateTransaction={tx.handleUpdateTransaction}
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
      />

      <AppFooter onNavigatePublicPage={handleNavigatePublicPage} />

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
        onSaveBalanceAdjustment={handleSaveBalanceAdjustment}
        onNavigatePublicPage={handleNavigatePublicPage}
        isCommandPaletteOpen={isCommandPaletteOpen}
        onCloseCommandPalette={() => setIsCommandPaletteOpen(false)}
        isDark={isDark}
        privacyMode={Boolean(preferences.privacyMode)}
        onNavigateTab={navigation.setCurrentTab}
        onOpenNewTransaction={modals.handleOpenNewTransaction}
        onToggleDark={handleToggleDark}
        onTogglePrivacy={handleTogglePrivacy}
        onOpenCalculator={modals.handleToggleCalculator}
        onOpenNotes={modals.handleToggleNotes}
        onSelectTransactionFromSearch={handleSelectTransactionFromSearch}
      />
    </div>
  );
}
