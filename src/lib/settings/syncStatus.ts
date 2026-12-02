import { useState, useEffect } from 'react';
import { getUserScopedStorageKey } from '../session';
import {
  ALL_DIRTY_TABLES,
  type DirtyTable,
  type SettingsSyncStatus,
} from './types';

type TableSyncExporter = (token: string) => Promise<unknown>;

const syncTimers: Record<DirtyTable, ReturnType<typeof setTimeout> | null> = {
  categories: null,
  accounts: null,
  budgets: null,
  preferences: null,
  profile: null,
};

let retrySyncTimer: ReturnType<typeof setTimeout> | null = null;
let inFlightSyncCount = 0;
let lastSyncedTimestamp: number | null = null;
let lastSyncError: string | null = null;

let flushPendingHandler: (() => Promise<unknown>) | null = null;
const tableSyncExporters: Partial<Record<DirtyTable, TableSyncExporter>> = {};

export function registerFlushPendingHandler(handler: () => Promise<unknown>): void {
  flushPendingHandler = handler;
}

export function registerTableSyncExporter(table: DirtyTable, exporter: TableSyncExporter): void {
  tableSyncExporters[table] = exporter;
}

export function triggerTableSyncExporter(table: DirtyTable, token: string | null): void {
  const exporter = tableSyncExporters[table];
  if (token && exporter) {
    exporter(token).catch(() => {});
  } else {
    emitSyncStatus();
  }
}

export function scheduleDebouncedSync(table: DirtyTable, delayMs: number, task: () => void): void {
  const existing = syncTimers[table];
  if (existing) clearTimeout(existing);
  syncTimers[table] = setTimeout(() => {
    syncTimers[table] = null;
    task();
  }, delayMs);
  emitSyncStatus();
}

export function drainPendingTimers(): DirtyTable[] {
  const drained: DirtyTable[] = [];
  for (const table of ALL_DIRTY_TABLES) {
    const timer = syncTimers[table];
    if (timer) {
      clearTimeout(timer);
      syncTimers[table] = null;
      drained.push(table);
    }
  }
  if (retrySyncTimer) {
    clearTimeout(retrySyncTimer);
    retrySyncTimer = null;
  }
  return drained;
}

export function resetSyncRuntimeState(): void {
  for (const table of ALL_DIRTY_TABLES) {
    const timer = syncTimers[table];
    if (timer) {
      clearTimeout(timer);
      syncTimers[table] = null;
    }
  }
  if (retrySyncTimer) {
    clearTimeout(retrySyncTimer);
    retrySyncTimer = null;
  }
  inFlightSyncCount = 0;
  lastSyncedTimestamp = null;
  lastSyncError = null;
}

function isBrowserOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

function getPendingTimerCount(): number {
  let count = 0;
  for (const table of ALL_DIRTY_TABLES) {
    if (syncTimers[table]) count++;
  }
  return count;
}

export function markSettingDirty(table: DirtyTable): number {
  const ts = Date.now();
  if (typeof window === 'undefined') return ts;
  localStorage.setItem(getUserScopedStorageKey(`dirty_${table}`), String(ts));
  return ts;
}

export function clearSettingDirty(table: DirtyTable, maxTimestamp?: number): void {
  if (typeof window === 'undefined') return;
  const key = getUserScopedStorageKey(`dirty_${table}`);
  if (maxTimestamp !== undefined) {
    const current = Number(localStorage.getItem(key) || 0);
    if (current > maxTimestamp) {
      return;
    }
  }
  localStorage.removeItem(key);
}

export function isSettingDirty(table: DirtyTable): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(localStorage.getItem(getUserScopedStorageKey(`dirty_${table}`)));
}

export function getDirtyTables(): DirtyTable[] {
  if (typeof window === 'undefined') return [];
  return ALL_DIRTY_TABLES.filter((table) => isSettingDirty(table));
}

export function hasDirtySettings(): boolean {
  return getDirtyTables().length > 0 || getPendingTimerCount() > 0;
}

export function getSettingsSyncStatus(): SettingsSyncStatus {
  const dirtyCount = getDirtyTables().length;
  const pendingCount = Math.max(dirtyCount, getPendingTimerCount(), inFlightSyncCount);

  if (isBrowserOffline()) {
    return {
      phase: 'offline',
      pendingCount,
      lastSyncedAt: lastSyncedTimestamp,
      error: null,
    };
  }

  if (inFlightSyncCount > 0 || getPendingTimerCount() > 0) {
    return {
      phase: 'saving',
      pendingCount,
      lastSyncedAt: lastSyncedTimestamp,
      error: null,
    };
  }

  if (lastSyncError && dirtyCount > 0) {
    return {
      phase: 'error',
      pendingCount: dirtyCount,
      lastSyncedAt: lastSyncedTimestamp,
      error: lastSyncError,
    };
  }

  if (lastSyncedTimestamp !== null) {
    return {
      phase: 'synced',
      pendingCount: 0,
      lastSyncedAt: lastSyncedTimestamp,
      error: null,
    };
  }

  return {
    phase: 'idle',
    pendingCount: dirtyCount,
    lastSyncedAt: null,
    error: null,
  };
}

export function emitSyncStatus(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<SettingsSyncStatus>('settings-sync-status', { detail: getSettingsSyncStatus() }));
}

function scheduleRetryIfNeeded(): void {
  if (typeof window === 'undefined' || isBrowserOffline() || retrySyncTimer) return;
  if (getDirtyTables().length === 0) return;
  retrySyncTimer = setTimeout(() => {
    retrySyncTimer = null;
    if (!isBrowserOffline() && getDirtyTables().length > 0 && flushPendingHandler) {
      void flushPendingHandler();
    }
  }, 5000);
}

export function markSyncStart(): void {
  inFlightSyncCount++;
  lastSyncError = null;
  emitSyncStatus();
}

export function markSyncEnd(success: boolean, errorMessage?: string): void {
  inFlightSyncCount = Math.max(0, inFlightSyncCount - 1);
  if (success) {
    lastSyncedTimestamp = Date.now();
    if (getDirtyTables().length === 0) {
      lastSyncError = null;
    }
    if (typeof window !== 'undefined') {
      localStorage.setItem('db_online', 'true');
    }
  } else {
    lastSyncError = errorMessage || 'Falha ao sincronizar configurações com o banco de dados.';
    if (!isBrowserOffline()) {
      scheduleRetryIfNeeded();
    }
  }
  emitSyncStatus();
}

export function useSettingsSyncStatus(): SettingsSyncStatus {
  const [status, setStatus] = useState<SettingsSyncStatus>(() => getSettingsSyncStatus());

  useEffect(() => {
    const update = () => setStatus(getSettingsSyncStatus());
    window.addEventListener('settings-sync-status', update);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    window.addEventListener('session-updated', update);
    return () => {
      window.removeEventListener('settings-sync-status', update);
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
      window.removeEventListener('session-updated', update);
    };
  }, []);

  return status;
}
