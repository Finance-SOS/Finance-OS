import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Transaction } from '../types';
import {
  setDayInDateString,
  getTransactionKey,
  calculatePreviousMonthsCarryover,
  calculateCurrentCashBalance,
  getIncomesDueTodayToAutoPay,
} from '../lib/dateUtils';
import { renameFolderOnServer, deleteFolderOnServer } from '../lib/folders';
import { getUserScopedStorageKey } from '../lib/session';
import {
  getPeriodRange,
  buildFilteredOccurrences,
  normalizeServerTransaction,
  sortTransactionsByDateDesc,
  deduplicateRawIds,
  removeSeriesItemsById,
  removeSeriesItemsByIds,
  selectTransactionsByKeysOrIds,
  partitionBulkUpdateTargets,
  resolveTransactionUpdatePlan,
  buildDuplicateTransaction,
  calculateCurrentMonthIncome,
  calculateCurrentMonthExpense,
  calculatePreviousMonthsAverageExpense,
} from '../lib/transactionOccurrences';
import {
  createTransactionsApiClient,
  fetchTransactionsAndIncomes,
  getTransactionEndpoint,
  isAuthErrorStatus,
  formatApiErrorSnippet,
  extractApiErrorMessage,
} from '../lib/transactionsApi';
import { useTransactionPayoff } from './useTransactionPayoff';
import { ViewMode } from '../components/Header';

export type { PayoffInstallmentOptions } from './useTransactionPayoff';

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

