import { Suspense } from 'react';
import { Bot } from 'lucide-react';
import type { PublicPageSlug } from '../../lib/adsense';
import type { AppToastState } from '../../hooks/useAppToast';
import type { DueAlertItem } from '../../lib/dateUtils';
import type { AppTab } from '../Header';
import type { Transaction, UserProfile } from '../../types';
import { lazyWithRetry } from '../../lib/chunkRecovery';
import { ErrorBoundary } from '../ui/ErrorBoundary';
import { InactivityWarningModal } from '../InactivityWarningModal';
import { CookieConsentBanner } from '../ui/CookieConsentBanner';
import { AppToast } from './AppToast';
import { CommandPalette } from './CommandPalette';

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
  currentCashBalance: number;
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
  currentCashBalance,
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

      <InactivityWarningModal
        isOpen={showWarningModal}
        countdownSeconds={countdownSeconds}
        totalWarningSeconds={totalWarningSeconds}
        onExtend={onExtendSession}
        onLogout={onForceLogout}
      />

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

      {!isBotOpen && (
        <button
          type="button"
          onClick={onToggleBot}
          aria-label="Abrir Assistente Financeiro"
          title="Assistente Financeiro (Bot)"
          className="fixed bottom-20 lg:bottom-6 right-4 lg:right-6 z-40 w-12 h-12 rounded-full bg-gradient-to-br from-[#144350] to-[#156773] hover:from-[#103843] hover:to-[#11555f] text-white shadow-lg shadow-[#144350]/35 border border-white/20 flex items-center justify-center transition-transform hover:scale-105 active:scale-95 cursor-pointer print:hidden"
        >
          <Bot className="w-5.5 h-5.5" />
        </button>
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
        onSelectTransaction={onSelectTransactionFromSearch}
      />

      <CookieConsentBanner onOpenPublicPage={onNavigatePublicPage} />
    </>
  );
}
