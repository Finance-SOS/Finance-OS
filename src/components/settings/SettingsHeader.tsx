import React from 'react';
import { APP_INFO } from '../../lib/constants';
import { useSettingsSyncStatus } from '../../lib/settings';
import {
  CheckCircle2,
  Loader2,
  AlertCircle,
  CloudOff,
  RefreshCw,
} from 'lucide-react';
import type { SettingsStatusMessage } from './useSettingsController';

type SyncStatusSnapshot = ReturnType<typeof useSettingsSyncStatus>;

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
  <div className="bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl p-4 sm:p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 sm:gap-4">
    <div>
      <div className="flex items-center gap-2.5">
        <h1 className="text-base sm:text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
          Preferências da conta
        </h1>
        <span className="text-[11px] px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-[#1e212a] text-zinc-500 dark:text-zinc-400 font-mono">
          v{APP_INFO.version}
        </span>
      </div>
      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
        Todas as alterações são salvas e sincronizadas automaticamente com o banco de dados.
      </p>
    </div>

    <div className="flex items-center gap-2 w-full sm:w-auto justify-start sm:justify-end" aria-live="polite">
      {syncStatus.phase === 'saving' ? (
        <span className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200/80 dark:border-indigo-800/60 text-indigo-700 dark:text-indigo-300 text-xs font-semibold shrink-0">
          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
          <span>Salvando no banco...</span>
        </span>
      ) : syncStatus.phase === 'offline' ? (
        <span className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/60 text-amber-700 dark:text-amber-300 text-xs font-semibold shrink-0">
          <CloudOff className="w-3.5 h-3.5 shrink-0" />
          <span>Offline • salvo localmente</span>
        </span>
      ) : syncStatus.phase === 'error' ? (
        <button
          type="button"
          onClick={onRetrySync}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-950/60 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 text-xs font-semibold transition-colors cursor-pointer shrink-0"
          title="Tentar sincronizar novamente com o banco"
        >
          <RefreshCw className="w-3.5 h-3.5 shrink-0" />
          <span>Falha ao sincronizar • Tentar novamente</span>
        </button>
      ) : (
        <span className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 text-xs font-semibold shrink-0">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>
            {lastSyncedTimeLabel ? `Salvo às ${lastSyncedTimeLabel}` : 'Salvamento automático ativo'}
          </span>
        </span>
      )}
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
        className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-semibold flex items-center justify-between gap-2"
      >
        <div className="flex items-center gap-2 min-w-0">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span className="truncate">{syncStatus.error}</span>
        </div>
        <button
          type="button"
          onClick={onRetrySync}
          className="shrink-0 px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold cursor-pointer"
        >
          Tentar novamente
        </button>
      </div>
    )}
    {statusMessage && (
      <div
        role={statusMessage.type === 'error' ? 'alert' : 'status'}
        className={`p-3.5 rounded-2xl border text-xs font-semibold flex items-center gap-2 ${
          statusMessage.type === 'success'
            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
            : 'bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400'
        }`}
      >
        <span>{statusMessage.text}</span>
      </div>
    )}
  </>
);
