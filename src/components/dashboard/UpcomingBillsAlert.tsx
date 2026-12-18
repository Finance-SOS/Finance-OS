import React, { useRef, useState } from 'react';
import { Transaction } from '../../types';
import { formatCurrency } from '../../lib/utils';
import { useStaggerReveal } from '../../hooks/useAnime';
import { celebrateBurst, pulseElement } from '../../lib/animeEffects';
import { formatFullDate } from '../../lib/categoryIcons';
import {
  setDayInDateString,
  getDayFromDateString,
  getInstallmentRemainingInfo,
  getTransactionKey,
  shiftDateByMonths,
  formatMonthShortYear,
} from '../../lib/dateUtils';
import { getCategoryLabel, getCategoryColor } from '../../lib/settings';
import { AlertCircle, ChevronRight, ChevronDown, ChevronUp, Check, Calendar, CalendarClock } from 'lucide-react';
import { CustomSelect } from '../ui/CustomSelect';
import {
  InvoiceEndMonthTooltip,
  useListInvoiceEndMonthHover,
} from '../ui/InvoiceEndMonthTooltip';

const DAY_OPTIONS = Array.from({ length: 31 }, (_, i) => ({
  value: i + 1,
  label: `Dia ${String(i + 1).padStart(2, '0')}`,
}));

function stripAlertFields(item: UpcomingInvoiceItem): Transaction {
  const { diffDays: _d, urgency: _u, ...tx } = item;
  return tx;
}

export interface UpcomingInvoiceItem extends Transaction {
  diffDays: number;
  urgency: 'overdue' | 'today' | 'soon' | 'later';
}

interface UpcomingBillsAlertProps {
  upcomingInvoices: UpcomingInvoiceItem[];
  overdueCount: number;
  dueTodayCount: number;
  dueSoonCount: number;
  reminderDays?: number;
  onNavigateToPending?: () => void;
  onUpdateTransaction?: (tx: Transaction) => void;
  onPostponeTransaction?: (tx: Transaction) => Promise<boolean> | void;
}

