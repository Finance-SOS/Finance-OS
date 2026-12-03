import React from 'react';
import { useOfflineQueueCount } from '../../lib/offlineQueue';

interface SyncStatusIndicatorProps {
  isDatabaseConnected: boolean;
  formattedDate: string;
}

export function SyncStatusIndicator({
  isDatabaseConnected,
  formattedDate,
}: SyncStatusIndicatorProps) {
  const offlineCount = useOfflineQueueCount();

  return (
    <div className="inline-flex items-center gap-1.5">
      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/12 border border-white/20 backdrop-blur-md text-[11px] font-medium text-white/90">
        <span
          className={`w-1.5 h-1.5 rounded-full ${
            isDatabaseConnected
              ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]'
              : 'bg-amber-400'
          }`}
        />
        <span>{isDatabaseConnected ? 'Ao vivo' : 'Cache local'}</span>
        <span className="text-white/40">•</span>
        <span className="capitalize">{formattedDate}</span>
      </div>
      {offlineCount > 0 && (
        <span
          title="Alterações salvas offline serão sincronizadas automaticamente quando a conexão voltar."
          aria-label={`${offlineCount} ${offlineCount === 1 ? 'alteração pendente' : 'alterações pendentes'} offline`}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-400/20 border border-amber-300/40 backdrop-blur-md text-[11px] font-semibold text-amber-100 whitespace-nowrap"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-amber-300 animate-pulse" />
          <span>{offlineCount} offline</span>
        </span>
      )}
    </div>
  );
}
