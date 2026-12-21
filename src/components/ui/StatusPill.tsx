import type { ReactNode } from 'react';

export type StatusPillTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';
export type StatusPillSize = 'xs' | 'sm' | 'md';

const DOT_CLASSES: Record<StatusPillTone, string> = {
  success: 'bg-emerald-500 dark:bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.85)]',
  warning: 'bg-amber-500 dark:bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.75)]',
  danger: 'bg-rose-500 dark:bg-rose-400 shadow-[0_0_8px_rgba(244,63,94,0.85)]',
  info: 'bg-indigo-500 dark:bg-indigo-400 shadow-[0_0_8px_rgba(99,102,241,0.75)]',
  neutral: 'bg-zinc-400 dark:bg-zinc-500',
};

const BORDER_ACCENT_CLASSES: Record<StatusPillTone, string> = {
  success: 'border-(--border-hairline)',
  warning: 'border-(--border-hairline)',
  danger: 'border-rose-500/30 dark:border-rose-400/25',
  info: 'border-(--border-hairline)',
  neutral: 'border-(--border-hairline)',
};

const SIZE_CLASSES: Record<StatusPillSize, string> = {
  xs: 'px-2 py-0.5 text-[10.5px] gap-1.5',
  sm: 'px-2.5 py-1 text-[11px] gap-1.5',
  md: 'px-3 py-1.5 text-xs gap-2',
};

export const STATUS_PILL_BASE_CLASS =
  'inline-flex items-center rounded-full bg-(--surface-subtle) border text-zinc-700 dark:text-zinc-200 font-medium shadow-2xs whitespace-nowrap shrink-0';

export function getStatusDotClass(tone: StatusPillTone): string {
  return DOT_CLASSES[tone];
}

interface StatusPillProps {
  tone?: StatusPillTone;
  size?: StatusPillSize;
  pulse?: boolean;
  showDot?: boolean;
  className?: string;
  title?: string;
  children: ReactNode;
}

export function StatusPill({
  tone = 'neutral',
  size = 'sm',
  pulse = false,
  showDot = true,
  className = '',
  title,
  children,
}: StatusPillProps) {
  return (
    <span
      title={title}
      className={`${STATUS_PILL_BASE_CLASS} ${BORDER_ACCENT_CLASSES[tone]} ${SIZE_CLASSES[size]} ${className}`}
    >
      {showDot && (
        <span
          aria-hidden="true"
          className={`w-1.5 h-1.5 rounded-full shrink-0 ${DOT_CLASSES[tone]} ${
            pulse ? 'animate-pulse' : ''
          }`}
        />
      )}
      {children}
    </span>
  );
}
