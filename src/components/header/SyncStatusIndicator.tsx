import React from 'react';

interface SyncStatusIndicatorProps {
  isDatabaseConnected: boolean;
  formattedDate: string;
}

export function SyncStatusIndicator({
  isDatabaseConnected,
  formattedDate,
}: SyncStatusIndicatorProps) {
  return (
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
  );
}
