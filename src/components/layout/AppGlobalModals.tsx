import { Suspense } from 'react';
import { createPortal } from 'react-dom';
import { Bot } from 'lucide-react';
import type { PublicPageSlug } from '../../lib/adsense';
import type { CashBalanceMode } from '../../lib/settings/types';
import type { SaveBalancePayload } from '../header/EditBalanceModal';
import type { AppToastState } from '../../hooks/useAppToast';
import type { DueAlertItem } from '../../lib/dateUtils';
import type { AppTab } from '../Header';
import type { Transaction, UserProfile } from '../../types';
import { lazyWithRetry } from '../../lib/chunkRecovery';
import { ErrorBoundary } from '../ui/ErrorBoundary';
import { CookieConsentBanner } from '../ui/CookieConsentBanner';
import { AppToast } from './AppToast';

const NewTransactionModal = lazyWithRetry(() =>
  import('../NewTransactionModal').then((m) => ({ default: m.NewTransactionModal }))
);
const CalculatorWidget = lazyWithRetry(() =>
  import('../Calculator').then((m) => ({ default: m.CalculatorWidget }))
);
const NotesWidget = lazyWithRetry(() =>
  import('../NotesWidget').then((m) => ({ default: m.NotesWidget }))
);
const FinanceBotWidget = lazyWithRetry(() =>
  import('../FinanceBotWidget').then((m) => ({ default: m.FinanceBotWidget }))
);
const EditBalanceModal = lazyWithRetry(() =>
  import('../header/EditBalanceModal').then((m) => ({ default: m.EditBalanceModal }))
);
const CommandPalette = lazyWithRetry(() =>
  import('./CommandPalette').then((m) => ({ default: m.CommandPalette }))
);
const InactivityWarningModal = lazyWithRetry(() =>
  import('../InactivityWarningModal').then((m) => ({ default: m.InactivityWarningModal }))
);
const OnboardingTour = lazyWithRetry(() =>
  import('./OnboardingTour').then((m) => ({ default: m.OnboardingTour }))
);

interface AppGlobalModalsProps {
  isModalOpen: boolean;
  modalInitialType: 'expense' | 'income';
  transactions: Transaction[];
  expenses: Transaction[];
  incomes: Transaction[];
  filteredExpenses: Transaction[];
  filteredIncomes: Transaction[];
  currentMonthIncome: number;
  currentMonthExpense: number;
  calculatedCashBalance: number;
  currentCashBalance: number;
  cashBalanceAdjustment: number;
  cashBalanceMode: CashBalanceMode;
  dashboardBalanceWithCarryover: number;
  selectedMonth: number;
  selectedYear: number;
  upcomingBills: DueAlertItem[];
  upcomingIncomes: DueAlertItem[];
  user: UserProfile | null;
  onCloseModal: () => void;
  onSaveTransaction: (tx: Transaction) => void;
  showWarningModal: boolean;
  countdownSeconds: number;
  totalWarningSeconds: number;
  onExtendSession: () => void;
  onForceLogout: () => void;
  toast: AppToastState | null;
  onDismissToast: () => void;
  isNotesOpen: boolean;
  onCloseNotes: () => void;
  isCalculatorOpen: boolean;
  onCloseCalculator: () => void;
  isBotOpen: boolean;
  onToggleBot: () => void;
  onCloseBot: () => void;
  isBalanceModalOpen: boolean;
  onOpenBalanceModal: () => void;
  onCloseBalanceModal: () => void;
  onSaveBalance: (payload: SaveBalancePayload) => void;
  onNavigatePublicPage: (page: PublicPageSlug | null) => void;
  isCommandPaletteOpen: boolean;
  onCloseCommandPalette: () => void;
  isDark: boolean;
  privacyMode: boolean;
  onNavigateTab: (tab: AppTab) => void;
  onOpenNewTransaction: (type: 'expense' | 'income') => void;
  onToggleDark: () => void;
  onTogglePrivacy: () => void;
  onOpenCalculator: () => void;
  onOpenNotes: () => void;
  onSelectTransactionFromSearch: (tx: Transaction) => void;
  isOnboardingTourOpen: boolean;
  onCompleteOnboardingTour: () => void;
  onSkipOnboardingTour: () => void;
  onStartOnboardingTour: () => void;
}

