import React from 'react';
import { APP_INFO } from '../../lib/constants';
import { useSettingsSyncStatus } from '../../lib/settings';
import {
  Loader2,
  AlertCircle,
  CloudOff,
  RefreshCw,
} from 'lucide-react';
import type { SettingsStatusMessage } from './useSettingsController';

type SyncStatusSnapshot = ReturnType<typeof useSettingsSyncStatus>;

interface SettingsSyncPillProps {
  syncStatus: SyncStatusSnapshot;
  lastSyncedTimeLabel?: string | null;
  onRetrySync: () => void;
  compact?: boolean;
}

export const SettingsSyncPill: React.FC<SettingsSyncPillProps> = ({
  syncStatus,
  lastSyncedTimeLabel = null,
  onRetrySync,
  compact = false,
}) => {
  const sizeClass = compact
    ? 'px-2.5 py-1 text-[11px] gap-1.5'
    : 'px-3 py-1.5 text-xs gap-2';

  if (syncStatus.phase === 'saving') {
    return (
      <span
        className={`inline-flex items-center rounded-full bg-(--surface-subtle) border border-(--border-hairline) text-zinc-700 dark:text-zinc-200 font-medium shadow-2xs shrink-0 ${sizeClass}`}
      >
        <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-500 dark:text-indigo-300 shrink-0" />
        <span>{compact ? 'Sincronizando...' : 'Salvando alterações...'}</span>
      </span>
    );
  }

  if (syncStatus.phase === 'offline') {
    return (
      <span
        className={`inline-flex items-center rounded-full bg-(--surface-subtle) border border-amber-500/30 text-zinc-700 dark:text-zinc-200 font-medium shadow-2xs shrink-0 ${sizeClass}`}
      >
        <span className="w-2 h-2 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.75)] shrink-0" />
        <CloudOff className="w-3.5 h-3.5 text-amber-500 dark:text-amber-300 shrink-0" />
        <span>{compact ? 'Salvo offline' : 'Offline • salvo localmente'}</span>
      </span>
    );
  }

  if (syncStatus.phase === 'error') {
    return (
      <button
        type="button"
        onClick={onRetrySync}
        className={`inline-flex items-center rounded-full bg-rose-500/8 hover:bg-rose-500/14 border border-rose-500/30 text-rose-600 dark:text-rose-300 font-medium transition-colors cursor-pointer shrink-0 ${sizeClass}`}
        title="Tentar sincronizar novamente com o banco"
      >
        <RefreshCw className="w-3 h-3 shrink-0" />
        <span>{compact ? 'Tentar novamente' : 'Falha ao sincronizar • Tentar novamente'}</span>
      </button>
    );
  }

  return (
    <span
      className={`inline-flex items-center rounded-full bg-(--surface-subtle) border border-(--border-hairline) text-zinc-700 dark:text-zinc-200 font-medium shadow-2xs shrink-0 ${sizeClass}`}
    >
      <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
        <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400/45" />
        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500 dark:bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.85)]" />
      </span>
      <span>{compact ? 'Sincronizado' : 'Salvamento automático'}</span>
      {!compact && lastSyncedTimeLabel && (
        <>
          <span className="text-zinc-300 dark:text-zinc-600">•</span>
          <span className="text-zinc-500 dark:text-zinc-400 font-mono-numbers text-[11px]">
            {lastSyncedTimeLabel}
          </span>
        </>
      )}
    </span>
  );
};

interface SettingsHeaderProps {
  syncStatus: SyncStatusSnapshot;
  lastSyncedTimeLabel: string | null;
  onRetrySync: () => void;
}

export const SettingsHeader: React.FC<SettingsHeaderProps> = ({
  syncStatus,
  lastSyncedTimeLabel,
  onRetrySync,
}) => (
  <div className="velora-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 sm:gap-4">
    <div>
      <div className="flex items-center gap-2.5">
        <h1 className="text-base sm:text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
          Preferências da conta
        </h1>
        <span className="text-[11px] px-2 py-0.5 rounded-full bg-(--surface-subtle) border border-(--border-hairline) text-zinc-500 dark:text-zinc-400 font-mono">
          v{APP_INFO.version}
        </span>
      </div>
      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
        Todas as alterações são salvas e sincronizadas automaticamente com o banco de dados.
      </p>
    </div>

    <div className="flex items-center gap-2 w-full sm:w-auto justify-start sm:justify-end" aria-live="polite">
      <SettingsSyncPill
        syncStatus={syncStatus}
        lastSyncedTimeLabel={lastSyncedTimeLabel}
        onRetrySync={onRetrySync}
      />
    </div>
  </div>
);

interface SettingsStatusBannersProps {
  syncStatus: SyncStatusSnapshot;
  statusMessage: SettingsStatusMessage | null;
  onRetrySync: () => void;
}

export const SettingsStatusBanners: React.FC<SettingsStatusBannersProps> = ({
  syncStatus,
  statusMessage,
  onRetrySync,
}) => (
  <>
    {syncStatus.phase === 'error' && syncStatus.error && (
      <div
        role="alert"
        className="p-3.5 rounded-2xl bg-rose-500/8 border border-rose-500/25 text-rose-600 dark:text-rose-300 text-xs font-medium flex items-center justify-between gap-2"
      >
        <div className="flex items-center gap-2 min-w-0">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span className="truncate">{syncStatus.error}</span>
        </div>
        <button
          type="button"
          onClick={onRetrySync}
          className="shrink-0 px-3 py-1 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold cursor-pointer transition-colors"
        >
          Tentar novamente
        </button>
      </div>
    )}
    {statusMessage && (
      <div
        role={statusMessage.type === 'error' ? 'alert' : 'status'}
        className={`p-3.5 rounded-2xl border text-xs font-medium flex items-center gap-2 ${
          statusMessage.type === 'success'
            ? 'bg-(--surface-subtle) border-(--border-hairline) text-zinc-800 dark:text-zinc-100'
            : 'bg-rose-500/8 border-rose-500/25 text-rose-600 dark:text-rose-300'
        }`}
      >
        {statusMessage.type === 'success' && (
          <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-emerald-400 shrink-0" />
        )}
        <span>{statusMessage.text}</span>
      </div>
    )}
  </>
);
