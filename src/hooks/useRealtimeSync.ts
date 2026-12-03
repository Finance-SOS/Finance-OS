import { useEffect, useRef, useCallback } from 'react';
import {
  diffSyncVersions,
  fetchSyncVersions,
  type SyncDomain,
  type SyncVersions,
} from '../lib/sync';
import {
  fetchAccountsFromDatabase,
  fetchBudgetsFromDatabase,
  fetchCategoriesFromDatabase,
  fetchPreferencesFromDatabase,
  fetchUserProfileFromDatabase,
  flushPendingSettingsSync,
  hasDirtySettings,
} from '../lib/settings';
import { syncFoldersFromDatabase } from '../lib/folders';
import { fetchNotesFromDatabase } from '../lib/notes';
import { fetchFuturePurchasesFromDatabase } from '../lib/futurePurchases';
import { fetchSavingsGoalsFromDatabase } from '../lib/savingsGoals';
import { flushOfflineQueue, getOfflineQueueCount } from '../lib/offlineQueue';

const POLL_INTERVAL_MS = 10_000;
const MIN_CHECK_GAP_MS = 2_500;
const INITIAL_BASELINE_DELAY_MS = 2_000;
const RATE_LIMIT_BACKOFF_MS = 60_000;

interface UseRealtimeSyncOptions {
  token: string | null;
  onSessionExpired: () => void;
  refreshTransactionsAndIncomes: (targets?: {
    expenses?: boolean;
    incomes?: boolean;
    silent?: boolean;
  }) => Promise<boolean>;
}

/**
 * Motor de sincronização automática entre dispositivos (Desktop <-> Mobile).
 * - Consulta periodicamente o endpoint leve GET /api/sync enquanto a aba está visível.
 * - Verifica imediatamente ao retornar para a aba, focar a janela ou reconectar à internet.
 * - Baixa seletivamente APENAS os domínios que realmente mudaram no banco de dados.
 * - Descarrega alterações locais pendentes com keepalive ao sair ou minimizar o app.
 */
