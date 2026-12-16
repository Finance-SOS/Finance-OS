import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Transaction } from '../types';
import {
  setDayInDateString,
  getTransactionKey,
  calculatePreviousMonthsCarryover,
  calculateCurrentCashBalance,
  getIncomesDueTodayToAutoPay,
  getExpensesToAutoPostpone,
  formatMonthShortYear,
} from '../lib/dateUtils';
import type { AutoPostponeOverdueMode } from '../lib/settings/types';
import { renameFolderOnServer, deleteFolderOnServer } from '../lib/folders';
import { getUserScopedStorageKey, generateClientId } from '../lib/session';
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
  buildPostponeTransactionPlan,
  buildDuplicateTransaction,
  calculateCurrentMonthIncome,
  calculateCurrentMonthExpense,
  calculatePreviousMonthsAverageExpense,
} from '../lib/transactionOccurrences';
import {
  createTransactionsApiClient,
  fetchTransactionsAndIncomes,
  getTransactionEndpoint,
  getBulkTransactionEndpoint,
  isAuthErrorStatus,
  formatApiErrorSnippet,
  extractApiErrorMessage,
} from '../lib/transactionsApi';
import {
  enqueueOfflineMutation,
  flushOfflineQueue,
  getOfflineQueueCount,
  isOfflineNetworkError,
  removeOfflineMutationsByTargetIds,
} from '../lib/offlineQueue';
import type { AppToastAction, AppToastType } from './useAppToast';
import { useTransactionPayoff } from './useTransactionPayoff';
import { ViewMode } from '../components/Header';

export type { PayoffInstallmentOptions } from './useTransactionPayoff';

interface UseTransactionsOptions {
  token: string | null;
  onSessionExpired: () => void;
  showToast: (message: string, type?: AppToastType, action?: AppToastAction) => void;
  selectedMonth: number;
  selectedYear: number;
  viewMode: ViewMode;
  customStartDate: string;
  customEndDate: string;
  cashBalanceAdjustment?: number;
  autoPostponeOverdue?: AutoPostponeOverdueMode;
  autoPostponeAfterDays?: number;
}

const OFFLINE_SAVED_TOAST_MESSAGE = 'Salvo offline — será sincronizado quando a conexão voltar.';
const BULK_IMPORT_CHUNK_SIZE = 250;
const MONGO_OBJECT_ID_RE = /^[a-fA-F0-9]{24}$/;

function isServerObjectId(id: string | undefined): boolean {
  return typeof id === 'string' && MONGO_OBJECT_ID_RE.test(id);
}

function isSeriesLinkRecurrence(rec: string | undefined): boolean {
  if (!rec) return false;
  return MONGO_OBJECT_ID_RE.test(rec) || rec.startsWith('series:');
}

