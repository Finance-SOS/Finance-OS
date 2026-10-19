import { useState, useEffect, useMemo, useRef, lazy, Suspense } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { TransactionsTable } from './components/TransactionsTable';
import { Transaction } from './types';
import { Auth } from './components/Auth';
import { PlusIcon, SunIcon, MoonIcon, XIcon, ChevronLeftIcon, ChevronRightIcon, CheckCircleIcon, AlertCircleIcon, WalletIcon, LogOut, LayoutDashboard, ListOrdered, SettingsIcon, Eye, EyeOff, Keyboard } from 'lucide-react';
import { formatCurrency, getLocalISODate } from './lib/utils';
import { categoryColors, categoryLabels } from './lib/constants';
import { getOccurrences } from './lib/dateUtils';
import { applyPreferences, usePreferences } from './lib/settings';
import { InactivityWarningModal } from './components/InactivityWarningModal';
import { useSessionManager } from './lib/useSessionManager';
import { initSession, clearSession, SessionLogoutReason } from './lib/session';

const Dashboard = lazy(() => import('./components/Dashboard').then(m => ({ default: m.Dashboard })));
const Settings = lazy(() => import('./components/Settings').then(m => ({ default: m.Settings })));
const NewTransactionModal = lazy(() => import('./components/NewTransactionModal').then(m => ({ default: m.NewTransactionModal })));
const CalculatorWidget = lazy(() => import('./components/Calculator').then(m => ({ default: m.CalculatorWidget })));

const months = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

type ViewMode = 'month' | '7days' | '30days' | 'custom';

