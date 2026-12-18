import React, { useState, useCallback, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { CalendarCheck2, CalendarRange, Repeat } from 'lucide-react';
import { Transaction } from '../../types';
import { formatCurrency } from '../../lib/utils';
import {
  getInstallmentRemainingInfo,
  getTransactionEndMonthInfo,
  type InstallmentPayoffSummary,
  type InstallmentRemainingInfo,
  type TransactionEndMonthInfo,
} from '../../lib/dateUtils';

interface AnchorPos {
  left: number;
  top: number;
  placeBelow: boolean;
}

type TooltipTransactionLike = Pick<
  Transaction,
  'date' | 'isFixed' | 'recurrence' | 'currentInstallment' | 'totalInstallments'
> &
  Partial<Pick<Transaction, 'amount' | 'totalAmount' | 'isPaid'>>;

export function useInvoiceEndMonthHover(
  tx: TooltipTransactionLike,
  disabled = false,
  payoffSummary?: InstallmentPayoffSummary | null,
) {
  const [anchor, setAnchor] = useState<AnchorPos | null>(null);
  const info = getTransactionEndMonthInfo(tx);
  const remainingInfo =
    tx.amount !== undefined
      ? getInstallmentRemainingInfo(
          {
            amount: tx.amount,
            totalAmount: tx.totalAmount,
            isPaid: tx.isPaid,
            isFixed: tx.isFixed,
            recurrence: tx.recurrence,
            currentInstallment: tx.currentInstallment,
            totalInstallments: tx.totalInstallments,
          },
          payoffSummary,
        )
      : null;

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
      const placeBelow = rect.top < (remainingInfo ? 128 : 72);
      const centerX =
        rect.width < 420
          ? rect.left + rect.width / 2
          : rect.left + Math.min(rect.width * 0.32, 260);
      const clampedLeft = Math.max(165, Math.min(window.innerWidth - 165, centerX));
      setAnchor({
        left: clampedLeft,
        top: placeBelow ? rect.bottom + 8 : rect.top - 8,
        placeBelow,
      });
    },
    [disabled, info, remainingInfo],
  );

  const onMouseLeave = useCallback(() => {
    setAnchor(null);
  }, []);

  return {
    info,
    remainingInfo,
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
    remainingInfo: InstallmentRemainingInfo | null;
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
      tx: TooltipTransactionLike,
      e: React.MouseEvent<HTMLElement>,
      payoffSummary?: InstallmentPayoffSummary | null,
    ) => {
      const info = getTransactionEndMonthInfo(tx);
      if (!info) return;
      const remainingInfo =
        tx.amount !== undefined
          ? getInstallmentRemainingInfo(
              {
                amount: tx.amount,
                totalAmount: tx.totalAmount,
                isPaid: tx.isPaid,
                isFixed: tx.isFixed,
                recurrence: tx.recurrence,
                currentInstallment: tx.currentInstallment,
                totalInstallments: tx.totalInstallments,
              },
              payoffSummary,
            )
          : null;
      const rect = e.currentTarget.getBoundingClientRect();
      const placeBelow = rect.top < (remainingInfo ? 128 : 72);
      const centerX = rect.left + rect.width / 2;
      const clampedLeft = Math.max(165, Math.min(window.innerWidth - 165, centerX));
      setHovered({
        info,
        remainingInfo,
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
    hoveredRemainingInfo: hovered?.remainingInfo ?? null,
    hoveredAnchor: hovered?.anchor ?? null,
    handleEnter,
    handleLeave,
  };
}

interface InvoiceEndMonthTooltipProps {
  info: TransactionEndMonthInfo | null;
  remainingInfo?: InstallmentRemainingInfo | null;
  anchor: AnchorPos | null;
}

export function InvoiceEndMonthTooltip({
  info,
  remainingInfo,
  anchor,
}: InvoiceEndMonthTooltipProps) {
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
      className="pointer-events-none fixed z-9999 min-w-60 max-w-80 animate-in fade-in zoom-in-95 duration-150"
    >
      <div className="px-3 py-2.5 rounded-xl bg-zinc-900/95 dark:bg-[#0b0e14]/95 text-white border border-white/12 shadow-xl backdrop-blur-md space-y-2">
        <div className="flex items-center gap-2.5">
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

        {remainingInfo && (
          <div className="pt-2 border-t border-white/10 space-y-1.5">
            <div className="flex items-center justify-between gap-3 text-[11px]">
              <span className="text-zinc-400 font-medium">
                {remainingInfo.remainingAmount > 0 ? 'Falta pagar' : 'Situação'}
              </span>
              {remainingInfo.remainingAmount > 0 ? (
                <span className="font-mono-numbers font-semibold text-amber-300 whitespace-nowrap">
                  {formatCurrency(remainingInfo.remainingAmount)}{' '}
                  <span className="text-[10px] font-normal text-zinc-400">
                    ({remainingInfo.unpaidCount}x)
                  </span>
                </span>
              ) : (
                <span className="font-semibold text-emerald-300">Totalmente quitada</span>
              )}
            </div>

            <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className={`h-full rounded-full ${
                  remainingInfo.remainingAmount === 0 ? 'bg-emerald-400' : 'bg-sky-400'
                }`}
                style={{ width: `${remainingInfo.progressPercent}%` }}
              />
            </div>

            <div className="flex items-center justify-between gap-2 text-[10px] font-mono-numbers text-zinc-400">
              <span>Pago: {formatCurrency(remainingInfo.paidAmount)}</span>
              <span>
                {remainingInfo.paidCount}/{remainingInfo.totalInstallments} ({remainingInfo.progressPercent}%)
              </span>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