export function AppGlobalModals({
  isModalOpen,
  modalInitialType,
  transactions,
  expenses,
  incomes,
  filteredExpenses,
  filteredIncomes,
  currentMonthIncome,
  currentMonthExpense,
  calculatedCashBalance,
  currentCashBalance,
  cashBalanceAdjustment,
  cashBalanceMode,
  dashboardBalanceWithCarryover,
  selectedMonth,
  selectedYear,
  upcomingBills,
  upcomingIncomes,
  user,
  onCloseModal,
  onSaveTransaction,
  showWarningModal,
  countdownSeconds,
  totalWarningSeconds,
  onExtendSession,
  onForceLogout,
  toast,
  onDismissToast,
  isNotesOpen,
  onCloseNotes,
  isCalculatorOpen,
  onCloseCalculator,
  isBotOpen,
  onToggleBot,
  onCloseBot,
  isBalanceModalOpen,
  onOpenBalanceModal,
  onCloseBalanceModal,
  onSaveBalance,
  onNavigatePublicPage,
  isCommandPaletteOpen,
  onCloseCommandPalette,
  isDark,
  privacyMode,
  onNavigateTab,
  onOpenNewTransaction,
  onToggleDark,
  onTogglePrivacy,
  onOpenCalculator,
  onOpenNotes,
  onSelectTransactionFromSearch,
  isOnboardingTourOpen,
  onCompleteOnboardingTour,
  onSkipOnboardingTour,
  onStartOnboardingTour,
}: AppGlobalModalsProps) {
  return (
    <>
      {isModalOpen && (
        <ErrorBoundary fallbackTitle="Erro no formulário de lançamento">
          <Suspense fallback={null}>
            <NewTransactionModal
              isOpen={isModalOpen}
              onClose={onCloseModal}
              onSave={onSaveTransaction}
              initialType={modalInitialType}
              transactions={transactions}
            />
          </Suspense>
        </ErrorBoundary>
      )}

      {showWarningModal && (
        <Suspense fallback={null}>
          <InactivityWarningModal
            isOpen={showWarningModal}
            countdownSeconds={countdownSeconds}
            totalWarningSeconds={totalWarningSeconds}
            onExtend={onExtendSession}
            onLogout={onForceLogout}
          />
        </Suspense>
      )}

      <AppToast toast={toast} onDismiss={onDismissToast} />

      {isNotesOpen && (
        <Suspense fallback={null}>
          <NotesWidget isOpen={isNotesOpen} onClose={onCloseNotes} hideFab />
        </Suspense>
      )}

      {isCalculatorOpen && (
        <Suspense fallback={null}>
          <CalculatorWidget isOpen={isCalculatorOpen} onClose={onCloseCalculator} hideFab />
        </Suspense>
      )}

      {!isBotOpen &&
        !isModalOpen &&
        !isBalanceModalOpen &&
        !isCommandPaletteOpen &&
        !showWarningModal &&
        !isNotesOpen &&
        !isCalculatorOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <button
            type="button"
            data-tour="finance-bot"
            onClick={onToggleBot}
            aria-label="Abrir Assistente Financeiro"
            title="Assistente Financeiro (Bot)"
            className="finance-bot-fab fixed bottom-20 lg:bottom-6 right-4 lg:right-6 z-30 h-12 px-3.5 sm:px-4 rounded-full bg-indigo-600 bg-linear-to-br from-indigo-800 to-indigo-600 hover:from-indigo-900 hover:to-indigo-700 text-white shadow-xl shadow-indigo-950/40 border border-white/25 flex items-center justify-center gap-2 transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer print:hidden"
          >
            <Bot className="w-5 h-5 shrink-0" />
            <span className="hidden sm:inline text-xs font-semibold tracking-tight">Assistente</span>
          </button>,
          document.body
        )}

      {isBotOpen && (
        <ErrorBoundary fallbackTitle="Erro no assistente financeiro">
          <Suspense fallback={null}>
            <FinanceBotWidget
              isOpen={isBotOpen}
              onClose={onCloseBot}
              userName={user?.name}
              transactions={transactions}
              expenses={expenses}
              incomes={incomes}
              filteredExpenses={filteredExpenses}
              filteredIncomes={filteredIncomes}
              currentMonthIncome={currentMonthIncome}
              currentMonthExpense={currentMonthExpense}
              currentCashBalance={currentCashBalance}
              dashboardBalanceWithCarryover={dashboardBalanceWithCarryover}
              selectedMonth={selectedMonth}
              selectedYear={selectedYear}
              upcomingBills={upcomingBills}
              upcomingIncomes={upcomingIncomes}
              onSaveTransaction={onSaveTransaction}
            />
          </Suspense>
        </ErrorBoundary>
      )}

      {isBalanceModalOpen && (
        <Suspense fallback={null}>
          <EditBalanceModal
            isOpen={isBalanceModalOpen}
            onClose={onCloseBalanceModal}
            calculatedCashBalance={calculatedCashBalance}
            currentCashBalance={currentCashBalance}
            currentAdjustment={cashBalanceAdjustment}
            currentMode={cashBalanceMode}
            onSaveBalance={onSaveBalance}
          />
        </Suspense>
      )}

      {isCommandPaletteOpen && (
        <Suspense fallback={null}>
          <CommandPalette
            isOpen={isCommandPaletteOpen}
            onClose={onCloseCommandPalette}
            transactions={transactions}
            isDark={isDark}
            privacyMode={privacyMode}
            onNavigateTab={onNavigateTab}
            onOpenNewTransaction={onOpenNewTransaction}
            onToggleDark={onToggleDark}
            onTogglePrivacy={onTogglePrivacy}
            onOpenCalculator={onOpenCalculator}
            onOpenNotes={onOpenNotes}
            onOpenBot={onToggleBot}
            onEditCashBalance={onOpenBalanceModal}
            onStartOnboardingTour={onStartOnboardingTour}
            onSelectTransaction={onSelectTransactionFromSearch}
          />
        </Suspense>
      )}

      {isOnboardingTourOpen && (
        <Suspense fallback={null}>
          <OnboardingTour
            isOpen={isOnboardingTourOpen}
            userName={user?.name}
            onComplete={onCompleteOnboardingTour}
            onSkip={onSkipOnboardingTour}
            onStartFirstTransaction={() => onOpenNewTransaction('expense')}
          />
        </Suspense>
      )}

      <CookieConsentBanner onOpenPublicPage={onNavigatePublicPage} />
    </>
  );
}