function readCachedTransactions(storageKey: string, type: 'expense' | 'income'): Transaction[] {
  try {
    const key = getUserScopedStorageKey(storageKey);
    const s = localStorage.getItem(key);
    if (!s) return [];
    const parsed = JSON.parse(s);
    if (!Array.isArray(parsed)) return [];
    return type === 'income'
      ? parsed.map((t: Transaction) => ({ ...t, type: 'income' as const }))
      : parsed.filter((t: Transaction) => t.type !== 'income');
  } catch {
    return [];
  }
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

  const [expenses, setExpenses] = useState<Transaction[]>(() =>
    readCachedTransactions('cached_transactions', 'expense')
  );

  const [incomes, setIncomes] = useState<Transaction[]>(() =>
    readCachedTransactions('cached_incomes', 'income')
  );

  const expensesRef = useRef(expenses);
  expensesRef.current = expenses;
  const incomesRef = useRef(incomes);
  incomesRef.current = incomes;
  const inFlightMutationsRef = useRef(0);
  const autoPaidTodayKeysRef = useRef<Set<string>>(new Set());
  const isMountedRef = useRef(true);
  const tokenRef = useRef(token);
  tokenRef.current = token;

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    autoPaidTodayKeysRef.current.clear();
  }, [token]);

  const withMutationLock = useCallback(async <T,>(fn: () => Promise<T>): Promise<T> => {
    inFlightMutationsRef.current += 1;
    try {
      return await fn();
    } finally {
      inFlightMutationsRef.current = Math.max(0, inFlightMutationsRef.current - 1);
    }
  }, []);

  const [isLoading, setIsLoading] = useState(() => {
    const expKey = getUserScopedStorageKey('cached_transactions');
    const incKey = getUserScopedStorageKey('cached_incomes');
    return !(localStorage.getItem(expKey) || localStorage.getItem(incKey));
  });

  const [isDatabaseConnected, setIsDatabaseConnected] = useState<boolean>(() => {
    return Boolean(localStorage.getItem('token') && localStorage.getItem('db_online') === 'true');
  });

  const api = useMemo(
    () =>
      createTransactionsApiClient({
        token,
        onUnauthorized: () => {
          onSessionExpiredRef.current();
          showToastRef.current('Sua sessão expirou no servidor. Faça login novamente.', 'error');
        },
      }),
    [token]
  );

  const refreshTransactionsAndIncomes = useCallback(
    async (
      targets: { expenses?: boolean; incomes?: boolean; silent?: boolean } = {}
    ): Promise<boolean> => {
      const {
        expenses: shouldFetchExpenses = true,
        incomes: shouldFetchIncomes = true,
        silent = true,
      } = targets;
      if (!token || token === 'local-offline-mode') return false;
      if (!shouldFetchExpenses && !shouldFetchIncomes) return true;
      if (silent && inFlightMutationsRef.current > 0) return false;

      const expKey = getUserScopedStorageKey('cached_transactions');
      const incKey = getUserScopedStorageKey('cached_incomes');

      try {
        const result = await fetchTransactionsAndIncomes({
          token,
          fetchExpenses: shouldFetchExpenses,
          fetchIncomes: shouldFetchIncomes,
        });

        if (result.unauthorized) {
          onSessionExpiredRef.current();
          if (!silent) {
            showToastRef.current('Sua sessão expirou no servidor. Faça login novamente.', 'error');
          }
          return false;
        }

        if (result.rateLimited) {
          return false;
        }

        // Não sobrescreve estado otimista caso o usuário tenha iniciado uma edição enquanto o GET estava em voo
        if (silent && inFlightMutationsRef.current > 0) {
          return false;
        }

        if (result.anyOk) {
          setIsDatabaseConnected(true);
          localStorage.setItem('db_online', 'true');

          if (result.expenses !== undefined) {
            setExpenses(result.expenses);
            localStorage.setItem(expKey, JSON.stringify(result.expenses));
          }

          if (result.incomes !== undefined) {
            setIncomes(result.incomes);
            localStorage.setItem(incKey, JSON.stringify(result.incomes));
          }
          return true;
        }

        if (!silent) {
          setIsDatabaseConnected(false);
          localStorage.setItem('db_online', 'false');
        }
        return false;
      } catch {
        if (!silent) {
          setIsDatabaseConnected(false);
          localStorage.setItem('db_online', 'false');
        }
        return false;
      }
    },
    [token]
  );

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

      const expKey = getUserScopedStorageKey('cached_transactions');
      const incKey = getUserScopedStorageKey('cached_incomes');
      if (!localStorage.getItem(expKey) && !localStorage.getItem(incKey)) {
        setIsLoading(true);
      }

      try {
        await refreshTransactionsAndIncomes({ expenses: true, incomes: true, silent: false });
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    };

    fetchAllData();

    const handleImported = () => {
      void fetchAllData();
    };
    window.addEventListener('transactions-imported', handleImported);

    return () => {
      isCancelled = true;
      window.removeEventListener('transactions-imported', handleImported);
    };
  }, [token, refreshTransactionsAndIncomes]);

  // Keep user-scoped local caches continuously synchronized when authenticated
  useEffect(() => {
    if (!token) return;
    try {
      localStorage.setItem(getUserScopedStorageKey('cached_transactions'), JSON.stringify(expenses));
    } catch {
      // ignore quota errors
    }
  }, [expenses, token]);

  useEffect(() => {
    if (!token) return;
    try {
      localStorage.setItem(getUserScopedStorageKey('cached_incomes'), JSON.stringify(incomes));
    } catch {
      // ignore quota errors
    }
  }, [incomes, token]);

  const transactions = useMemo(
    () => sortTransactionsByDateDesc([...expenses, ...incomes]),
    [expenses, incomes]
  );

  const filteredExpenses = useMemo(
    () =>
      buildFilteredOccurrences(
        expenses,
        selectedMonth,
        selectedYear,
        viewMode,
        customStartDate,
        customEndDate
      ),
    [expenses, selectedMonth, selectedYear, viewMode, customStartDate, customEndDate]
  );

  const filteredIncomes = useMemo(
    () =>
      buildFilteredOccurrences(
        incomes,
        selectedMonth,
        selectedYear,
        viewMode,
        customStartDate,
        customEndDate
      ),
    [incomes, selectedMonth, selectedYear, viewMode, customStartDate, customEndDate]
  );

  const filteredTransactions = useMemo(
    () => sortTransactionsByDateDesc([...filteredExpenses, ...filteredIncomes]),
    [filteredExpenses, filteredIncomes]
  );

  const filteredTransactionsRef = useRef(filteredTransactions);
  filteredTransactionsRef.current = filteredTransactions;

  const handleSaveTransaction = useCallback(
    async (tx: Transaction): Promise<boolean> => {
      return withMutationLock(async () => {
        const isIncome = tx.type === 'income';
        const endpoint = getTransactionEndpoint(isIncome);
        const entityLabel = isIncome ? 'Receita' : 'Fatura';

        try {
          const { response, bodyText, parsedBody } = await api.createTransaction(tx, isIncome);

          if (response.ok && typeof parsedBody === 'object' && parsedBody !== null) {
            const savedTx = normalizeServerTransaction(
              parsedBody as Record<string, unknown>,
              isIncome ? 'income' : 'expense',
              tx.id
            );

            if (isIncome) {
              setIncomes((prev) => sortTransactionsByDateDesc([savedTx, ...prev]));
            } else {
              setExpenses((prev) => sortTransactionsByDateDesc([savedTx, ...prev]));
            }
            showToastRef.current(`${entityLabel} adicionada com sucesso!`, 'success');
            return true;
          }

          console.error(
            `POST ${endpoint} failed:`,
            response.status,
            response.statusText,
            formatApiErrorSnippet(bodyText)
          );
          if (isAuthErrorStatus(response.status)) {
            showToastRef.current('Acesso negado. Faça login novamente.', 'error');
            return false;
          }
          if (response.status === 503) {
            showToastRef.current('Banco de dados indisponível no momento. Tente novamente.', 'error');
            return false;
          }
          showToastRef.current(
            `Falha ao salvar: ${extractApiErrorMessage(response, parsedBody)}`,
            'error'
          );
          return false;
        } catch (error) {
          console.error(`Failed to save ${entityLabel.toLowerCase()}:`, error);
          showToastRef.current(
            `Falha de rede ao salvar: ${error instanceof Error ? error.message : String(error)}`,
            'error'
          );
          return false;
        }
      });
    },
    [api, withMutationLock]
  );

  const handleUpdateTransaction = useCallback(
    async (
      updatedTx: Transaction,
      options: { silent?: boolean } = {}
    ): Promise<boolean> => {
      return withMutationLock(async () => {
        const { silent = false } = options;
        const txId = updatedTx.id;
        const existsInIncomes = incomesRef.current.some((i) => i.id === txId);
        const isIncome = updatedTx.type === 'income' || existsInIncomes;
        const baseEndpoint = getTransactionEndpoint(isIncome);
        const entityLabel = isIncome ? 'Receita' : 'Fatura';

        try {
          const existingList = isIncome ? incomesRef.current : expensesRef.current;
          const plan = resolveTransactionUpdatePlan(updatedTx, existingList, isIncome);

          if (plan.kind === 'create_concrete') {
            const { response, bodyText, parsedBody } = await api.createTransaction(
              plan.payload,
              isIncome
            );

            if (response.ok && typeof parsedBody === 'object' && parsedBody !== null) {
              const savedTx = normalizeServerTransaction(
                parsedBody as Record<string, unknown>,
                isIncome ? 'income' : 'expense',
                plan.payload.id
              );
              if (isIncome) {
                setIncomes((prev) => sortTransactionsByDateDesc([savedTx, ...prev]));
              } else {
                setExpenses((prev) => sortTransactionsByDateDesc([savedTx, ...prev]));
              }
              if (!silent) showToastRef.current(`${entityLabel} atualizada com sucesso!`, 'success');
              return true;
            }

            if (!silent) {
              showToastRef.current(`Falha ao salvar: ${formatApiErrorSnippet(bodyText)}`, 'error');
            }
            return false;
          }

          const { response, bodyText, parsedBody } = await api.updateTransaction(
            txId,
            plan.payload,
            isIncome
          );

          if (response.ok && typeof parsedBody === 'object' && parsedBody !== null) {
            const savedTx = normalizeServerTransaction(
              parsedBody as Record<string, unknown>,
              isIncome ? 'income' : 'expense',
              txId
            );
            if (isIncome) {
              setIncomes((prev) => prev.map((tx) => (tx.id === txId ? savedTx : tx)));
            } else {
              setExpenses((prev) => prev.map((tx) => (tx.id === txId ? savedTx : tx)));
            }
            if (!silent) showToastRef.current(`${entityLabel} atualizada com sucesso!`, 'success');
            return true;
          }

          console.error(
            `PUT ${baseEndpoint} failed:`,
            response.status,
            response.statusText,
            formatApiErrorSnippet(bodyText)
          );
          if (isAuthErrorStatus(response.status)) {
            if (!silent) showToastRef.current('Acesso negado. Faça login novamente.', 'error');
            return false;
          }
          if (response.status === 503) {
            if (!silent) showToastRef.current('Banco de dados indisponível no momento.', 'error');
            return false;
          }
          if (!silent) {
            showToastRef.current(
              `Falha ao atualizar: ${extractApiErrorMessage(response, parsedBody)}`,
              'error'
            );
          }
          return false;
        } catch (error) {
          console.error(`Failed to update ${entityLabel.toLowerCase()}:`, error);
          if (!silent) {
            showToastRef.current(
              `Falha de rede ao atualizar: ${error instanceof Error ? error.message : String(error)}`,
              'error'
            );
          }
          return false;
        }
      });
    },
    [api, withMutationLock]
  );

  // Marca automaticamente como paga/recebida qualquer receita cujo vencimento seja HOJE
  useEffect(() => {
    if (!token || token === 'local-offline-mode' || isLoading || incomes.length === 0) return;

    const dueToday = getIncomesDueTodayToAutoPay(incomes);
    const pendingToAutoPay = dueToday.filter((occ) => {
      const key = `${getTransactionKey(occ)}|${occ.date}`;
      return !autoPaidTodayKeysRef.current.has(key);
    });

    if (pendingToAutoPay.length === 0) return;

    pendingToAutoPay.forEach((occ) => {
      autoPaidTodayKeysRef.current.add(`${getTransactionKey(occ)}|${occ.date}`);
    });

    const activeToken = token;
    void (async () => {
      const succeeded: Transaction[] = [];
      for (const occ of pendingToAutoPay) {
        const key = `${getTransactionKey(occ)}|${occ.date}`;
        if (!isMountedRef.current || tokenRef.current !== activeToken) {
          autoPaidTodayKeysRef.current.delete(key);
          continue;
        }
        const ok = await handleUpdateTransaction({ ...occ, isPaid: true }, { silent: true });
        if (ok) {
          succeeded.push(occ);
        } else {
          autoPaidTodayKeysRef.current.delete(key);
        }
      }

      if (isMountedRef.current && tokenRef.current === activeToken && succeeded.length > 0) {
        if (succeeded.length === 1) {
          showToastRef.current(
            `Receita "${succeeded[0].description}" vence hoje e foi marcada como paga!`,
            'success'
          );
        } else {
          showToastRef.current(
            `${succeeded.length} receitas vencem hoje e foram marcadas como pagas!`,
            'success'
          );
        }
      }
    })();
  }, [incomes, isLoading, token, handleUpdateTransaction]);

  const handleDuplicateTransaction = useCallback(
    async (tx: Transaction) => {
      await handleSaveTransaction(buildDuplicateTransaction(tx));
    },
    [handleSaveTransaction]
  );

  const handleDeleteTransaction = useCallback(
    async (id: string) => {
      await withMutationLock(async () => {
        const isIncome = incomesRef.current.some((tx) => tx.id === id);
        const entityLabel = isIncome ? 'Receita' : 'Fatura';

        try {
          const { response } = await api.deleteTransaction(id, isIncome);
          if (!response.ok) {
            if (!isAuthErrorStatus(response.status)) {
              showToastRef.current(
                `Não foi possível excluir a ${entityLabel.toLowerCase()} no servidor.`,
                'error'
              );
            }
            return;
          }
        } catch (error) {
          console.error('Backend delete network error:', error);
          showToastRef.current(`Falha de rede ao excluir ${entityLabel.toLowerCase()}.`, 'error');
          return;
        }

        if (isIncome) setIncomes((prev) => removeSeriesItemsById(prev, id));
        else setExpenses((prev) => removeSeriesItemsById(prev, id));
        showToastRef.current(`${entityLabel} excluída com sucesso!`, 'success');
      });
    },
    [api, withMutationLock]
  );

  const handleBulkDelete = useCallback(
    async (ids: string[]) => {
      await withMutationLock(async () => {
        const uniqueRawIds = deduplicateRawIds(ids);
        const incomeIds = uniqueRawIds.filter((id) => incomesRef.current.some((tx) => tx.id === id));
        const expenseIds = uniqueRawIds.filter((id) => !incomeIds.includes(id));

        try {
          const [expRes, incRes] = await Promise.all([
            expenseIds.length > 0
              ? api.bulkDeleteTransactions(expenseIds, false)
              : Promise.resolve(null),
            incomeIds.length > 0
              ? api.bulkDeleteTransactions(incomeIds, true)
              : Promise.resolve(null),
          ]);

          const expFailed = expRes && !expRes.response.ok;
          const incFailed = incRes && !incRes.response.ok;
          if (expFailed || incFailed) {
            const status = expFailed ? expRes.response.status : incRes?.response.status;
            if (!isAuthErrorStatus(status)) {
              showToastRef.current('Falha ao excluir itens selecionados no servidor.', 'error');
            }
            return;
          }
        } catch (error) {
          console.error('Backend bulk delete error:', error);
          showToastRef.current('Falha de rede ao excluir itens selecionados.', 'error');
          return;
        }

        if (expenseIds.length > 0) setExpenses((prev) => removeSeriesItemsByIds(prev, expenseIds));
        if (incomeIds.length > 0) setIncomes((prev) => removeSeriesItemsByIds(prev, incomeIds));

        const label = incomeIds.length > 0 && expenseIds.length === 0 ? 'receitas' : 'faturas';
        showToastRef.current(`${uniqueRawIds.length} ${label} excluídas com sucesso!`, 'success');
      });
    },
    [api, withMutationLock]
  );

  const handleBulkUpdate = useCallback(
    async (keysOrIds: string[], updates: Partial<Transaction>) => {
      await withMutationLock(async () => {
        try {
          const { txsToUpdate, virtualItems, concreteExpenses, concreteIncomes } =
            partitionBulkUpdateTargets(filteredTransactionsRef.current, keysOrIds);

          const [expRes, incRes] = await Promise.all([
            concreteExpenses.length > 0
              ? api.bulkUpdateTransactions(
                  concreteExpenses.map((t) => t.id),
                  updates,
                  false
                )
              : Promise.resolve(null),
            concreteIncomes.length > 0
              ? api.bulkUpdateTransactions(
                  concreteIncomes.map((t) => t.id),
                  updates,
                  true
                )
              : Promise.resolve(null),
          ]);

          let failedCount = 0;

          if (concreteExpenses.length > 0) {
            if (expRes && expRes.response.ok) {
              const expIdSet = new Set(concreteExpenses.map((t) => t.id));
              setExpenses((prev) =>
                prev.map((tx) => (expIdSet.has(tx.id) ? { ...tx, ...updates } : tx))
              );
            } else {
              failedCount += concreteExpenses.length;
            }
          }
          if (concreteIncomes.length > 0) {
            if (incRes && incRes.response.ok) {
              const incIdSet = new Set(concreteIncomes.map((t) => t.id));
              setIncomes((prev) =>
                prev.map((tx) => (incIdSet.has(tx.id) ? { ...tx, ...updates } : tx))
              );
            } else {
              failedCount += concreteIncomes.length;
            }
          }

          for (const tx of virtualItems) {
            const ok = await handleUpdateTransaction({ ...tx, ...updates }, { silent: true });
            if (!ok) failedCount++;
          }

          const updatedCount = txsToUpdate.length - failedCount;
          const allIncomes = txsToUpdate.length > 0 && txsToUpdate.every((t) => t.type === 'income');
          const entityPlural = allIncomes ? 'receitas' : 'faturas';

          if (failedCount === 0) {
            showToastRef.current(`${updatedCount} ${entityPlural} atualizadas!`, 'success');
          } else if (updatedCount > 0) {
            showToastRef.current(
              `${updatedCount} ${entityPlural} atualizadas (${failedCount} falharam).`,
              'error'
            );
          } else {
            showToastRef.current('Falha ao atualizar itens selecionados.', 'error');
          }
        } catch {
          showToastRef.current('Falha ao atualizar itens selecionados.', 'error');
        }
      });
    },
    [api, handleUpdateTransaction, withMutationLock]
  );

  const handleBulkChangeDueDay = useCallback(
    async (keysOrIds: string[], targetDay: number) => {
      const txsToChange = selectTransactionsByKeysOrIds(filteredTransactionsRef.current, keysOrIds);
      if (txsToChange.length === 0) return;

      let successCount = 0;
      for (const tx of txsToChange) {
        const ok = await handleUpdateTransaction(
          { ...tx, date: setDayInDateString(tx.date, targetDay) },
          { silent: true }
        );
        if (ok) successCount++;
      }

      const dayLabel = String(targetDay).padStart(2, '0');
      const allIncomes = txsToChange.every((t) => t.type === 'income');
      const entityPlural = allIncomes ? 'receitas' : 'faturas';
      if (successCount === txsToChange.length) {
        showToastRef.current(
          `Vencimento alterado para o dia ${dayLabel} em ${successCount} ${entityPlural}!`,
          'success'
        );
      } else if (successCount > 0) {
        showToastRef.current(
          `Vencimento atualizado em ${successCount} de ${txsToChange.length} ${entityPlural}.`,
          'error'
        );
      } else {
        showToastRef.current(
          'Não foi possível alterar o vencimento dos itens selecionados.',
          'error'
        );
      }
    },
    [handleUpdateTransaction]
  );

  const { handlePayoffInstallmentDebt } = useTransactionPayoff({
    api,
    expensesRef,
    showToastRef,
    withMutationLock,
    refreshTransactionsAndIncomes,
  });

  const handleRenameFolder = useCallback(
    async (oldName: string, newName: string) => {
      await withMutationLock(async () => {
        const cleanOld = oldName.trim();
        const cleanNew = newName.trim();
        if (!cleanOld || !cleanNew || cleanOld === cleanNew) return;

        const ok = await renameFolderOnServer(cleanOld, cleanNew);
        if (!ok) {
          showToastRef.current('Não foi possível renomear a pasta no servidor.', 'error');
          return;
        }
        setExpenses((prev) =>
          prev.map((tx) => (tx.group === cleanOld ? { ...tx, group: cleanNew } : tx))
        );
        setIncomes((prev) =>
          prev.map((tx) => (tx.group === cleanOld ? { ...tx, group: cleanNew } : tx))
        );
        showToastRef.current(`Pasta renomeada para "${cleanNew}"!`, 'success');
      });
    },
    [withMutationLock]
  );

  const handleDeleteFolder = useCallback(
    async (name: string) => {
      await withMutationLock(async () => {
        const clean = name.trim();
        if (!clean) return;

        const ok = await deleteFolderOnServer(clean);
        if (!ok) {
          showToastRef.current('Não foi possível excluir a pasta no servidor.', 'error');
          return;
        }
        setExpenses((prev) =>
          prev.map((tx) => (tx.group === clean ? { ...tx, group: undefined } : tx))
        );
        setIncomes((prev) =>
          prev.map((tx) => (tx.group === clean ? { ...tx, group: undefined } : tx))
        );
        showToastRef.current(`Pasta "${clean}" removida.`, 'success');
      });
    },
    [withMutationLock]
  );

  const currentMonthIncome = useMemo(
    () => calculateCurrentMonthIncome(filteredIncomes),
    [filteredIncomes]
  );

  const currentMonthExpense = useMemo(
    () => calculateCurrentMonthExpense(filteredExpenses),
    [filteredExpenses]
  );

  const currentMonthBalance = Number((currentMonthIncome - currentMonthExpense).toFixed(2));

  // Saldo restante acumulado dos meses anteriores ao período selecionado (receitas anteriores - faturas anteriores)
  const previousMonthsCarryover = useMemo(() => {
    const { start } = getPeriodRange(
      selectedMonth,
      selectedYear,
      viewMode,
      customStartDate,
      customEndDate
    );
    return calculatePreviousMonthsCarryover(incomes, expenses, start).carryover;
  }, [incomes, expenses, selectedMonth, selectedYear, viewMode, customStartDate, customEndDate]);

  // Receitas do período somadas ao saldo restante dos meses passados (usado no Dashboard)
  const dashboardIncomeWithCarryover = Number(
    (currentMonthIncome + previousMonthsCarryover).toFixed(2)
  );
  const dashboardBalanceWithCarryover = Number(
    (dashboardIncomeWithCarryover - currentMonthExpense).toFixed(2)
  );

  // Caixa atual real: todas as receitas vencidas/recebidas até hoje menos faturas já pagas
  const currentCashBalance = useMemo(
    () => calculateCurrentCashBalance(incomes, expenses),
    [incomes, expenses]
  );

  const previousMonthsAverageExpense = useMemo(
    () => calculatePreviousMonthsAverageExpense(expenses, selectedMonth, selectedYear),
    [expenses, selectedMonth, selectedYear]
  );

  return {
    transactions,
    expenses,
    incomes,
    isLoading,
    isDatabaseConnected,
    refreshTransactionsAndIncomes,
    handleSaveTransaction,
    handleUpdateTransaction,
    handleDuplicateTransaction,
    handleDeleteTransaction,
    handleBulkDelete,
    handleBulkUpdate,
    handleBulkChangeDueDay,
    handlePayoffInstallmentDebt,
    handleRenameFolder,
    handleDeleteFolder,
    filteredTransactions,
    filteredExpenses,
    filteredIncomes,
    currentMonthIncome,
    currentMonthExpense,
    currentMonthBalance,
    previousMonthsCarryover,
    dashboardIncomeWithCarryover,
    dashboardBalanceWithCarryover,
    currentCashBalance,
    previousMonthsAverageExpense,
  };
}
