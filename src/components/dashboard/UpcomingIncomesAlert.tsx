import React, { useRef, useState } from 'react';
import { Transaction } from '../../types';
import { formatCurrency } from '../../lib/utils';
import { useStaggerReveal } from '../../hooks/useAnime';
import { celebrateBurst, pulseElement } from '../../lib/animeEffects';
import { formatFullDate } from '../../lib/categoryIcons';
import { getTransactionKey, type DueAlertItem } from '../../lib/dateUtils';
import { TrendingUp, CheckCircle2, ArrowRight, Calendar, Clock, ChevronDown, ChevronUp } from 'lucide-react';

export type UpcomingIncomeItem = DueAlertItem;

function stripIncomeAlertFields(item: UpcomingIncomeItem): Transaction {
  const { diffDays: _d, urgency: _u, ...tx } = item;
  return tx;
}

interface UpcomingIncomesAlertProps {
  upcomingIncomes: UpcomingIncomeItem[];
  reminderDays?: number;
  onConfirmIncome?: (tx: Transaction) => void;
  onNavigateToIncomes?: () => void;
}

export const UpcomingIncomesAlert: React.FC<UpcomingIncomesAlertProps> = ({
  upcomingIncomes,
  reminderDays = 3,
  onConfirmIncome,
  onNavigateToIncomes,
}) => {
  const [showAll, setShowAll] = useState(false);
  const gridRef = useRef<HTMLDivElement>(null);

  const hasMore = (upcomingIncomes?.length || 0) > 4;
  const visibleIncomes = showAll ? (upcomingIncomes || []) : (upcomingIncomes || []).slice(0, 4);

  useStaggerReveal(gridRef, '[data-anime-income-card]', [showAll, visibleIncomes.length], {
    delayStep: 42,
    duration: 460,
    translateY: 12,
  });

  if (!upcomingIncomes || upcomingIncomes.length === 0) return null;

  const totalAmount = upcomingIncomes.reduce((sum, tx) => sum + (tx.amount || 0), 0);
  const dueTodayCount = upcomingIncomes.filter((tx) => tx.urgency === 'today').length;
  const comingSoonCount = upcomingIncomes.filter((tx) => tx.urgency === 'soon').length;
  const overdueCount = upcomingIncomes.filter((tx) => tx.urgency === 'overdue').length;

  return (
    <div className="velora-card p-4 sm:p-5 border-emerald-500/30">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-(--border-hairline)">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center border border-emerald-500/25 shrink-0">
            <TrendingUp className="w-4.5 h-4.5 stroke-[2.2]" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2 flex-wrap">
              <span>Avisos de receitas</span>
              <span className="text-[10.5px] font-mono font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                {upcomingIncomes.length} • +{formatCurrency(totalAmount)}
              </span>
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5">
              {dueTodayCount > 0 && (
                <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                  {dueTodayCount} vence(m) hoje (marcada como paga)
                </span>
              )}
              {comingSoonCount > 0 && (
                <span className="font-medium text-sky-700 dark:text-sky-300">
                  {comingSoonCount} {comingSoonCount === 1 ? 'vai receber' : 'vão receber'} nos próximos {reminderDays} dias
                </span>
              )}
              {overdueCount > 0 && (
                <span className="font-medium text-amber-700 dark:text-amber-300">
                  {overdueCount} vencida(s) aguardando confirmação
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
              <span>{showAll ? 'Mostrar menos' : `Ver todas (${upcomingIncomes.length})`}</span>
              {showAll ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          )}
          {onNavigateToIncomes && (
            <button
              type="button"
              onClick={onNavigateToIncomes}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-200 border border-emerald-500/25 text-xs font-semibold transition-colors cursor-pointer shrink-0"
            >
              <span>Ver receitas</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      <div ref={gridRef} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-3.5">
        {visibleIncomes.map((tx) => {
          let badgeText = '';
          let badgeClass = '';
          if (tx.urgency === 'today') {
            badgeText = 'Vence hoje';
            badgeClass = 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30';
          } else if (tx.urgency === 'soon') {
            badgeText = tx.diffDays === 1 ? 'Amanhã' : `Em ${tx.diffDays}d`;
            badgeClass = 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30';
          } else {
            badgeText = `Venceu há ${Math.abs(tx.diffDays)}d`;
            badgeClass = 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30';
          }

          return (
            <div
              key={getTransactionKey(tx)}
              data-anime-income-card
              className="min-h-29 flex flex-col justify-between gap-2.5 p-3.5 rounded-2xl bg-(--surface-subtle) border border-emerald-500/25 hover:border-emerald-500/45 hover:-translate-y-0.5 hover:shadow-md transition-all"
            >
              <div className="min-w-0">
                <div className="flex items-center justify-between gap-1.5 mb-1">
                  <span className={`inline-flex items-center gap-1 text-[10.5px] font-semibold px-1.5 py-0.5 rounded-full border whitespace-nowrap ${badgeClass}`}>
                    {tx.urgency === 'soon' ? <Clock className="w-3 h-3" /> : <Calendar className="w-3 h-3" />}
                    <span>{badgeText}</span>
                  </span>
                  <span className="text-[11px] font-mono-numbers text-zinc-500 dark:text-zinc-400 shrink-0">
                    {formatFullDate(tx.date)}
                  </span>
                </div>
                <p className="text-[13px] font-semibold text-zinc-900 dark:text-zinc-100 truncate" title={tx.description}>
                  {tx.description}
                </p>
              </div>

              <div className="pt-2 border-t border-(--border-hairline) flex items-center justify-between gap-1.5">
                <span className="text-[13px] text-emerald-600 dark:text-emerald-400 font-mono-numbers font-bold truncate">
                  +{formatCurrency(tx.amount)}
                </span>

                {tx.urgency === 'today' && tx.isPaid ? (
                  <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[11px] font-semibold shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Paga</span>
                  </span>
                ) : tx.urgency === 'soon' ? (
                  <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-sky-500/12 text-sky-700 dark:text-sky-300 text-[11px] font-medium shrink-0">
                    <Clock className="w-3 h-3" />
                    <span>Agendada</span>
                  </span>
                ) : onConfirmIncome ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      pulseElement(e.currentTarget, 'pop');
                      celebrateBurst(e.currentTarget, '#10b981', 10);
                      onConfirmIncome({ ...stripIncomeAlertFields(tx), isPaid: true });
                    }}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold shadow-xs transition-colors cursor-pointer shrink-0"
                    title="Confirmar que esta receita foi recebida"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Recebi</span>
                  </button>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
