import { Suspense } from 'react';
import { createPortal } from 'react-dom';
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
import { FinanceBotWidget } from '../FinanceBotWidget';
import { EditBalanceModal } from '../header/EditBalanceModal';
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
  onSaveBalanceAdjustment: (newAdjustment: number, targetBalance: number) => void;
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
  calculatedCashBalance,
  currentCashBalance,
  cashBalanceAdjustment,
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
  onSaveBalanceAdjustment,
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

      {!isBotOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <button
            type="button"
            onClick={onToggleBot}
            aria-label="Abrir Assistente Financeiro"
            title="Assistente Financeiro (Bot)"
            className="fixed bottom-20 lg:bottom-6 right-4 lg:right-6 z-60 h-12 px-3.5 sm:px-4 rounded-full bg-[#156773] bg-linear-to-br from-[#144350] to-[#156773] hover:from-[#103843] hover:to-[#11555f] text-white shadow-xl shadow-[#144350]/40 border border-white/25 flex items-center justify-center gap-2 transition-transform hover:scale-105 active:scale-95 cursor-pointer print:hidden"
          >
            <Bot className="w-5 h-5 shrink-0" />
            <span className="hidden sm:inline text-xs font-semibold tracking-tight">Assistente</span>
          </button>,
          document.body
        )}

      {isBotOpen && (
        <ErrorBoundary fallbackTitle="Erro no assistente financeiro">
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
        </ErrorBoundary>
      )}

      <EditBalanceModal
        isOpen={isBalanceModalOpen}
        onClose={onCloseBalanceModal}
        calculatedCashBalance={calculatedCashBalance}
        currentCashBalance={currentCashBalance}
        currentAdjustment={cashBalanceAdjustment}
        onSaveAdjustment={onSaveBalanceAdjustment}
      />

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
        onSelectTransaction={onSelectTransactionFromSearch}
      />

      <CookieConsentBanner onOpenPublicPage={onNavigatePublicPage} />
    </>
  );
}
