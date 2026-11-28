import { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Auth } from './components/Auth';
import { Header, type ViewMode, type AppTab } from './components/Header';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { XIcon, CheckCircleIcon, AlertCircleIcon } from 'lucide-react';
import { getLocalISODate } from './lib/utils';
import { applyPreferences, usePreferences, syncAllFromDatabase, isSettingDirty, updateUserProfile, triggerThemeTransition } from './lib/settings';
import { InactivityWarningModal } from './components/InactivityWarningModal';
import { useSessionManager } from './lib/useSessionManager';
import { initSession, clearSession, SessionLogoutReason } from './lib/session';
import { useTransactions } from './hooks/useTransactions';

const Dashboard = lazy(() => import('./components/Dashboard').then(m => ({ default: m.Dashboard })));
const TransactionsTable = lazy(() => import('./components/TransactionsTable').then(m => ({ default: m.TransactionsTable })));
const IncomesTable = lazy(() => import('./components/IncomesTable').then(m => ({ default: m.IncomesTable })));
const FuturePurchases = lazy(() => import('./components/FuturePurchases').then(m => ({ default: m.FuturePurchases })));
const SavingsGoals = lazy(() => import('./components/SavingsGoals').then(m => ({ default: m.SavingsGoals })));
const Settings = lazy(() => import('./components/Settings').then(m => ({ default: m.Settings })));
const NewTransactionModal = lazy(() => import('./components/NewTransactionModal').then(m => ({ default: m.NewTransactionModal })));
const CalculatorWidget = lazy(() => import('./components/Calculator').then(m => ({ default: m.CalculatorWidget })));
const NotesWidget = lazy(() => import('./components/NotesWidget').then(m => ({ default: m.NotesWidget })));

const months = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

