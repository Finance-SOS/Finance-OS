import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Transaction } from '../types';
import {
  expandAndDeduplicateOccurrences,
  setDayInDateString,
  getDayFromDateString,
  didVirtualOccurrenceDayChange,
  isIncomeDue,
  getTransactionKey,
  calculatePreviousMonthsCarryover,
  calculateCurrentCashBalance,
  getIncomesDueTodayToAutoPay,
  getInstallmentPayoffSummary,
} from '../lib/dateUtils';
import { formatCurrency } from '../lib/utils';
import { renameFolderOnServer, deleteFolderOnServer } from '../lib/folders';
import { generateClientId, getUserScopedStorageKey } from '../lib/session';
import { ViewMode } from '../components/Header';

export interface PayoffInstallmentOptions {
  mode: 'single' | 'all_installments';
  payoffDate: string;
  payoffAmount: number;
}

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

const MONGO_OBJECT_ID_RE = /^[a-fA-F0-9]{24}$/;

function isSeriesId(rec: string | undefined): rec is string {
  if (!rec) return false;
  const trimmed = rec.trim();
  return MONGO_OBJECT_ID_RE.test(trimmed) || trimmed.startsWith('series:');
}

function getPeriodRange(
  selectedMonth: number,
  selectedYear: number,
  viewMode: ViewMode,
  customStartDate: string,
  customEndDate: string
): { start: Date; end: Date } {
  let start: Date;
  let end: Date;

  if (viewMode === 'month') {
    start = new Date(selectedYear, selectedMonth, 1, 0, 0, 0, 0);
    end = new Date(selectedYear, selectedMonth + 1, 0, 23, 59, 59, 999);
  } else if (viewMode === '7days') {
    end = new Date();
    end.setHours(23, 59, 59, 999);
    start = new Date();
    start.setDate(start.getDate() - 7);
    start.setHours(0, 0, 0, 0);
  } else if (viewMode === '30days') {
    end = new Date();
    end.setHours(23, 59, 59, 999);
    start = new Date();
    start.setDate(start.getDate() - 30);
    start.setHours(0, 0, 0, 0);
  } else {
    start = customStartDate ? new Date(`${customStartDate}T00:00:00`) : new Date(selectedYear, selectedMonth, 1);
    end = customEndDate ? new Date(`${customEndDate}T23:59:59`) : new Date(selectedYear, selectedMonth + 1, 0, 23, 59, 59);
    if (isNaN(start.getTime())) start = new Date(selectedYear, selectedMonth, 1, 0, 0, 0, 0);
    if (isNaN(end.getTime())) end = new Date(selectedYear, selectedMonth + 1, 0, 23, 59, 59, 999);
    if (start > end) {
      const tmp = start;
      start = end;
      end = tmp;
    }
  }

  return { start, end };
}

function buildFilteredOccurrences(
  items: Transaction[],
  selectedMonth: number,
  selectedYear: number,
  viewMode: ViewMode,
  customStartDate: string,
  customEndDate: string
): Transaction[] {
  const { start, end } = getPeriodRange(selectedMonth, selectedYear, viewMode, customStartDate, customEndDate);
  const result = expandAndDeduplicateOccurrences(items, start, end);
  return result.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}

