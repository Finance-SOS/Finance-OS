import React from 'react';
import { Transaction } from '../../types';
import { formatCurrency, formatDate } from '../../lib/utils';
import { setDayInDateString, getDayFromDateString } from '../../lib/dateUtils';
import { getCategoryLabel, getCategoryColor } from '../../lib/settings';
import { AlertTriangle, ChevronRight, Check, Calendar } from 'lucide-react';

export interface UpcomingInvoiceItem extends Transaction {
  diffDays: number;
  urgency: 'overdue' | 'today' | 'soon' | 'later';
}

interface UpcomingBillsAlertProps {
  upcomingInvoices: UpcomingInvoiceItem[];
  overdueCount: number;
  dueTodayCount: number;
  dueSoonCount: number;
  onNavigateToPending?: () => void;
  onUpdateTransaction?: (tx: Transaction) => void;
}

export const UpcomingBillsAlert: React.FC<UpcomingBillsAlertProps> = ({
  upcomingInvoices,
  overdueCount,
  dueTodayCount,
  dueSoonCount,
  onNavigateToPending,
  onUpdateTransaction,
}) => {
  if (upcomingInvoices.length === 0) return null;

  return (
    <div className="bg-amber-500/5 dark:bg-amber-950/20 border border-amber-500/30 rounded-2xl p-5 shadow-xs transition-all">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-amber-500/20">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center border border-amber-500/30 shrink-0">
            <AlertTriangle className="w-5 h-5 stroke-[2.2]" />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-900 dark:text-zinc-100 flex items-center gap-2">
              Alertas de Vencimento
              <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-500/30">
                {upcomingInvoices.length} {upcomingInvoices.length === 1 ? 'fatura requer atenção' : 'faturas requerem atenção'}
              </span>
            </h3>
            <p className="text-[11px] font-bold text-slate-500 dark:text-zinc-400">
              {overdueCount > 0 && <span className="text-rose-600 dark:text-rose-400 font-black mr-2">⚠️ {overdueCount} atrasada(s)</span>}
              {dueTodayCount > 0 && <span className="text-amber-600 dark:text-amber-400 font-black mr-2">🚨 {dueTodayCount} vence(m) hoje</span>}
              {dueSoonCount > 0 && <span className="text-blue-600 dark:text-blue-400 font-black">⏳ {dueSoonCount} vence(m) nos próximos 5 dias</span>}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onNavigateToPending}
          className="text-xs font-black text-amber-700 dark:text-amber-300 hover:text-amber-800 dark:hover:text-amber-200 inline-flex items-center gap-1 cursor-pointer self-start sm:self-auto"
        >
          Ver todas as pendentes <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-3">
        {upcomingInvoices.slice(0, 6).map((tx) => {
          const catColor = getCategoryColor(tx.category || 'outros');
          const catLabel = getCategoryLabel(tx.category || 'outros');

          let badgeText = '';
          let badgeClass = '';
          if (tx.urgency === 'overdue') {
            badgeText = `Atrasada há ${Math.abs(tx.diffDays)} dia(s)`;
            badgeClass = 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30';
          } else if (tx.urgency === 'today') {
            badgeText = 'Vence Hoje!';
            badgeClass = 'bg-amber-500/20 text-amber-800 dark:text-amber-300 border-amber-500/40 animate-pulse';
          } else {
            badgeText = `Vence em ${tx.diffDays} dia(s)`;
            badgeClass = 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30';
          }

          return (
            <div 
              key={tx.id}
              className="bg-white dark:bg-[#111726] border border-amber-500/20 dark:border-amber-500/20 p-3.5 rounded-xl shadow-xs flex flex-col justify-between gap-3 hover:border-amber-500/50 transition-all"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span 
                    className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md truncate max-w-28 text-white"
                    style={{ backgroundColor: catColor }}
                  >
                    {catLabel}
                  </span>
                  <span className={`text-[10px] font-black px-2 py-0.5 rounded-md border ${badgeClass}`}>
                    {badgeText}
                  </span>
                </div>

                <h4 className="text-xs font-black text-slate-900 dark:text-zinc-100 truncate mb-1" title={tx.description}>
                  {tx.description}
                </h4>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-bold text-slate-400 dark:text-zinc-500">
                    Vencimento: {formatDate(tx.date)}
                  </p>
                  {onUpdateTransaction && (
                    <div className="inline-flex items-center gap-1 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg px-1.5 py-0.5">
                      <Calendar className="w-3 h-3 text-indigo-500 shrink-0" />
                      <select
                        value={getDayFromDateString(tx.date)}
                        onChange={(e) => {
                          const chosenDay = Number(e.target.value);
                          onUpdateTransaction({
                            ...tx,
                            date: setDayInDateString(tx.date, chosenDay),
                          });
                        }}
                        className="bg-transparent text-[10px] font-black text-indigo-600 dark:text-indigo-400 outline-none cursor-pointer"
                        title="Alterar o dia de vencimento desta fatura"
                      >
                        {Array.from({ length: 31 }, (_, i) => i + 1).map(d => (
                          <option key={d} value={d} className="bg-slate-100 dark:bg-zinc-900 text-slate-900 dark:text-zinc-100">
                            Dia {String(d).padStart(2, '0')}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-white/5 flex items-center justify-between">
                <span className="text-sm font-black font-mono-numbers text-slate-900 dark:text-white">
                  {formatCurrency(tx.amount)}
                </span>
                {onUpdateTransaction && (
                  <button
                    type="button"
                    onClick={() => onUpdateTransaction({ ...tx, isPaid: true })}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500 text-emerald-700 dark:text-emerald-300 hover:text-white text-[11px] font-black border border-emerald-500/30 transition-all cursor-pointer"
                    title="Marcar como liquidada"
                  >
                    <Check className="w-3 h-3 stroke-3" />
                    Quitar
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