export default function App() {
  const [currentTab, setCurrentTab] = useState<'overview' | 'transactions' | 'settings'>('transactions');
  const [tableFilter, setTableFilter] = useState<{ status?: string; category?: string }>({ status: 'all', category: '' });

  const handleNavigateToTransactions = (filters?: { status?: string; category?: string }) => {
    if (filters) {
      setTableFilter(filters);
    }
    setCurrentTab('transactions');
  };
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('token'));
  const [user, setUser] = useState<any>(() => {
    try {
      const s = localStorage.getItem('user_data');
      return s ? JSON.parse(s) : null;
    } catch {
      return null;
    }
  });
  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    try {
      const s = localStorage.getItem('cached_transactions');
      return s ? JSON.parse(s) : [];
    } catch {
      return [];
    }
  });
  const [isLoading, setIsLoading] = useState(() => {
    return !Boolean(localStorage.getItem('cached_transactions'));
  });
  const [isDatabaseConnected, setIsDatabaseConnected] = useState<boolean>(() => {
    return Boolean(localStorage.getItem('token') && localStorage.getItem('db_online') === 'true');
  });
  const [viewMode, setViewMode] = useState<ViewMode>('month');
  const [customStartDate, setCustomStartDate] = useState(getLocalISODate());
  const [customEndDate, setCustomEndDate] = useState(getLocalISODate());

  const { preferences, updatePreferences } = usePreferences();

  const handleLogout = (reason: SessionLogoutReason = 'manual') => {
    setToken(null);
    setUser(null);
    setTransactions([]);
    clearSession(reason);
  };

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
        .then(res => { if (!res.ok) throw new Error('Invalid token'); return res.json(); })
        .then(data => {
          setUser(data.user);
          localStorage.setItem('user_data', JSON.stringify(data.user));
          setIsDatabaseConnected(true);
          localStorage.setItem('db_online', 'true');
        })
        .catch(() => handleLogout('server'));
    } else {
      localStorage.removeItem('token');
      localStorage.removeItem('user_data');
      setUser(null);
    }
  }, [token]);

  const handleLogin = (newToken: string, userData: any, rememberMe = true) => {
    initSession(newToken, userData, rememberMe);
    setToken(newToken);
    setUser(userData);
    setIsDatabaseConnected(true);
    localStorage.setItem('db_online', 'true');
  };

  useEffect(() => {
    const fetchTransactions = async () => {
      if (!token || token === 'local-offline-mode') {
        setIsLoading(false);
        return;
      }

      try {
        const res = await fetch('/api/transactions', {
          headers: { 'Authorization': `Bearer ${token}` }
        });

        if (res.status === 401 || res.status === 403) {
          handleLogout('server');
          setToast({ message: 'Sua sessão expirou no servidor. Faça login novamente.', type: 'error' });
          return;
        }

        const text = await res.text();
        if (res.ok) {
          setIsDatabaseConnected(true);
          localStorage.setItem('db_online', 'true');
          try {
            const data = JSON.parse(text);
            if (Array.isArray(data)) {
              setTransactions(data);
              localStorage.setItem('cached_transactions', JSON.stringify(data));
            } else {
              setTransactions([]);
            }
          } catch (e) {
            console.error("Failed to parse JSON. Response was:", text.slice(0, 200));
            setTransactions([]);
          }
        } else {
          setIsDatabaseConnected(false);
          localStorage.setItem('db_online', 'false');
        }
      } catch (error) {
        setIsDatabaseConnected(false);
        localStorage.setItem('db_online', 'false');
      } finally {
        setIsLoading(false);
      }
    };
    fetchTransactions();
  }, [token]);

  async function fetchJson(input: RequestInfo | URL, init?: RequestInit) {

    const headers: Record<string, string> = {
      ...(init?.headers as Record<string, string>),
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(input, {
      credentials: 'include',
      cache: 'no-store',
      ...init,
      headers,
    });

    if (response.status === 401 || response.status === 403) {
      handleLogout('server');
      setToast({ message: 'Sua sessão expirou no servidor. Faça login novamente.', type: 'error' });
    }

    const contentType = response.headers.get('content-type') || '';
    const bodyText = await response.text();
    const parsedBody = contentType.includes('application/json') && bodyText
      ? JSON.parse(bodyText)
      : bodyText;

    return { response, bodyText, parsedBody };
  }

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
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState(() => new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState(() => new Date().getFullYear());
  const [toast, setToast] = useState<{ message: string, type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDark]);

  // Global Keyboard Shortcuts (N = New Fatura, P = Privacy, D = Dark Mode, 1/2/3 = Tabs)
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement;
      const isTyping = activeEl && (
        activeEl.tagName === 'INPUT' || 
        activeEl.tagName === 'TEXTAREA' || 
        activeEl.tagName === 'SELECT' || 
        (activeEl as HTMLElement).isContentEditable
      );

      if (isTyping) return;
      if (!e.key) return;
      const key = e.key.toLowerCase();

      if (key === 'n') {
        e.preventDefault();
        setIsModalOpen(true);
      } else if (key === 'd') {
        e.preventDefault();
        setIsDark(prev => !prev);
      } else if (key === 'p') {
        e.preventDefault();
        updatePreferences({ privacyMode: !preferences.privacyMode });
      } else if (key === '1') {
        e.preventDefault();
        setCurrentTab('overview');
      } else if (key === '2') {
        e.preventDefault();
        setCurrentTab('transactions');
      } else if (key === '3') {
        e.preventDefault();
        setCurrentTab('settings');
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [preferences.privacyMode, updatePreferences]);
  const handleSaveTransaction = async (tx: Transaction) => {
    try {
      const { response, bodyText, parsedBody } = await fetchJson('/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(tx)
      });
      
      if (response.ok && typeof parsedBody === 'object' && parsedBody !== null) {
        const savedTx = parsedBody as Transaction;
        setTransactions(prev => [savedTx, ...prev].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
        setToast({ message: 'Fatura adicionada com sucesso!', type: 'success' });
      } else {
        const serverSnippet = bodyText.slice(0, 180).replace(/\s+/g, ' ').trim();
        console.error('POST /api/transactions failed:', response.status, response.statusText, serverSnippet);
        if (response.status === 401 || response.status === 403) {
          setToast({ message: 'A Vercel bloqueou a gravação por autenticação. Faça login ou remova a proteção de deploy.', type: 'error' });
          return;
        }
        if (response.status === 503) {
          setToast({ message: `A API respondeu 503 e não conectou ao MongoDB. ${serverSnippet}`, type: 'error' });
          return;
        }
        setToast({ message: `Falha ao salvar: HTTP ${response.status} ${response.statusText}. ${serverSnippet}`, type: 'error' });
      }
    } catch (error) {
      console.error('Failed to save transaction:', error);
      setToast({ message: `Falha de rede ao salvar: ${error instanceof Error ? error.message : String(error)}`, type: 'error' });
    }
  };

  const handleUpdateTransaction = async (updatedTx: Transaction) => {
    try {
      // Se for uma projeção virtual (ex: mês futuro de despesa fixa ou parcela), salva como nova instância concreta no banco
      if (updatedTx.originalDate && updatedTx.originalDate !== updatedTx.date) {
        const concreteTx: Transaction = {
          ...updatedTx,
          id: Math.random().toString(36).substring(2, 9),
          recurrence: updatedTx.recurrence || updatedTx.id,
        };
        delete (concreteTx as any).originalDate;
        delete (concreteTx as any).originalCurrentInstallment;

        const { response, bodyText, parsedBody } = await fetchJson('/api/transactions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(concreteTx)
        });

        if (response.ok && typeof parsedBody === 'object' && parsedBody !== null) {
          const savedTx = parsedBody as Transaction;
          setTransactions(prev => [savedTx, ...prev].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
          setToast({ message: 'Fatura atualizada com sucesso!', type: 'success' });
        } else {
          const serverSnippet = bodyText.slice(0, 180).replace(/\s+/g, ' ').trim();
          setToast({ message: `Falha ao salvar: ${serverSnippet}`, type: 'error' });
        }
        return;
      }

      const { response, bodyText, parsedBody } = await fetchJson(`/api/transactions/${updatedTx.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedTx)
      });

      if (response.ok && typeof parsedBody === 'object' && parsedBody !== null) {
        const data = parsedBody as Transaction;
        setTransactions(prev => prev.map(tx => tx.id === updatedTx.id ? updatedTx : tx));
        setToast({ message: 'Fatura atualizada com sucesso!', type: 'success' });
      } else {
        const serverSnippet = bodyText.slice(0, 180).replace(/\s+/g, ' ').trim();
        console.error('PUT /api/transactions failed:', response.status, response.statusText, serverSnippet);
        if (response.status === 401 || response.status === 403) {
          setToast({ message: 'A Vercel bloqueou a atualização por autenticação.', type: 'error' });
          return;
        }
        if (response.status === 503) {
          setToast({ message: `A API respondeu 503 e não conectou ao MongoDB. ${serverSnippet}`, type: 'error' });
          return;
        }
        setToast({ message: `Falha ao atualizar: HTTP ${response.status} ${response.statusText}. ${serverSnippet}`, type: 'error' });
      }
    } catch (error) {
      console.error('Failed to update transaction:', error);
      setToast({ message: `Falha de rede ao atualizar: ${error instanceof Error ? error.message : String(error)}`, type: 'error' });
    }
  };

  const handleDuplicateTransaction = async (tx: Transaction) => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { id, createdAt, updatedAt, _id, ...rest } = tx as any;
    const duplicatedTx = { ...rest, description: `${tx.description} (Cópia)` } as Transaction;
    await handleSaveTransaction(duplicatedTx);
  };

  const handleDeleteTransaction = async (id: string) => {
    try {
      await fetchJson(`/api/transactions/${id}`, {
        method: 'DELETE'
      });
    } catch (error) {
      console.warn('Backend delete network error (falling back to local deletion):', error);
    }

    setTransactions(prev => {
      const txToDelete = prev.find(tx => tx.id === id);
      if (!txToDelete) {
        return prev.filter(tx => tx.id !== id);
      }
      const rec = txToDelete.recurrence;
      const isSeriesId = rec && !['mensal', 'semanal', 'anual'].includes(rec);
      const baseId = isSeriesId ? rec : txToDelete.id;
      return prev.filter(tx => tx.id !== id && tx.id !== baseId && tx.recurrence !== baseId);
    });
    setToast({ message: 'Fatura excluída com sucesso!', type: 'success' });
  };

  const handleBulkDelete = async (ids: string[]) => {
    try {
      await Promise.all(ids.map(async (id) => {
        try {
          await fetchJson(`/api/transactions/${id}`, { method: 'DELETE' });
        } catch (e) {}
      }));
    } catch (error) {
      console.warn('Backend bulk delete error (falling back to local deletion):', error);
    }

    setTransactions(prev => {
      const txsToDelete = prev.filter(tx => ids.includes(tx.id));
      const baseIds = new Set(
        txsToDelete.map(tx => {
          const rec = tx.recurrence;
          return (rec && !['mensal', 'semanal', 'anual'].includes(rec)) ? rec : tx.id;
        })
      );
      const idsSet = new Set(ids);
      return prev.filter(tx => !idsSet.has(tx.id) && !baseIds.has(tx.id) && !(tx.recurrence && baseIds.has(tx.recurrence)));
    });
    setToast({ message: `${ids.length} faturas excluídas com sucesso!`, type: 'success' });
  };

  const handleBulkUpdate = async (ids: string[], updates: Partial<Transaction>) => {
    try {
      const txsToUpdate = filteredTransactions.filter(t => ids.includes(t.id));
      let successCount = 0;

      for (const tx of txsToUpdate) {
        await handleUpdateTransaction({ ...tx, ...updates });
        successCount++;
      }
      setToast({ message: `${successCount} faturas atualizadas!`, type: 'success' });
    } catch (error) {
      setToast({ message: 'Falha ao atualizar faturas.', type: 'error' });
    }
  };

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

  const filteredTransactions = useMemo(() => {
    let start: Date;
    let end: Date;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (viewMode === 'month') {
      start = new Date(selectedYear, selectedMonth, 1);
      end = new Date(selectedYear, selectedMonth + 1, 0);
    } else if (viewMode === '7days') {
      end = new Date();
      start = new Date();
      start.setDate(start.getDate() - 7);
    } else if (viewMode === '30days') {
      end = new Date();
      start = new Date();
      start.setDate(start.getDate() - 30);
    } else {
      start = new Date(customStartDate + 'T00:00:00');
      end = new Date(customEndDate + 'T23:59:59');
    }

    let result: Transaction[] = [];

    transactions.forEach(tx => {
      const occurrences = getOccurrences(tx, start, end);
      result.push(...occurrences);
    });

    // Remove virtual transactions if a concrete transaction with the same recurrence ID exists for that same month
    result = result.filter(tx => {
      if (!tx.originalDate) return true; // It's concrete, keep it
      
      // It's virtual. Check if a concrete sibling exists.
      const hasConcrete = result.some(concrete => 
        !concrete.originalDate && 
        concrete.recurrence === tx.id && 
        concrete.date.substring(0, 7) === tx.date.substring(0, 7)
      );

      return !hasConcrete;
    });

    return result.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [transactions, selectedMonth, selectedYear, viewMode, customStartDate, customEndDate]);



  const currentMonthIncome = useMemo(() => {
    return filteredTransactions.filter(tx => tx.type === 'income').reduce((acc, tx) => acc + (tx.amount || 0), 0);
  }, [filteredTransactions]);

  const currentMonthExpense = useMemo(() => {
    return filteredTransactions.filter(tx => tx.type === 'expense' || !tx.type).reduce((acc, tx) => acc + (tx.amount || 0), 0);
  }, [filteredTransactions]);

  const currentMonthBalance = currentMonthIncome - currentMonthExpense;

  const previousMonthsAverageExpense = useMemo(() => {
    let totalPrevious = 0;
    const monthsToCheck = 3;
    
    for (let i = 1; i <= monthsToCheck; i++) {
        const checkMonthDate = new Date(selectedYear, selectedMonth - i, 1);
        const checkYear = checkMonthDate.getFullYear();
        const checkMonth = checkMonthDate.getMonth();
        
        let monthTotal = 0;
        transactions.forEach(tx => {
            if (tx.type === 'income') return; // Only average expenses
            const isConcreteSibling = tx.recurrence && tx.recurrence !== tx.id && !['mensal', 'semanal', 'anual'].includes(tx.recurrence);
            if (isConcreteSibling) return;
            const parts = tx.date.split('-');
            if (parts.length >= 2) {
                const txYear = parseInt(parts[0], 10);
                const txMonth = parseInt(parts[1], 10) - 1; 
                
                const monthDiff = (checkYear - txYear) * 12 + (checkMonth - txMonth);
                
                if (tx.isFixed) {
                    if (monthDiff >= 0) {
                        monthTotal += tx.amount || 0;
                    }
                } else if (tx.totalInstallments && tx.totalInstallments > 1) {
                    const baseInstallment = tx.currentInstallment || 1;
                    const currentInstallmentForPrevMonth = baseInstallment + monthDiff;
                    if (currentInstallmentForPrevMonth >= 1 && currentInstallmentForPrevMonth <= tx.totalInstallments) {
                        monthTotal += tx.amount || 0;
                    }
                } else {
                    if (monthDiff === 0) {
                        monthTotal += tx.amount || 0;
                    }
                }
            }
        });
        totalPrevious += monthTotal;
    }
    
    return totalPrevious / monthsToCheck;
  }, [transactions, selectedMonth, selectedYear]);

  const diffPercentage = previousMonthsAverageExpense > 0 
    ? ((currentMonthExpense - previousMonthsAverageExpense) / previousMonthsAverageExpense) * 100 
    : 0;

  const isHigherThanAverage = currentMonthExpense > previousMonthsAverageExpense;

  const categoryTotals = useMemo(() => {
    const totals: Record<string, number> = {};
    filteredTransactions.forEach(tx => {
      const cat = tx.category || 'outros';
      totals[cat] = (totals[cat] || 0) + (tx.amount || 0);
    });
    return Object.entries(totals).sort(([, a], [, b]) => b - a);
  }, [filteredTransactions]);

  useEffect(() => {
    // Animation handled by framer-motion now
  }, [selectedMonth, selectedYear, isDatabaseConnected, token]);

  if (!token) {
    return <Auth onLogin={handleLogin} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#090d16] text-slate-900 dark:text-zinc-100 transition-colors duration-200 relative overflow-x-hidden antialiased">
      {/* Top Navigation Bar */}
      <nav className="sticky top-0 px-4 sm:px-8 py-3.5 flex justify-between items-center z-40 print:hidden bg-white/95 dark:bg-[#0b101c]/95 border-b border-slate-200 dark:border-slate-800 shadow-xs backdrop-blur-md">
        <div className="flex items-center gap-4 sm:gap-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-500/20 relative overflow-hidden">
              <WalletIcon className="w-5 h-5 relative z-10" />
            </div>
            <div>
              <h1 className="text-lg font-black text-slate-900 dark:text-white tracking-tight">
                Finanças
              </h1>
              <p className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 -mt-1 hidden sm:block tracking-wide">
                Gestão Financeira & Faturas
              </p>
            </div>
          </div>

          <div className="hidden md:flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs font-bold shadow-xs">
            {isDatabaseConnected ? (
              <>
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                </span>
                <span className="text-emerald-700 dark:text-emerald-400">Online</span>
              </>
            ) : (
              <>
                <span className="relative flex h-2.5 w-2.5">
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-500"></span>
                </span>
                <span className="text-amber-700 dark:text-amber-400">Modo Local</span>
              </>
            )}
          </div>
        </div>

        <div className="flex gap-2.5 items-center">
          {user && (
            <div className="hidden lg:flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-zinc-300 shadow-xs">
              <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse"></span>
              {user.email}
            </div>
          )}

          {/* Quick Privacy Mode Toggle Button */}
          <button 
            onClick={() => updatePreferences({ privacyMode: !preferences.privacyMode })}
            className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all cursor-pointer bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-slate-700/80 shadow-xs ${
              preferences.privacyMode ? 'bg-rose-500/15 border-rose-500/40 ring-2 ring-rose-500/30' : ''
            }`}
            aria-label="Toggle Privacy Mode"
            title={preferences.privacyMode ? "Modo Privacidade Ativo (Clique ou pressione 'P' para revelar)" : "Ocultar Valores Sensíveis (Clique ou pressione 'P')"}
          >
            {preferences.privacyMode ? <EyeOff className="w-4.5 h-4.5 text-rose-500 pointer-events-none" /> : <Eye className="w-4.5 h-4.5 text-slate-700 dark:text-zinc-300 pointer-events-none" />}
          </button>

          {/* Dark Mode Toggle */}
          <button 
            onClick={() => setIsDark(!isDark)}
            className="w-10 h-10 rounded-xl flex items-center justify-center bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-slate-700/80 hover:scale-105 transition-all cursor-pointer shadow-xs"
            aria-label="Toggle Dark Mode"
            title={isDark ? "Alternar para Modo Claro (D)" : "Alternar para Modo Escuro (D)"}
          >
            {isDark ? <SunIcon className="w-4.5 h-4.5 text-amber-400 pointer-events-none" /> : <MoonIcon className="w-4.5 h-4.5 text-indigo-600 pointer-events-none" />}
          </button>

          {/* Logout */}
          <button 
            onClick={() => handleLogout('manual')}
            className="w-10 h-10 rounded-xl flex items-center justify-center bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-zinc-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600 dark:hover:text-rose-400 hover:border-rose-300 dark:hover:border-rose-800 hover:scale-105 transition-all cursor-pointer shadow-xs"
            title="Sair da Conta"
          >
            <LogOut className="w-4.5 h-4.5 pointer-events-none" />
          </button>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="flex-1 w-full max-w-350 mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 flex flex-col gap-6 relative z-10">
        
        {/* Header Actions & Filters */}
        <motion.header 
          initial={{ opacity: 0, y: 15 }} 
          animate={{ opacity: 1, y: 0 }} 
          transition={{ duration: 0.35 }}
          className="dashboard-element flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 print:hidden"
        >
          <div className="flex flex-col gap-2 w-full lg:w-auto">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
              <div>
                <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white whitespace-nowrap drop-shadow-xs">
                  {currentTab === 'overview' && 'Painel Geral'}
                  {currentTab === 'transactions' && 'Lançamentos & Faturas'}
                  {currentTab === 'settings' && 'Preferências & Sistema'}
                </h2>
                <p className="text-xs font-bold text-slate-500 dark:text-zinc-400">
                  {currentTab === 'overview' && 'Resumo executivo consolidado e indicadores financeiros'}
                  {currentTab === 'transactions' && 'Controle detalhado de vencimentos, parcelas e pagamentos'}
                  {currentTab === 'settings' && 'Personalize temas, segurança, tetos e categorias'}
                </p>
              </div>

              {!isDatabaseConnected && !isLoading && (
                <div className="inline-flex items-center gap-2 rounded-xl border border-rose-300/40 bg-rose-500/10 px-3 py-1.5 text-xs font-bold text-rose-800 dark:text-rose-300 w-fit backdrop-blur-md shadow-xs">
                  <AlertCircleIcon className="w-3.5 h-3.5 shrink-0" />
                  Offline
                </div>
              )}
            </div>
          </div>

          {/* Right Toolbar Controls (Period selector & New Invoice) */}
          <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto justify-between lg:justify-end">
            <div className="flex items-center gap-2 flex-wrap">
              <select 
                value={viewMode}
                onChange={(e) => setViewMode(e.target.value as ViewMode)}
                className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-2xl px-3.5 py-2.5 text-xs font-bold text-slate-800 dark:text-zinc-100 outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 dark:focus:border-indigo-500 cursor-pointer shadow-xs"
              >
                <option value="month" className="bg-slate-100 dark:bg-zinc-900">Visão Mensal</option>
                <option value="7days" className="bg-slate-100 dark:bg-zinc-900">Últimos 7 dias</option>
                <option value="30days" className="bg-slate-100 dark:bg-zinc-900">Últimos 30 dias</option>
                <option value="custom" className="bg-slate-100 dark:bg-zinc-900">Personalizado</option>
              </select>

              {viewMode === 'month' && (
                <div className="flex items-center bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-1 shadow-xs">
                  <button 
                    onClick={handlePrevMonth} 
                    className="p-1.5 hover:bg-white dark:hover:bg-slate-800 rounded-xl transition-colors text-slate-700 dark:text-zinc-300 cursor-pointer"
                    title="Mês Anterior"
                  >
                    <ChevronLeftIcon className="w-4 h-4" />
                  </button>
                  <span className="w-32 text-center text-xs font-black capitalize text-slate-900 dark:text-white whitespace-nowrap tracking-wide">
                    {months[selectedMonth]} {selectedYear}
                  </span>
                  <button 
                    onClick={handleNextMonth} 
                    className="p-1.5 hover:bg-white dark:hover:bg-slate-800 rounded-xl transition-colors text-slate-700 dark:text-zinc-300 cursor-pointer"
                    title="Próximo Mês"
                  >
                    <ChevronRightIcon className="w-4 h-4" />
                  </button>
                </div>
              )}

              {viewMode === 'custom' && (
                <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-1.5 px-3 shadow-xs">
                  <input 
                    type="date" 
                    value={customStartDate}
                    onChange={e => setCustomStartDate(e.target.value)}
                    className="bg-transparent text-xs font-bold outline-none text-slate-800 dark:text-zinc-200 cursor-pointer"
                  />
                  <span className="text-slate-400 dark:text-zinc-500 text-xs font-bold">até</span>
                  <input 
                    type="date" 
                    value={customEndDate}
                    onChange={e => setCustomEndDate(e.target.value)}
                    className="bg-transparent text-xs font-bold outline-none text-slate-800 dark:text-zinc-200 cursor-pointer"
                  />
                </div>
              )}
            </div>

            <button 
              onClick={() => setIsModalOpen(true)} 
              className="flex items-center justify-center gap-2 bg-linear-to-r from-indigo-600 via-indigo-500 to-violet-600 hover:from-indigo-500 hover:to-violet-500 active:scale-[0.98] text-white px-5 py-2.5 rounded-2xl font-black text-xs uppercase tracking-wider transition-all shadow-lg shadow-indigo-500/25 border-t border-white/40 ring-1 ring-white/20 cursor-pointer hover:shadow-indigo-500/40 shrink-0"
            >
              <PlusIcon className="w-4 h-4 stroke-[3]" />
              <span>Nova Fatura</span>
            </button>
          </div>
        </motion.header>

        {/* Navigation Tabs (Tailwind Pill Switcher) */}
        <div className="bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-1.5 rounded-2xl self-start print:hidden shadow-xs">
          <div className="flex space-x-1.5 relative">
            {[
              { id: 'overview', label: 'Visão Geral', icon: LayoutDashboard },
              { id: 'transactions', label: 'Faturas & Lançamentos', icon: ListOrdered },
              { id: 'settings', label: 'Configurações', icon: SettingsIcon },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = currentTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setCurrentTab(tab.id as any)}
                  className={`relative flex items-center gap-2 px-4 sm:px-5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                    isActive 
                      ? 'text-indigo-600 dark:text-white' 
                      : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200'
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="activeTabPill"
                      className="absolute inset-0 bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 rounded-xl shadow-xs"
                      transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-2">
                    <Icon className="w-4 h-4 stroke-[2.2]" />
                    {tab.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Content Views */}
        <AnimatePresence mode="wait">
          <motion.div 
            key={currentTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
            className="dashboard-element flex-1 flex flex-col pb-6"
          >
            {currentTab === 'overview' && (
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
                  onUpdateTransaction={handleUpdateTransaction}
                  onOpenNewTransaction={() => setIsModalOpen(true)}
                />
              </Suspense>
            )}

            {currentTab === 'transactions' && (
              <TransactionsTable 
                transactions={filteredTransactions} 
                onUpdate={handleUpdateTransaction} 
                onDelete={handleDeleteTransaction}
                onDuplicate={handleDuplicateTransaction}
                onBulkDelete={handleBulkDelete}
                onBulkUpdate={handleBulkUpdate}
                initialFilter={tableFilter}
              />
            )}

            {currentTab === 'settings' && (
              <Suspense fallback={<div className="p-12 text-center text-xs font-bold text-slate-500">Carregando configurações...</div>}>
                <Settings transactions={transactions} onLogout={() => handleLogout('manual')} />
              </Suspense>
            )}
          </motion.div>
        </AnimatePresence>

      </main>
      
      {isModalOpen && (
        <Suspense fallback={null}>
          <NewTransactionModal 
            isOpen={isModalOpen} 
            onClose={() => setIsModalOpen(false)} 
            onSave={handleSaveTransaction} 
          />
        </Suspense>
      )}

      {/* Inactivity Warning Modal */}
      <InactivityWarningModal
        isOpen={showWarningModal}
        countdownSeconds={countdownSeconds}
        totalWarningSeconds={preferences.sessionWarningSeconds || 60}
        onExtend={extendSession}
        onLogout={() => forceLogout('manual')}
      />

      {toast && (
        <div className={`fixed bottom-6 right-6 z-50 flex flex-col overflow-hidden rounded-2xl shadow-xl border bg-white dark:bg-[#111726] animate-in slide-in-from-bottom-5 fade-in transition-all ${
          toast.type === 'success' 
            ? 'border-emerald-500/40 text-emerald-950 dark:text-emerald-200' 
            : 'border-rose-500/40 text-rose-950 dark:text-rose-200'
        }`}>
          <div className="flex items-center gap-3 px-5 py-4">
            {toast.type === 'success' ? <CheckCircleIcon className="w-5 h-5 text-emerald-500 shrink-0" /> : <AlertCircleIcon className="w-5 h-5 text-rose-500 shrink-0" />}
            <p className="text-xs font-bold truncate pr-2 tracking-wide">{toast.message}</p>
            <button onClick={() => setToast(null)} className="ml-2 opacity-70 hover:opacity-100 transition-opacity bg-slate-100 dark:bg-slate-800 rounded-full p-1 cursor-pointer">
              <XIcon className="w-4 h-4 text-slate-500" />
            </button>
          </div>
          <div className="h-1 w-full bg-slate-100 dark:bg-slate-800">
            <div className={`h-full ${toast.type === 'success' ? 'bg-emerald-500' : 'bg-rose-500'}`} style={{ animation: 'progress 3s linear forwards' }} />
          </div>
        </div>
      )}
      <Suspense fallback={null}>
        <CalculatorWidget />
      </Suspense>
    </div>
  );
}
