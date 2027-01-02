import { Suspense, useEffect, useState } from 'react';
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

const loadDashboard = () => import('../Dashboard');
const loadTransactionsTable = () => import('../TransactionsTable');
const loadIncomesTable = () => import('../IncomesTable');
const loadFuturePurchases = () => import('../FuturePurchases');
const loadSavingsGoals = () => import('../SavingsGoals');
const loadSettings = () => import('../Settings');

const Dashboard = lazyWithRetry(() => loadDashboard().then((m) => ({ default: m.Dashboard })));
const TransactionsTable = lazyWithRetry(() =>
  loadTransactionsTable().then((m) => ({ default: m.TransactionsTable }))
);
const IncomesTable = lazyWithRetry(() =>
  loadIncomesTable().then((m) => ({ default: m.IncomesTable }))
);
const FuturePurchases = lazyWithRetry(() =>
  loadFuturePurchases().then((m) => ({ default: m.FuturePurchases }))
);
const SavingsGoals = lazyWithRetry(() =>
  loadSavingsGoals().then((m) => ({ default: m.SavingsGoals }))
);
const Settings = lazyWithRetry(() => loadSettings().then((m) => ({ default: m.Settings })));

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
  isLoading: boolean;
  isReconnecting: boolean;
  isDatabaseConnected: boolean;
  hasLocalCache: boolean;
  allowOfflineCacheView: boolean;
  onAllowOfflineCacheView: () => void;
  onRetryConnection: () => void;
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

const TAB_LOADING_LABELS: Record<AppTab, string> = {
  overview: 'Carregando painel...',
  transactions: 'Carregando faturas...',
  incomes: 'Carregando receitas...',
  planning: 'Carregando planejador de compras...',
  savings: 'Carregando metas de economia...',
  settings: 'Carregando configurações...',
};

export function AppMainContent({
  currentTab,
  settingsTab,
  onSettingsTabChange,
  tableFilter,
  isLoading,
  isReconnecting,
  isDatabaseConnected,
  hasLocalCache,
  allowOfflineCacheView,
  onAllowOfflineCacheView,
  onRetryConnection,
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
  // Mantém abas já visitadas montadas em memória (keep-alive) para troca instantânea sem recarregar
  const [visitedTabs, setVisitedTabs] = useState<Set<AppTab>>(() => new Set([currentTab]));

  useEffect(() => {
    setVisitedTabs((prev) => {
      if (prev.has(currentTab)) return prev;
      const next = new Set(prev);
      next.add(currentTab);
      return next;
    });
  }, [currentTab]);

  // Pré-carrega os chunks das outras abas em tempo ocioso para que até o 1º clique seja instantâneo
  useEffect(() => {
    const prefetchAllTabs = () => {
      void Promise.allSettled([
        loadDashboard(),
        loadTransactionsTable(),
        loadIncomesTable(),
        loadFuturePurchases(),
        loadSavingsGoals(),
        loadSettings(),
      ]);
    };

    if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
      const idleId = (window as Window & { requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => number }).requestIdleCallback(
        prefetchAllTabs,
        { timeout: 1500 }
      );
      return () => {
        if ('cancelIdleCallback' in window) {
          (window as Window & { cancelIdleCallback: (id: number) => void }).cancelIdleCallback(idleId);
        }
      };
    }

    const timer = setTimeout(prefetchAllTabs, 450);
    return () => clearTimeout(timer);
  }, []);

  const canRenderDataTabs = (!isLoading && isDatabaseConnected) || allowOfflineCacheView;
  const shouldShowDataSkeleton = currentTab !== 'settings' && !canRenderDataTabs;
  const dataSkeletonReason = isLoading || isReconnecting ? 'connecting' : 'db-disconnected';

  return (
    <main className="flex-1 w-full max-w-340 mx-auto px-4 sm:px-6 lg:px-8 pb-24 lg:pb-12 flex flex-col gap-5 sm:gap-6 relative z-10">
      <div className="dashboard-element flex-1 flex flex-col pb-6">
        {shouldShowDataSkeleton && (
          <AppLoadingFallback
            variant="section"
            tab={currentTab}
            message={
              dataSkeletonReason === 'connecting'
                ? 'Conectando ao banco de dados...'
                : 'Banco de dados ainda não conectado.'
            }
            reason={dataSkeletonReason}
            isRetrying={isReconnecting}
            onRetryConnection={onRetryConnection}
            canUseOfflineCache={hasLocalCache && !isLoading}
            onUseOfflineCache={onAllowOfflineCacheView}
          />
        )}

        {visitedTabs.has('overview') && canRenderDataTabs && (
          <div className={currentTab === 'overview' ? 'flex-1 flex flex-col' : 'hidden'}>
            <ErrorBoundary fallbackTitle="Erro ao carregar o Painel Geral">
              <Suspense fallback={<AppLoadingFallback variant="section" tab="overview" message={TAB_LOADING_LABELS.overview} />}>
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
          </div>
        )}

        {visitedTabs.has('transactions') && canRenderDataTabs && (
          <div className={currentTab === 'transactions' ? 'flex-1 flex flex-col' : 'hidden'}>
            <ErrorBoundary fallbackTitle="Erro ao carregar a tela de Faturas">
              <Suspense fallback={<AppLoadingFallback variant="section" tab="transactions" message={TAB_LOADING_LABELS.transactions} />}>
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
          </div>
        )}

        {visitedTabs.has('incomes') && canRenderDataTabs && (
          <div className={currentTab === 'incomes' ? 'flex-1 flex flex-col' : 'hidden'}>
            <ErrorBoundary fallbackTitle="Erro ao carregar a tela de Receitas">
              <Suspense fallback={<AppLoadingFallback variant="section" tab="incomes" message={TAB_LOADING_LABELS.incomes} />}>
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
          </div>
        )}

        {visitedTabs.has('planning') && canRenderDataTabs && (
          <div className={currentTab === 'planning' ? 'flex-1 flex flex-col' : 'hidden'}>
            <ErrorBoundary fallbackTitle="Erro ao carregar Compras Futuras">
              <Suspense fallback={<AppLoadingFallback variant="section" tab="planning" message={TAB_LOADING_LABELS.planning} />}>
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
          </div>
        )}

        {visitedTabs.has('savings') && canRenderDataTabs && (
          <div className={currentTab === 'savings' ? 'flex-1 flex flex-col' : 'hidden'}>
            <ErrorBoundary fallbackTitle="Erro ao carregar Metas de Economia">
              <Suspense fallback={<AppLoadingFallback variant="section" tab="savings" message={TAB_LOADING_LABELS.savings} />}>
                <SavingsGoals
                  transactions={transactions}
                  currentMonthIncome={currentMonthIncome}
                  currentMonthExpense={currentMonthExpense}
                  showToast={showToast}
                />
              </Suspense>
            </ErrorBoundary>
          </div>
        )}

        {visitedTabs.has('settings') && (
          <div className={currentTab === 'settings' ? 'flex-1 flex flex-col' : 'hidden'}>
            <ErrorBoundary fallbackTitle="Erro ao carregar Configurações">
              <Suspense fallback={<AppLoadingFallback variant="section" tab="settings" message={TAB_LOADING_LABELS.settings} />}>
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
          </div>
        )}
      </div>

      <AdSlot slot={ADSENSE_SLOTS.footer} className="mt-6" />
    </main>
  );
}
