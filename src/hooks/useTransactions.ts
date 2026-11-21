import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Transaction } from '../types';
import { getOccurrences, setDayInDateString, getDayFromDateString, isIncomeDue } from '../lib/dateUtils';
import { ViewMode } from '../components/Header';

interface UseTransactionsOptions {
  token: string | null;
  onSessionExpired: () => void;
  showToast: (message: string, type: 'success' | 'error') => void;
  selectedMonth: number;
  selectedYear: number;
  viewMode: ViewMode;
  customStartDate: string;
  customEndDate: string;
}

export function useTransactions({
  token,
  onSessionExpired,
  showToast,
  selectedMonth,
  selectedYear,
  viewMode,
  customStartDate,
  customEndDate,
}: UseTransactionsOptions) {
  const onSessionExpiredRef = useRef(onSessionExpired);
  onSessionExpiredRef.current = onSessionExpired;

  const showToastRef = useRef(showToast);
  showToastRef.current = showToast;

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

  const fetchJson = useCallback(async (input: RequestInfo | URL, init?: RequestInit) => {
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
      onSessionExpiredRef.current();
      showToastRef.current('Sua sessão expirou no servidor. Faça login novamente.', 'error');
    }

    const contentType = response.headers.get('content-type') || '';
    const bodyText = await response.text();
    const parsedBody = contentType.includes('application/json') && bodyText
      ? JSON.parse(bodyText)
      : bodyText;

    return { response, bodyText, parsedBody };
  }, [token]);

  // Fetch all transactions on token change
  useEffect(() => {
    let isCancelled = false;

    const fetchTransactions = async () => {
      if (!token || token === 'local-offline-mode') {
        setTransactions([]);
        setIsDatabaseConnected(false);
        setIsLoading(false);
        return;
      }

      try {
        const res = await fetch('/api/transactions', {
          headers: { 'Authorization': `Bearer ${token}` }
        });

        if (isCancelled) return;

        if (res.status === 401 || res.status === 403) {
          onSessionExpiredRef.current();
          showToastRef.current('Sua sessão expirou no servidor. Faça login novamente.', 'error');
          return;
        }

        if (res.status === 429) {
          console.warn('API rate limit hit (429). Aguarde alguns instantes.');
          return;
        }

        const text = await res.text();
        if (isCancelled) return;

        if (res.ok) {
          setIsDatabaseConnected(true);
          localStorage.setItem('db_online', 'true');
          try {
            const data = JSON.parse(text);
            if (Array.isArray(data)) {
              const mapped = data.map((d: any) => ({
                ...d,
                id: d.id || d._id?.toString(),
              }));
              setTransactions(mapped);
              localStorage.setItem('cached_transactions', JSON.stringify(mapped));
            } else {
              setTransactions([]);
            }
          } catch (e) {
            console.error('Failed to parse JSON. Response was:', text.slice(0, 200));
            setTransactions([]);
          }
        } else {
          setIsDatabaseConnected(false);
          localStorage.setItem('db_online', 'false');
        }
      } catch (error) {
        if (!isCancelled) {
          setIsDatabaseConnected(false);
          localStorage.setItem('db_online', 'false');
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    };

    fetchTransactions();

    return () => {
      isCancelled = true;
    };
  }, [token]);

  // Keep local cached_transactions continuously synchronized with memory state when authenticated
  useEffect(() => {
    if (!token) return;
    try {
      localStorage.setItem('cached_transactions', JSON.stringify(transactions));
    } catch {}
  }, [transactions, token]);

  const handleSaveTransaction = async (tx: Transaction) => {
    try {
      const { response, bodyText, parsedBody } = await fetchJson('/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(tx)
      });
      
      if (response.ok && typeof parsedBody === 'object' && parsedBody !== null) {
        const savedTx = {
          ...parsedBody,
          id: (parsedBody as any).id || (parsedBody as any)._id?.toString() || tx.id,
        } as Transaction;
        setTransactions(prev => [savedTx, ...prev].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
        showToast('Fatura adicionada com sucesso!', 'success');
      } else {
        const serverSnippet = bodyText.slice(0, 180).replace(/\s+/g, ' ').trim();
        console.error('POST /api/transactions failed:', response.status, response.statusText, serverSnippet);
        if (response.status === 401 || response.status === 403) {
          showToast('Acesso negado. Faça login novamente.', 'error');
          return;
        }
        if (response.status === 503) {
          showToast(`A API respondeu 503 e não conectou ao MongoDB. ${serverSnippet}`, 'error');
          return;
        }
        showToast(`Falha ao salvar: HTTP ${response.status} ${response.statusText}. ${serverSnippet}`, 'error');
      }
    } catch (error) {
      console.error('Failed to save transaction:', error);
      showToast(`Falha de rede ao salvar: ${error instanceof Error ? error.message : String(error)}`, 'error');
    }
  };

  const handleUpdateTransaction = async (updatedTx: Transaction) => {
    try {
      // Se for uma projeção virtual e o dia de vencimento foi alterado, atualiza o dia na fatura base para refletir em toda a série
      if (updatedTx.originalDate && updatedTx.originalDate !== updatedTx.date) {
        const origDay = getDayFromDateString(updatedTx.originalDate);
        const newDay = getDayFromDateString(updatedTx.date);
        const dayChanged = origDay !== newDay;

        if (!dayChanged) {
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
            const savedTx = {
              ...parsedBody,
              id: (parsedBody as any).id || (parsedBody as any)._id?.toString() || concreteTx.id,
            } as Transaction;
            setTransactions(prev => [savedTx, ...prev].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
            showToast('Fatura atualizada com sucesso!', 'success');
          } else {
            const serverSnippet = bodyText.slice(0, 180).replace(/\s+/g, ' ').trim();
            showToast(`Falha ao salvar: ${serverSnippet}`, 'error');
          }
          return;
        }

        // Quando o dia de vencimento mudou na projeção virtual, propaga o novo dia na data base original
        updatedTx = {
          ...updatedTx,
          date: setDayInDateString(updatedTx.originalDate, newDay),
          currentInstallment: updatedTx.originalCurrentInstallment || updatedTx.currentInstallment,
        };
        delete (updatedTx as any).originalDate;
        delete (updatedTx as any).originalCurrentInstallment;
      }

      const txId = updatedTx.id || (updatedTx as any)._id?.toString();
      const { response, bodyText, parsedBody } = await fetchJson(`/api/transactions/${txId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedTx)
      });

      if (response.ok && typeof parsedBody === 'object' && parsedBody !== null) {
        const savedTx = {
          ...parsedBody,
          id: (parsedBody as any).id || (parsedBody as any)._id?.toString() || txId,
        } as Transaction;
        setTransactions(prev => prev.map(tx => (tx.id === txId || (tx as any)._id === txId) ? savedTx : tx));
        showToast('Fatura atualizada com sucesso!', 'success');
      } else {
        const serverSnippet = bodyText.slice(0, 180).replace(/\s+/g, ' ').trim();
        console.error('PUT /api/transactions failed:', response.status, response.statusText, serverSnippet);
        if (response.status === 401 || response.status === 403) {
          showToast('Acesso negado. Faça login novamente.', 'error');
          return;
        }
        if (response.status === 503) {
          showToast(`A API respondeu 503 e não conectou ao MongoDB. ${serverSnippet}`, 'error');
          return;
        }
        showToast(`Falha ao atualizar: HTTP ${response.status} ${response.statusText}. ${serverSnippet}`, 'error');
      }
    } catch (error) {
      console.error('Failed to update transaction:', error);
      showToast(`Falha de rede ao atualizar: ${error instanceof Error ? error.message : String(error)}`, 'error');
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
    showToast('Fatura excluída com sucesso!', 'success');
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
    showToast(`${ids.length} faturas excluídas com sucesso!`, 'success');
  };

  const filteredTransactions = useMemo(() => {
    let start: Date;
    let end: Date;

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
      
      const hasConcrete = result.some(concrete => 
        !concrete.originalDate && 
        concrete.recurrence === tx.id && 
        concrete.date.substring(0, 7) === tx.date.substring(0, 7)
      );

      return !hasConcrete;
    });

    return result.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [transactions, selectedMonth, selectedYear, viewMode, customStartDate, customEndDate]);

  const handleBulkUpdate = async (ids: string[], updates: Partial<Transaction>) => {
    try {
      const txsToUpdate = filteredTransactions.filter(t => ids.includes(t.id));
      let successCount = 0;

      for (const tx of txsToUpdate) {
        await handleUpdateTransaction({ ...tx, ...updates });
        successCount++;
      }
      showToast(`${successCount} faturas atualizadas!`, 'success');
    } catch (error) {
      showToast('Falha ao atualizar faturas.', 'error');
    }
  };

  // Só soma uma receita quando ela "vencer" na data de vencimento (ou se já foi marcada como recebida)
  const currentMonthIncome = useMemo(() => {
    return filteredTransactions
      .filter(tx => tx.type === 'income' && isIncomeDue(tx))
      .reduce((acc, tx) => acc + (tx.amount || 0), 0);
  }, [filteredTransactions]);

  // Receitas agendadas para o mês que ainda não venceram
  const currentMonthPendingIncome = useMemo(() => {
    return filteredTransactions
      .filter(tx => tx.type === 'income' && !isIncomeDue(tx))
      .reduce((acc, tx) => acc + (tx.amount || 0), 0);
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
        if (tx.type === 'income') return;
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

  return {
    transactions,
    setTransactions,
    isLoading,
    isDatabaseConnected,
    fetchJson,
    handleSaveTransaction,
    handleUpdateTransaction,
    handleDuplicateTransaction,
    handleDeleteTransaction,
    handleBulkDelete,
    handleBulkUpdate,
    filteredTransactions,
    currentMonthIncome,
    currentMonthPendingIncome,
    currentMonthExpense,
    currentMonthBalance,
    previousMonthsAverageExpense,
    diffPercentage,
    isHigherThanAverage,
    categoryTotals,
  };
}
