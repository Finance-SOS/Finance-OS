import { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { TransactionsTable } from './components/TransactionsTable';
import { NewTransactionModal } from './components/NewTransactionModal';
import { Dashboard } from './components/Dashboard';
import { BudgetSettings } from './components/BudgetSettings';
import { Settings } from './components/Settings';
import { Transaction } from './types';
import { Auth } from './components/Auth';
import { PlusIcon, SunIcon, MoonIcon, XIcon, ChevronLeftIcon, ChevronRightIcon, CheckCircleIcon, AlertCircleIcon, WalletIcon, LogOut, LayoutDashboard, ListOrdered, Target, SettingsIcon, Calendar as CalendarIcon } from 'lucide-react';
import { formatCurrency, getLocalISODate } from './lib/utils';
import { categoryColors, categoryLabels } from './lib/constants';
import { getOccurrences } from './lib/dateUtils';
import { CalculatorWidget } from './components/Calculator';

const months = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

type ViewMode = 'month' | '7days' | '30days' | 'custom';

export default function App() {
  const [currentTab, setCurrentTab] = useState<'overview' | 'transactions' | 'budget' | 'settings'>('overview');
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('token'));
  const [user, setUser] = useState<any>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDatabaseConnected, setIsDatabaseConnected] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('month');
  const [customStartDate, setCustomStartDate] = useState(getLocalISODate());
  const [customEndDate, setCustomEndDate] = useState(getLocalISODate());

  useEffect(() => {
    if (token) {
      localStorage.setItem('token', token);
      if (token === 'local-offline-mode') {
        setUser({ email: 'usuario-local@offline.com' });
        return;
      }
      fetch('/api/auth/verify', { headers: { 'Authorization': `Bearer ${token}` } })
        .then(res => { if (!res.ok) throw new Error('Invalid token'); return res.json(); })
        .then(data => setUser(data.user))
        .catch(() => handleLogout());
    } else {
      localStorage.removeItem('token');
      setUser(null);
    }
  }, [token]);

  const handleLogin = (newToken: string, userData: any) => {
    setToken(newToken);
    setUser(userData);
  };

  const handleLogout = () => {
    setToken(null);
    setUser(null);
    setTransactions([]);
  };

  useEffect(() => {
    const fetchTransactions = async () => {
      if (!token) return;
      if (token === 'local-offline-mode') {
        setIsDatabaseConnected(false);
        setTransactions([]);
        setIsLoading(false);
        return;
      }
      try {
        const res = await fetch('/api/transactions', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const text = await res.text();
        if (res.ok) {
          setIsDatabaseConnected(true);
          try {
            const data = JSON.parse(text);
            setTransactions(data);
          } catch (e) {
            console.error("Failed to parse JSON. Response was:", text.slice(0, 200));
            throw e;
          }
        } else if (res.status === 503 || res.status === 500) {
          setIsDatabaseConnected(false);
          console.error("API error status:", res.status, "Response:", text.slice(0, 200));
          // Fallback to mock data if DB isn't connected
          setTransactions([]);
        } else {
          setIsDatabaseConnected(false);
          throw new Error(`Unexpected status \${res.status}`);
        }
      } catch (error) {
        setIsDatabaseConnected(false);
        console.error("Failed to fetch transactions:", error);
        setTransactions([]); // Fallback
      } finally {
        setIsLoading(false);
      }
    };
    fetchTransactions();
  }, [token]);

  async function fetchJson(input: RequestInfo | URL, init?: RequestInit) {
    if (token === 'local-offline-mode') {
      // Simula uma resposta de sucesso para o modo offline local
      const method = init?.method || 'GET';
      let parsed = {};
      if (method === 'POST' || method === 'PUT') {
        parsed = JSON.parse(init?.body as string || '{}');
      }
      return {
        response: { ok: true, status: 200, statusText: 'OK' } as Response,
        bodyText: JSON.stringify(parsed),
        parsedBody: parsed
      };
    }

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
      const { response, bodyText } = await fetchJson(`/api/transactions/${id}`, {
        method: 'DELETE'
      });
      if (response.ok) {
        setTransactions(prev => {
          const txToDelete = prev.find(tx => tx.id === id);
          if (!txToDelete) return prev;
          const baseId = txToDelete.recurrence || txToDelete.id;
          return prev.filter(tx => tx.id !== baseId && tx.recurrence !== baseId);
        });
        setToast({ message: 'Fatura e suas parcelas excluídas com sucesso!', type: 'success' });
      } else {
        const serverSnippet = bodyText.slice(0, 180).replace(/\s+/g, ' ').trim();
        console.error('DELETE /api/transactions failed:', response.status, response.statusText, serverSnippet);
        if (response.status === 401 || response.status === 403) {
          setToast({ message: 'A Vercel bloqueou a exclusão por autenticação.', type: 'error' });
          return;
        }
        if (response.status === 503) {
          setToast({ message: `A API respondeu 503 e não conectou ao MongoDB. ${serverSnippet}`, type: 'error' });
          return;
        }
        setToast({ message: `Falha ao excluir: HTTP ${response.status} ${response.statusText}. ${serverSnippet}`, type: 'error' });
      }
    } catch (error) {
      console.error('Failed to delete transaction:', error);
      setToast({ message: `Falha de rede ao excluir: ${error instanceof Error ? error.message : String(error)}`, type: 'error' });
    }
  };

  const handleBulkDelete = async (ids: string[]) => {
    try {
      let successCount = 0;
      await Promise.all(ids.map(async (id) => {
        const { response } = await fetchJson(`/api/transactions/${id}`, { method: 'DELETE' });
        if (response.ok) successCount++;
      }));
      
      setTransactions(prev => {
        const txsToDelete = prev.filter(tx => ids.includes(tx.id));
        const baseIds = new Set(txsToDelete.map(tx => tx.recurrence || tx.id));
        return prev.filter(tx => !baseIds.has(tx.id) && !(tx.recurrence && baseIds.has(tx.recurrence)));
      });
      setToast({ message: `${successCount} faturas e suas parcelas excluídas com sucesso!`, type: 'success' });
    } catch (error) {
      setToast({ message: 'Falha ao excluir faturas.', type: 'error' });
    }
  };

  const handleBulkUpdate = async (ids: string[], updates: Partial<Transaction>) => {
    try {
      const txsToUpdate = transactions.filter(t => ids.includes(t.id));
      const updatedTxs: Transaction[] = [];
      let successCount = 0;

      for (const tx of txsToUpdate) {
        const updatedTx = { ...tx, ...updates };
        const { response, parsedBody } = await fetchJson(`/api/transactions/${tx.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(updatedTx)
        });
        if (response.ok && typeof parsedBody === 'object') {
          updatedTxs.push(parsedBody as Transaction);
          successCount++;
        }
      }

      setTransactions(prev => prev.map(tx => {
        const found = updatedTxs.find(u => u.id === tx.id);
        return found ? found : tx;
      }));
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

  const generateRecurringForMonth = async () => {
    if (!isDatabaseConnected || viewMode !== 'month') return;
    
    const virtualsToCreate = filteredTransactions.filter(tx => tx.originalDate && tx.originalDate !== tx.date);
    if (virtualsToCreate.length === 0) return;

    let createdCount = 0;
    
    for (const virtualTx of virtualsToCreate) {
      // Check if we already created a concrete transaction for this virtual one in this month
      const alreadyExists = transactions.some(t => 
        !t.originalDate && // must be concrete
        t.recurrence === virtualTx.id && 
        t.date.startsWith(`${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}`)
      );

      if (!alreadyExists) {
        const newTx: Transaction = {
          ...virtualTx,
          id: Math.random().toString(36).substring(2, 9),
          isPaid: false, // reset paid status for new month
          recurrence: virtualTx.id,
        };
        delete newTx.originalDate;
        delete newTx.originalCurrentInstallment;
        
        // We no longer need to strip isFixed here, because dateUtils.ts now uses tx.recurrence to prevent infinite projection.
        // Keeping isFixed=true ensures it stays at the top of the list in the UI.

        try {
          await fetchJson('/api/transactions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newTx)
          });
          createdCount++;
        } catch(e) {
          console.error("Failed to auto-generate recurring", e);
        }
      }
    }

    if (createdCount > 0) {
      setToast({ message: `${createdCount} faturas recorrentes geradas automaticamente para este mês.`, type: 'success' });
      // Refresh transactions to get the new concrete ones and avoid duplicating projections
      const res = await fetchJson('/api/transactions');
      if (res.response.ok && Array.isArray(res.parsedBody)) {
        setTransactions(res.parsedBody);
      }
    }
  };

  useEffect(() => {
    if (transactions.length > 0 && viewMode === 'month') {
      // Wrap in setTimeout to avoid blocking render
      const t = setTimeout(() => generateRecurringForMonth(), 1500);
      return () => clearTimeout(t);
    }
  }, [transactions.length, selectedMonth, selectedYear, viewMode]);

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
    <div className="min-h-screen bg-slate-50/70 dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 transition-colors duration-200 relative overflow-x-hidden antialiased">
      {/* Dynamic Ambient Background Glows */}
      <div className="fixed top-0 left-1/3 -translate-x-1/2 w-[600px] h-[400px] bg-indigo-500/10 dark:bg-indigo-600/10 rounded-full blur-[140px] -z-10 pointer-events-none" />
      <div className="fixed top-1/2 right-0 w-[500px] h-[500px] bg-emerald-500/10 dark:bg-emerald-600/10 rounded-full blur-[160px] -z-10 pointer-events-none" />
      <div className="fixed bottom-0 left-10 w-[500px] h-[400px] bg-violet-500/10 dark:bg-violet-600/10 rounded-full blur-[140px] -z-10 pointer-events-none" />

      {/* Top Navigation Bar */}
      <nav className="glass-header px-4 sm:px-8 py-3.5 flex justify-between items-center z-40 print:hidden">
        <div className="flex items-center gap-4 sm:gap-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-violet-500 flex items-center justify-center text-white shadow-md shadow-indigo-500/25 ring-1 ring-white/20">
              <WalletIcon className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold bg-gradient-to-r from-slate-900 via-slate-800 to-slate-700 dark:from-white dark:via-zinc-200 dark:to-zinc-400 bg-clip-text text-transparent tracking-tight">
                Finanças
              </h1>
              <p className="text-[11px] font-medium text-slate-500 dark:text-zinc-400 -mt-1 hidden sm:block">
                Gestão Pessoal
              </p>
            </div>
          </div>

          <div className="hidden md:flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100/80 dark:bg-zinc-900/80 border border-slate-200/80 dark:border-zinc-800/80 text-xs">
            {isDatabaseConnected ? (
              <>
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                <span className="font-semibold text-emerald-700 dark:text-emerald-400">Online</span>
              </>
            ) : (
              <>
                <span className="relative flex h-2 w-2">
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
                </span>
                <span className="font-semibold text-amber-700 dark:text-amber-400">Modo Local</span>
              </>
            )}
          </div>
        </div>

        <div className="flex gap-2.5 items-center">
          {user && (
            <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100/60 dark:bg-zinc-900/60 border border-slate-200/60 dark:border-zinc-800/60 text-xs font-medium text-slate-600 dark:text-zinc-400">
              <span className="w-2 h-2 rounded-full bg-indigo-500"></span>
              {user.email}
            </div>
          )}

          <button 
            onClick={() => setIsDark(!isDark)}
            className="w-9 h-9 bg-slate-100/80 dark:bg-zinc-900/80 border border-slate-200/80 dark:border-zinc-800/80 rounded-xl flex items-center justify-center text-slate-600 dark:text-zinc-400 hover:bg-slate-200 dark:hover:bg-zinc-800 transition-all shadow-sm"
            aria-label="Toggle Dark Mode"
            title={isDark ? "Alternar para Modo Claro" : "Alternar para Modo Escuro"}
          >
            {isDark ? <SunIcon className="w-4 h-4 text-amber-400 pointer-events-none" /> : <MoonIcon className="w-4 h-4 text-slate-700 pointer-events-none" />}
          </button>

          <button 
            onClick={handleLogout}
            className="w-9 h-9 bg-slate-100/80 dark:bg-zinc-900/80 border border-slate-200/80 dark:border-zinc-800/80 rounded-xl flex items-center justify-center text-slate-600 dark:text-zinc-400 hover:bg-rose-500/10 hover:text-rose-600 dark:hover:bg-rose-500/20 dark:hover:text-rose-400 hover:border-rose-200 dark:hover:border-rose-900/50 transition-all shadow-sm"
            title="Sair da Conta"
          >
            <LogOut className="w-4 h-4 pointer-events-none" />
          </button>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="flex-1 w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col gap-6">
        
        {/* Header Actions & Filters */}
        <motion.header 
          initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}
          className="dashboard-element flex flex-col md:flex-row justify-between items-start md:items-center gap-4 print:hidden"
        >
          <div className="flex flex-col gap-2 w-full md:w-auto">
            <div className="flex flex-col md:flex-row items-start md:items-center gap-3">
              <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
                Faturas & Painel
              </h2>
              
              <div className="flex flex-wrap items-center gap-2">
                <select 
                  value={viewMode}
                  onChange={(e) => setViewMode(e.target.value as ViewMode)}
                  className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-zinc-200 outline-none focus:ring-2 focus:ring-indigo-500/30 shadow-sm transition-all cursor-pointer"
                >
                  <option value="month">Mensal</option>
                  <option value="7days">Últimos 7 dias</option>
                  <option value="30days">Últimos 30 dias</option>
                  <option value="custom">Personalizado</option>
                </select>

                {viewMode === 'month' && (
                  <div className="flex items-center bg-white dark:bg-zinc-900 rounded-xl border border-slate-200 dark:border-zinc-800 p-1 shadow-sm">
                    <button onClick={handlePrevMonth} className="p-1 hover:bg-slate-100 dark:hover:bg-zinc-800 rounded-lg transition-colors text-slate-600 dark:text-zinc-400">
                      <ChevronLeftIcon className="w-4 h-4" />
                    </button>
                    <span className="w-32 text-center text-xs font-bold capitalize text-slate-800 dark:text-zinc-100 whitespace-nowrap">
                      {months[selectedMonth]} {selectedYear}
                    </span>
                    <button onClick={handleNextMonth} className="p-1 hover:bg-slate-100 dark:hover:bg-zinc-800 rounded-lg transition-colors text-slate-600 dark:text-zinc-400">
                      <ChevronRightIcon className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {viewMode === 'custom' && (
                  <div className="flex items-center gap-2 bg-white dark:bg-zinc-900 rounded-xl border border-slate-200 dark:border-zinc-800 p-1 px-2 shadow-sm">
                    <input 
                      type="date" 
                      value={customStartDate}
                      onChange={e => setCustomStartDate(e.target.value)}
                      className="bg-transparent text-xs font-medium outline-none text-slate-700 dark:text-zinc-300"
                    />
                    <span className="text-slate-400 text-xs font-semibold">até</span>
                    <input 
                      type="date" 
                      value={customEndDate}
                      onChange={e => setCustomEndDate(e.target.value)}
                      className="bg-transparent text-xs font-medium outline-none text-slate-700 dark:text-zinc-300"
                    />
                  </div>
                )}
              </div>
            </div>

            {!isDatabaseConnected && (
              <div className="inline-flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50/80 px-3 py-1 text-xs font-semibold text-amber-800 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-300 w-fit backdrop-blur-sm">
                <AlertCircleIcon className="w-3.5 h-3.5 shrink-0" />
                Sem conexão com BD (usando armazenamento offline)
              </div>
            )}
          </div>

          <button 
            onClick={() => setIsModalOpen(true)} 
            className="flex items-center justify-center gap-2 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 active:scale-[0.98] text-white px-4 py-2.5 rounded-xl font-semibold text-sm transition-all shadow-md shadow-indigo-500/20 ring-1 ring-white/20 w-full md:w-auto"
          >
            <PlusIcon className="w-4 h-4 stroke-[2.5]" />
            Nova Fatura
          </button>
        </motion.header>

        {/* Navigation Tabs */}
        <div className="bg-slate-200/50 dark:bg-zinc-900/60 p-1.5 rounded-2xl border border-slate-200/80 dark:border-zinc-800/80 backdrop-blur-sm self-start print:hidden">
          <div className="flex space-x-1">
            <button
              onClick={() => setCurrentTab('overview')}
              className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl transition-all ${
                currentTab === 'overview' 
                  ? 'bg-white dark:bg-zinc-800 text-indigo-600 dark:text-indigo-400 shadow-sm border border-slate-200/60 dark:border-zinc-700/60' 
                  : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200 hover:bg-slate-100/50 dark:hover:bg-zinc-800/40'
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              Visão Geral
            </button>
            <button
              onClick={() => setCurrentTab('transactions')}
              className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl transition-all ${
                currentTab === 'transactions' 
                  ? 'bg-white dark:bg-zinc-800 text-indigo-600 dark:text-indigo-400 shadow-sm border border-slate-200/60 dark:border-zinc-700/60' 
                  : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200 hover:bg-slate-100/50 dark:hover:bg-zinc-800/40'
              }`}
            >
              <ListOrdered className="w-4 h-4" />
              Transações
            </button>
            <button
              onClick={() => setCurrentTab('budget')}
              className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl transition-all ${
                currentTab === 'budget' 
                  ? 'bg-white dark:bg-zinc-800 text-indigo-600 dark:text-indigo-400 shadow-sm border border-slate-200/60 dark:border-zinc-700/60' 
                  : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200 hover:bg-slate-100/50 dark:hover:bg-zinc-800/40'
              }`}
            >
              <Target className="w-4 h-4" />
              Orçamentos
            </button>
            <button
              onClick={() => setCurrentTab('settings')}
              className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl transition-all ${
                currentTab === 'settings' 
                  ? 'bg-white dark:bg-zinc-800 text-indigo-600 dark:text-indigo-400 shadow-sm border border-slate-200/60 dark:border-zinc-700/60' 
                  : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200 hover:bg-slate-100/50 dark:hover:bg-zinc-800/40'
              }`}
            >
              <SettingsIcon className="w-4 h-4" />
              Configurações
            </button>
          </div>
        </div>

        {/* Content Views */}
        <AnimatePresence mode="wait">
          <motion.div 
            key={currentTab + selectedMonth + selectedYear}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3 }}
            className="dashboard-element flex-1 flex flex-col pb-6"
          >
            {currentTab === 'overview' && (
            <Dashboard 
              transactions={transactions}
              filteredTransactions={filteredTransactions}
              currentMonthIncome={currentMonthIncome}
              currentMonthExpense={currentMonthExpense}
              currentMonthBalance={currentMonthBalance}
              previousMonthsAverageExpense={previousMonthsAverageExpense}
              selectedMonth={selectedMonth}
              selectedYear={selectedYear}
            />
          )}

          {currentTab === 'transactions' && (
            <TransactionsTable 
              transactions={filteredTransactions} 
              onUpdate={handleUpdateTransaction} 
              onDelete={handleDeleteTransaction}
              onDuplicate={handleDuplicateTransaction}
              onBulkDelete={handleBulkDelete}
              onBulkUpdate={handleBulkUpdate}
            />
          )}

          {currentTab === 'budget' && (
            <BudgetSettings filteredTransactions={filteredTransactions} />
          )}

          {currentTab === 'settings' && (
            <Settings />
          )}
          </motion.div>
        </AnimatePresence>

      </main>
      
      <NewTransactionModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onSave={handleSaveTransaction} 
      />

      {toast && (
        <div className={`fixed bottom-6 right-6 z-50 flex flex-col overflow-hidden rounded-xl shadow-2xl border backdrop-blur-xl animate-in slide-in-from-bottom-5 fade-in transition-all ${
          toast.type === 'success' 
            ? 'bg-emerald-50/90 border-emerald-200/50 text-emerald-800 dark:bg-emerald-950/80 dark:border-emerald-500/20 dark:text-emerald-300'
            : 'bg-rose-50/90 border-rose-200/50 text-rose-800 dark:bg-rose-950/80 dark:border-rose-500/20 dark:text-rose-300'
        }`}>
          <div className="flex items-center gap-3 px-5 py-4">
            {toast.type === 'success' ? <CheckCircleIcon className="w-5 h-5 shrink-0" /> : <AlertCircleIcon className="w-5 h-5 shrink-0" />}
            <p className="text-sm font-semibold truncate pr-2">{toast.message}</p>
            <button onClick={() => setToast(null)} className="ml-2 opacity-70 hover:opacity-100 transition-opacity bg-white/20 dark:bg-black/20 rounded-full p-1">
              <XIcon className="w-4 h-4" />
            </button>
          </div>
          {/* Progress bar simulation */}
          <div className="h-1 w-full bg-black/5 dark:bg-white/5">
            <div className={`h-full ${toast.type === 'success' ? 'bg-emerald-500/50' : 'bg-rose-500/50'}`} style={{ animation: 'progress 3s linear forwards' }} />
          </div>
        </div>
      )}
      <CalculatorWidget />
    </div>
  );
}
