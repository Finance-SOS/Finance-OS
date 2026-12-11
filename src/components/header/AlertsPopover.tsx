import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Bell, Check, CheckCircle2, Clock, AlertCircle } from 'lucide-react';
import { formatCurrency } from '../../lib/utils';
import { formatFullDate } from '../../lib/categoryIcons';
import { getTransactionKey, type DueAlertItem } from '../../lib/dateUtils';
import type { Transaction } from '../../types';
import type { AppTab } from './headerUtils';

interface AlertsPopoverProps {
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
  menuRef: React.RefObject<HTMLDivElement | null>;
  upcomingBills: DueAlertItem[];
  upcomingIncomes: DueAlertItem[];
  onNavigateToIncomes?: () => void;
  onNavigateToTransactions?: (filters?: { status?: string; category?: string; folder?: string }) => void;
  onQuickPayTransaction?: (tx: Transaction) => void;
  setCurrentTab: (tab: AppTab) => void;
}

export function AlertsPopover({
  isOpen,
  onToggle,
  onClose,
  menuRef,
  upcomingBills,
  upcomingIncomes,
  onNavigateToIncomes,
  onNavigateToTransactions,
  onQuickPayTransaction,
  setCurrentTab,
}: AlertsPopoverProps) {
  const totalAlertsCount = upcomingBills.length + upcomingIncomes.length;
  const hasUrgentAlert =
    upcomingBills.some((b) => b.urgency === 'overdue' || b.urgency === 'today') ||
    upcomingIncomes.some((i) => i.urgency === 'today');

  return (
    <div className="relative shrink-0" ref={menuRef}>
      <button
        type="button"
        onClick={onToggle}
        className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center border backdrop-blur-md transition-colors cursor-pointer relative shrink-0 ${
          isOpen
            ? 'bg-white text-[#144350] border-white'
            : 'bg-white/12 hover:bg-white/22 border-white/20 text-white/90 hover:text-white'
        }`}
        aria-label="Avisos de vencimentos e recebimentos"
        aria-expanded={isOpen}
        title={
          totalAlertsCount > 0
            ? `${totalAlertsCount} aviso(s) de vencimento/recebimento`
            : 'Avisos de vencimentos'
        }
      >
        <Bell className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
        {totalAlertsCount > 0 && (
          <span
            className={`absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full text-[9px] font-bold flex items-center justify-center shadow-xs ${
              hasUrgentAlert
                ? 'bg-rose-500 text-white'
                : 'bg-amber-400 text-[#122a33]'
            }`}
          >
            {totalAlertsCount > 9 ? '9+' : totalAlertsCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.97 }}
            transition={{ duration: 0.14 }}
            className="fixed sm:absolute right-3 sm:right-0 top-16 sm:top-full sm:mt-2 w-[calc(100vw-1.5rem)] sm:w-96 max-w-sm rounded-2xl bg-white dark:bg-[#121e24] border border-zinc-200/90 dark:border-white/12 shadow-2xl shadow-black/20 z-50 overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-zinc-100 dark:border-white/8 flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                  Avisos de Vencimento
                </p>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  Faturas prestes a vencer e receitas a receber
                </p>
              </div>
              {totalAlertsCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-teal-50 dark:bg-teal-950/60 text-[#156773] dark:text-teal-300 text-[10.5px] font-semibold font-mono-numbers">
                  {totalAlertsCount}
                </span>
              )}
            </div>

            <div className="max-h-96 overflow-y-auto p-2.5 space-y-3">
              {totalAlertsCount === 0 ? (
                <div className="py-8 text-center">
                  <CheckCircle2 className="w-7 h-7 text-emerald-500 mx-auto mb-2 opacity-80" />
                  <p className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                    Tudo em dia!
                  </p>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                    Nenhuma fatura ou receita próxima do vencimento.
                  </p>
                </div>
              ) : (
                <>
                  {upcomingIncomes.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between px-1.5">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                          Receitas ({upcomingIncomes.length})
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            if (onNavigateToIncomes) onNavigateToIncomes();
                            else setCurrentTab('incomes');
                          }}
                          className="text-[10.5px] font-medium text-[#156773] dark:text-teal-300 hover:underline cursor-pointer"
                        >
                          Ver receitas
                        </button>
                      </div>

                      {upcomingIncomes.slice(0, 5).map((item) => {
                        const badge =
                          item.urgency === 'today'
                            ? item.isPaid
                              ? 'Vence hoje · Paga'
                              : 'Vence hoje'
                            : item.urgency === 'soon'
                              ? item.diffDays === 1
                                ? 'Vai receber amanhã'
                                : `Vai receber em ${item.diffDays}d`
                              : `Venceu há ${Math.abs(item.diffDays)}d`;

                        return (
                          <div
                            key={getTransactionKey(item)}
                            className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200/70 dark:border-emerald-800/35"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                                {item.description}
                              </p>
                              <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                                <span
                                  className={`inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
                                    item.urgency === 'today'
                                      ? 'bg-emerald-500/20 text-emerald-800 dark:text-emerald-300'
                                      : item.urgency === 'soon'
                                        ? 'bg-sky-500/20 text-sky-800 dark:text-sky-300'
                                        : 'bg-amber-500/20 text-amber-800 dark:text-amber-300'
                                  }`}
                                >
                                  {item.urgency === 'today' && item.isPaid ? (
                                    <CheckCircle2 className="w-2.5 h-2.5" />
                                  ) : (
                                    <Clock className="w-2.5 h-2.5" />
                                  )}
                                  {badge}
                                </span>
                                <span className="text-[10px] font-mono-numbers text-zinc-500 dark:text-zinc-400">
                                  {formatFullDate(item.date)}
                                </span>
                              </div>
                            </div>
                            <span className="text-xs font-bold font-mono-numbers text-emerald-600 dark:text-emerald-400 shrink-0">
                              +{formatCurrency(item.amount)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {upcomingBills.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between px-1.5">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                          Faturas ({upcomingBills.length})
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            if (onNavigateToTransactions) onNavigateToTransactions({ status: 'pending' });
                            else setCurrentTab('transactions');
                          }}
                          className="text-[10.5px] font-medium text-[#156773] dark:text-teal-300 hover:underline cursor-pointer"
                        >
                          Ver pendentes
                        </button>
                      </div>

                      {upcomingBills.slice(0, 5).map((item) => {
                        const badge =
                          item.urgency === 'overdue'
                            ? `Atrasada há ${Math.abs(item.diffDays)}d`
                            : item.urgency === 'today'
                              ? 'Vence hoje'
                              : item.diffDays === 1
                                ? 'Vai vencer amanhã'
                                : `Vai vencer em ${item.diffDays}d`;

                        return (
                          <div
                            key={getTransactionKey(item)}
                            className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-zinc-50 dark:bg-white/4 border border-zinc-200/80 dark:border-white/8"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                                {item.description}
                              </p>
                              <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                                <span
                                  className={`inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
                                    item.urgency === 'overdue'
                                      ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                                      : 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                                  }`}
                                >
                                  <AlertCircle className="w-2.5 h-2.5" />
                                  {badge}
                                </span>
                                <span className="text-[10px] font-mono-numbers text-zinc-500 dark:text-zinc-400">
                                  {formatFullDate(item.date)}
                                </span>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <span className="text-xs font-bold font-mono-numbers text-zinc-900 dark:text-zinc-100">
                                {formatCurrency(item.amount)}
                              </span>
                              {onQuickPayTransaction && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const { diffDays: _d, urgency: _u, ...tx } = item;
                                    onQuickPayTransaction({ ...tx, isPaid: true });
                                  }}
                                  title="Marcar fatura como paga"
                                  className="w-6.5 h-6.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center transition-colors cursor-pointer"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