export function useRealtimeSync({
  token,
  onSessionExpired,
  refreshTransactionsAndIncomes,
}: UseRealtimeSyncOptions) {
  const onSessionExpiredRef = useRef(onSessionExpired);
  onSessionExpiredRef.current = onSessionExpired;

  const refreshTxRef = useRef(refreshTransactionsAndIncomes);
  refreshTxRef.current = refreshTransactionsAndIncomes;

  const lastVersionsRef = useRef<SyncVersions | null>(null);
  const syncInFlightRef = useRef(false);
  const lastCheckAtRef = useRef(0);
  const backoffUntilRef = useRef(0);

  const checkAndSync = useCallback(
    async (options: { force?: boolean; pullAllOnFirstCheck?: boolean } = {}) => {
      if (!token || token === 'local-offline-mode') return;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      if (syncInFlightRef.current) return;

      const now = Date.now();
      if (!options.force && now < backoffUntilRef.current) return;
      if (!options.force && now - lastCheckAtRef.current < MIN_CHECK_GAP_MS) return;

      syncInFlightRef.current = true;
      lastCheckAtRef.current = now;

      try {
        // Garante que alterações locais pendentes sejam enviadas antes de comparar versões
        if (hasDirtySettings()) {
          await flushPendingSettingsSync(token);
        }

        if (getOfflineQueueCount() > 0) {
          const flushResult = await flushOfflineQueue(token);
          if (flushResult.synced > 0) {
            await refreshTxRef.current({ expenses: true, incomes: true, silent: true });
          }
        }

        const result = await fetchSyncVersions(token);

        if (result.status === 'unauthorized') {
          onSessionExpiredRef.current();
          return;
        }
        if (result.status === 'rate_limited') {
          backoffUntilRef.current = Date.now() + RATE_LIMIT_BACKOFF_MS;
          return;
        }
        if (result.status !== 'ok') {
          return;
        }

        localStorage.setItem('db_online', 'true');
        const nextVersions = result.versions;
        const previousVersions = lastVersionsRef.current;

        if (!previousVersions) {
          lastVersionsRef.current = nextVersions;
          if (!options.pullAllOnFirstCheck) {
            return;
          }
        }

        const changedDomains: SyncDomain[] = previousVersions
          ? diffSyncVersions(previousVersions, nextVersions)
          : [
              'transactions',
              'incomes',
              'folders',
              'categories',
              'accounts',
              'budgets',
              'preferences',
              'notes',
              'futurePurchases',
              'savingsGoals',
              'profile',
            ];

        if (changedDomains.length === 0) {
          return;
        }

        const changedSet = new Set<SyncDomain>(changedDomains);
        const skippedDomains = new Set<SyncDomain>();
        const tasks: Promise<unknown>[] = [];

        const txChanged = changedSet.has('transactions');
        const incChanged = changedSet.has('incomes');
        if (txChanged || incChanged) {
          tasks.push(
            refreshTxRef
              .current({
                expenses: txChanged,
                incomes: incChanged,
                silent: true,
              })
              .then((applied) => {
                if (!applied) {
                  if (txChanged) skippedDomains.add('transactions');
                  if (incChanged) skippedDomains.add('incomes');
                }
              })
          );
        }

        if (changedSet.has('folders')) {
          tasks.push(syncFoldersFromDatabase(token));
        }
        if (changedSet.has('categories')) {
          tasks.push(fetchCategoriesFromDatabase(token));
        }
        if (changedSet.has('accounts')) {
          tasks.push(fetchAccountsFromDatabase(token));
        }
        if (changedSet.has('budgets')) {
          tasks.push(fetchBudgetsFromDatabase(token));
        }
        if (changedSet.has('preferences')) {
          tasks.push(fetchPreferencesFromDatabase(token));
        }
        if (changedSet.has('notes')) {
          tasks.push(fetchNotesFromDatabase());
        }
        if (changedSet.has('futurePurchases')) {
          tasks.push(fetchFuturePurchasesFromDatabase());
        }
        if (changedSet.has('savingsGoals')) {
          tasks.push(fetchSavingsGoalsFromDatabase());
        }
        if (changedSet.has('profile')) {
          tasks.push(fetchUserProfileFromDatabase(token));
        }

        await Promise.allSettled(tasks);

        // Atualiza snapshot apenas para os domínios efetivamente sincronizados
        const mergedVersions: SyncVersions = { ...nextVersions };
        if (previousVersions) {
          for (const skipped of skippedDomains) {
            mergedVersions[skipped] = previousVersions[skipped];
          }
        }
        lastVersionsRef.current = mergedVersions;
      } finally {
        syncInFlightRef.current = false;
      }
    },
    [token]
  );

  useEffect(() => {
    lastVersionsRef.current = null;
    lastCheckAtRef.current = 0;
    backoffUntilRef.current = 0;

    if (!token || token === 'local-offline-mode') return;

    // Captura baseline logo após o carregamento inicial assentar
    const baselineTimer = setTimeout(() => {
      if (document.visibilityState === 'visible') {
        void checkAndSync({ force: true });
      }
    }, INITIAL_BASELINE_DELAY_MS);

    // Polling leve contínuo apenas enquanto o app estiver visível e online
    const pollInterval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        void checkAndSync();
      }
    }, POLL_INTERVAL_MS);

    const handleOnline = () => {
      void checkAndSync({ force: true, pullAllOnFirstCheck: true });
    };

    const handleFocus = () => {
      if (document.visibilityState === 'visible') {
        void checkAndSync();
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        if (hasDirtySettings()) {
          void flushPendingSettingsSync(token, { keepalive: true });
        }
        return;
      }
      if (document.visibilityState === 'visible') {
        void checkAndSync();
      }
    };

    const handlePageHide = () => {
      if (hasDirtySettings()) {
        void flushPendingSettingsSync(token, { keepalive: true });
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handlePageHide);

    return () => {
      clearTimeout(baselineTimer);
      clearInterval(pollInterval);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, [token, checkAndSync]);
}
