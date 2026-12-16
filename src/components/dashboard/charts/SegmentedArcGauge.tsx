import React from 'react';
import type { GaugeTone } from './chartDataHelpers';

export interface SegmentedArcGaugeProps {
  percentage: number;
  label: string;
  tone?: GaugeTone;
}

export const SegmentedArcGauge: React.FC<SegmentedArcGaugeProps> = ({
  percentage,
  label,
  tone = 'teal',
}) => {
  const segments = 26;
  const clamped = Math.max(0, Math.min(100, percentage));
  const filledCount = Math.round((clamped / 100) * segments);
  const cx = 120;
  const cy = 112;
  const radius = 84;

  const getFillColor = (idx: number) => {
    if (idx >= filledCount) return 'currentColor';
    if (tone === 'rose') return '#e11d48';
    if (tone === 'amber') return '#f59e0b';
    // Gradiente dinâmico usando a paleta de acento ativa
    const t = idx / Math.max(1, segments - 1);
    return t < 0.5 ? 'var(--accent-600)' : 'var(--accent-400)';
  };

  return (
    <div className="relative w-full max-w-60 mx-auto flex flex-col items-center justify-center pt-2">
      <svg viewBox="0 0 240 132" className="w-full h-auto overflow-visible" aria-hidden="true">
        {Array.from({ length: segments }).map((_, i) => {
          const angleDeg = -180 + (i / (segments - 1)) * 180;
          const angleRad = (angleDeg * Math.PI) / 180;
          const x = cx + radius * Math.cos(angleRad);
          const y = cy + radius * Math.sin(angleRad);
          const isFilled = i < filledCount;
          return (
            <rect
              key={i}
              x={x - 3}
              y={y - 12}
              width="6"
              height="22"
              rx="3"
              transform={`rotate(${angleDeg + 90} ${x} ${y})`}
              className={isFilled ? '' : 'text-zinc-200/85 dark:text-white/10'}
              fill={getFillColor(i)}
            />
          );
        })}
      </svg>

      <div className="absolute bottom-2 inset-x-0 flex flex-col items-center text-center pointer-events-none">
        <span className="text-3xl sm:text-[34px] font-semibold font-mono-numbers tracking-tight text-zinc-900 dark:text-white leading-none">
          {Math.round(Math.max(0, percentage))}%
        </span>
        <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mt-1">
          {label}
        </span>
      </div>
    </div>
  );
};
