import { Suspense, useLayoutEffect, useRef } from 'react';
import { animate } from 'animejs';
import { prefersReducedMotion } from '../../lib/animeEffects';
import type { AppTab, ViewMode } from '../Header';
import type { SettingsTab } from '../Settings';
import type { PayoffInstallmentOptions } from '../../hooks/useTransactions';
import type { AppToastType } from '../../hooks/useAppToast';
import type { PublicPageSlug } from '../../lib/adsense';
import type { DueAlertsResult } from '../../lib/dateUtils';
import type { Transaction, UserProfile } from '../../types';
import { ADSENSE_SLOTS } from '../../lib/adsense';
import { lazyWithRetry } from '../../lib/chunkRecovery';
import { ErrorBoundary } from '../ui/ErrorBoundary';
import { AdSlot } from '../ui/AdSlot';
import { AppLoadingFallback } from './AppLoadingFallback';

const Dashboard = lazyWithRetry(() => import('../Dashboard').then((m) => ({ default: m.Dashboard })));
const TransactionsTable = lazyWithRetry(() => import('../TransactionsTable').then((m) => ({ default: m.TransactionsTable })));
const IncomesTable = lazyWithRetry(() => import('../IncomesTable').then((m) => ({ default: m.IncomesTable })));
const FuturePurchases = lazyWithRetry(() => import('../FuturePurchases').then((m) => ({ default: m.FuturePurchases })));
const SavingsGoals = lazyWithRetry(() => import('../SavingsGoals').then((m) => ({ default: m.SavingsGoals })));
const Settings = lazyWithRetry(() => import('../Settings').then((m) => ({ default: m.Settings })));

export interface TableFilterState {
  status?: string;
  category?: string;
  folder?: string;
}

interface AppMainContentProps {
  currentTab: AppTab;
  settingsTab: SettingsTab;
  onSettingsTabChange?: (tab: SettingsTab) => void;
  tableFilter: TableFilterState;
  transactions: Transaction[];
  expenses: Transaction[];
  filteredTransactions: Transaction[];
  filteredExpenses: Transaction[];
  filteredIncomes: Transaction[];
  currentMonthIncome: number;
  currentMonthExpense: number;
  previousMonthsCarryover: number;
  dashboardIncomeWithCarryover: number;
  dashboardBalanceWithCarryover: number;
  previousMonthsAverageExpense: number;
  selectedMonth: number;
  selectedYear: number;
  viewMode: ViewMode;
  customStartDate: string;
  customEndDate: string;
  user: UserProfile | null;
  onUpdateUser: (user: UserProfile | null) => void;
  onLogout: () => void;
  onNavigatePublicPage: (page: PublicPageSlug | null) => void;
  onNavigateToTransactions: (filters?: TableFilterState) => void;
  onNavigateToIncomes: () => void;
  onNavigateToPlanning: () => void;
  onOpenNewTransaction: (type?: 'expense' | 'income') => void;
  onOpenNewIncome: () => void;
  onSaveTransaction: (tx: Transaction) => Promise<boolean>;
  onUpdateTransaction: (tx: Transaction) => void;
  onPostponeTransaction?: (tx: Transaction) => Promise<boolean> | void;
  onBulkPostpone?: (ids: string[]) => Promise<void> | void;
  onDeleteTransaction: (id: string) => void;
  onDuplicateTransaction: (tx: Transaction) => void;
  onBulkDelete: (ids: string[]) => void;
  onBulkUpdate: (ids: string[], updates: Partial<Transaction>) => void;
  onBulkChangeDueDay: (ids: string[], targetDay: number) => void;
  onBulkImport: (items: Transaction[]) => Promise<boolean>;
  onPayoffInstallmentDebt: (tx: Transaction, options: PayoffInstallmentOptions) => Promise<boolean>;
  onRenameFolder: (oldName: string, newName: string) => void;
  onDeleteFolder: (name: string) => void;
  showToast: (message: string, type: AppToastType) => void;
  dueAlerts?: DueAlertsResult;
}

const TAB_ORDER: Record<AppTab, number> = {
  overview: 0,
  transactions: 1,
  incomes: 2,
  planning: 3,
  savings: 4,
  settings: 5,
};