function isOnlyIsPaidToggle(
  updatedTx: Transaction,
  existingList: Transaction[],
  filteredList: Transaction[]
): boolean {
  const isVirtual = Boolean(updatedTx.originalDate && updatedTx.originalDate !== updatedTx.date);
  const exactPrev = isVirtual
    ? filteredList.find((t) => getTransactionKey(t) === getTransactionKey(updatedTx))
    : existingList.find((t) => t.id === updatedTx.id);

  if (exactPrev) {
    if (Boolean(exactPrev.isPaid) === Boolean(updatedTx.isPaid)) return false;
    return (
      exactPrev.description === updatedTx.description &&
      Number(exactPrev.amount) === Number(updatedTx.amount) &&
      exactPrev.category === updatedTx.category &&
      exactPrev.date === updatedTx.date &&
      Boolean(exactPrev.isFixed) === Boolean(updatedTx.isFixed) &&
      (exactPrev.account ?? '') === (updatedTx.account ?? '') &&
      (exactPrev.group ?? '') === (updatedTx.group ?? '') &&
      (exactPrev.attachment ?? '') === (updatedTx.attachment ?? '') &&
      (exactPrev.totalInstallments ?? 1) === (updatedTx.totalInstallments ?? 1) &&
      (exactPrev.currentInstallment ?? 1) === (updatedTx.currentInstallment ?? 1)
    );
  }

  if (isVirtual) {
    const basePrev = existingList.find((t) => t.id === updatedTx.id);
    if (!basePrev) return false;
    return (
      Boolean(updatedTx.isPaid) === true &&
      basePrev.description === updatedTx.description &&
      Number(basePrev.amount) === Number(updatedTx.amount) &&
      basePrev.category === updatedTx.category &&
      Boolean(basePrev.isFixed) === Boolean(updatedTx.isFixed) &&
      (basePrev.account ?? '') === (updatedTx.account ?? '') &&
      (basePrev.group ?? '') === (updatedTx.group ?? '')
    );
  }

  return false;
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
  cashBalanceAdjustment = 0,
  autoPostponeOverdue = 'off',
  autoPostponeAfterDays = 5,
}: UseTransactionsOptions) {
  const onSessionExpiredRef = useRef(onSessionExpired);
  onSessionExpiredRef.current = onSessionExpired;

  const showToastRef = useRef(showToast);
  showToastRef.current = showToast;
  const payoffShowToastRef = useRef<(message: string, type: 'success' | 'error') => void>(
    (message, type) => showToastRef.current(message, type)
  );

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
  const autoPostponedKeysRef = useRef<Set<string>>(new Set());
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
    autoPostponedKeysRef.current.clear();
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
      if (silent && (inFlightMutationsRef.current > 0 || getOfflineQueueCount() > 0)) return false;

      try {
        const result = await fetchTransactionsAndIncomes({
          token,
          fetchExpenses: shouldFetchExpenses,
          fetchIncomes: shouldFetchIncomes,
        });

        // Evita aplicar resposta obsoleta se o componente desmontou ou a sessão mudou durante o GET
        if (!isMountedRef.current || tokenRef.current !== token) {
          return false;
        }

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
          }

          if (result.incomes !== undefined) {
            setIncomes(result.incomes);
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
        // Descarrega primeiro eventuais mutações offline pendentes para não sobrescrever itens locais com dados antigos do servidor
        if (getOfflineQueueCount() > 0) {
          await flushOfflineQueue(token);
          if (isCancelled || tokenRef.current !== token) return;
          if (getOfflineQueueCount() > 0) {
            return;
          }
        }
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
    async (tx: Transaction, options: { silent?: boolean } = {}): Promise<boolean> => {
      return withMutationLock(async () => {
        const { silent = false } = options;
        const isIncome = tx.type === 'income';
        const txType: 'income' | 'expense' = isIncome ? 'income' : 'expense';
        const endpoint = getTransactionEndpoint(isIncome);
        const entityLabel = isIncome ? 'Receita' : 'Fatura';
        const localTx: Transaction = {
          ...tx,
          id: tx.id || generateClientId('tx'),
          type: txType,
        };

        const applyOfflineSave = (): boolean => {
          if (isIncome) {
            setIncomes((prev) => sortTransactionsByDateDesc([localTx, ...prev]));
          } else {
            setExpenses((prev) => sortTransactionsByDateDesc([localTx, ...prev]));
          }
          enqueueOfflineMutation({
            kind: 'create',
            txType,
            payload: localTx,
            targetId: localTx.id,
          });
          setIsDatabaseConnected(false);
          if (!silent) {
            showToastRef.current(OFFLINE_SAVED_TOAST_MESSAGE, 'info');
          }
          return true;
        };

        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
          return applyOfflineSave();
        }

        try {
          const { response, bodyText, parsedBody } = await api.createTransaction(localTx, isIncome);

          if (response.ok && typeof parsedBody === 'object' && parsedBody !== null) {
            const savedTx = normalizeServerTransaction(
              parsedBody as Record<string, unknown>,
              txType,
              localTx.id
            );

            if (isIncome) {
              setIncomes((prev) => sortTransactionsByDateDesc([savedTx, ...prev]));
            } else {
              setExpenses((prev) => sortTransactionsByDateDesc([savedTx, ...prev]));
            }
            if (!silent) {
              showToastRef.current(`${entityLabel} adicionada com sucesso!`, 'success');
            }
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
          if (isOfflineNetworkError(error)) {
            return applyOfflineSave();
          }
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

  const handleUpdateTransactionRef = useRef<
    (updatedTx: Transaction, options?: { silent?: boolean }) => Promise<boolean>
  >(async () => false);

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
        const txType: 'income' | 'expense' = isIncome ? 'income' : 'expense';
        const baseEndpoint = getTransactionEndpoint(isIncome);
        const entityLabel = isIncome ? 'Receita' : 'Fatura';
        const existingList = isIncome ? incomesRef.current : expensesRef.current;
        const onlyIsPaidChanged = isOnlyIsPaidToggle(
          updatedTx,
          existingList,
          filteredTransactionsRef.current
        );
        const plan = resolveTransactionUpdatePlan(updatedTx, existingList, isIncome);

        // Se o usuário desmarcou manualmente uma receita como pendente, bloqueia re-execução do auto-pay hoje
        if (isIncome && updatedTx.isPaid === false && updatedTx.date) {
          const canonicalRoot = isSeriesLinkRecurrence(updatedTx.recurrence)
            ? updatedTx.recurrence!
            : updatedTx.id.split('__')[0];
          autoPaidTodayKeysRef.current.add(`${getTransactionKey(updatedTx)}|${updatedTx.date}`);
          autoPaidTodayKeysRef.current.add(`${updatedTx.id}|${updatedTx.date}`);
          autoPaidTodayKeysRef.current.add(`${canonicalRoot}|${updatedTx.date}`);
        }

        const showUpdateSuccessToast = (savedTx: Transaction) => {
          if (silent) return;
          if (onlyIsPaidChanged) {
            const paidMessage = isIncome
              ? savedTx.isPaid
                ? 'Receita marcada como recebida!'
                : 'Receita marcada como pendente!'
              : savedTx.isPaid
                ? 'Fatura marcada como paga!'
                : 'Fatura marcada como pendente!';
            showToastRef.current(paidMessage, 'success', {
              label: 'Desfazer',
              onClick: () => {
                void handleUpdateTransactionRef.current({
                  ...savedTx,
                  isPaid: !savedTx.isPaid,
                });
              },
            });
          } else {
            showToastRef.current(`${entityLabel} atualizada com sucesso!`, 'success');
          }
        };

        const applyOfflineUpdate = (): boolean => {
          if (plan.kind === 'create_concrete') {
            const localTx: Transaction = {
              ...plan.payload,
              id: plan.payload.id || generateClientId('tx'),
              type: txType,
            };
            if (isIncome) {
              setIncomes((prev) => sortTransactionsByDateDesc([localTx, ...prev]));
            } else {
              setExpenses((prev) => sortTransactionsByDateDesc([localTx, ...prev]));
            }
            enqueueOfflineMutation({
              kind: 'create',
              txType,
              payload: localTx,
              targetId: localTx.id,
            });
          } else {
            const localTx: Transaction = {
              ...plan.payload,
              id: txId,
              type: txType,
            };
            if (isIncome) {
              setIncomes((prev) => prev.map((tx) => (tx.id === txId ? localTx : tx)));
            } else {
              setExpenses((prev) => prev.map((tx) => (tx.id === txId ? localTx : tx)));
            }
            enqueueOfflineMutation({
              kind: 'update',
              txType,
              payload: localTx,
              targetId: txId,
            });
          }
          setIsDatabaseConnected(false);
          if (!silent) {
            showToastRef.current(OFFLINE_SAVED_TOAST_MESSAGE, 'info');
          }
          return true;
        };

        if (
          (typeof navigator !== 'undefined' && navigator.onLine === false) ||
          (plan.kind === 'update_existing' && !isServerObjectId(txId))
        ) {
          return applyOfflineUpdate();
        }

        try {
          if (plan.kind === 'create_concrete') {
            const { response, bodyText, parsedBody } = await api.createTransaction(
              plan.payload,
              isIncome
            );

            if (response.ok && typeof parsedBody === 'object' && parsedBody !== null) {
              const savedTx = normalizeServerTransaction(
                parsedBody as Record<string, unknown>,
                txType,
                plan.payload.id
              );
              if (isIncome) {
                setIncomes((prev) => sortTransactionsByDateDesc([savedTx, ...prev]));
              } else {
                setExpenses((prev) => sortTransactionsByDateDesc([savedTx, ...prev]));
              }
              showUpdateSuccessToast(savedTx);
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
              txType,
              txId
            );
            if (isIncome) {
              setIncomes((prev) => prev.map((tx) => (tx.id === txId ? savedTx : tx)));
            } else {
              setExpenses((prev) => prev.map((tx) => (tx.id === txId ? savedTx : tx)));
            }
            showUpdateSuccessToast(savedTx);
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
          if (isOfflineNetworkError(error)) {
            return applyOfflineUpdate();
          }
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

  handleUpdateTransactionRef.current = handleUpdateTransaction;

  // Marca automaticamente como paga/recebida qualquer receita cujo vencimento seja HOJE
  useEffect(() => {
    if (!token || token === 'local-offline-mode' || isLoading || incomes.length === 0) return;

    const dueToday = getIncomesDueTodayToAutoPay(incomes);
    const getCanonicalAutoPayKey = (occ: Transaction) => {
      const root = isSeriesLinkRecurrence(occ.recurrence)
        ? occ.recurrence!
        : occ.id.split('__')[0];
      return `${root}|${occ.date}`;
    };
    const pendingToAutoPay = dueToday.filter((occ) => {
      const key = `${getTransactionKey(occ)}|${occ.date}`;
      const canonicalKey = getCanonicalAutoPayKey(occ);
      return (
        !autoPaidTodayKeysRef.current.has(key) &&
        !autoPaidTodayKeysRef.current.has(canonicalKey)
      );
    });

    if (pendingToAutoPay.length === 0) return;

    pendingToAutoPay.forEach((occ) => {
      autoPaidTodayKeysRef.current.add(`${getTransactionKey(occ)}|${occ.date}`);
      autoPaidTodayKeysRef.current.add(getCanonicalAutoPayKey(occ));
    });

    const activeToken = token;
    void (async () => {
      const succeeded: Transaction[] = [];
      for (const occ of pendingToAutoPay) {
        const key = `${getTransactionKey(occ)}|${occ.date}`;
        const canonicalKey = getCanonicalAutoPayKey(occ);
        if (!isMountedRef.current || tokenRef.current !== activeToken) {
          autoPaidTodayKeysRef.current.delete(key);
          autoPaidTodayKeysRef.current.delete(canonicalKey);
          continue;
        }
        const ok = await handleUpdateTransaction({ ...occ, isPaid: true }, { silent: true });
        if (ok) {
          succeeded.push(occ);
        } else {
          autoPaidTodayKeysRef.current.delete(key);
          autoPaidTodayKeysRef.current.delete(canonicalKey);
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

  const executePostponeTransaction = useCallback(
    async (tx: Transaction, monthsDelta = 1): Promise<{ ok: boolean; nextDate: string }> => {
      const plan = buildPostponeTransactionPlan(tx, monthsDelta);
      if (plan.update) {
        const updatedOk = await handleUpdateTransaction(plan.update, { silent: true });
        if (!updatedOk) return { ok: false, nextDate: plan.nextDate };
      }
      if (plan.create) {
        const createdOk = await handleSaveTransaction(plan.create, { silent: true });
        if (!createdOk) return { ok: false, nextDate: plan.nextDate };
      }
      return { ok: true, nextDate: plan.nextDate };
    },
    [handleUpdateTransaction, handleSaveTransaction]
  );

  const handlePostponeToNextMonth = useCallback(
    async (tx: Transaction): Promise<boolean> => {
      const { ok, nextDate } = await executePostponeTransaction(tx, 1);
      if (ok) {
        const targetLabel = formatMonthShortYear(nextDate);
        showToastRef.current(
          `"${tx.description}" adiada para ${targetLabel}!`,
          'success'
        );
      } else {
        showToastRef.current('Não foi possível adiar a fatura. Tente novamente.', 'error');
      }
      return ok;
    },
    [executePostponeTransaction]
  );

  // Adia automaticamente faturas vencidas conforme a preferência configurada pelo usuário
  useEffect(() => {
    if (
      !token ||
      token === 'local-offline-mode' ||
      isLoading ||
      autoPostponeOverdue === 'off' ||
      expenses.length === 0
    ) {
      return;
    }

    const candidates = getExpensesToAutoPostpone(
      expenses,
      autoPostponeOverdue,
      autoPostponeAfterDays
    );
    const pendingCandidates = candidates.filter(({ tx }) => {
      const attemptKey = `${getTransactionKey(tx)}|${tx.date}|${autoPostponeOverdue}|${autoPostponeAfterDays}`;
      return !autoPostponedKeysRef.current.has(attemptKey);
    });

    if (pendingCandidates.length === 0) return;

    pendingCandidates.forEach(({ tx }) => {
      const attemptKey = `${getTransactionKey(tx)}|${tx.date}|${autoPostponeOverdue}|${autoPostponeAfterDays}`;
      autoPostponedKeysRef.current.add(attemptKey);
    });

    const activeToken = token;
    void (async () => {
      let movedCount = 0;
      let lastTx: Transaction | null = null;
      let lastNextDate = '';

      for (const { tx, monthsDelta } of pendingCandidates) {
        const attemptKey = `${getTransactionKey(tx)}|${tx.date}|${autoPostponeOverdue}|${autoPostponeAfterDays}`;
        if (!isMountedRef.current || tokenRef.current !== activeToken) {
          autoPostponedKeysRef.current.delete(attemptKey);
          continue;
        }
        const { ok, nextDate } = await executePostponeTransaction(tx, monthsDelta);
        if (ok) {
          movedCount += 1;
          lastTx = tx;
          lastNextDate = nextDate;
        } else {
          autoPostponedKeysRef.current.delete(attemptKey);
        }
      }

      if (isMountedRef.current && tokenRef.current === activeToken && movedCount > 0) {
        const targetLabel = formatMonthShortYear(lastNextDate);
        if (movedCount === 1 && lastTx) {
          showToastRef.current(
            `Fatura "${lastTx.description}" adiada automaticamente para ${targetLabel}!`,
            'info'
          );
        } else {
          showToastRef.current(
            `${movedCount} faturas vencidas adiadas automaticamente para ${targetLabel}!`,
            'info'
          );
        }
      }
    })();
  }, [expenses, isLoading, token, autoPostponeOverdue, autoPostponeAfterDays, executePostponeTransaction]);

  const handleBulkPostponeToNextMonth = useCallback(
    async (keysOrIds: string[]): Promise<void> => {
      const targets = selectTransactionsByKeysOrIds(
        filteredTransactionsRef.current,
        keysOrIds
      ).filter((item) => item.type !== 'income' && !item.isPaid);

      if (targets.length === 0) {
        showToastRef.current('Nenhuma fatura pendente selecionada para adiar.', 'info');
        return;
      }

      let movedCount = 0;
      let lastNextDate = '';
      for (const item of targets) {
        const { ok, nextDate } = await executePostponeTransaction(item, 1);
        if (ok) {
          movedCount += 1;
          lastNextDate = nextDate;
        }
      }

      if (movedCount === 0) {
        showToastRef.current('Não foi possível adiar as faturas selecionadas.', 'error');
      } else if (movedCount === 1) {
        showToastRef.current(
          `1 fatura adiada para ${formatMonthShortYear(lastNextDate)}!`,
          'success'
        );
      } else {
        showToastRef.current(
          `${movedCount} faturas adiadas para ${formatMonthShortYear(lastNextDate)}!`,
          'success'
        );
      }
    },
    [executePostponeTransaction]
  );

  // Adia automaticamente faturas vencidas conforme a preferência configurada pelo usuário
  useEffect(() => {
    if (
      !token ||
      token === 'local-offline-mode' ||
      isLoading ||
      autoPostponeOverdue === 'off' ||
      expenses.length === 0
    ) {
      return;
    }

    const candidates = getExpensesToAutoPostpone(
      expenses,
      autoPostponeOverdue,
      autoPostponeAfterDays
    );
    const pendingCandidates = candidates.filter(({ tx }) => {
      const attemptKey = `${getTransactionKey(tx)}|${tx.date}|${autoPostponeOverdue}|${autoPostponeAfterDays}`;
      return !autoPostponedKeysRef.current.has(attemptKey);
    });

    if (pendingCandidates.length === 0) return;

    pendingCandidates.forEach(({ tx }) => {
      const attemptKey = `${getTransactionKey(tx)}|${tx.date}|${autoPostponeOverdue}|${autoPostponeAfterDays}`;
      autoPostponedKeysRef.current.add(attemptKey);
    });

    const activeToken = token;
    void (async () => {
      let movedCount = 0;
      let lastTx: Transaction | null = null;
      let lastNextDate = '';

      for (const { tx, monthsDelta } of pendingCandidates) {
        const attemptKey = `${getTransactionKey(tx)}|${tx.date}|${autoPostponeOverdue}|${autoPostponeAfterDays}`;
        if (!isMountedRef.current || tokenRef.current !== activeToken) {
          autoPostponedKeysRef.current.delete(attemptKey);
          continue;
        }
        const { ok, nextDate } = await executePostponeTransaction(tx, monthsDelta);
        if (ok) {
          movedCount += 1;
          lastTx = tx;
          lastNextDate = nextDate;
        } else {
          autoPostponedKeysRef.current.delete(attemptKey);
        }
      }

      if (isMountedRef.current && tokenRef.current === activeToken && movedCount > 0) {
        const targetLabel = formatMonthShortYear(lastNextDate);
        if (movedCount === 1 && lastTx) {
          showToastRef.current(
            `Fatura "${lastTx.description}" adiada automaticamente para ${targetLabel}!`,
            'info'
          );
        } else {
          showToastRef.current(
            `${movedCount} faturas vencidas adiadas automaticamente para ${targetLabel}!`,
            'info'
          );
        }
      }
    })();
  }, [expenses, isLoading, token, autoPostponeOverdue, autoPostponeAfterDays, executePostponeTransaction]);

  const handleDeleteTransaction = useCallback(
    async (id: string) => {
      await withMutationLock(async () => {
        const isIncome = incomesRef.current.some((tx) => tx.id === id);
        const txType: 'income' | 'expense' = isIncome ? 'income' : 'expense';
        const entityLabel = isIncome ? 'Receita' : 'Fatura';
        const existingList = isIncome ? incomesRef.current : expensesRef.current;
        const deletedTx = existingList.find((tx) => tx.id === id);
        const seriesRootId = deletedTx && isSeriesLinkRecurrence(deletedTx.recurrence)
          ? deletedTx.recurrence!
          : id;
        const deletedSeriesItems = existingList.filter(
          (tx) => tx.id === id || tx.id === seriesRootId || tx.recurrence === seriesRootId
        );

        const applyOfflineDelete = (toastMessage = OFFLINE_SAVED_TOAST_MESSAGE, toastType: AppToastType = 'info') => {
          if (isIncome) setIncomes((prev) => removeSeriesItemsById(prev, id));
          else setExpenses((prev) => removeSeriesItemsById(prev, id));

          const payload: Transaction = deletedTx ?? {
            id,
            date: new Date().toISOString().slice(0, 10),
            description: '',
            amount: 0,
            category: 'outros',
            type: txType,
          };

          enqueueOfflineMutation({
            kind: 'delete',
            txType,
            payload,
            targetId: id,
          });
          if (toastType === 'info') {
            setIsDatabaseConnected(false);
          }
          showToastRef.current(toastMessage, toastType);
        };

        if (!isServerObjectId(id)) {
          applyOfflineDelete(`${entityLabel} excluída com sucesso!`, 'success');
          return;
        }

        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
          applyOfflineDelete();
          return;
        }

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
          if (isOfflineNetworkError(error)) {
            applyOfflineDelete();
            return;
          }
          console.error('Backend delete network error:', error);
          showToastRef.current(`Falha de rede ao excluir ${entityLabel.toLowerCase()}.`, 'error');
          return;
        }

        if (isIncome) setIncomes((prev) => removeSeriesItemsById(prev, id));
        else setExpenses((prev) => removeSeriesItemsById(prev, id));

        showToastRef.current(
          `${entityLabel} excluída com sucesso!`,
          'success',
          deletedSeriesItems.length > 0
            ? {
                label: 'Desfazer',
                onClick: () => {
                  const stripVolatile = (item: Transaction): Transaction => {
                    const {
                      originalDate: _od,
                      originalCurrentInstallment: _oci,
                      ...rest
                    } = item;
                    return {
                      ...rest,
                      id: generateClientId('tx'),
                      type: txType,
                      recurrence: isSeriesLinkRecurrence(rest.recurrence)
                        ? undefined
                        : rest.recurrence,
                    };
                  };

                  if (deletedSeriesItems.length === 1) {
                    void handleSaveTransaction(stripVolatile(deletedSeriesItems[0]));
                    return;
                  }

                  // Restaura série completa (pai + ocorrências concretas) re-vinculando ao novo _id do pai
                  void (async () => {
                    const sortedSeries = [...deletedSeriesItems].sort((a, b) =>
                      a.date.localeCompare(b.date)
                    );
                    const baseItem =
                      sortedSeries.find((item) => !isSeriesLinkRecurrence(item.recurrence)) ||
                      sortedSeries[0];
                    const siblings = sortedSeries.filter((item) => item.id !== baseItem.id);

                    const basePayload = stripVolatile(baseItem);
                    const { response, parsedBody } = await api.createTransaction(basePayload, isIncome);
                    if (!response.ok || !parsedBody || typeof parsedBody !== 'object') {
                      showToastRef.current(
                        `Não foi possível desfazer a exclusão da ${entityLabel.toLowerCase()}.`,
                        'error'
                      );
                      return;
                    }
                    const restoredBase = normalizeServerTransaction(
                      parsedBody as Record<string, unknown>,
                      txType,
                      basePayload.id
                    );

                    const restoredSiblings: Transaction[] = [];
                    for (const sib of siblings) {
                      const sibPayload: Transaction = {
                        ...stripVolatile(sib),
                        recurrence: restoredBase.id,
                      };
                      const sibRes = await api.createTransaction(sibPayload, isIncome);
                      if (sibRes.response.ok && sibRes.parsedBody && typeof sibRes.parsedBody === 'object') {
                        restoredSiblings.push(
                          normalizeServerTransaction(
                            sibRes.parsedBody as Record<string, unknown>,
                            txType,
                            sibPayload.id
                          )
                        );
                      }
                    }

                    const allRestored = [restoredBase, ...restoredSiblings];
                    if (isIncome) {
                      setIncomes((prev) => sortTransactionsByDateDesc([...allRestored, ...prev]));
                    } else {
                      setExpenses((prev) => sortTransactionsByDateDesc([...allRestored, ...prev]));
                    }
                    showToastRef.current(`${entityLabel} restaurada com sucesso!`, 'success');
                  })();
                },
              }
            : undefined
        );
      });
    },
    [api, handleSaveTransaction, withMutationLock]
  );

  const handleBulkImportTransactions = useCallback(
    async (items: Transaction[]): Promise<boolean> => {
      if (!items || items.length === 0) return false;

      return withMutationLock(async () => {
        const normalized: Transaction[] = items.map((item) => ({
          ...item,
          id: item.id || generateClientId('tx'),
          type: item.type === 'income' ? 'income' : 'expense',
        }));

        const expenseItems = normalized.filter((item) => item.type !== 'income');
        const incomeItems = normalized.filter((item) => item.type === 'income');

        const prevExpenses = expensesRef.current;
        const prevIncomes = incomesRef.current;

        if (expenseItems.length > 0) {
          setExpenses((prev) => sortTransactionsByDateDesc([...expenseItems, ...prev]));
        }
        if (incomeItems.length > 0) {
          setIncomes((prev) => sortTransactionsByDateDesc([...incomeItems, ...prev]));
        }

        const enqueueAllOffline = () => {
          for (const item of expenseItems) {
            enqueueOfflineMutation({
              kind: 'create',
              txType: 'expense',
              payload: item,
              targetId: item.id,
            });
          }
          for (const item of incomeItems) {
            enqueueOfflineMutation({
              kind: 'create',
              txType: 'income',
              payload: item,
              targetId: item.id,
            });
          }
          setIsDatabaseConnected(false);
          showToastRef.current(OFFLINE_SAVED_TOAST_MESSAGE, 'info');
        };

        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
          enqueueAllOffline();
          return true;
        }

        const postBulkBatch = async (batch: Transaction[], isIncome: boolean) => {
          const endpoint = getBulkTransactionEndpoint(isIncome);
          for (let i = 0; i < batch.length; i += BULK_IMPORT_CHUNK_SIZE) {
            const chunk = batch.slice(i, i + BULK_IMPORT_CHUNK_SIZE).map((tx) => {
              const {
                id: _id,
                originalDate: _od,
                originalCurrentInstallment: _oci,
                ...rest
              } = tx;
              return rest;
            });
            const result = await api.fetchJson(endpoint, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ items: chunk }),
            });
            if (!result.response.ok) {
              return result;
            }
          }
          return null;
        };

        try {
          const [expErr, incErr] = await Promise.all([
            expenseItems.length > 0 ? postBulkBatch(expenseItems, false) : Promise.resolve(null),
            incomeItems.length > 0 ? postBulkBatch(incomeItems, true) : Promise.resolve(null),
          ]);

          const failedResult = expErr || incErr;
          if (failedResult) {
            setExpenses(prevExpenses);
            setIncomes(prevIncomes);
            if (!isAuthErrorStatus(failedResult.response.status)) {
              showToastRef.current(
                `Falha ao importar lançamentos: ${extractApiErrorMessage(
                  failedResult.response,
                  failedResult.parsedBody
                )}`,
                'error'
              );
            }
            return false;
          }

          await refreshTransactionsAndIncomes({
            expenses: expenseItems.length > 0,
            incomes: incomeItems.length > 0,
            silent: false,
          });

          const count = normalized.length;
          showToastRef.current(
            `${count} ${count === 1 ? 'lançamento importado' : 'lançamentos importados'} com sucesso!`,
            'success'
          );
          return true;
        } catch (error) {
          if (isOfflineNetworkError(error)) {
            enqueueAllOffline();
            return true;
          }
          setExpenses(prevExpenses);
          setIncomes(prevIncomes);
          console.error('Failed to bulk import transactions:', error);
          showToastRef.current(
            `Falha de rede ao importar lançamentos: ${
              error instanceof Error ? error.message : String(error)
            }`,
            'error'
          );
          return false;
        }
      });
    },
    [api, refreshTransactionsAndIncomes, withMutationLock]
  );

  const handleBulkDelete = useCallback(
    async (ids: string[]) => {
      await withMutationLock(async () => {
        const uniqueRawIds = deduplicateRawIds(ids);
        const incomeIds = uniqueRawIds.filter((id) => incomesRef.current.some((tx) => tx.id === id));
        const expenseIds = uniqueRawIds.filter((id) => !incomeIds.includes(id));

        const OBJECT_ID_RE = /^[a-f\d]{24}$/i;
        const remoteExpenseIds = expenseIds.filter((id) => OBJECT_ID_RE.test(id));
        const remoteIncomeIds = incomeIds.filter((id) => OBJECT_ID_RE.test(id));

        try {
          const [expRes, incRes] = await Promise.all([
            remoteExpenseIds.length > 0
              ? api.bulkDeleteTransactions(remoteExpenseIds, false)
              : Promise.resolve(null),
            remoteIncomeIds.length > 0
              ? api.bulkDeleteTransactions(remoteIncomeIds, true)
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

        // Purga da fila offline qualquer mutação pendente dos itens excluídos (impede "ressurreição" no sync)
        if (expenseIds.length > 0) {
          removeOfflineMutationsByTargetIds(expenseIds, 'expense');
          setExpenses((prev) => removeSeriesItemsByIds(prev, expenseIds));
        }
        if (incomeIds.length > 0) {
          removeOfflineMutationsByTargetIds(incomeIds, 'income');
          setIncomes((prev) => removeSeriesItemsByIds(prev, incomeIds));
        }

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
    showToastRef: payoffShowToastRef,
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

  const safeCashAdjustment = Number.isFinite(cashBalanceAdjustment)
    ? Number(cashBalanceAdjustment.toFixed(2))
    : 0;

  // Saldo restante acumulado dos meses anteriores + ajuste manual de saldo inicial/reconciliação
  const previousMonthsCarryover = useMemo(() => {
    const { start } = getPeriodRange(
      selectedMonth,
      selectedYear,
      viewMode,
      customStartDate,
      customEndDate
    );
    const rawCarryover = calculatePreviousMonthsCarryover(incomes, expenses, start).carryover;
    return Number((rawCarryover + safeCashAdjustment).toFixed(2));
  }, [incomes, expenses, selectedMonth, selectedYear, viewMode, customStartDate, customEndDate, safeCashAdjustment]);

  // Receitas do período somadas ao saldo restante dos meses passados (usado no Dashboard)
  const dashboardIncomeWithCarryover = Number(
    (currentMonthIncome + previousMonthsCarryover).toFixed(2)
  );
  const dashboardBalanceWithCarryover = Number(
    (dashboardIncomeWithCarryover - currentMonthExpense).toFixed(2)
  );

  // Caixa calculado exclusivamente pelos lançamentos (receitas vencidas/recebidas - faturas pagas)
  const calculatedCashBalance = useMemo(
    () => calculateCurrentCashBalance(incomes, expenses),
    [incomes, expenses]
  );

  // Caixa atual efetivo exibido no app (calculado + ajuste manual definido pelo usuário)
  const currentCashBalance = Number((calculatedCashBalance + safeCashAdjustment).toFixed(2));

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
    handlePostponeToNextMonth,
    handleBulkPostponeToNextMonth,
    handleDuplicateTransaction,
    handleDeleteTransaction,
    handleBulkImportTransactions,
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
    calculatedCashBalance,
    currentCashBalance,
    previousMonthsAverageExpense,
  };
}