export default function App() {
  const [currentTab, setCurrentTab] = useState<AppTab>('overview');
  const [settingsTab, setSettingsTab] = useState<any>('perfil');
  const [tableFilter, setTableFilter] = useState<{ status?: string; category?: string; folder?: string }>({ status: 'all', category: '', folder: '' });

  const handleNavigateToTransactions = useCallback((filters?: { status?: string; category?: string; folder?: string }) => {
    if (filters) {
      setTableFilter({ status: 'all', category: '', folder: '', ...filters });
    }
    setCurrentTab('transactions');
  }, []);

  const handleNavigateToSettings = useCallback((tab: any = 'perfil') => {
    setSettingsTab(tab);
    setCurrentTab('settings');
  }, []);

  const [token, setToken] = useState<string | null>(() => localStorage.getItem('token'));
  const [user, setUser] = useState<any>(() => {
    try {
      const s = localStorage.getItem('user_data');
      return s ? JSON.parse(s) : null;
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
    setTableFilter({ status: 'all', category: '' });
    setIsModalOpen(false);
    setSelectedMonth(new Date().getMonth());
    setSelectedYear(new Date().getFullYear());
    setViewMode('month');
    clearSession(reason);
  }, []);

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

  // Load and manage transaction data with custom hook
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
      return document.documentElement.classList.contains('dark') ||
             window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });

  useEffect(() => {
    applyPreferences();
  }, []);

  useEffect(() => {
    if (token) {
      if (token === 'local-offline-mode') {
        handleLogout('manual');
        return;
      }
      localStorage.setItem('token', token);
      fetch('/api/auth/verify', { headers: { 'Authorization': `Bearer ${token}` } })
        .then(res => {
          if (res.status === 401 || res.status === 403 || res.status === 404) {
            const authErr: any = new Error('Invalid token');
            authErr.isAuthError = true;
            throw authErr;
          }
          if (!res.ok) throw new Error('Server temporarily unavailable');
          return res.json();
        })
        .then(data => {
          if (isSettingDirty('profile')) {
            try {
              const localRaw = localStorage.getItem('user_data');
              const localUser = localRaw ? JSON.parse(localRaw) : null;
              if (localUser) {
                const mergedUser = { ...data.user, ...localUser };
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
          localStorage.setItem('db_online', 'true');
          // Sincronização automática de todas as tabelas do banco ao iniciar sessão
          syncAllFromDatabase(token).catch(() => {});
        })
        .catch((err: any) => {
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

  // Listener para sincronização instantânea de atualização de perfil em tempo real
  useEffect(() => {
    const handleProfileUpdate = (e: any) => {
      const updated = e.detail || (() => {
        try {
          const raw = localStorage.getItem('user_data');
          return raw ? JSON.parse(raw) : null;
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

  const handleLogin = (newToken: string, userData: any, rememberMe = true) => {
    initSession(newToken, userData, rememberMe);
    setToken(newToken);
    setUser(userData);
    setCurrentTab('overview');
    setTableFilter({ status: 'all', category: '' });
    setIsModalOpen(false);
    setSelectedMonth(new Date().getMonth());
    setSelectedYear(new Date().getFullYear());
    setViewMode('month');
    localStorage.setItem('db_online', 'true');
    // Sincronização automática de todas as tabelas do banco ao fazer login
    syncAllFromDatabase(newToken).catch(() => {});
  };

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

  const handlePrevMonth = () => {
    if (selectedMonth === 0) {
      setSelectedMonth(11);
      setSelectedYear(prev => prev - 1);
    } else {
      setSelectedMonth(prev => prev - 1);
    }
  };

  const handleNextMonth = () => {
    if (selectedMonth === 11) {
      setSelectedMonth(0);
      setSelectedYear(prev => prev + 1);
    } else {
      setSelectedMonth(prev => prev + 1);
    }
  };

  if (!token) {
    return <Auth onLogin={handleLogin} isDark={isDark} onToggleDark={() => setIsDark(prev => !prev)} />;
  }

  return (
    <div className="min-h-screen min-h-[100dvh] bg-[#f6f7f9] dark:bg-[#0b0c0f] text-zinc-900 dark:text-zinc-100 relative overflow-x-hidden antialiased flex flex-col">
      {/* Top Header Component */}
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
        onLogout={() => handleLogout('manual')}
        onToggleNotes={() => window.dispatchEvent(new CustomEvent('toggle-notes'))}
        onToggleCalculator={() => window.dispatchEvent(new CustomEvent('toggle-calculator'))}
      />

      {/* Main Content Area */}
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
                <Suspense fallback={<div className="p-12 text-center text-xs font-bold text-slate-500">Carregando painel...</div>}>
                  <Dashboard 
                    transactions={transactions}
                    filteredTransactions={filteredTransactions}
                    currentMonthIncome={currentMonthIncome}
                    currentMonthExpense={currentMonthExpense}
                    currentMonthBalance={currentMonthBalance}
                    previousMonthsAverageExpense={previousMonthsAverageExpense}
                    selectedMonth={selectedMonth}
                    selectedYear={selectedYear}
                    onNavigateToTransactions={handleNavigateToTransactions}
                    onNavigateToIncomes={() => setCurrentTab('incomes')}
                    onUpdateTransaction={handleUpdateTransaction}
                    onOpenNewTransaction={handleOpenNewTransaction}
                    onNavigateToPlanning={() => setCurrentTab('planning')}
                    onRenameFolder={handleRenameFolder}
                    onDeleteFolder={handleDeleteFolder}
                  />
                </Suspense>
              </ErrorBoundary>
            )}

            {currentTab === 'transactions' && (
              <ErrorBoundary fallbackTitle="Erro ao carregar a tela de Faturas">
                <Suspense fallback={<div className="p-12 text-center text-xs font-bold text-slate-500">Carregando faturas...</div>}>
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
                <Suspense fallback={<div className="p-12 text-center text-xs font-bold text-slate-500">Carregando receitas...</div>}>
                  <IncomesTable
                    incomes={filteredIncomes}
                    onUpdate={handleUpdateTransaction}
                    onDelete={handleDeleteTransaction}
                    onDuplicate={handleDuplicateTransaction}
                    onBulkDelete={handleBulkDelete}
                    onBulkUpdate={handleBulkUpdate}
                    onOpenNewIncome={() => handleOpenNewTransaction('income')}
                  />
                </Suspense>
              </ErrorBoundary>
            )}

            {currentTab === 'planning' && (
              <ErrorBoundary fallbackTitle="Erro ao carregar Compras Futuras">
                <Suspense fallback={<div className="p-12 text-center text-xs font-bold text-slate-500">Carregando planejador de compras...</div>}>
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
                <Suspense fallback={<div className="p-12 text-center text-xs font-bold text-slate-500">Carregando metas de economia...</div>}>
                  <SavingsGoals showToast={showToast} />
                </Suspense>
              </ErrorBoundary>
            )}

            {currentTab === 'settings' && (
              <ErrorBoundary fallbackTitle="Erro ao carregar Configurações">
                <Suspense fallback={<div className="p-12 text-center text-xs font-bold text-slate-500">Carregando configurações...</div>}>
                  <Settings 
                    transactions={transactions} 
                    filteredTransactions={filteredTransactions} 
                    onLogout={() => handleLogout('manual')} 
                    currentUser={user}
                    onUpdateUser={setUser}
                    initialTab={settingsTab}
                  />
                </Suspense>
              </ErrorBoundary>
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Desktop Footer */}
      <footer className="hidden lg:flex w-full max-w-350 mx-auto px-8 py-4 border-t border-zinc-200/80 dark:border-[#20232b] items-center justify-between text-[11px] font-medium text-zinc-400 dark:text-zinc-500 print:hidden">
        <div className="flex items-center gap-3">
          <span className="text-zinc-500 dark:text-zinc-400 font-medium">Finanças</span>
          <span>•</span>
          <span>Controle financeiro pessoal</span>
        </div>
      </footer>
      
      {isModalOpen && (
        <ErrorBoundary fallbackTitle="Erro no formulário de lançamento">
          <Suspense fallback={null}>
            <NewTransactionModal 
              isOpen={isModalOpen} 
              onClose={() => setIsModalOpen(false)} 
              onSave={handleSaveTransaction} 
              initialType={modalInitialType}
              transactions={transactions}
            />
          </Suspense>
        </ErrorBoundary>
      )}

      {/* Inactivity Warning Modal */}
      <InactivityWarningModal
        isOpen={showWarningModal}
        countdownSeconds={countdownSeconds}
        totalWarningSeconds={preferences.sessionWarningSeconds || 60}
        onExtend={extendSession}
        onLogout={() => forceLogout('manual')}
      />

      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 400, damping: 28 }}
            className={`fixed bottom-20 lg:bottom-6 left-3 right-3 sm:left-auto sm:right-6 sm:max-w-md z-50 flex flex-col overflow-hidden rounded-2xl shadow-2xl border bg-white/95 dark:bg-[#111726]/95 backdrop-blur-xl ${
              toast.type === 'success' 
                ? 'border-emerald-500/40 text-emerald-950 dark:text-emerald-200' 
                : 'border-rose-500/40 text-rose-950 dark:text-rose-200'
            }`}
          >
            <div className="flex items-center gap-3 px-4 py-3.5 sm:px-5 sm:py-4">
              {toast.type === 'success' ? <CheckCircleIcon className="w-5 h-5 text-emerald-500 shrink-0" /> : <AlertCircleIcon className="w-5 h-5 text-rose-500 shrink-0" />}
              <p className="text-xs font-bold flex-1 min-w-0 break-words sm:truncate pr-1 tracking-wide">{toast.message}</p>
              <button onClick={() => setToast(null)} className="ml-1 opacity-70 hover:opacity-100 transition-opacity bg-slate-100 dark:bg-slate-800 rounded-full p-1 cursor-pointer shrink-0">
                <XIcon className="w-4 h-4 text-slate-500" />
              </button>
            </div>
            <div className="h-1 w-full bg-slate-100 dark:bg-slate-800">
              <div className={`h-full ${toast.type === 'success' ? 'bg-emerald-500' : 'bg-rose-500'}`} style={{ animation: 'progress 3s linear forwards' }} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <Suspense fallback={null}>
        <NotesWidget />
        <CalculatorWidget />
      </Suspense>
    </div>
  );
}
