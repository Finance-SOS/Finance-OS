import { useEffect, useRef, useCallback } from 'react';
import {
  consumeInitialSyncVersions,
  diffSyncVersions,
  fetchSyncVersions,
  isSyncVersionsPayload,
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

const POLL_INTERVAL_MS = 25_000;
const MIN_CHECK_GAP_MS = 3_500;
const INITIAL_BASELINE_DELAY_MS = 4_000;
const RATE_LIMIT_BACKOFF_MS = 60_000;
const SYNC_BROADCAST_CHANNEL = 'finance-os-sync';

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
  const syncGenerationRef = useRef(0);
  const lastCheckAtRef = useRef(0);
  const backoffUntilRef = useRef(0);
  const channelRef = useRef<BroadcastChannel | null>(null);

  const applyServerVersions = useCallback(
    async (
      nextVersions: SyncVersions,
      generation: number,
      options: { pullAllOnFirstCheck?: boolean; broadcast?: boolean } = {}
    ) => {
      const isStaleSession = () =>
        syncGenerationRef.current !== generation ||
        (typeof window !== 'undefined' && localStorage.getItem('token') !== token);

      const previousVersions = lastVersionsRef.current;

      if (!previousVersions) {
        lastVersionsRef.current = nextVersions;
        if (options.broadcast) {
          channelRef.current?.postMessage({ type: 'versions', versions: nextVersions, at: Date.now() });
        }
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

      if (options.broadcast) {
        channelRef.current?.postMessage({ type: 'versions', versions: nextVersions, at: Date.now() });
      }

      if (changedDomains.length === 0) {
        return;
      }

      const changedSet = new Set<SyncDomain>(changedDomains);
      const skippedDomains = new Set<SyncDomain>();
      const tasks: Promise<unknown>[] = [];

      const runDomainTask = (domain: SyncDomain, task: () => Promise<unknown>, checkNull = false) => {
        tasks.push(
          task()
            .then((val) => {
              if (checkNull && val === null) {
                skippedDomains.add(domain);
              }
            })
            .catch(() => {
              skippedDomains.add(domain);
            })
        );
      };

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
            .catch(() => {
              if (txChanged) skippedDomains.add('transactions');
              if (incChanged) skippedDomains.add('incomes');
            })
        );
      }

      if (changedSet.has('folders')) {
        runDomainTask('folders', () => syncFoldersFromDatabase(token || undefined, { throwOnError: true }));
      }
      if (changedSet.has('categories')) {
        runDomainTask('categories', () => fetchCategoriesFromDatabase(token), true);
      }
      if (changedSet.has('accounts')) {
        runDomainTask('accounts', () => fetchAccountsFromDatabase(token), true);
      }
      if (changedSet.has('budgets')) {
        runDomainTask('budgets', () => fetchBudgetsFromDatabase(token), true);
      }
      if (changedSet.has('preferences')) {
        runDomainTask('preferences', () => fetchPreferencesFromDatabase(token), true);
      }
      if (changedSet.has('notes')) {
        runDomainTask('notes', () => fetchNotesFromDatabase({ throwOnError: true }));
      }
      if (changedSet.has('futurePurchases')) {
        runDomainTask('futurePurchases', () => fetchFuturePurchasesFromDatabase({ throwOnError: true }));
      }
      if (changedSet.has('savingsGoals')) {
        runDomainTask('savingsGoals', () => fetchSavingsGoalsFromDatabase({ throwOnError: true }));
      }
      if (changedSet.has('profile')) {
        runDomainTask('profile', () => fetchUserProfileFromDatabase(token), true);
      }

      await Promise.allSettled(tasks);
      if (isStaleSession()) return;

      const mergedVersions: SyncVersions = { ...nextVersions };
      for (const skipped of skippedDomains) {
        mergedVersions[skipped] = previousVersions ? previousVersions[skipped] : '__retry__';
      }
      lastVersionsRef.current = mergedVersions;
    },
    [token]
  );

  const checkAndSync = useCallback(
    async (options: { force?: boolean; pullAllOnFirstCheck?: boolean } = {}) => {
      if (!token || token === 'local-offline-mode') return;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      if (syncInFlightRef.current) return;

      // Reaproveita baseline já recebido no bootstrap (?include=bootstrap) evitando GET /api/sync extra
      if (!lastVersionsRef.current) {
        const bootVersions = consumeInitialSyncVersions(token);
        if (bootVersions) {
          lastVersionsRef.current = bootVersions;
          if (!options.pullAllOnFirstCheck) {
            return;
          }
        }
      }

      const now = Date.now();
      if (!options.force && now < backoffUntilRef.current) return;
      if (!options.force && now - lastCheckAtRef.current < MIN_CHECK_GAP_MS) return;

      const generation = syncGenerationRef.current;
      const isStaleSession = () =>
        syncGenerationRef.current !== generation ||
        (typeof window !== 'undefined' && localStorage.getItem('token') !== token);

      if (isStaleSession()) return;

      syncInFlightRef.current = true;
      lastCheckAtRef.current = now;

      try {
        if (hasDirtySettings()) {
          await flushPendingSettingsSync(token);
          if (isStaleSession()) return;
        }

        if (getOfflineQueueCount() > 0) {
          const flushResult = await flushOfflineQueue(token);
          if (isStaleSession()) return;
          if (flushResult.synced > 0) {
            await refreshTxRef.current({ expenses: true, incomes: true, silent: true });
            if (isStaleSession()) return;
          }
        }

        const result = await fetchSyncVersions(token);
        if (isStaleSession()) return;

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
        await applyServerVersions(result.versions, generation, {
          pullAllOnFirstCheck: options.pullAllOnFirstCheck,
          broadcast: true,
        });
      } finally {
        syncInFlightRef.current = false;
      }
    },
    [token, applyServerVersions]
  );

  useEffect(() => {
    syncGenerationRef.current += 1;
    lastVersionsRef.current = null;
    lastCheckAtRef.current = 0;
    backoffUntilRef.current = 0;

    if (!token || token === 'local-offline-mode') return;

    // Coordena abas abertas no mesmo navegador via BroadcastChannel para evitar polling redundante
    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        channel = new BroadcastChannel(SYNC_BROADCAST_CHANNEL);
        channelRef.current = channel;
        channel.onmessage = (event: MessageEvent) => {
          const data = event.data as { type?: string; versions?: unknown; at?: number } | null;
          if (data?.type === 'versions' && isSyncVersionsPayload(data.versions)) {
            lastCheckAtRef.current = Math.max(lastCheckAtRef.current, data.at || Date.now());
            void applyServerVersions(data.versions, syncGenerationRef.current, { broadcast: false });
          }
        };
      } catch {
        channel = null;
      }
    }

    // Captura baseline (caso o bootstrap ainda não tenha fornecido)
    const baselineTimer = setTimeout(() => {
      if (document.visibilityState === 'visible' && !lastVersionsRef.current) {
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
      syncGenerationRef.current += 1;
      clearTimeout(baselineTimer);
      clearInterval(pollInterval);
      channel?.close();
      if (channelRef.current === channel) channelRef.current = null;
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, [token, checkAndSync, applyServerVersions]);
}