export function AppMainContent({
  currentTab,
  settingsTab,
  onSettingsTabChange,
  tableFilter,
  transactions,
  expenses,
  filteredTransactions,
  filteredExpenses,
  filteredIncomes,
  currentMonthIncome,
  currentMonthExpense,
  previousMonthsCarryover,
  dashboardIncomeWithCarryover,
  dashboardBalanceWithCarryover,
  previousMonthsAverageExpense,
  selectedMonth,
  selectedYear,
  viewMode,
  customStartDate,
  customEndDate,
  user,
  onUpdateUser,
  onLogout,
  onNavigatePublicPage,
  onNavigateToTransactions,
  onNavigateToIncomes,
  onNavigateToPlanning,
  onOpenNewTransaction,
  onOpenNewIncome,
  onSaveTransaction,
  onUpdateTransaction,
  onPostponeTransaction,
  onBulkPostpone,
  onDeleteTransaction,
  onDuplicateTransaction,
  onBulkDelete,
  onBulkUpdate,
  onBulkChangeDueDay,
  onBulkImport,
  onPayoffInstallmentDebt,
  onRenameFolder,
  onDeleteFolder,
  showToast,
  dueAlerts,
}: AppMainContentProps) {
  const tabContentRef = useRef<HTMLDivElement>(null);
  const prevTabRef = useRef<AppTab>(currentTab);

  useLayoutEffect(() => {
    const el = tabContentRef.current;
    const prevTab = prevTabRef.current;
    prevTabRef.current = currentTab;
    if (!el || prefersReducedMotion()) return;

    const dir = TAB_ORDER[currentTab] >= TAB_ORDER[prevTab] ? 1 : -1;
    const isInitial = prevTab === currentTab;

    const anim = animate(el, {
      opacity: [0, 1],
      translateX: [isInitial ? 0 : dir * 32, 0],
      translateY: [isInitial ? 12 : 4, 0],
      duration: 400,
      ease: 'outExpo',
    });
    return () => {
      anim.cancel();
    };
  }, [currentTab]);

  return (
    <main className="flex-1 w-full max-w-340 mx-auto px-4 sm:px-6 lg:px-8 pb-24 lg:pb-12 flex flex-col gap-5 sm:gap-6 relative z-10">
      <div
        ref={tabContentRef}
        key={currentTab}
        className="dashboard-element flex-1 flex flex-col pb-6"
      >
          {currentTab === 'overview' && (
            <ErrorBoundary fallbackTitle="Erro ao carregar o Painel Geral">
              <Suspense fallback={<AppLoadingFallback message="Carregando painel..." />}>
                <Dashboard
                  transactions={transactions}
                  filteredTransactions={filteredTransactions}
                  currentMonthIncome={dashboardIncomeWithCarryover}
                  baseMonthIncome={currentMonthIncome}
                  previousMonthsCarryover={previousMonthsCarryover}
                  currentMonthExpense={currentMonthExpense}
                  currentMonthBalance={dashboardBalanceWithCarryover}
                  previousMonthsAverageExpense={previousMonthsAverageExpense}
                  selectedMonth={selectedMonth}
                  selectedYear={selectedYear}
                  viewMode={viewMode}
                  customStartDate={customStartDate}
                  customEndDate={customEndDate}
                  onNavigateToTransactions={onNavigateToTransactions}
                  onNavigateToIncomes={onNavigateToIncomes}
                  onUpdateTransaction={onUpdateTransaction}
                  onPostponeTransaction={onPostponeTransaction}
                  onOpenNewTransaction={onOpenNewTransaction}
                  onNavigateToPlanning={onNavigateToPlanning}
                  onRenameFolder={onRenameFolder}
                  onDeleteFolder={onDeleteFolder}
                  dueAlerts={dueAlerts}
                />
              </Suspense>
            </ErrorBoundary>
          )}

          {currentTab === 'transactions' && (
            <ErrorBoundary fallbackTitle="Erro ao carregar a tela de Faturas">
              <Suspense fallback={<AppLoadingFallback message="Carregando faturas..." />}>
                <TransactionsTable
                  transactions={filteredExpenses}
                  allExpenses={expenses}
                  onUpdate={onUpdateTransaction}
                  onPostpone={onPostponeTransaction}
                  onBulkPostpone={onBulkPostpone}
                  onDelete={onDeleteTransaction}
                  onDuplicate={onDuplicateTransaction}
                  onBulkDelete={onBulkDelete}
                  onBulkUpdate={onBulkUpdate}
                  onBulkChangeDueDay={onBulkChangeDueDay}
                  onBulkImport={onBulkImport}
                  onPayoffDebt={onPayoffInstallmentDebt}
                  onOpenNewExpense={() => onOpenNewTransaction('expense')}
                  initialFilter={tableFilter}
                />
              </Suspense>
            </ErrorBoundary>
          )}

          {currentTab === 'incomes' && (
            <ErrorBoundary fallbackTitle="Erro ao carregar a tela de Receitas">
              <Suspense fallback={<AppLoadingFallback message="Carregando receitas..." />}>
                <IncomesTable
                  incomes={filteredIncomes}
                  allTransactions={transactions}
                  onUpdate={onUpdateTransaction}
                  onDelete={onDeleteTransaction}
                  onDuplicate={onDuplicateTransaction}
                  onBulkDelete={onBulkDelete}
                  onBulkUpdate={onBulkUpdate}
                  onBulkChangeDueDay={onBulkChangeDueDay}
                  onBulkImport={onBulkImport}
                  onOpenNewIncome={onOpenNewIncome}
                />
              </Suspense>
            </ErrorBoundary>
          )}

          {currentTab === 'planning' && (
            <ErrorBoundary fallbackTitle="Erro ao carregar Compras Futuras">
              <Suspense fallback={<AppLoadingFallback message="Carregando planejador de compras..." />}>
                <FuturePurchases
                  transactions={transactions}
                  currentMonthIncome={currentMonthIncome}
                  currentMonthExpense={currentMonthExpense}
                  selectedMonth={selectedMonth}
                  selectedYear={selectedYear}
                  onConvertToTransaction={onSaveTransaction}
                  showToast={showToast}
                />
              </Suspense>
            </ErrorBoundary>
          )}

          {currentTab === 'savings' && (
            <ErrorBoundary fallbackTitle="Erro ao carregar Metas de Economia">
              <Suspense fallback={<AppLoadingFallback message="Carregando metas de economia..." />}>
                <SavingsGoals showToast={showToast} />
              </Suspense>
            </ErrorBoundary>
          )}

          {currentTab === 'settings' && (
            <ErrorBoundary fallbackTitle="Erro ao carregar Configurações">
              <Suspense fallback={<AppLoadingFallback message="Carregando configurações..." />}>
                <Settings
                  transactions={transactions}
                  filteredTransactions={filteredTransactions}
                  onLogout={onLogout}
                  currentUser={user}
                  onUpdateUser={onUpdateUser}
                  initialTab={settingsTab}
                  onTabChange={onSettingsTabChange}
                  onOpenPublicPage={onNavigatePublicPage}
                />
              </Suspense>
            </ErrorBoundary>
          )}
      </div>

      <AdSlot slot={ADSENSE_SLOTS.footer} className="mt-6" />
    </main>
  );
}
