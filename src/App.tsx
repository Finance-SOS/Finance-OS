import { useState, useEffect, useMemo } from 'react';
import { TransactionsTable } from './components/TransactionsTable';
import { NewTransactionModal } from './components/NewTransactionModal';
import { Transaction } from './types';
import { PlusIcon, SunIcon, MoonIcon, MenuIcon, XIcon, ChevronLeftIcon, ChevronRightIcon, CheckCircleIcon, AlertCircleIcon, TrendingUpIcon, TrendingDownIcon, WalletIcon } from 'lucide-react';
import { generateMockTransactions } from './lib/mockData';
import { formatCurrency } from './lib/utils';
import { categoryColors, categoryLabels } from './lib/constants';

const months = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

export default function App() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDatabaseConnected, setIsDatabaseConnected] = useState(false);

  useEffect(() => {
    const fetchTransactions = async () => {
      try {
        const res = await fetch('/api/transactions');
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
          setTransactions(generateMockTransactions());
        } else {
          setIsDatabaseConnected(false);
          throw new Error(`Unexpected status \${res.status}`);
        }
      } catch (error) {
        setIsDatabaseConnected(false);
        console.error("Failed to fetch transactions:", error);
        setTransactions(generateMockTransactions()); // Fallback
      } finally {
        setIsLoading(false);
      }
    };
    fetchTransactions();
  }, []);

  async function fetchJson(input: RequestInfo | URL, init?: RequestInit) {
    const response = await fetch(input, {
      credentials: 'include',
      cache: 'no-store',
      ...init,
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
      return document.documentElement.classList.contains('dark') ||
             window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.innerWidth >= 1024;
    }
    return true;
  });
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
    } else {
      document.documentElement.classList.remove('dark');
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
        setTransactions(prev => prev.map(tx => tx.id === data.id ? data : tx));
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

  const handleDeleteTransaction = async (id: string) => {
    try {
      const { response, bodyText } = await fetchJson(`/api/transactions/${id}`, {
        method: 'DELETE'
      });
      if (response.ok) {
        setTransactions(prev => prev.filter(tx => tx.id !== id));
        setToast({ message: 'Fatura excluída com sucesso!', type: 'success' });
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
    const result: Transaction[] = [];

    transactions.forEach(tx => {
      const parts = tx.date.split('-');
      if (parts.length >= 2) {
        const txYear = parseInt(parts[0], 10);
        const txMonth = parseInt(parts[1], 10) - 1; // JS months are 0-indexed
        
        const monthDiff = (selectedYear - txYear) * 12 + (selectedMonth - txMonth);

        if (tx.isFixed) {
          if (monthDiff >= 0) {
            let day = parts[2] || '01';
            
            // Handle edge case where projected month has fewer days
            const d = new Date(selectedYear, selectedMonth + 1, 0).getDate();
            if (parseInt(day, 10) > d) {
              day = String(d).padStart(2, '0');
            }

            const projectedDate = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}-${day}`;

            result.push({
              ...tx,
              date: projectedDate,
            });
          }
        } else if (tx.totalInstallments && tx.totalInstallments > 1) {
          const baseInstallment = tx.currentInstallment || 1;
          const currentInstallmentForSelectedMonth = baseInstallment + monthDiff;
          
          if (currentInstallmentForSelectedMonth >= 1 && currentInstallmentForSelectedMonth <= tx.totalInstallments) {
            let day = parts[2] || '01';
            
            // Handle edge case where projected month has fewer days
            const d = new Date(selectedYear, selectedMonth + 1, 0).getDate();
            if (parseInt(day, 10) > d) {
              day = String(d).padStart(2, '0');
            }

            const projectedDate = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}-${day}`;

            result.push({
              ...tx,
              date: projectedDate,
              currentInstallment: currentInstallmentForSelectedMonth,
            });
          }
        } else {
          if (monthDiff === 0) {
            result.push(tx);
          }
        }
      }
    });

    return result;
  }, [transactions, selectedMonth, selectedYear]);

  const currentMonthTotal = useMemo(() => {
    return filteredTransactions.reduce((acc, tx) => acc + (tx.amount || 0), 0);
  }, [filteredTransactions]);

  const previousMonthsAverage = useMemo(() => {
    let totalPrevious = 0;
    const monthsToCheck = 3;
    
    for (let i = 1; i <= monthsToCheck; i++) {
        const checkMonthDate = new Date(selectedYear, selectedMonth - i, 1);
        const checkYear = checkMonthDate.getFullYear();
        const checkMonth = checkMonthDate.getMonth();
        
        let monthTotal = 0;
        transactions.forEach(tx => {
            const parts = tx.date.split('-');
            if (parts.length >= 2) {
                const txYear = parseInt(parts[0], 10);
                const txMonth = parseInt(parts[1], 10) - 1; 
                
                const monthDiff = (checkYear - txYear) * 12 + (checkMonth - txMonth);
                
                if (tx.isFixed) {
                    if (monthDiff >= 0) {
                        monthTotal += tx.amount;
                    }
                } else if (tx.totalInstallments && tx.totalInstallments > 1) {
                    const baseInstallment = tx.currentInstallment || 1;
                    const currentInstallmentForPrevMonth = baseInstallment + monthDiff;
                    if (currentInstallmentForPrevMonth >= 1 && currentInstallmentForPrevMonth <= tx.totalInstallments) {
                        monthTotal += tx.amount;
                    }
                } else {
                    if (monthDiff === 0) {
                        monthTotal += tx.amount;
                    }
                }
            }
        });
        totalPrevious += monthTotal;
    }
    
    return totalPrevious / monthsToCheck;
  }, [transactions, selectedMonth, selectedYear]);

  const diffPercentage = previousMonthsAverage > 0 
    ? ((currentMonthTotal - previousMonthsAverage) / previousMonthsAverage) * 100 
    : 0;

  const isHigherThanAverage = currentMonthTotal > previousMonthsAverage;

  const categoryTotals = useMemo(() => {
    const totals: Record<string, number> = {};
    filteredTransactions.forEach(tx => {
      const cat = tx.category || 'outros';
      totals[cat] = (totals[cat] || 0) + (tx.amount || 0);
    });
    return Object.entries(totals).sort(([,a], [,b]) => b - a);
  }, [filteredTransactions]);

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden bg-[#F1F5F9] dark:bg-slate-950 font-sans text-slate-800 dark:text-slate-100 flex flex-col lg:flex-row p-0 lg:p-6 gap-6 transition-colors duration-200">
      
      {/* Sidebar */}
      <aside className={`bg-white dark:bg-slate-900 lg:bg-transparent lg:dark:bg-transparent flex flex-col gap-4 lg:gap-6 p-4 lg:p-0 border-b border-slate-200 dark:border-slate-800 lg:border-none shrink-0 z-10 transition-all duration-300 ${isSidebarOpen ? 'lg:w-64' : 'lg:w-[72px]'}`}>
        <div className={`flex items-center lg:px-2 ${!isSidebarOpen ? 'justify-between lg:justify-center' : 'justify-between'}`}>
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center text-white font-bold text-xl shrink-0 transition-colors`}>
              F
            </div>
            <h1 className={`${!isSidebarOpen ? 'lg:hidden' : ''} text-xl font-bold text-slate-800 dark:text-slate-100 tracking-tight`}>Finança.io</h1>
          </div>
          <button 
            className="lg:hidden p-2 -mr-2 text-slate-500 hover:text-slate-700 dark:text-slate-400"
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          >
            {isSidebarOpen ? <XIcon className="w-6 h-6" /> : <MenuIcon className="w-6 h-6" />}
          </button>
          
          {isSidebarOpen && (
            <button
              className="hidden lg:block p-2 -mr-2 text-slate-500 hover:text-slate-700 dark:text-slate-400"
              onClick={() => setIsSidebarOpen(false)}
            >
              <MenuIcon className="w-5 h-5" />
            </button>
          )}
          {!isSidebarOpen && (
            <button
              className="hidden lg:block p-2 mt-4 text-slate-500 hover:text-slate-700 dark:text-slate-400"
              onClick={() => setIsSidebarOpen(true)}
            >
              <MenuIcon className="w-5 h-5" />
            </button>
          )}
        </div>

        <div className={`${isSidebarOpen ? 'block' : 'hidden'} lg:block mt-auto bg-slate-900 dark:bg-slate-800 text-white rounded-[1.25rem] border-none p-5 transition-colors ${!isSidebarOpen && 'lg:p-3 lg:flex lg:justify-center'}`}>
          <div className={`${!isSidebarOpen && 'lg:hidden'}`}>
            <p className="text-xs text-slate-400 uppercase font-bold tracking-widest mb-1">Status</p>
            <div className="flex items-center gap-2 mb-4">
              {isDatabaseConnected && (
                <>
                  <div className="w-2 h-2 bg-emerald-400 rounded-full"></div>
                  <p className="text-sm font-medium">Conectado</p>
                </>
              )}
            </div>
          </div>
          {isDatabaseConnected && (
            <div className={`hidden ${!isSidebarOpen && 'lg:block'} w-3 h-3 bg-emerald-400 rounded-full`} title="Conectado"></div>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col gap-6 lg:overflow-y-auto px-4 pb-8 lg:px-0 lg:pb-0 relative min-h-0">
        
        {/* Header */}
        <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center shrink-0 mb-2 lg:mb-0 gap-4">
          <div className="flex flex-col gap-2">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
              <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 transition-colors">
                Faturas em Aberto
              </h2>
              <div className="flex items-center bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-1 shadow-sm transition-colors">
                <button onClick={handlePrevMonth} className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors">
                  <ChevronLeftIcon className="w-5 h-5 text-slate-600 dark:text-slate-300" />
                </button>
                <span className="w-32 text-center text-sm font-semibold capitalize text-slate-700 dark:text-slate-200">
                  {months[selectedMonth]} {selectedYear}
                </span>
                <button onClick={handleNextMonth} className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors">
                  <ChevronRightIcon className="w-5 h-5 text-slate-600 dark:text-slate-300" />
                </button>
              </div>
            </div>
            {!isDatabaseConnected && (
              <div className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
                <AlertCircleIcon className="w-4 h-4" />
                Banco de dados desconectado
              </div>
            )}
          </div>
          <div className="flex gap-3 items-center">
            <button onClick={() => setIsModalOpen(true)} className="flex bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl items-center gap-2 transition-colors font-medium text-sm">
              <PlusIcon className="w-4 h-4" />
              Nova fatura
            </button>
            <button 
              onClick={() => setIsDark(!isDark)}
              className="w-10 h-10 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-full flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              aria-label="Toggle Dark Mode"
            >
              {isDark ? <SunIcon className="w-5 h-5 pointer-events-none" /> : <MoonIcon className="w-5 h-5 pointer-events-none" />}
            </button>
            <div className="w-10 h-10 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden flex items-center justify-center transition-colors">
               <span className="text-sm font-bold text-slate-500 dark:text-slate-400">RM</span>
            </div>
          </div>
        </header>

        {/* Summary Card */}
        <div className="shrink-0 bg-white dark:bg-slate-900 rounded-[1.25rem] border border-slate-200 dark:border-slate-800 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm transition-colors">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-rose-100 dark:bg-rose-500/20 text-rose-600 dark:text-rose-400 rounded-2xl flex items-center justify-center shrink-0">
              <WalletIcon className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Total de Gastos no Mês</p>
              <h3 className="text-2xl font-bold text-slate-800 dark:text-slate-100">{formatCurrency(currentMonthTotal)}</h3>
            </div>
          </div>
          
          <div className="flex flex-col sm:items-end">
            <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-sm font-semibold mb-1 w-fit ${
              isHigherThanAverage 
                ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-400' 
                : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400'
            }`}>
              {isHigherThanAverage ? <TrendingUpIcon className="w-4 h-4" /> : <TrendingDownIcon className="w-4 h-4" />}
              <span>
                {Math.abs(diffPercentage).toFixed(1)}% {isHigherThanAverage ? 'acima' : 'abaixo'}
              </span>
            </div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">da média dos últimos 3 meses ({formatCurrency(previousMonthsAverage)})</p>
          </div>
        </div>

        {/* Category Legend */}
        {categoryTotals.length > 0 && (
          <div className="shrink-0 bg-white dark:bg-slate-900 rounded-[1.25rem] border border-slate-200 dark:border-slate-800 p-5 shadow-sm flex flex-wrap gap-x-6 gap-y-3 items-center transition-colors">
            {categoryTotals.map(([cat, total]) => {
              const label = categoryLabels[cat] || cat;
              const color = categoryColors[cat] || '#6b7280';
              const percent = currentMonthTotal > 0 ? Math.round((total / currentMonthTotal) * 100) : 0;
              
              return (
                <div key={cat} className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: color }}></div>
                  <div className="text-sm">
                    <span className="font-medium text-slate-700 dark:text-slate-300">{label}</span>
                    <span className="ml-1.5 text-slate-500 dark:text-slate-400 font-mono text-xs">{percent}% ({formatCurrency(total)})</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Content Views */}
        <div className="flex-1 flex flex-col animate-in fade-in pb-6 lg:pb-0 min-h-0">
          <TransactionsTable 
            transactions={filteredTransactions} 
            onUpdate={handleUpdateTransaction} 
            onDelete={handleDeleteTransaction}
          />
        </div>

      </main>
      
      <NewTransactionModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onSave={handleSaveTransaction} 
      />

      {toast && (
        <div className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg border animate-in slide-in-from-bottom-5 fade-in transition-colors ${
          toast.type === 'success' 
            ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-500/10 dark:border-emerald-500/20 dark:text-emerald-400'
            : 'bg-red-50 border-red-200 text-red-800 dark:bg-red-500/10 dark:border-red-500/20 dark:text-red-400'
        }`}>
          {toast.type === 'success' ? <CheckCircleIcon className="w-5 h-5 shrink-0" /> : <AlertCircleIcon className="w-5 h-5 shrink-0" />}
          <p className="text-sm font-semibold truncate">{toast.message}</p>
          <button onClick={() => setToast(null)} className="ml-2 opacity-70 hover:opacity-100 transition-opacity">
            <XIcon className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}

