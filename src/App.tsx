import { useState, useEffect, useCallback, Suspense } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Header, type ViewMode, type AppTab } from './components/Header';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { lazyWithRetry } from './lib/chunkRecovery';
import {
  XIcon,
  CheckCircleIcon,
  AlertCircleIcon,
  StickyNote,
  Calculator as CalcIcon,
} from 'lucide-react';
import { getLocalISODate } from './lib/utils';
import {
  applyPreferences,
  usePreferences,
  syncAllFromDatabase,
  flushPendingSettingsSync,
  hasDirtySettings,
  isSettingDirty,
  updateUserProfile,
  triggerThemeTransition,
} from './lib/settings';
import { getStoredNotes } from './lib/notes';
import { InactivityWarningModal } from './components/InactivityWarningModal';
import { useSessionManager } from './lib/useSessionManager';
import { initSession, clearSession, SessionLogoutReason } from './lib/session';
import { useTransactions } from './hooks/useTransactions';
import { ADSENSE_SLOTS, getPublicPageFromPath, type PublicPageSlug } from './lib/adsense';
import { AdSlot } from './components/ui/AdSlot';
import type { UserProfile } from './types';
import type { SettingsTab } from './components/Settings';

const Auth = lazyWithRetry(() => import('./components/Auth').then((m) => ({ default: m.Auth })));
const PublicLegalPage = lazyWithRetry(() => import('./components/PublicLegalPage').then((m) => ({ default: m.PublicLegalPage })));
const Dashboard = lazyWithRetry(() => import('./components/Dashboard').then((m) => ({ default: m.Dashboard })));
const TransactionsTable = lazyWithRetry(() => import('./components/TransactionsTable').then((m) => ({ default: m.TransactionsTable })));
const IncomesTable = lazyWithRetry(() => import('./components/IncomesTable').then((m) => ({ default: m.IncomesTable })));
const FuturePurchases = lazyWithRetry(() => import('./components/FuturePurchases').then((m) => ({ default: m.FuturePurchases })));
const SavingsGoals = lazyWithRetry(() => import('./components/SavingsGoals').then((m) => ({ default: m.SavingsGoals })));
const Settings = lazyWithRetry(() => import('./components/Settings').then((m) => ({ default: m.Settings })));
const NewTransactionModal = lazyWithRetry(() => import('./components/NewTransactionModal').then((m) => ({ default: m.NewTransactionModal })));
const CalculatorWidget = lazyWithRetry(() => import('./components/Calculator').then((m) => ({ default: m.CalculatorWidget })));
const NotesWidget = lazyWithRetry(() => import('./components/NotesWidget').then((m) => ({ default: m.NotesWidget })));

const months = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

