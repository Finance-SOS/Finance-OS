import React, { useState, useCallback, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { CalendarCheck2, CalendarRange, Repeat } from 'lucide-react';
import { Transaction } from '../../types';
import { getTransactionEndMonthInfo, TransactionEndMonthInfo } from '../../lib/dateUtils';

interface AnchorPos {
  left: number;
  top: number;
  placeBelow: boolean;
}

export function useInvoiceEndMonthHover(
  tx: Pick<Transaction, 'date' | 'isFixed' | 'recurrence' | 'currentInstallment' | 'totalInstallments'>,
  disabled = false,
) {
  const [anchor, setAnchor] = useState<AnchorPos | null>(null);
  const info = getTransactionEndMonthInfo(tx);

  useEffect(() => {
    if (disabled) setAnchor(null);
  }, [disabled]);

  useEffect(() => {
    if (!anchor) return;
    const clear = () => setAnchor(null);
    window.addEventListener('scroll', clear, true);
    window.addEventListener('resize', clear);
    return () => {
      window.removeEventListener('scroll', clear, true);
      window.removeEventListener('resize', clear);
    };
  }, [anchor]);

  const onMouseEnter = useCallback(
    (e: React.MouseEvent<HTMLElement>) => {
      if (disabled || !info) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const placeBelow = rect.top < 72;
      const centerX =
        rect.width < 420
          ? rect.left + rect.width / 2
          : rect.left + Math.min(rect.width * 0.32, 260);
      const clampedLeft = Math.max(155, Math.min(window.innerWidth - 155, centerX));
      setAnchor({
        left: clampedLeft,
        top: placeBelow ? rect.bottom + 8 : rect.top - 8,
        placeBelow,
      });
    },
    [disabled, info],
  );

  const onMouseLeave = useCallback(() => {
    setAnchor(null);
  }, []);

  return {
    info,
    anchor,
    hoverProps: {
      onMouseEnter,
      onMouseLeave,
    },
  };
}

export function useListInvoiceEndMonthHover() {
  const [hovered, setHovered] = useState<{
    info: TransactionEndMonthInfo;
    anchor: AnchorPos;
  } | null>(null);

  useEffect(() => {
    if (!hovered) return;
    const clear = () => setHovered(null);
    window.addEventListener('scroll', clear, true);
    window.addEventListener('resize', clear);
    return () => {
      window.removeEventListener('scroll', clear, true);
      window.removeEventListener('resize', clear);
    };
  }, [hovered]);

  const handleEnter = useCallback(
    (
      tx: Pick<Transaction, 'date' | 'isFixed' | 'recurrence' | 'currentInstallment' | 'totalInstallments'>,
      e: React.MouseEvent<HTMLElement>,
    ) => {
      const info = getTransactionEndMonthInfo(tx);
      if (!info) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const placeBelow = rect.top < 72;
      const centerX = rect.left + rect.width / 2;
      const clampedLeft = Math.max(155, Math.min(window.innerWidth - 155, centerX));
      setHovered({
        info,
        anchor: {
          left: clampedLeft,
          top: placeBelow ? rect.bottom + 8 : rect.top - 8,
          placeBelow,
        },
      });
    },
    [],
  );

  const handleLeave = useCallback(() => {
    setHovered(null);
  }, []);

  return {
    hoveredInfo: hovered?.info ?? null,
    hoveredAnchor: hovered?.anchor ?? null,
    handleEnter,
    handleLeave,
  };
}

interface InvoiceEndMonthTooltipProps {
  info: TransactionEndMonthInfo | null;
  anchor: AnchorPos | null;
}

export function InvoiceEndMonthTooltip({ info, anchor }: InvoiceEndMonthTooltipProps) {
  if (!info || !anchor || typeof document === 'undefined') return null;

  const accentClasses =
    info.kind === 'installment'
      ? 'text-sky-300 bg-sky-500/15 border-sky-400/25'
      : info.kind === 'fixed'
        ? 'text-purple-300 bg-purple-500/15 border-purple-400/25'
        : 'text-emerald-300 bg-emerald-500/15 border-emerald-400/25';

  const Icon =
    info.kind === 'installment'
      ? CalendarRange
      : info.kind === 'fixed'
        ? Repeat
        : CalendarCheck2;

  return createPortal(
    <div
      role="tooltip"
      style={{
        left: `${anchor.left}px`,
        top: `${anchor.top}px`,
        transform: anchor.placeBelow ? 'translate(-50%, 0)' : 'translate(-50%, -100%)',
      }}
      className="pointer-events-none fixed z-[9999] max-w-[300px] animate-in fade-in zoom-in-95 duration-150"
    >
      <div className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-zinc-900/95 dark:bg-[#0b0e14]/95 text-white border border-white/12 shadow-xl backdrop-blur-md">
        <span
          className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 ${accentClasses}`}
        >
          <Icon className="w-3.5 h-3.5" />
        </span>
        <div className="min-w-0 leading-tight">
          <p className="text-[11.5px] font-semibold text-white whitespace-nowrap">{info.headline}</p>
          <p className="text-[10px] font-medium text-zinc-400 mt-0.5 whitespace-nowrap">
            {info.detail}
          </p>
        </div>
      </div>
    </div>,
    document.body,
  );
}
