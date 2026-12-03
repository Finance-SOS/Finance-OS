import { useState, useEffect } from 'react';
import type { Transaction } from '../types';
import { getUserStorageKey } from './settings/storage';
import { createTransactionsApiClient, isAuthErrorStatus } from './transactionsApi';

export const OFFLINE_QUEUE_STORAGE_KEY = 'offline_mutation_queue';
export const OFFLINE_QUEUE_UPDATED_EVENT = 'offline-queue-updated';

export type OfflineMutationKind = 'create' | 'update' | 'delete';

export interface OfflineMutation {
  id: string;
  kind: OfflineMutationKind;
  txType: 'expense' | 'income';
  payload: Transaction;
  targetId?: string;
  queuedAt: number;
}

export interface FlushOfflineQueueResult {
  synced: number;
  failed: number;
  remaining: number;
}

let activeFlushPromise: Promise<FlushOfflineQueueResult> | null = null;

function generateMutationId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `om_${crypto.randomUUID()}`;
  }
  return `om_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function getStorageKey(): string {
  return getUserStorageKey(OFFLINE_QUEUE_STORAGE_KEY);
}

function emitOfflineQueueUpdated(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(OFFLINE_QUEUE_UPDATED_EVENT));
  }
}

function writeOfflineQueue(queue: OfflineMutation[]): void {
  if (typeof window === 'undefined') return;
  try {
    const key = getStorageKey();
    if (queue.length === 0) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, JSON.stringify(queue));
    }
  } catch (error) {
    console.error('Failed to persist offline mutation queue:', error);
  }
  emitOfflineQueueUpdated();
}

function getEffectiveTargetId(mutation: Pick<OfflineMutation, 'payload' | 'targetId'>): string {
  return mutation.targetId || mutation.payload.id;
}

export function isOfflineNetworkError(error: unknown): boolean {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return true;
  }
  if (error instanceof TypeError) {
    return true;
  }
  if (error instanceof Error) {
    return /failed to fetch|networkerror|load failed|network request failed|offline|internet disconnected/i.test(
      error.message
    );
  }
  return false;
}

export function getOfflineQueue(): OfflineMutation[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(getStorageKey());
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is OfflineMutation =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as OfflineMutation).id === 'string' &&
        ((item as OfflineMutation).kind === 'create' ||
          (item as OfflineMutation).kind === 'update' ||
          (item as OfflineMutation).kind === 'delete') &&
        ((item as OfflineMutation).txType === 'expense' ||
          (item as OfflineMutation).txType === 'income') &&
        Boolean((item as OfflineMutation).payload)
    );
  } catch {
    return [];
  }
}

export function getOfflineQueueCount(): number {
  return getOfflineQueue().length;
}

export function enqueueOfflineMutation(
  mutation: Omit<OfflineMutation, 'id' | 'queuedAt'>
): OfflineMutation {
  const queue = getOfflineQueue();
  const now = Date.now();
  const targetId = getEffectiveTargetId(mutation);

  if (mutation.kind === 'update') {
    const queuedCreateIdx = queue.findIndex(
      (item) =>
        item.kind === 'create' &&
        item.txType === mutation.txType &&
        getEffectiveTargetId(item) === targetId
    );

    if (queuedCreateIdx !== -1) {
      const existingCreate = queue[queuedCreateIdx];
      const merged: OfflineMutation = {
        ...existingCreate,
        payload: {
          ...existingCreate.payload,
          ...mutation.payload,
          id: existingCreate.payload.id,
        },
        queuedAt: now,
      };
      const nextQueue = [...queue];
      nextQueue[queuedCreateIdx] = merged;
      writeOfflineQueue(nextQueue);
      return merged;
    }

    const queuedUpdateIdx = queue.findIndex(
      (item) =>
        item.kind === 'update' &&
        item.txType === mutation.txType &&
        getEffectiveTargetId(item) === targetId
    );

    if (queuedUpdateIdx !== -1) {
      const existingUpdate = queue[queuedUpdateIdx];
      const merged: OfflineMutation = {
        ...existingUpdate,
        payload: {
          ...existingUpdate.payload,
          ...mutation.payload,
          id: existingUpdate.payload.id,
        },
        targetId,
        queuedAt: now,
      };
      const nextQueue = [...queue];
      nextQueue[queuedUpdateIdx] = merged;
      writeOfflineQueue(nextQueue);
      return merged;
    }
  }

  if (mutation.kind === 'delete') {
    const hasQueuedCreate = queue.some(
      (item) =>
        item.kind === 'create' &&
        item.txType === mutation.txType &&
        getEffectiveTargetId(item) === targetId
    );

    if (hasQueuedCreate) {
      // Item never reached the server: remove its queued create (and any updates for it)
      const nextQueue = queue.filter(
        (item) => !(item.txType === mutation.txType && getEffectiveTargetId(item) === targetId)
      );
      writeOfflineQueue(nextQueue);
      return {
        ...mutation,
        targetId,
        id: generateMutationId(),
        queuedAt: now,
      };
    }

    // Remove pending updates for this targetId before enqueuing delete; avoid duplicate deletes
    const withoutStaleUpdates = queue.filter(
      (item) =>
        !(
          item.kind === 'update' &&
          item.txType === mutation.txType &&
          getEffectiveTargetId(item) === targetId
        )
    );

    const existingDelete = withoutStaleUpdates.find(
      (item) =>
        item.kind === 'delete' &&
        item.txType === mutation.txType &&
        getEffectiveTargetId(item) === targetId
    );

    if (existingDelete) {
      if (withoutStaleUpdates.length !== queue.length) {
        writeOfflineQueue(withoutStaleUpdates);
      }
      return existingDelete;
    }

    const entry: OfflineMutation = {
      ...mutation,
      targetId,
      id: generateMutationId(),
      queuedAt: now,
    };
    writeOfflineQueue([...withoutStaleUpdates, entry]);
    return entry;
  }

  const entry: OfflineMutation = {
    ...mutation,
    targetId,
    id: generateMutationId(),
    queuedAt: now,
  };
  writeOfflineQueue([...queue, entry]);
  return entry;
}

export function clearOfflineQueue(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(getStorageKey());
  } catch {
    // ignore storage errors
  }
  emitOfflineQueueUpdated();
}

function removeMutationFromQueue(mutationId: string): void {
  const current = getOfflineQueue();
  const next = current.filter((item) => item.id !== mutationId);
  if (next.length !== current.length) {
    writeOfflineQueue(next);
  }
}

async function runFlushOfflineQueue(token: string): Promise<FlushOfflineQueueResult> {
  if (!token || token === 'local-offline-mode') {
    return { synced: 0, failed: 0, remaining: getOfflineQueueCount() };
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { synced: 0, failed: 0, remaining: getOfflineQueueCount() };
  }

  const snapshot = getOfflineQueue();
  if (snapshot.length === 0) {
    return { synced: 0, failed: 0, remaining: 0 };
  }

  let unauthorized = false;
  const api = createTransactionsApiClient({
    token,
    onUnauthorized: () => {
      unauthorized = true;
    },
  });

  let synced = 0;
  let failed = 0;

  for (const item of snapshot) {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      break;
    }

    const isIncome = item.txType === 'income';
    const targetId = getEffectiveTargetId(item);

    try {
      const result =
        item.kind === 'create'
          ? await api.createTransaction(item.payload, isIncome)
          : item.kind === 'update'
            ? await api.updateTransaction(targetId, item.payload, isIncome)
            : await api.deleteTransaction(targetId, isIncome);

      if (unauthorized || isAuthErrorStatus(result.response.status)) {
        break;
      }

      if (
        result.response.status === 503 ||
        result.response.status === 429 ||
        result.response.status >= 500
      ) {
        // Transient server error — pause replay and retry on the next sync tick
        break;
      }

      if (result.response.ok || (item.kind === 'delete' && result.response.status === 404)) {
        synced += 1;
        removeMutationFromQueue(item.id);
      } else {
        // Permanent 4xx client error — drop item so it does not block subsequent mutations
        failed += 1;
        removeMutationFromQueue(item.id);
      }
    } catch (error) {
      if (isOfflineNetworkError(error)) {
        break;
      }
      // Unexpected error — stop replay safely to preserve queue order
      break;
    }
  }

  return {
    synced,
    failed,
    remaining: getOfflineQueueCount(),
  };
}

export function flushOfflineQueue(token: string): Promise<FlushOfflineQueueResult> {
  if (activeFlushPromise) {
    return activeFlushPromise;
  }

  activeFlushPromise = runFlushOfflineQueue(token).finally(() => {
    activeFlushPromise = null;
  });

  return activeFlushPromise;
}

export function useOfflineQueueCount(): number {
  const [count, setCount] = useState<number>(() => getOfflineQueueCount());

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const refresh = () => {
      setCount(getOfflineQueueCount());
    };

    refresh();

    const handleStorage = (event: StorageEvent) => {
      if (!event.key || event.key.includes(OFFLINE_QUEUE_STORAGE_KEY)) {
        refresh();
      }
    };

    window.addEventListener(OFFLINE_QUEUE_UPDATED_EVENT, refresh);
    window.addEventListener('session-updated', refresh);
    window.addEventListener('storage', handleStorage);

    return () => {
      window.removeEventListener(OFFLINE_QUEUE_UPDATED_EVENT, refresh);
      window.removeEventListener('session-updated', refresh);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  return count;
}
