import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Transaction } from '../types';
import { getOccurrences, setDayInDateString, getDayFromDateString, isIncomeDue } from '../lib/dateUtils';
import { renameFolderOnServer, deleteFolderOnServer } from '../lib/folders';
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

function buildFilteredOccurrences(
  items: Transaction[],
  selectedMonth: number,
  selectedYear: number,
  viewMode: ViewMode,
  customStartDate: string,
  customEndDate: string
): Transaction[] {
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

  items.forEach(tx => {
    const occurrences = getOccurrences(tx, start, end);
    result.push(...occurrences);
  });

  // Remove virtual projections if a concrete item with the same recurrence ID exists for that month
  result = result.filter(tx => {
    if (!tx.originalDate) return true;

    const hasConcrete = result.some(concrete =>
      !concrete.originalDate &&
      concrete.recurrence === tx.id &&
      concrete.date.substring(0, 7) === tx.date.substring(0, 7)
    );

    return !hasConcrete;
  });

  return result.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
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

  // Faturas / Despesas (coleção 'transactions')
  const [expenses, setExpenses] = useState<Transaction[]>(() => {
    try {
      const s = localStorage.getItem('cached_transactions');
      if (!s) return [];
      const parsed = JSON.parse(s);
      return Array.isArray(parsed) ? parsed.filter((t: Transaction) => t.type !== 'income') : [];
    } catch {
      return [];
    }
  });

  // Receitas / Entradas (coleção separada 'incomes')
  const [incomes, setIncomes] = useState<Transaction[]>(() => {
    try {
      const s = localStorage.getItem('cached_incomes');
      if (s) {
        const parsed = JSON.parse(s);
        return Array.isArray(parsed)
          ? parsed.map((t: Transaction) => ({ ...t, type: 'income' as const }))
          : [];
      }
      // Fallback temporário para migração de cache local antigo
      const legacy = localStorage.getItem('cached_transactions');
      if (legacy) {
        const parsed = JSON.parse(legacy);
        if (Array.isArray(parsed)) {
          return parsed
            .filter((t: Transaction) => t.type === 'income')
            .map((t: Transaction) => ({ ...t, type: 'income' as const }));
        }
      }
      return [];
    } catch {
      return [];
    }
  });

  const [isLoading, setIsLoading] = useState(() => {
    return !Boolean(localStorage.getItem('cached_transactions') || localStorage.getItem('cached_incomes'));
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

  // Fetch expenses (/api/transactions) and incomes (/api/incomes) in parallel on token change
  useEffect(() => {
    let isCancelled = false;

    const fetchAllData = async () => {
      if (!token || token === 'local-offline-mode') {
        setExpenses([]);
        setIncomes([]);
        setIsDatabaseConnected(false);
        setIsLoading(false);
        return;
      }

      try {
        const authHeaders = { 'Authorization': `Bearer ${token}` };
        // Fetch incomes first or in parallel (GET /api/incomes triggers legacy migration if needed)
        const [incRes, txRes] = await Promise.all([
          fetch('/api/incomes', { headers: authHeaders, cache: 'no-store' }),
          fetch('/api/transactions', { headers: authHeaders, cache: 'no-store' }),
        ]);

        if (isCancelled) return;

        if (
          txRes.status === 401 || txRes.status === 403 ||
          incRes.status === 401 || incRes.status === 403
        ) {
          onSessionExpiredRef.current();
          showToastRef.current('Sua sessão expirou no servidor. Faça login novamente.', 'error');
          return;
        }

        if (txRes.status === 429 || incRes.status === 429) {
          console.warn('API rate limit hit (429). Aguarde alguns instantes.');
          return;
        }

        const [txText, incText] = await Promise.all([txRes.text(), incRes.text()]);
        if (isCancelled) return;

        if (txRes.ok || incRes.ok) {
          setIsDatabaseConnected(true);
          localStorage.setItem('db_online', 'true');

          if (txRes.ok) {
            try {
              const data = JSON.parse(txText);
              if (Array.isArray(data)) {
                const mapped = data
                  .filter((d: any) => d.type !== 'income')
                  .map((d: any) => ({
                    ...d,
                    type: 'expense' as const,
                    id: d.id || d._id?.toString(),
                  }));
                setExpenses(mapped);
                localStorage.setItem('cached_transactions', JSON.stringify(mapped));
              } else {
                setExpenses([]);
              }
            } catch (e) {
              console.error('Failed to parse transactions JSON:', txText.slice(0, 200));
              setExpenses([]);
            }
          }

          if (incRes.ok) {
            try {
              const data = JSON.parse(incText);
              if (Array.isArray(data)) {
                const mapped = data.map((d: any) => ({
                  ...d,
                  type: 'income' as const,
                  id: d.id || d._id?.toString(),
                }));
                setIncomes(mapped);
                localStorage.setItem('cached_incomes', JSON.stringify(mapped));
              } else {
                setIncomes([]);
              }
            } catch (e) {
              console.error('Failed to parse incomes JSON:', incText.slice(0, 200));
              setIncomes([]);
            }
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

    fetchAllData();

    const handleImported = () => {
      fetchAllData();
    };
    window.addEventListener('transactions-imported', handleImported);

    return () => {
      isCancelled = true;
      window.removeEventListener('transactions-imported', handleImported);
    };
  }, [token]);

  // Keep local caches continuously synchronized when authenticated
  useEffect(() => {
    if (!token) return;
    try {
      localStorage.setItem('cached_transactions', JSON.stringify(expenses));
    } catch {}
  }, [expenses, token]);

  useEffect(() => {
    if (!token) return;
    try {
      localStorage.setItem('cached_incomes', JSON.stringify(incomes));
    } catch {}
  }, [incomes, token]);

  // Combined list (for Dashboard, FuturePurchases, Settings, folder suggestions)
  const transactions = useMemo(() => {
    return [...expenses, ...incomes].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
  }, [expenses, incomes]);

  const handleSaveTransaction = async (tx: Transaction) => {
    const isIncome = tx.type === 'income';
    const endpoint = isIncome ? '/api/incomes' : '/api/transactions';
    const entityLabel = isIncome ? 'Receita' : 'Fatura';

    try {
      const { response, bodyText, parsedBody } = await fetchJson(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(tx),
      });

      if (response.ok && typeof parsedBody === 'object' && parsedBody !== null) {
        const savedTx = {
          ...parsedBody,
          type: isIncome ? 'income' : 'expense',
          id: (parsedBody as any).id || (parsedBody as any)._id?.toString() || tx.id,
        } as Transaction;

        if (isIncome) {
          setIncomes(prev => [savedTx, ...prev].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
        } else {
          setExpenses(prev => [savedTx, ...prev].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
        }
        showToast(`${entityLabel} adicionada com sucesso!`, 'success');
      } else {
        const serverSnippet = bodyText.slice(0, 180).replace(/\s+/g, ' ').trim();
        console.error(`POST ${endpoint} failed:`, response.status, response.statusText, serverSnippet);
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
      console.error(`Failed to save ${entityLabel.toLowerCase()}:`, error);
      showToast(`Falha de rede ao salvar: ${error instanceof Error ? error.message : String(error)}`, 'error');
    }
  };

  const handleUpdateTransaction = async (updatedTx: Transaction) => {
    const txId = updatedTx.id || (updatedTx as any)._id?.toString();
    const existsInIncomes = incomes.some(i => i.id === txId || (i as any)._id === txId);
    const isIncome = updatedTx.type === 'income' || existsInIncomes;
    const baseEndpoint = isIncome ? '/api/incomes' : '/api/transactions';
    const entityLabel = isIncome ? 'Receita' : 'Fatura';

    try {
      // Se for uma projeção virtual e o dia de vencimento foi alterado, atualiza o dia na base para refletir na série
      if (updatedTx.originalDate && updatedTx.originalDate !== updatedTx.date) {
        const origDay = getDayFromDateString(updatedTx.originalDate);
        const newDay = getDayFromDateString(updatedTx.date);
        const dayChanged = origDay !== newDay;

        if (!dayChanged) {
          const concreteTx: Transaction = {
            ...updatedTx,
            type: isIncome ? 'income' : 'expense',
            id: Math.random().toString(36).substring(2, 9),
            recurrence: updatedTx.recurrence || updatedTx.id,
          };
          delete (concreteTx as any).originalDate;
          delete (concreteTx as any).originalCurrentInstallment;

          const { response, bodyText, parsedBody } = await fetchJson(baseEndpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(concreteTx),
          });

          if (response.ok && typeof parsedBody === 'object' && parsedBody !== null) {
            const savedTx = {
              ...parsedBody,
              type: isIncome ? 'income' : 'expense',
              id: (parsedBody as any).id || (parsedBody as any)._id?.toString() || concreteTx.id,
            } as Transaction;
            if (isIncome) {
              setIncomes(prev => [savedTx, ...prev].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
            } else {
              setExpenses(prev => [savedTx, ...prev].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
            }
            showToast(`${entityLabel} atualizada com sucesso!`, 'success');
          } else {
            const serverSnippet = bodyText.slice(0, 180).replace(/\s+/g, ' ').trim();
            showToast(`Falha ao salvar: ${serverSnippet}`, 'error');
          }
          return;
        }

        updatedTx = {
          ...updatedTx,
          date: setDayInDateString(updatedTx.originalDate, newDay),
          currentInstallment: updatedTx.originalCurrentInstallment || updatedTx.currentInstallment,
        };
        delete (updatedTx as any).originalDate;
        delete (updatedTx as any).originalCurrentInstallment;
      }

      const { response, bodyText, parsedBody } = await fetchJson(`${baseEndpoint}/${txId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...updatedTx, type: isIncome ? 'income' : 'expense' }),
      });

      if (response.ok && typeof parsedBody === 'object' && parsedBody !== null) {
        const savedTx = {
          ...parsedBody,
          type: isIncome ? 'income' : 'expense',
          id: (parsedBody as any).id || (parsedBody as any)._id?.toString() || txId,
        } as Transaction;
        if (isIncome) {
          setIncomes(prev => prev.map(tx => (tx.id === txId || (tx as any)._id === txId) ? savedTx : tx));
        } else {
          setExpenses(prev => prev.map(tx => (tx.id === txId || (tx as any)._id === txId) ? savedTx : tx));
        }
        showToast(`${entityLabel} atualizada com sucesso!`, 'success');
      } else {
        const serverSnippet = bodyText.slice(0, 180).replace(/\s+/g, ' ').trim();
        console.error(`PUT ${baseEndpoint} failed:`, response.status, response.statusText, serverSnippet);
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
      console.error(`Failed to update ${entityLabel.toLowerCase()}:`, error);
      showToast(`Falha de rede ao atualizar: ${error instanceof Error ? error.message : String(error)}`, 'error');
    }
  };

  const handleDuplicateTransaction = async (tx: Transaction) => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { id, createdAt, updatedAt, _id, originalDate, originalCurrentInstallment, ...rest } = tx as any;
    const duplicatedTx = { ...rest, description: `${tx.description} (Cópia)` } as Transaction;
    await handleSaveTransaction(duplicatedTx);
  };

  const handleDeleteTransaction = async (id: string) => {
    const isIncome = incomes.some(tx => tx.id === id || (tx as any)._id === id);
    const baseEndpoint = isIncome ? '/api/incomes' : '/api/transactions';
    const entityLabel = isIncome ? 'Receita' : 'Fatura';

    try {
      await fetchJson(`${baseEndpoint}/${id}`, {
        method: 'DELETE',
      });
    } catch (error) {
      console.warn('Backend delete network error (falling back to local deletion):', error);
    }

    const removeItem = (prev: Transaction[]) => {
      const txToDelete = prev.find(tx => tx.id === id);
      if (!txToDelete) {
        return prev.filter(tx => tx.id !== id);
      }
      const rec = txToDelete.recurrence;
      const isSeriesId = rec && !['mensal', 'semanal', 'anual'].includes(rec);
      const baseId = isSeriesId ? rec : txToDelete.id;
      return prev.filter(tx => tx.id !== id && tx.id !== baseId && tx.recurrence !== baseId);
    };

    if (isIncome) {
      setIncomes(removeItem);
    } else {
      setExpenses(removeItem);
    }
    showToast(`${entityLabel} excluída com sucesso!`, 'success');
  };

  const handleBulkDelete = async (ids: string[]) => {
    const incomeIds = ids.filter(id => incomes.some(tx => tx.id === id || (tx as any)._id === id));
    const expenseIds = ids.filter(id => !incomeIds.includes(id));

    try {
      await Promise.all([
        expenseIds.length > 0
          ? fetchJson('/api/transactions/bulk', {
              method: 'DELETE',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ ids: expenseIds }),
            })
          : Promise.resolve(),
        incomeIds.length > 0
          ? fetchJson('/api/incomes/bulk', {
              method: 'DELETE',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ ids: incomeIds }),
            })
          : Promise.resolve(),
      ]);
    } catch (error) {
      console.warn('Backend bulk delete error (falling back to local deletion):', error);
    }

    const filterBatch = (prev: Transaction[], batchIds: string[]) => {
      if (batchIds.length === 0) return prev;
      const txsToDelete = prev.filter(tx => batchIds.includes(tx.id));
      const baseIds = new Set(
        txsToDelete.map(tx => {
          const rec = tx.recurrence;
          return (rec && !['mensal', 'semanal', 'anual'].includes(rec)) ? rec : tx.id;
        })
      );
      const idsSet = new Set(batchIds);
      return prev.filter(tx => !idsSet.has(tx.id) && !baseIds.has(tx.id) && !(tx.recurrence && baseIds.has(tx.recurrence)));
    };

    if (expenseIds.length > 0) setExpenses(prev => filterBatch(prev, expenseIds));
    if (incomeIds.length > 0) setIncomes(prev => filterBatch(prev, incomeIds));

    const label = incomeIds.length > 0 && expenseIds.length === 0 ? 'receitas' : 'faturas';
    showToast(`${ids.length} ${label} excluídas com sucesso!`, 'success');
  };

  const filteredExpenses = useMemo(() => {
    return buildFilteredOccurrences(
      expenses,
      selectedMonth,
      selectedYear,
      viewMode,
      customStartDate,
      customEndDate
    );
  }, [expenses, selectedMonth, selectedYear, viewMode, customStartDate, customEndDate]);

  const filteredIncomes = useMemo(() => {
    return buildFilteredOccurrences(
      incomes,
      selectedMonth,
      selectedYear,
      viewMode,
      customStartDate,
      customEndDate
    );
  }, [incomes, selectedMonth, selectedYear, viewMode, customStartDate, customEndDate]);

  const filteredTransactions = useMemo(() => {
    return [...filteredExpenses, ...filteredIncomes].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
  }, [filteredExpenses, filteredIncomes]);

  const handleBulkUpdate = async (ids: string[], updates: Partial<Transaction>) => {
    try {
      const txsToUpdate = filteredTransactions.filter(t => ids.includes(t.id));
      const virtualItems = txsToUpdate.filter(t => t.originalDate && t.originalDate !== t.date);
      const concreteExpenses = txsToUpdate.filter(t => (!t.originalDate || t.originalDate === t.date) && t.type !== 'income');
      const concreteIncomes = txsToUpdate.filter(t => (!t.originalDate || t.originalDate === t.date) && t.type === 'income');

      await Promise.all([
        concreteExpenses.length > 0
          ? fetchJson('/api/transactions/bulk', {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ ids: concreteExpenses.map(t => t.id), updates }),
            })
          : Promise.resolve(),
        concreteIncomes.length > 0
          ? fetchJson('/api/incomes/bulk', {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ ids: concreteIncomes.map(t => t.id), updates }),
            })
          : Promise.resolve(),
      ]);

      if (concreteExpenses.length > 0) {
        const expIdSet = new Set(concreteExpenses.map(t => t.id));
        setExpenses(prev => prev.map(tx => expIdSet.has(tx.id) ? { ...tx, ...updates } : tx));
      }
      if (concreteIncomes.length > 0) {
        const incIdSet = new Set(concreteIncomes.map(t => t.id));
        setIncomes(prev => prev.map(tx => incIdSet.has(tx.id) ? { ...tx, ...updates } : tx));
      }

      for (const tx of virtualItems) {
        await handleUpdateTransaction({ ...tx, ...updates });
      }

      const allIncomes = txsToUpdate.length > 0 && txsToUpdate.every(t => t.type === 'income');
      showToast(`${txsToUpdate.length} ${allIncomes ? 'receitas' : 'faturas'} atualizadas!`, 'success');
    } catch {
      showToast('Falha ao atualizar itens selecionados.', 'error');
    }
  };

  const handleRenameFolder = async (oldName: string, newName: string) => {
    const cleanOld = oldName.trim();
    const cleanNew = newName.trim();
    if (!cleanOld || !cleanNew || cleanOld === cleanNew) return;

    await renameFolderOnServer(cleanOld, cleanNew);
    setExpenses(prev => prev.map(tx => tx.group === cleanOld ? { ...tx, group: cleanNew } : tx));
    setIncomes(prev => prev.map(tx => tx.group === cleanOld ? { ...tx, group: cleanNew } : tx));
    showToast(`Pasta renomeada para "${cleanNew}"!`, 'success');
  };

  const handleDeleteFolder = async (name: string) => {
    const clean = name.trim();
    if (!clean) return;

    await deleteFolderOnServer(clean);
    setExpenses(prev => prev.map(tx => tx.group === clean ? { ...tx, group: undefined } : tx));
    setIncomes(prev => prev.map(tx => tx.group === clean ? { ...tx, group: undefined } : tx));
    showToast(`Pasta "${clean}" removida.`, 'success');
  };

  // Só soma uma receita quando ela "vencer" na data de vencimento (ou se já foi marcada como recebida)
  const currentMonthIncome = useMemo(() => {
    return filteredIncomes
      .filter(tx => isIncomeDue(tx))
      .reduce((acc, tx) => acc + (tx.amount || 0), 0);
  }, [filteredIncomes]);

  // Receitas agendadas para o mês que ainda não venceram
  const currentMonthPendingIncome = useMemo(() => {
    return filteredIncomes
      .filter(tx => !isIncomeDue(tx))
      .reduce((acc, tx) => acc + (tx.amount || 0), 0);
  }, [filteredIncomes]);

  const currentMonthExpense = useMemo(() => {
    return filteredExpenses.reduce((acc, tx) => acc + (tx.amount || 0), 0);
  }, [filteredExpenses]);

  const currentMonthBalance = currentMonthIncome - currentMonthExpense;

  const previousMonthsAverageExpense = useMemo(() => {
    let totalPrevious = 0;
    const monthsToCheck = 3;

    for (let i = 1; i <= monthsToCheck; i++) {
      const checkMonthDate = new Date(selectedYear, selectedMonth - i, 1);
      const checkYear = checkMonthDate.getFullYear();
      const checkMonth = checkMonthDate.getMonth();

      let monthTotal = 0;
      expenses.forEach(tx => {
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
  }, [expenses, selectedMonth, selectedYear]);

  const diffPercentage = previousMonthsAverageExpense > 0
    ? ((currentMonthExpense - previousMonthsAverageExpense) / previousMonthsAverageExpense) * 100
    : 0;

  const isHigherThanAverage = currentMonthExpense > previousMonthsAverageExpense;

  const categoryTotals = useMemo(() => {
    const totals: Record<string, number> = {};
    filteredExpenses.forEach(tx => {
      const cat = tx.category || 'outros';
      totals[cat] = (totals[cat] || 0) + (tx.amount || 0);
    });
    return Object.entries(totals).sort(([, a], [, b]) => b - a);
  }, [filteredExpenses]);

  return {
    transactions,
    expenses,
    incomes,
    setExpenses,
    setIncomes,
    isLoading,
    isDatabaseConnected,
    fetchJson,
    handleSaveTransaction,
    handleUpdateTransaction,
    handleDuplicateTransaction,
    handleDeleteTransaction,
    handleBulkDelete,
    handleBulkUpdate,
    handleRenameFolder,
    handleDeleteFolder,
    filteredTransactions,
    filteredExpenses,
    filteredIncomes,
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