export const UpcomingBillsAlert: React.FC<UpcomingBillsAlertProps> = ({
  upcomingInvoices,
  overdueCount,
  dueTodayCount,
  dueSoonCount,
  reminderDays = 5,
  onNavigateToPending,
  onUpdateTransaction,
  onPostponeTransaction,
}) => {
  const { hoveredInfo, hoveredRemainingInfo, hoveredAnchor, handleEnter, handleLeave } =
    useListInvoiceEndMonthHover();
  const [showAll, setShowAll] = useState(false);
  const gridRef = useRef<HTMLDivElement>(null);

  const hasMore = upcomingInvoices.length > 4;
  const visibleInvoices = showAll ? upcomingInvoices : upcomingInvoices.slice(0, 4);

  useStaggerReveal(gridRef, '[data-anime-alert-card]', [showAll, visibleInvoices.length], {
    delayStep: 42,
    duration: 460,
    translateY: 12,
  });

  if (upcomingInvoices.length === 0) return null;

  return (
    <div className="velora-card p-4 sm:p-5 border-amber-300/60 dark:border-amber-500/30">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-(--border-hairline)">
        <div className="flex items-center gap-2.5 min-w-0">
          <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2 flex-wrap">
              <span>Vencimentos próximos</span>
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300">
                {upcomingInvoices.length} {upcomingInvoices.length === 1 ? 'fatura' : 'faturas'}
              </span>
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5">
              {overdueCount > 0 && (
                <span className="text-rose-600 dark:text-rose-400 font-medium">
                  {overdueCount} atrasada(s)
                </span>
              )}
              {dueTodayCount > 0 && (
                <span className="text-amber-600 dark:text-amber-400 font-medium">
                  {dueTodayCount} vence(m) hoje
                </span>
              )}
              {dueSoonCount > 0 && (
                <span>
                  {dueSoonCount} {dueSoonCount === 1 ? 'vai vencer' : 'vão vencer'} nos próximos {reminderDays} dias
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
          {hasMore && (
            <button
              type="button"
              onClick={() => setShowAll((prev) => !prev)}
              className="text-xs font-medium text-indigo-600 dark:text-indigo-300 hover:bg-indigo-500/10 px-2.5 py-1 rounded-lg inline-flex items-center gap-1 transition-colors cursor-pointer"
            >
              <span>{showAll ? 'Mostrar menos' : `Ver todas (${upcomingInvoices.length})`}</span>
              {showAll ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          )}
          <button
            type="button"
            onClick={onNavigateToPending}
            className="text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white inline-flex items-center gap-1 cursor-pointer"
          >
            Ver pendentes <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div ref={gridRef} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-3.5">
        {visibleInvoices.map((tx) => {
          const catColor = getCategoryColor(tx.category || 'outros');
          const catLabel = getCategoryLabel(tx.category || 'outros');

          let badgeText = '';
          let badgeClass = '';
          if (tx.urgency === 'overdue') {
            badgeText = `Atrasada há ${Math.abs(tx.diffDays)}d`;
            badgeClass = 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300';
          } else if (tx.urgency === 'today') {
            badgeText = 'Vence hoje';
            badgeClass = 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300';
          } else {
            badgeText = tx.diffDays === 1 ? 'Vence amanhã' : `Em ${tx.diffDays}d`;
            badgeClass = 'bg-amber-50/70 text-amber-700 dark:bg-amber-950/30 dark:text-amber-300';
          }

          return (
            <div
              key={getTransactionKey(tx)}
              data-anime-alert-card
              onMouseEnter={(e) => handleEnter(tx, e)}
              onMouseLeave={handleLeave}
              className="min-h-29 bg-(--surface-subtle) border border-(--border-hairline) hover:border-amber-500/35 hover:-translate-y-0.5 hover:shadow-md transition-all p-3.5 rounded-2xl flex flex-col justify-between gap-2.5"
            >
              <div className="min-w-0">
                <div className="flex items-center justify-between gap-1.5 mb-1">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-zinc-600 dark:text-zinc-300 truncate min-w-0">
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: catColor }} />
                    <span className="truncate">{catLabel}</span>
                  </span>
                  <span className={`text-[10.5px] font-medium px-1.5 py-0.5 rounded-md whitespace-nowrap shrink-0 ${badgeClass}`}>
                    {badgeText}
                  </span>
                </div>

                <h4 className="text-[13px] font-semibold text-zinc-900 dark:text-zinc-100 truncate" title={tx.description}>
                  {tx.description}
                </h4>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 flex items-center gap-1 mt-0.5">
                  <Calendar className="w-3 h-3 shrink-0" />
                  <span>{formatFullDate(tx.date)}</span>
                  {(() => {
                    const rem = getInstallmentRemainingInfo(tx);
                    if (!rem || rem.remainingAmount <= 0) return null;
                    return (
                      <span className="ml-auto font-mono-numbers font-semibold text-[10.5px] text-amber-600 dark:text-amber-400 truncate">
                        {tx.currentInstallment || 1}/{rem.totalInstallments} · Falta {formatCurrency(rem.remainingAmount)}
                      </span>
                    );
                  })()}
                </p>
              </div>

              <div className="pt-2 border-t border-(--border-hairline) flex items-center justify-between gap-1.5">
                <span className="text-[13px] font-semibold font-mono-numbers text-zinc-900 dark:text-zinc-100 truncate">
                  {formatCurrency(tx.amount)}
                </span>
                {onUpdateTransaction && (
                  <div className="flex items-center gap-1 shrink-0">
                    <CustomSelect
                      value={getDayFromDateString(tx.date)}
                      onChange={(val) => {
                        const chosenDay = Number(val);
                        onUpdateTransaction({
                          ...stripAlertFields(tx),
                          date: setDayInDateString(tx.date, chosenDay),
                        });
                      }}
                      icon={<Calendar className="w-3 h-3 text-zinc-400" />}
                      size="xs"
                      variant="subtle"
                      className="shrink-0"
                      menuMinWidth={120}
                      title="Alterar dia de vencimento"
                      options={DAY_OPTIONS}
                    />
                    {onPostponeTransaction && !tx.isFixed && (
                      <button
                        type="button"
                        onClick={() => onPostponeTransaction(stripAlertFields(tx))}
                        className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 text-sky-600 dark:text-sky-300 border border-sky-500/25 transition-colors cursor-pointer shrink-0"
                        title={`Adiar para ${formatMonthShortYear(shiftDateByMonths(tx.date, 1))} (+1 mês)`}
                        aria-label={`Adiar fatura ${tx.description} para o próximo mês`}
                      >
                        <CalendarClock className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        pulseElement(e.currentTarget, 'pop');
                        celebrateBurst(e.currentTarget, '#10b981', 10);
                        onUpdateTransaction({ ...stripAlertFields(tx), isPaid: true });
                      }}
                      className="inline-flex items-center gap-1 px-2 py-1 min-h-7 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap"
                      title="Marcar como paga"
                    >
                      <Check className="w-3 h-3 shrink-0" />
                      <span>Pagar</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
      <InvoiceEndMonthTooltip
        info={hoveredInfo}
        remainingInfo={hoveredRemainingInfo}
        anchor={hoveredAnchor}
      />
    </div>
  );
};