export default function App() {
  const [publicPage, setPublicPage] = useState<PublicPageSlug | null>(() =>
    typeof window !== 'undefined' ? getPublicPageFromPath(window.location.pathname) : null
  );
  const [currentTab, setCurrentTab] = useState<AppTab>('overview');

  const handleNavigatePublicPage = useCallback((page: PublicPageSlug | null) => {
    setPublicPage(page);
    if (typeof window !== 'undefined') {
      const targetPath = page ? `/${page}` : '/';
      if (window.location.pathname !== targetPath) {
        window.history.pushState({}, '', targetPath);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      setPublicPage(getPublicPageFromPath(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('perfil');
  const [tableFilter, setTableFilter] = useState<{ status?: string; category?: string; folder?: string }>({
    status: 'all',
    category: '',
    folder: '',
  });
  const [isNotesOpen, setIsNotesOpen] = useState(false);
  const [isCalculatorOpen, setIsCalculatorOpen] = useState(false);
  const [notesCount, setNotesCount] = useState<number>(() => getStoredNotes().length);

  const handleNavigateToTransactions = useCallback((filters?: { status?: string; category?: string; folder?: string }) => {
    if (filters) {
      setTableFilter({ status: 'all', category: '', folder: '', ...filters });
    }
    setCurrentTab('transactions');
  }, []);

  const handleNavigateToIncomes = useCallback(() => {
    setCurrentTab('incomes');
  }, []);

  const handleNavigateToPlanning = useCallback(() => {
    setCurrentTab('planning');
  }, []);

  const handleNavigateToSettings = useCallback((tab: SettingsTab = 'perfil') => {
    setSettingsTab(tab);
    setCurrentTab('settings');
  }, []);

  const [token, setToken] = useState<string | null>(() => localStorage.getItem('token'));
  const [user, setUser] = useState<UserProfile | null>(() => {
    try {
      const s = localStorage.getItem('user_data');
      return s ? (JSON.parse(s) as UserProfile) : null;
    } catch {
      return null;
    }
  });

  const [viewMode, setViewMode] = useState<ViewMode>('month');
  const [customStartDate, setCustomStartDate] = useState(getLocalISODate());
  const [customEndDate, setCustomEndDate] = useState(getLocalISODate());
  const [selectedMonth, setSelectedMonth] = useState(() => new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState(() => new Date().getFullYear());
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalInitialType, setModalInitialType] = useState<'expense' | 'income'>('expense');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const handleOpenNewTransaction = useCallback((type: 'expense' | 'income' = 'expense') => {
    setModalInitialType(type);
    setIsModalOpen(true);
  }, []);

  const handleOpenNewIncome = useCallback(() => {
    setModalInitialType('income');
    setIsModalOpen(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setIsModalOpen(false);
  }, []);

  const handleResetToCurrentMonth = useCallback(() => {
    const now = new Date();
    setSelectedMonth(now.getMonth());
    setSelectedYear(now.getFullYear());
  }, []);

  const showToast = useCallback((message: string, type: 'success' | 'error') => {
    setToast({ message, type });
  }, []);

  const { preferences, updatePreferences } = usePreferences();

  const handleLogout = useCallback((reason: SessionLogoutReason = 'manual') => {
    setToken(null);
    setUser(null);
    setCurrentTab('overview');
    setTableFilter({ status: 'all', category: '', folder: '' });
    setIsModalOpen(false);
    setIsNotesOpen(false);
    setIsCalculatorOpen(false);
    setSelectedMonth(new Date().getMonth());
    setSelectedYear(new Date().getFullYear());
    setViewMode('month');
    clearSession(reason);
  }, []);

  const handleManualLogout = useCallback(() => {
    handleLogout('manual');
  }, [handleLogout]);

  const handleSessionExpired = useCallback(() => {
    handleLogout('server');
  }, [handleLogout]);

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

  const {
    transactions,
    isLoading,
    isDatabaseConnected,
    handleSaveTransaction,
    handleUpdateTransaction,
    handleDuplicateTransaction,
    handleDeleteTransaction,
    handleBulkDelete,
    handleBulkUpdate,
    handleBulkChangeDueDay,
    handleRenameFolder,
    handleDeleteFolder,
    filteredTransactions,
    filteredExpenses,
    filteredIncomes,
    currentMonthIncome,
    currentMonthExpense,
    currentMonthBalance,
    previousMonthsAverageExpense,
  } = useTransactions({
    token,
    onSessionExpired: handleSessionExpired,
    showToast,
    selectedMonth,
    selectedYear,
    viewMode,
    customStartDate,
    customEndDate,
  });

  const [isDark, setIsDark] = useState(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('theme');
      if (stored === 'dark') return true;
      if (stored === 'light') return false;
      return (
        document.documentElement.classList.contains('dark') ||
        window.matchMedia('(prefers-color-scheme: dark)').matches
      );
    }
    return false;
  });

  const handleToggleDark = useCallback(() => {
    setIsDark((prev) => !prev);
  }, []);

  const handleToggleNotes = useCallback(() => {
    setIsNotesOpen((prev) => !prev);
  }, []);

  const handleToggleCalculator = useCallback(() => {
    setIsCalculatorOpen((prev) => !prev);
  }, []);

  useEffect(() => {
    applyPreferences();
  }, []);

  // Mantém a contagem de notas sincronizada sem precisar montar NotesWidget antecipadamente
  useEffect(() => {
    const refreshNotesCount = (e?: Event) => {
      const custom = e as CustomEvent<unknown[]>;
      if (custom?.detail && Array.isArray(custom.detail)) {
        setNotesCount(custom.detail.length);
      } else {
        setNotesCount(getStoredNotes().length);
      }
    };
    window.addEventListener('financial-notes-updated', refreshNotesCount);
    window.addEventListener('session-updated', refreshNotesCount);
    return () => {
      window.removeEventListener('financial-notes-updated', refreshNotesCount);
      window.removeEventListener('session-updated', refreshNotesCount);
    };
  }, []);

  useEffect(() => {
    if (token) {
      if (token === 'local-offline-mode') {
        handleLogout('manual');
        return;
      }
      localStorage.setItem('token', token);
      fetch('/api/auth/verify', { headers: { Authorization: `Bearer ${token}` } })
        .then((res) => {
          if (res.status === 401 || res.status === 403 || res.status === 404) {
            const authErr = new Error('Invalid token') as Error & { isAuthError?: boolean };
            authErr.isAuthError = true;
            throw authErr;
          }
          if (!res.ok) throw new Error('Server temporarily unavailable');
          return res.json();
        })
        .then((data: { user?: UserProfile }) => {
          if (data.user) {
            if (isSettingDirty('profile')) {
              try {
                const localRaw = localStorage.getItem('user_data');
                const localUser = localRaw ? (JSON.parse(localRaw) as UserProfile) : null;
                if (localUser) {
                  const mergedUser: UserProfile = { ...data.user, ...localUser };
                  setUser(mergedUser);
                  localStorage.setItem('user_data', JSON.stringify(mergedUser));
                  updateUserProfile({
                    name: mergedUser.name,
                    avatar: mergedUser.avatar,
                    phone: mergedUser.phone,
                    bio: mergedUser.bio,
                    occupation: mergedUser.occupation,
                  }).catch(() => {});
                } else {
                  setUser(data.user);
                  localStorage.setItem('user_data', JSON.stringify(data.user));
                }
              } catch {
                setUser(data.user);
                localStorage.setItem('user_data', JSON.stringify(data.user));
              }
            } else {
              setUser(data.user);
              localStorage.setItem('user_data', JSON.stringify(data.user));
            }
          }
          localStorage.setItem('db_online', 'true');
          // Sincronização única de todas as tabelas ao iniciar/validar sessão
          syncAllFromDatabase(token).catch(() => {});
        })
        .catch((err: Error & { isAuthError?: boolean }) => {
          if (err?.isAuthError) {
            handleLogout('server');
          } else {
            localStorage.setItem('db_online', 'false');
          }
        });
    } else {
      localStorage.removeItem('token');
      localStorage.removeItem('user_data');
      setUser(null);
    }
  }, [token, handleLogout]);

  useEffect(() => {
    const handleProfileUpdate = (e: Event) => {
      const custom = e as CustomEvent<UserProfile | undefined>;
      const updated =
        custom.detail ||
        (() => {
          try {
            const raw = localStorage.getItem('user_data');
            return raw ? (JSON.parse(raw) as UserProfile) : null;
          } catch {
            return null;
          }
        })();
      if (updated) {
        setUser(updated);
      }
    };
    window.addEventListener('user-profile-updated', handleProfileUpdate);
    return () => window.removeEventListener('user-profile-updated', handleProfileUpdate);
  }, []);

  // Sincronização automática com o banco ao reconectar, retornar à aba ou fechar a página
  useEffect(() => {
    if (!token || token === 'local-offline-mode') return;

    let lastVisibilitySyncAt = 0;

    const handleOnline = () => {
      flushPendingSettingsSync(token)
        .then(() => syncAllFromDatabase(token))
        .catch(() => {});
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        if (hasDirtySettings()) {
          void flushPendingSettingsSync(token, { keepalive: true });
        }
        return;
      }

      if (document.visibilityState === 'visible') {
        const now = Date.now();
        if (hasDirtySettings()) {
          void flushPendingSettingsSync(token);
        }
        if (now - lastVisibilitySyncAt > 30_000) {
          lastVisibilitySyncAt = now;
          void syncAllFromDatabase(token);
        }
      }
    };

    const handlePageHide = () => {
      if (hasDirtySettings()) {
        void flushPendingSettingsSync(token, { keepalive: true });
      }
    };

    window.addEventListener('online', handleOnline);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handlePageHide);
    return () => {
      window.removeEventListener('online', handleOnline);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, [token]);

  const handleLogin = useCallback((newToken: string, userData: UserProfile, rememberMe = true) => {
    initSession(newToken, userData, rememberMe);
    setToken(newToken);
    setUser(userData);
    setCurrentTab('overview');
    setTableFilter({ status: 'all', category: '', folder: '' });
    setIsModalOpen(false);
    setSelectedMonth(new Date().getMonth());
    setSelectedYear(new Date().getFullYear());
    setViewMode('month');
    localStorage.setItem('db_online', 'true');
    // syncAllFromDatabase será executado pelo useEffect de validação de token sem duplicar chamadas
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  useEffect(() => {
    const root = document.documentElement;
    const wasDark = root.classList.contains('dark');
    if (wasDark !== isDark) {
      triggerThemeTransition();
    }
    if (isDark) {
      root.classList.add('dark');
      root.style.colorScheme = 'dark';
      localStorage.setItem('theme', 'dark');
    } else {
      root.classList.remove('dark');
      root.style.colorScheme = 'light';
      localStorage.setItem('theme', 'light');
    }
  }, [isDark]);

  const handlePrevMonth = useCallback(() => {
    setSelectedMonth((prevMonth) => {
      if (prevMonth === 0) {
        setSelectedYear((prevYear) => prevYear - 1);
        return 11;
      }
      return prevMonth - 1;
    });
  }, []);

  const handleNextMonth = useCallback(() => {
    setSelectedMonth((prevMonth) => {
      if (prevMonth === 11) {
        setSelectedYear((prevYear) => prevYear + 1);
        return 0;
      }
      return prevMonth + 1;
    });
  }, []);

  if (publicPage) {
    return (
      <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-(--surface-canvas) text-xs font-medium text-zinc-500">Carregando...</div>}>
        <PublicLegalPage
          page={publicPage}
          onNavigate={handleNavigatePublicPage}
          isDark={isDark}
          onToggleDark={handleToggleDark}
        />
      </Suspense>
    );
  }

  if (!token) {
    return (
      <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-(--surface-canvas) text-xs font-medium text-zinc-500">Carregando...</div>}>
        <Auth
          onLogin={handleLogin}
          isDark={isDark}
          onToggleDark={handleToggleDark}
          onOpenPublicPage={handleNavigatePublicPage}
        />
      </Suspense>
    );
  }

  return (
    <div className="min-h-screen min-h-[100dvh] bg-transparent text-zinc-900 dark:text-zinc-100 relative overflow-x-hidden antialiased flex flex-col">
      <Header
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        isDatabaseConnected={isDatabaseConnected}
        isLoading={isLoading}
        user={user}
        onNavigateToSettings={handleNavigateToSettings}
        preferences={preferences}
        updatePreferences={updatePreferences}
        isDark={isDark}
        setIsDark={setIsDark}
        viewMode={viewMode}
        setViewMode={setViewMode}
        selectedMonth={selectedMonth}
        selectedYear={selectedYear}
        months={months}
        onPrevMonth={handlePrevMonth}
        onNextMonth={handleNextMonth}
        onResetToCurrentMonth={handleResetToCurrentMonth}
        customStartDate={customStartDate}
        setCustomStartDate={setCustomStartDate}
        customEndDate={customEndDate}
        setCustomEndDate={setCustomEndDate}
        onOpenNewTransaction={handleOpenNewTransaction}
        onLogout={handleManualLogout}
        onToggleNotes={handleToggleNotes}
        onToggleCalculator={handleToggleCalculator}
        notesCount={notesCount}
      />

      <main className="flex-1 w-full max-w-350 mx-auto px-3.5 sm:px-6 lg:px-8 pb-24 lg:pb-10 flex flex-col gap-4 sm:gap-6 relative z-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentTab}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="dashboard-element flex-1 flex flex-col pb-6"
          >
            {currentTab === 'overview' && (
              <ErrorBoundary fallbackTitle="Erro ao carregar o Painel Geral">
                <Suspense fallback={<div className="p-12 text-center text-xs font-bold text-zinc-500">Carregando painel...</div>}>
                  <Dashboard
                    transactions={transactions}
                    filteredTransactions={filteredTransactions}
                    currentMonthIncome={currentMonthIncome}
                    currentMonthExpense={currentMonthExpense}
                    currentMonthBalance={currentMonthBalance}
                    previousMonthsAverageExpense={previousMonthsAverageExpense}
                    selectedMonth={selectedMonth}
                    selectedYear={selectedYear}
                    viewMode={viewMode}
                    customStartDate={customStartDate}
                    customEndDate={customEndDate}
                    onNavigateToTransactions={handleNavigateToTransactions}
                    onNavigateToIncomes={handleNavigateToIncomes}
                    onUpdateTransaction={handleUpdateTransaction}
                    onOpenNewTransaction={handleOpenNewTransaction}
                    onNavigateToPlanning={handleNavigateToPlanning}
                    onRenameFolder={handleRenameFolder}
                    onDeleteFolder={handleDeleteFolder}
                  />
                </Suspense>
              </ErrorBoundary>
            )}

            {currentTab === 'transactions' && (
              <ErrorBoundary fallbackTitle="Erro ao carregar a tela de Faturas">
                <Suspense fallback={<div className="p-12 text-center text-xs font-bold text-zinc-500">Carregando faturas...</div>}>
                  <TransactionsTable
                    transactions={filteredExpenses}
                    onUpdate={handleUpdateTransaction}
                    onDelete={handleDeleteTransaction}
                    onDuplicate={handleDuplicateTransaction}
                    onBulkDelete={handleBulkDelete}
                    onBulkUpdate={handleBulkUpdate}
                    onBulkChangeDueDay={handleBulkChangeDueDay}
                    initialFilter={tableFilter}
                  />
                </Suspense>
              </ErrorBoundary>
            )}

            {currentTab === 'incomes' && (
              <ErrorBoundary fallbackTitle="Erro ao carregar a tela de Receitas">
                <Suspense fallback={<div className="p-12 text-center text-xs font-bold text-zinc-500">Carregando receitas...</div>}>
                  <IncomesTable
                    incomes={filteredIncomes}
                    onUpdate={handleUpdateTransaction}
                    onDelete={handleDeleteTransaction}
                    onDuplicate={handleDuplicateTransaction}
                    onBulkDelete={handleBulkDelete}
                    onBulkUpdate={handleBulkUpdate}
                    onOpenNewIncome={handleOpenNewIncome}
                  />
                </Suspense>
              </ErrorBoundary>
            )}

            {currentTab === 'planning' && (
              <ErrorBoundary fallbackTitle="Erro ao carregar Compras Futuras">
                <Suspense fallback={<div className="p-12 text-center text-xs font-bold text-zinc-500">Carregando planejador de compras...</div>}>
                  <FuturePurchases
                    transactions={transactions}
                    currentMonthIncome={currentMonthIncome}
                    currentMonthExpense={currentMonthExpense}
                    selectedMonth={selectedMonth}
                    selectedYear={selectedYear}
                    onConvertToTransaction={handleSaveTransaction}
                    showToast={showToast}
                  />
                </Suspense>
              </ErrorBoundary>
            )}

            {currentTab === 'savings' && (
              <ErrorBoundary fallbackTitle="Erro ao carregar Metas de Economia">
                <Suspense fallback={<div className="p-12 text-center text-xs font-bold text-zinc-500">Carregando metas de economia...</div>}>
                  <SavingsGoals showToast={showToast} />
                </Suspense>
              </ErrorBoundary>
            )}

            {currentTab === 'settings' && (
              <ErrorBoundary fallbackTitle="Erro ao carregar Configurações">
                <Suspense fallback={<div className="p-12 text-center text-xs font-bold text-zinc-500">Carregando configurações...</div>}>
                  <Settings
                    transactions={transactions}
                    filteredTransactions={filteredTransactions}
                    onLogout={handleManualLogout}
                    currentUser={user}
                    onUpdateUser={setUser}
                    initialTab={settingsTab}
                  />
                </Suspense>
              </ErrorBoundary>
            )}
          </motion.div>
        </AnimatePresence>

        <AdSlot slot={ADSENSE_SLOTS.footer} className="mt-6" />
      </main>

      <footer className="hidden lg:flex w-full max-w-350 mx-auto px-8 py-4 border-t border-zinc-200/80 dark:border-[#20232b] items-center justify-between text-[11px] font-medium text-zinc-400 dark:text-zinc-500 print:hidden">
        <div className="flex items-center gap-3">
          <span className="text-zinc-500 dark:text-zinc-400 font-medium">Finanças</span>
          <span>•</span>
          <span>Controle financeiro pessoal</span>
        </div>
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => handleNavigatePublicPage('sobre')}
            className="hover:text-zinc-800 dark:hover:text-zinc-200 transition-colors cursor-pointer"
          >
            Sobre
          </button>
          <button
            type="button"
            onClick={() => handleNavigatePublicPage('privacidade')}
            className="hover:text-zinc-800 dark:hover:text-zinc-200 transition-colors cursor-pointer"
          >
            Privacidade
          </button>
          <button
            type="button"
            onClick={() => handleNavigatePublicPage('termos')}
            className="hover:text-zinc-800 dark:hover:text-zinc-200 transition-colors cursor-pointer"
          >
            Termos de Uso
          </button>
        </div>
      </footer>

      {isModalOpen && (
        <ErrorBoundary fallbackTitle="Erro no formulário de lançamento">
          <Suspense fallback={null}>
            <NewTransactionModal
              isOpen={isModalOpen}
              onClose={handleCloseModal}
              onSave={handleSaveTransaction}
              initialType={modalInitialType}
              transactions={transactions}
            />
          </Suspense>
        </ErrorBoundary>
      )}

      <InactivityWarningModal
        isOpen={showWarningModal}
        countdownSeconds={countdownSeconds}
        totalWarningSeconds={preferences.sessionWarningSeconds || 60}
        onExtend={extendSession}
        onLogout={handleForceLogout}
      />

      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            role={toast.type === 'error' ? 'alert' : 'status'}
            aria-live={toast.type === 'error' ? 'assertive' : 'polite'}
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className={`fixed bottom-20 lg:bottom-6 left-3 right-3 sm:left-auto sm:right-6 sm:max-w-md z-50 flex flex-col overflow-hidden rounded-xl shadow-lg border bg-white dark:bg-[#13151a] ${
              toast.type === 'success'
                ? 'border-emerald-500/35 text-emerald-950 dark:text-emerald-200'
                : 'border-rose-500/35 text-rose-950 dark:text-rose-200'
            }`}
          >
            <div className="flex items-center gap-3 px-4 py-3">
              {toast.type === 'success' ? (
                <CheckCircleIcon className="w-4.5 h-4.5 text-emerald-500 shrink-0" />
              ) : (
                <AlertCircleIcon className="w-4.5 h-4.5 text-rose-500 shrink-0" />
              )}
              <p className="text-xs font-medium flex-1 min-w-0 break-words sm:truncate pr-1">{toast.message}</p>
              <button
                type="button"
                onClick={() => setToast(null)}
                aria-label="Fechar notificação"
                className="ml-1 opacity-70 hover:opacity-100 transition-opacity bg-zinc-100 dark:bg-[#1c2028] rounded-md p-1 cursor-pointer shrink-0"
              >
                <XIcon className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
              </button>
            </div>
            <div className="h-0.5 w-full bg-zinc-100 dark:bg-[#1f232c]">
              <div
                className={`h-full ${toast.type === 'success' ? 'bg-emerald-500' : 'bg-rose-500'}`}
                style={{ animation: 'progress 3s linear forwards' }}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Desktop Floating Action Buttons (widgets são carregados sob demanda ao abrir) */}
      <div className="hidden lg:flex flex-col gap-2.5 fixed bottom-6 right-6 z-40 print:hidden">
        <button
          type="button"
          onClick={handleToggleNotes}
          className={`w-11 h-11 rounded-xl flex items-center justify-center transition-colors shadow-md cursor-pointer relative border ${
            isNotesOpen
              ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 border-zinc-900 dark:border-zinc-100'
              : 'bg-white dark:bg-[#161920] text-zinc-700 dark:text-zinc-200 border-zinc-200 dark:border-[#2a2d37] hover:bg-zinc-50 dark:hover:bg-[#1e222b]'
          }`}
          title="Bloco de Notas"
          aria-label="Abrir Bloco de Notas"
        >
          <StickyNote className="w-4.5 h-4.5 stroke-[2]" />
          {notesCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 px-1 min-w-4.5 h-4.5 rounded-full bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-[10px] font-semibold flex items-center justify-center border border-white dark:border-[#0b0c0f]">
              {notesCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={handleToggleCalculator}
          className={`w-11 h-11 rounded-xl flex items-center justify-center transition-colors shadow-md cursor-pointer border ${
            isCalculatorOpen
              ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 border-zinc-900 dark:border-zinc-100'
              : 'bg-white dark:bg-[#161920] text-zinc-700 dark:text-zinc-200 border-zinc-200 dark:border-[#2a2d37] hover:bg-zinc-50 dark:hover:bg-[#1e222b]'
          }`}
          title="Calculadora"
          aria-label="Abrir Calculadora"
        >
          <CalcIcon className="w-4.5 h-4.5 stroke-[2]" />
        </button>
      </div>

      {isNotesOpen && (
        <Suspense fallback={null}>
          <NotesWidget isOpen={isNotesOpen} onClose={() => setIsNotesOpen(false)} hideFab />
        </Suspense>
      )}
      {isCalculatorOpen && (
        <Suspense fallback={null}>
          <CalculatorWidget isOpen={isCalculatorOpen} onClose={() => setIsCalculatorOpen(false)} hideFab />
        </Suspense>
      )}
    </div>
  );
}