function normalizeServerTransaction(raw: Record<string, unknown>, type: 'expense' | 'income', fallbackId?: string): Transaction {
  const id = String(raw.id || raw._id || fallbackId || '');
  return {
    ...(raw as unknown as Transaction),
    type,
    id,
  };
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

  const [expenses, setExpenses] = useState<Transaction[]>(() => {
    try {
      const key = getUserScopedStorageKey('cached_transactions');
      const s = localStorage.getItem(key);
      if (!s) return [];
      const parsed = JSON.parse(s);
      return Array.isArray(parsed) ? parsed.filter((t: Transaction) => t.type !== 'income') : [];
    } catch {
      return [];
    }
  });

  const [incomes, setIncomes] = useState<Transaction[]>(() => {
    try {
      const key = getUserScopedStorageKey('cached_incomes');
      const s = localStorage.getItem(key);
      if (!s) return [];
      const parsed = JSON.parse(s);
      return Array.isArray(parsed)
        ? parsed.map((t: Transaction) => ({ ...t, type: 'income' as const }))
        : [];
    } catch {
      return [];
    }
  });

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

  const fetchJson = useCallback(async (input: RequestInfo | URL, init?: RequestInit) => {
    const headers: Record<string, string> = {
      ...(init?.headers as Record<string, string>),
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const doFetch = () =>
      fetch(input, {
        cache: 'no-store',
        ...init,
        headers,
      });

    let response = await doFetch();
    // 503 indica falha transitória antes de qualquer escrita (cold start / reconexão do MongoDB): tenta 1x novamente
    if (response.status === 503) {
      await new Promise((resolve) => setTimeout(resolve, 600));
      response = await doFetch();
    }

    if (response.status === 401 || response.status === 403) {
      onSessionExpiredRef.current();
      showToastRef.current('Sua sessão expirou no servidor. Faça login novamente.', 'error');
    }

    const contentType = response.headers.get('content-type') || '';
    const bodyText = await response.text();
    let parsedBody: unknown = bodyText;
    if (contentType.includes('application/json') && bodyText) {
      try {
        parsedBody = JSON.parse(bodyText);
      } catch {
        parsedBody = bodyText;
      }
    }

    return { response, bodyText, parsedBody };
  }, [token]);

  const refreshTransactionsAndIncomes = useCallback(
    async (
      targets: { expenses?: boolean; incomes?: boolean; silent?: boolean } = {}
    ): Promise<boolean> => {
      const { expenses: shouldFetchExpenses = true, incomes: shouldFetchIncomes = true, silent = true } = targets;
      if (!token || token === 'local-offline-mode') return false;
      if (!shouldFetchExpenses && !shouldFetchIncomes) return true;
      if (silent && inFlightMutationsRef.current > 0) return false;

      const expKey = getUserScopedStorageKey('cached_transactions');
      const incKey = getUserScopedStorageKey('cached_incomes');
      const authHeaders = { Authorization: `Bearer ${token}` };

      const fetchWith503Retry = async (url: string) => {
        let res = await fetch(url, { headers: authHeaders, cache: 'no-store' });
        if (res.status === 503) {
          await new Promise((resolve) => setTimeout(resolve, 600));
          res = await fetch(url, { headers: authHeaders, cache: 'no-store' });
        }
        return res;
      };

      try {
        const [incRes, txRes] = await Promise.all([
          shouldFetchIncomes ? fetchWith503Retry('/api/incomes') : Promise.resolve(null),
          shouldFetchExpenses ? fetchWith503Retry('/api/transactions') : Promise.resolve(null),
        ]);

        if (
          txRes?.status === 401 ||
          txRes?.status === 403 ||
          incRes?.status === 401 ||
          incRes?.status === 403
        ) {
          onSessionExpiredRef.current();
          if (!silent) {
            showToastRef.current('Sua sessão expirou no servidor. Faça login novamente.', 'error');
          }
          return false;
        }

        if (txRes?.status === 429 || incRes?.status === 429) {
          console.warn('API rate limit hit (429). Aguarde alguns instantes.');
          return false;
        }

        const [txText, incText] = await Promise.all([
          txRes ? txRes.text() : Promise.resolve(''),
          incRes ? incRes.text() : Promise.resolve(''),
        ]);

        // Não sobrescreve estado otimista caso o usuário tenha iniciado uma edição enquanto o GET estava em voo
        if (silent && inFlightMutationsRef.current > 0) {
          return false;
        }

        const anyOk = Boolean((txRes && txRes.ok) || (incRes && incRes.ok));
        if (anyOk) {
          setIsDatabaseConnected(true);
          localStorage.setItem('db_online', 'true');

          if (txRes?.ok) {
            try {
              const data = JSON.parse(txText);
              if (Array.isArray(data)) {
                const mapped = data
                  .filter((d: Record<string, unknown>) => d.type !== 'income')
                  .map((d: Record<string, unknown>) => normalizeServerTransaction(d, 'expense'));
                setExpenses(mapped);
                localStorage.setItem(expKey, JSON.stringify(mapped));
              }
            } catch {
              console.error('Failed to parse transactions JSON:', txText.slice(0, 200));
            }
          }

          if (incRes?.ok) {
            try {
              const data = JSON.parse(incText);
              if (Array.isArray(data)) {
                const mapped = data.map((d: Record<string, unknown>) =>
                  normalizeServerTransaction(d, 'income')
                );
                setIncomes(mapped);
                localStorage.setItem(incKey, JSON.stringify(mapped));
              }
            } catch {
              console.error('Failed to parse incomes JSON:', incText.slice(0, 200));
            }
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

  const transactions = useMemo(() => {
    return [...expenses, ...incomes].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
  }, [expenses, incomes]);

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

  const filteredTransactionsRef = useRef(filteredTransactions);
  filteredTransactionsRef.current = filteredTransactions;

  const handleSaveTransaction = useCallback(async (tx: Transaction): Promise<boolean> => {
    return withMutationLock(async () => {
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
        const savedTx = normalizeServerTransaction(
          parsedBody as Record<string, unknown>,
          isIncome ? 'income' : 'expense',
          tx.id
        );

        if (isIncome) {
          setIncomes((prev) => [savedTx, ...prev].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
        } else {
          setExpenses((prev) => [savedTx, ...prev].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
        }
        showToastRef.current(`${entityLabel} adicionada com sucesso!`, 'success');
        return true;
      }

      const serverSnippet = bodyText.slice(0, 180).replace(/\s+/g, ' ').trim();
      console.error(`POST ${endpoint} failed:`, response.status, response.statusText, serverSnippet);
      if (response.status === 401 || response.status === 403) {
        showToastRef.current('Acesso negado. Faça login novamente.', 'error');
        return false;
      }
      if (response.status === 503) {
        showToastRef.current('Banco de dados indisponível no momento. Tente novamente.', 'error');
        return false;
      }
      const errMsg =
        typeof parsedBody === 'object' && parsedBody !== null && 'error' in parsedBody
          ? String((parsedBody as { error?: string }).error)
          : `HTTP ${response.status}`;
      showToastRef.current(`Falha ao salvar: ${errMsg}`, 'error');
      return false;
    } catch (error) {
      console.error(`Failed to save ${entityLabel.toLowerCase()}:`, error);
      showToastRef.current(`Falha de rede ao salvar: ${error instanceof Error ? error.message : String(error)}`, 'error');
      return false;
    }
    });
  }, [fetchJson, withMutationLock]);

  const handleUpdateTransaction = useCallback(async (
    updatedTx: Transaction,
    options: { silent?: boolean } = {}
  ): Promise<boolean> => {
    return withMutationLock(async () => {
    const { silent = false } = options;
    const txId = updatedTx.id;
    const existsInIncomes = incomesRef.current.some((i) => i.id === txId);
    const isIncome = updatedTx.type === 'income' || existsInIncomes;
    const baseEndpoint = isIncome ? '/api/incomes' : '/api/transactions';
    const entityLabel = isIncome ? 'Receita' : 'Fatura';

    try {
      let payloadTx: Transaction = { ...updatedTx };

      if (payloadTx.originalDate && payloadTx.originalDate !== payloadTx.date) {
        const newDay = getDayFromDateString(payloadTx.date);
        const dayChanged = didVirtualOccurrenceDayChange(
          payloadTx.originalDate,
          payloadTx.date,
          payloadTx.recurrence
        );

        if (!dayChanged) {
          const parentSeriesId = isSeriesId(payloadTx.recurrence) ? payloadTx.recurrence : payloadTx.id;

          const { originalDate: _od, originalCurrentInstallment: _oci, ...rest } = payloadTx;
          const concreteTx: Transaction = {
            ...rest,
            type: isIncome ? 'income' : 'expense',
            id: generateClientId('tx'),
            recurrence: parentSeriesId,
          };

          const { response, bodyText, parsedBody } = await fetchJson(baseEndpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(concreteTx),
          });

          if (response.ok && typeof parsedBody === 'object' && parsedBody !== null) {
            const savedTx = normalizeServerTransaction(
              parsedBody as Record<string, unknown>,
              isIncome ? 'income' : 'expense',
              concreteTx.id
            );
            if (isIncome) {
              setIncomes((prev) => [savedTx, ...prev].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
            } else {
              setExpenses((prev) => [savedTx, ...prev].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
            }
            if (!silent) showToastRef.current(`${entityLabel} atualizada com sucesso!`, 'success');
            return true;
          }

          const serverSnippet = bodyText.slice(0, 180).replace(/\s+/g, ' ').trim();
          if (!silent) showToastRef.current(`Falha ao salvar: ${serverSnippet}`, 'error');
          return false;
        }

        // Quando o dia de vencimento mudou na projeção virtual, atualiza o dia na base preservando o isPaid original da base
        const existingList = isIncome ? incomesRef.current : expensesRef.current;
        const baseTx = existingList.find((t) => t.id === txId);
        const { originalDate, originalCurrentInstallment, ...rest } = payloadTx;
        payloadTx = {
          ...rest,
          date: setDayInDateString(originalDate, newDay),
          currentInstallment: originalCurrentInstallment || baseTx?.currentInstallment || payloadTx.currentInstallment,
          isPaid: baseTx ? baseTx.isPaid : rest.isPaid,
        };
      }

      const { response, bodyText, parsedBody } = await fetchJson(`${baseEndpoint}/${encodeURIComponent(txId)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payloadTx, type: isIncome ? 'income' : 'expense' }),
      });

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

      const serverSnippet = bodyText.slice(0, 180).replace(/\s+/g, ' ').trim();
      console.error(`PUT ${baseEndpoint} failed:`, response.status, response.statusText, serverSnippet);
      if (response.status === 401 || response.status === 403) {
        if (!silent) showToastRef.current('Acesso negado. Faça login novamente.', 'error');
        return false;
      }
      if (response.status === 503) {
        if (!silent) showToastRef.current('Banco de dados indisponível no momento.', 'error');
        return false;
      }
      const errMsg =
        typeof parsedBody === 'object' && parsedBody !== null && 'error' in parsedBody
          ? String((parsedBody as { error?: string }).error)
          : `HTTP ${response.status}`;
      if (!silent) showToastRef.current(`Falha ao atualizar: ${errMsg}`, 'error');
      return false;
    } catch (error) {
      console.error(`Failed to update ${entityLabel.toLowerCase()}:`, error);
      if (!silent) {
        showToastRef.current(`Falha de rede ao atualizar: ${error instanceof Error ? error.message : String(error)}`, 'error');
      }
      return false;
    }
    });
  }, [fetchJson, withMutationLock]);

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

  const handleDuplicateTransaction = useCallback(async (tx: Transaction) => {
    const {
      id: _id,
      originalDate: _od,
      originalCurrentInstallment: _oci,
      ...rest
    } = tx;
    const duplicatedTx: Transaction = {
      ...rest,
      id: generateClientId('tx'),
      description: `${tx.description} (Cópia)`,
    };
    await handleSaveTransaction(duplicatedTx);
  }, [handleSaveTransaction]);

  const handleDeleteTransaction = useCallback(async (id: string) => {
    await withMutationLock(async () => {
    const isIncome = incomesRef.current.some((tx) => tx.id === id);
    const baseEndpoint = isIncome ? '/api/incomes' : '/api/transactions';
    const entityLabel = isIncome ? 'Receita' : 'Fatura';

    try {
      const { response } = await fetchJson(`${baseEndpoint}/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        if (response.status !== 401 && response.status !== 403) {
          showToastRef.current(`Não foi possível excluir a ${entityLabel.toLowerCase()} no servidor.`, 'error');
        }
        return;
      }
    } catch (error) {
      console.error('Backend delete network error:', error);
      showToastRef.current(`Falha de rede ao excluir ${entityLabel.toLowerCase()}.`, 'error');
      return;
    }

    const removeItem = (prev: Transaction[]) => {
      const txToDelete = prev.find((tx) => tx.id === id);
      if (!txToDelete) return prev.filter((tx) => tx.id !== id);
      const rec = txToDelete.recurrence;
      const baseId = isSeriesId(rec) ? rec : txToDelete.id;
      return prev.filter((tx) => tx.id !== id && tx.id !== baseId && tx.recurrence !== baseId);
    };

    if (isIncome) setIncomes(removeItem);
    else setExpenses(removeItem);
    showToastRef.current(`${entityLabel} excluída com sucesso!`, 'success');
    });
  }, [fetchJson, withMutationLock]);

  const handleBulkDelete = useCallback(async (ids: string[]) => {
    await withMutationLock(async () => {
    // Aceita tanto IDs puros quanto chaves compostas (`id__date`) e deduplica para o backend
    const uniqueRawIds = Array.from(new Set(ids.map((k) => k.split('__')[0])));
    const incomeIds = uniqueRawIds.filter((id) => incomesRef.current.some((tx) => tx.id === id));
    const expenseIds = uniqueRawIds.filter((id) => !incomeIds.includes(id));

    try {
      const [expRes, incRes] = await Promise.all([
        expenseIds.length > 0
          ? fetchJson('/api/transactions/bulk', {
              method: 'DELETE',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ ids: expenseIds }),
            })
          : Promise.resolve(null),
        incomeIds.length > 0
          ? fetchJson('/api/incomes/bulk', {
              method: 'DELETE',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ ids: incomeIds }),
            })
          : Promise.resolve(null),
      ]);

      const expFailed = expRes && !expRes.response.ok;
      const incFailed = incRes && !incRes.response.ok;
      if (expFailed || incFailed) {
        const status = expFailed ? expRes.response.status : incRes?.response.status;
        if (status !== 401 && status !== 403) {
          showToastRef.current('Falha ao excluir itens selecionados no servidor.', 'error');
        }
        return;
      }
    } catch (error) {
      console.error('Backend bulk delete error:', error);
      showToastRef.current('Falha de rede ao excluir itens selecionados.', 'error');
      return;
    }

    const filterBatch = (prev: Transaction[], batchIds: string[]) => {
      if (batchIds.length === 0) return prev;
      const txsToDelete = prev.filter((tx) => batchIds.includes(tx.id));
      const baseIds = new Set(
        txsToDelete.map((tx) => (isSeriesId(tx.recurrence) ? tx.recurrence : tx.id))
      );
      const idsSet = new Set(batchIds);
      return prev.filter(
        (tx) => !idsSet.has(tx.id) && !baseIds.has(tx.id) && !(tx.recurrence && baseIds.has(tx.recurrence))
      );
    };

    if (expenseIds.length > 0) setExpenses((prev) => filterBatch(prev, expenseIds));
    if (incomeIds.length > 0) setIncomes((prev) => filterBatch(prev, incomeIds));

    const label = incomeIds.length > 0 && expenseIds.length === 0 ? 'receitas' : 'faturas';
    showToastRef.current(`${uniqueRawIds.length} ${label} excluídas com sucesso!`, 'success');
    });
  }, [fetchJson, withMutationLock]);

  const handleBulkUpdate = useCallback(async (keysOrIds: string[], updates: Partial<Transaction>) => {
    await withMutationLock(async () => {
    try {
      const selectedSet = new Set(keysOrIds);
      const txsToUpdate = filteredTransactionsRef.current.filter(
        (t) => selectedSet.has(getTransactionKey(t)) || selectedSet.has(t.id)
      );
      const virtualItems = txsToUpdate.filter((t) => t.originalDate && t.originalDate !== t.date);
      const concreteExpenses = txsToUpdate.filter((t) => (!t.originalDate || t.originalDate === t.date) && t.type !== 'income');
      const concreteIncomes = txsToUpdate.filter((t) => (!t.originalDate || t.originalDate === t.date) && t.type === 'income');

      const [expRes, incRes] = await Promise.all([
        concreteExpenses.length > 0
          ? fetchJson('/api/transactions/bulk', {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ ids: concreteExpenses.map((t) => t.id), updates }),
            })
          : Promise.resolve(null),
        concreteIncomes.length > 0
          ? fetchJson('/api/incomes/bulk', {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ ids: concreteIncomes.map((t) => t.id), updates }),
            })
          : Promise.resolve(null),
      ]);

      let failedCount = 0;

      if (concreteExpenses.length > 0) {
        if (expRes && expRes.response.ok) {
          const expIdSet = new Set(concreteExpenses.map((t) => t.id));
          setExpenses((prev) => prev.map((tx) => (expIdSet.has(tx.id) ? { ...tx, ...updates } : tx)));
        } else {
          failedCount += concreteExpenses.length;
        }
      }
      if (concreteIncomes.length > 0) {
        if (incRes && incRes.response.ok) {
          const incIdSet = new Set(concreteIncomes.map((t) => t.id));
          setIncomes((prev) => prev.map((tx) => (incIdSet.has(tx.id) ? { ...tx, ...updates } : tx)));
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
        showToastRef.current(`${updatedCount} ${entityPlural} atualizadas (${failedCount} falharam).`, 'error');
      } else {
        showToastRef.current('Falha ao atualizar itens selecionados.', 'error');
      }
    } catch {
      showToastRef.current('Falha ao atualizar itens selecionados.', 'error');
    }
    });
  }, [fetchJson, handleUpdateTransaction, withMutationLock]);

  const handleBulkChangeDueDay = useCallback(async (keysOrIds: string[], targetDay: number) => {
    const selectedSet = new Set(keysOrIds);
    const txsToChange = filteredTransactionsRef.current.filter(
      (t) => selectedSet.has(getTransactionKey(t)) || selectedSet.has(t.id)
    );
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
      showToastRef.current(`Vencimento alterado para o dia ${dayLabel} em ${successCount} ${entityPlural}!`, 'success');
    } else if (successCount > 0) {
      showToastRef.current(`Vencimento atualizado em ${successCount} de ${txsToChange.length} ${entityPlural}.`, 'error');
    } else {
      showToastRef.current('Não foi possível alterar o vencimento dos itens selecionados.', 'error');
    }
  }, [handleUpdateTransaction]);

  const handlePayoffInstallmentDebt = useCallback(
    async (targetTx: Transaction, options: PayoffInstallmentOptions): Promise<boolean> => {
      return withMutationLock(async () => {
        const summary = getInstallmentPayoffSummary(targetTx, expensesRef.current);
        if (!summary || summary.unpaidCount === 0) {
          showToastRef.current('Esta compra parcelada já está totalmente quitada.', 'error');
          return false;
        }

        try {
          if (options.mode === 'all_installments') {
            const concreteUnpaidIds = summary.unpaidOccurrences
              .filter((o) => !o.originalDate)
              .map((o) => o.id);
            const virtualUnpaid = summary.unpaidOccurrences.filter((o) => Boolean(o.originalDate));

            if (concreteUnpaidIds.length > 0) {
              const { response } = await fetchJson('/api/transactions/bulk', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ids: concreteUnpaidIds, updates: { isPaid: true } }),
              });
              if (!response.ok) {
                if (response.status !== 401 && response.status !== 403) {
                  showToastRef.current('Falha ao quitar parcelas pendentes no servidor.', 'error');
                }
                return false;
              }
            }

            if (virtualUnpaid.length > 0) {
              const items = virtualUnpaid.map((occ) => {
                const { id: _id, originalDate: _od, originalCurrentInstallment: _oci, ...rest } = occ;
                return {
                  ...rest,
                  type: 'expense' as const,
                  isFixed: false,
                  isPaid: true,
                  recurrence: summary.seriesId,
                };
              });
              const { response } = await fetchJson('/api/transactions/bulk', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ items }),
              });
              if (!response.ok) {
                if (response.status !== 401 && response.status !== 403) {
                  showToastRef.current('Falha ao registrar parcelas quitadas no servidor.', 'error');
                }
                return false;
              }
            }

            await refreshTransactionsAndIncomes({ expenses: true, incomes: false, silent: false });
            showToastRef.current(
              `Dívida quitada! ${summary.unpaidCount} ${summary.unpaidCount === 1 ? 'parcela marcada' : 'parcelas marcadas'} como paga.`,
              'success'
            );
            return true;
          }

          // Modo 'single': quitação consolidada em pagamento único na data escolhida (encerra parcelas futuras)
          const payoffAmount = Number(Number(options.payoffAmount).toFixed(2));
          if (!Number.isFinite(payoffAmount) || payoffAmount <= 0 || !options.payoffDate) {
            showToastRef.current('Informe uma data e um valor válidos para a quitação.', 'error');
            return false;
          }

          const { baseTx, seriesRecords, paidCount, unpaidCount, remainingAmount } = summary;
          const baseDesc = baseTx.description.replace(/\s*\(Quitação[^)]*\)\s*$/i, '').trim() || 'Compra parcelada';
          const settledDesc = `${baseDesc}${unpaidCount > 1 ? ` (Quitação ${unpaidCount}x)` : ' (Quitação)'}`.slice(0, 200);
          const discount = Number(Math.max(0, remainingAmount - payoffAmount).toFixed(2));

          const settlementPayload = {
            description: settledDesc,
            amount: payoffAmount,
            totalAmount: payoffAmount,
            currentInstallment: 1,
            totalInstallments: 1,
            type: 'expense' as const,
            category: baseTx.category,
            date: options.payoffDate,
            isFixed: false,
            isPaid: true,
            recurrence: '',
            account: baseTx.account || '',
            group: baseTx.group || '',
            attachment: baseTx.attachment || '',
          };

          if (paidCount === 0) {
            if (seriesRecords.length === 1) {
              const { response } = await fetchJson(`/api/transactions/${encodeURIComponent(baseTx.id)}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(settlementPayload),
              });
              if (!response.ok) {
                if (response.status !== 401 && response.status !== 403) {
                  showToastRef.current('Não foi possível quitar a dívida no servidor.', 'error');
                }
                return false;
              }
            } else {
              const delRes = await fetchJson(`/api/transactions/${encodeURIComponent(baseTx.id)}`, {
                method: 'DELETE',
              });
              if (!delRes.response.ok) {
                if (delRes.response.status !== 401 && delRes.response.status !== 403) {
                  showToastRef.current('Não foi possível encerrar as parcelas anteriores no servidor.', 'error');
                }
                return false;
              }
              const postRes = await fetchJson('/api/transactions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(settlementPayload),
              });
              if (!postRes.response.ok) {
                if (postRes.response.status !== 401 && postRes.response.status !== 403) {
                  showToastRef.current('Falha ao registrar o lançamento de quitação.', 'error');
                }
                return false;
              }
            }
          } else {
            // Preserva histórico das parcelas já pagas desvinculando-as como 'quitado' (não re-expandem nem sofrem cascade delete)
            const paidSiblings = seriesRecords.filter((r) => r.id !== baseTx.id && r.isPaid === true);
            const unpaidSiblings = seriesRecords.filter((r) => r.id !== baseTx.id && !r.isPaid);

            for (const sib of paidSiblings) {
              const res = await fetchJson(`/api/transactions/${encodeURIComponent(sib.id)}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ recurrence: 'quitado' }),
              });
              if (!res.response.ok) {
                if (res.response.status !== 401 && res.response.status !== 403) {
                  showToastRef.current('Falha ao preservar histórico das parcelas pagas.', 'error');
                }
                return false;
              }
            }

            if (baseTx.isPaid) {
              // Desvincula e remove eventuais parcelas concretas não pagas sem acionar cascade no baseTx
              for (const uSib of unpaidSiblings) {
                await fetchJson(`/api/transactions/${encodeURIComponent(uSib.id)}`, {
                  method: 'PUT',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ recurrence: '' }),
                });
                await fetchJson(`/api/transactions/${encodeURIComponent(uSib.id)}`, {
                  method: 'DELETE',
                });
              }

              const baseRes = await fetchJson(`/api/transactions/${encodeURIComponent(baseTx.id)}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ recurrence: 'quitado' }),
              });
              if (!baseRes.response.ok) {
                if (baseRes.response.status !== 401 && baseRes.response.status !== 403) {
                  showToastRef.current('Falha ao encerrar projeções futuras da compra parcelada.', 'error');
                }
                return false;
              }
            } else {
              // baseTx não está paga: remove baseTx e quaisquer irmãs não pagas (as pagas já estão desvinculadas com 'quitado')
              const delRes = await fetchJson(`/api/transactions/${encodeURIComponent(baseTx.id)}`, {
                method: 'DELETE',
              });
              if (!delRes.response.ok) {
                if (delRes.response.status !== 401 && delRes.response.status !== 403) {
                  showToastRef.current('Falha ao encerrar parcelas pendentes no servidor.', 'error');
                }
                return false;
              }
            }

            const postRes = await fetchJson('/api/transactions', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(settlementPayload),
            });
            if (!postRes.response.ok) {
              if (postRes.response.status !== 401 && postRes.response.status !== 403) {
                showToastRef.current('Falha ao registrar o pagamento de quitação.', 'error');
              }
              return false;
            }
          }

          await refreshTransactionsAndIncomes({ expenses: true, incomes: false, silent: false });
          if (discount > 0) {
            showToastRef.current(
              `Dívida quitada! Economia de ${formatCurrency(discount)} nas ${unpaidCount} parcelas restantes.`,
              'success'
            );
          } else {
            showToastRef.current(
              `Dívida quitada! ${unpaidCount} ${unpaidCount === 1 ? 'parcela encerrada' : 'parcelas encerradas'} com sucesso.`,
              'success'
            );
          }
          return true;
        } catch (error) {
          console.error('Failed to payoff installment debt:', error);
          showToastRef.current('Falha de rede ao quitar dívida parcelada.', 'error');
          return false;
        }
      });
    },
    [fetchJson, refreshTransactionsAndIncomes, withMutationLock]
  );

  const handleRenameFolder = useCallback(async (oldName: string, newName: string) => {
    await withMutationLock(async () => {
    const cleanOld = oldName.trim();
    const cleanNew = newName.trim();
    if (!cleanOld || !cleanNew || cleanOld === cleanNew) return;

    const ok = await renameFolderOnServer(cleanOld, cleanNew);
    if (!ok) {
      showToastRef.current('Não foi possível renomear a pasta no servidor.', 'error');
      return;
    }
    setExpenses((prev) => prev.map((tx) => (tx.group === cleanOld ? { ...tx, group: cleanNew } : tx)));
    setIncomes((prev) => prev.map((tx) => (tx.group === cleanOld ? { ...tx, group: cleanNew } : tx)));
    showToastRef.current(`Pasta renomeada para "${cleanNew}"!`, 'success');
    });
  }, [withMutationLock]);

  const handleDeleteFolder = useCallback(async (name: string) => {
    await withMutationLock(async () => {
    const clean = name.trim();
    if (!clean) return;

    const ok = await deleteFolderOnServer(clean);
    if (!ok) {
      showToastRef.current('Não foi possível excluir a pasta no servidor.', 'error');
      return;
    }
    setExpenses((prev) => prev.map((tx) => (tx.group === clean ? { ...tx, group: undefined } : tx)));
    setIncomes((prev) => prev.map((tx) => (tx.group === clean ? { ...tx, group: undefined } : tx)));
    showToastRef.current(`Pasta "${clean}" removida.`, 'success');
    });
  }, [withMutationLock]);

  const currentMonthIncome = useMemo(() => {
    return Number(
      filteredIncomes
        .filter((tx) => isIncomeDue(tx))
        .reduce((acc, tx) => acc + (tx.amount || 0), 0)
        .toFixed(2)
    );
  }, [filteredIncomes]);

  const currentMonthExpense = useMemo(() => {
    return Number(
      filteredExpenses
        .reduce((acc, tx) => acc + (tx.amount || 0), 0)
        .toFixed(2)
    );
  }, [filteredExpenses]);

  const currentMonthBalance = Number((currentMonthIncome - currentMonthExpense).toFixed(2));

  // Saldo restante acumulado dos meses anteriores ao período selecionado (receitas anteriores - faturas anteriores)
  const previousMonthsCarryover = useMemo(() => {
    const { start } = getPeriodRange(selectedMonth, selectedYear, viewMode, customStartDate, customEndDate);
    return calculatePreviousMonthsCarryover(incomes, expenses, start).carryover;
  }, [incomes, expenses, selectedMonth, selectedYear, viewMode, customStartDate, customEndDate]);

  // Receitas do período somadas ao saldo restante dos meses passados (usado no Dashboard)
  const dashboardIncomeWithCarryover = Number((currentMonthIncome + previousMonthsCarryover).toFixed(2));
  const dashboardBalanceWithCarryover = Number((dashboardIncomeWithCarryover - currentMonthExpense).toFixed(2));

  // Caixa atual real: todas as receitas vencidas/recebidas até hoje menos faturas já pagas
  const currentCashBalance = useMemo(() => {
    return calculateCurrentCashBalance(incomes, expenses);
  }, [incomes, expenses]);

  const previousMonthsAverageExpense = useMemo(() => {
    let totalPrevious = 0;
    const monthsToCheck = 3;

    for (let i = 1; i <= monthsToCheck; i++) {
      const mStart = new Date(selectedYear, selectedMonth - i, 1, 0, 0, 0, 0);
      const mEnd = new Date(selectedYear, selectedMonth - i + 1, 0, 23, 59, 59, 999);
      const monthOccurrences = expandAndDeduplicateOccurrences(expenses, mStart, mEnd);
      const monthTotal = monthOccurrences.reduce((sum, tx) => sum + (tx.amount || 0), 0);
      totalPrevious += monthTotal;
    }

    return Number((totalPrevious / monthsToCheck).toFixed(2));
  }, [expenses, selectedMonth, selectedYear]);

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
