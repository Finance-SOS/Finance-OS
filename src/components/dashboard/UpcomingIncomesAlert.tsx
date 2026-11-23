import React from 'react';
import { Transaction } from '../../types';
import { formatCurrency } from '../../lib/utils';
import { formatFullDate } from '../../lib/categoryIcons';
import { TrendingUp, CheckCircle2, ArrowRight, Calendar } from 'lucide-react';

interface UpcomingIncomesAlertProps {
  dueUnconfirmedIncomes: Transaction[];
  onConfirmIncome?: (tx: Transaction) => void;
  onNavigateToIncomes?: () => void;
}

export const UpcomingIncomesAlert: React.FC<UpcomingIncomesAlertProps> = ({
  dueUnconfirmedIncomes,
  onConfirmIncome,
  onNavigateToIncomes,
}) => {
  if (!dueUnconfirmedIncomes || dueUnconfirmedIncomes.length === 0) return null;

  const totalPendingConfirm = dueUnconfirmedIncomes.reduce((sum, tx) => sum + (tx.amount || 0), 0);

  return (
    <div className="bg-emerald-50/80 dark:bg-emerald-950/20 border border-emerald-200/90 dark:border-emerald-800/40 rounded-3xl p-4 sm:p-5 shadow-2xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-emerald-200/60 dark:border-emerald-800/30">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center border border-emerald-500/25 shrink-0">
            <TrendingUp className="w-5 h-5 stroke-[2.2]" />
          </div>
          <div>
            <h3 className="text-sm font-black text-emerald-950 dark:text-emerald-100 flex items-center gap-2 flex-wrap">
              <span>Receitas vencidas aguardando confirmação</span>
              <span className="text-[10px] font-mono font-black px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-800 dark:text-emerald-300">
                {dueUnconfirmedIncomes.length} • +{formatCurrency(totalPendingConfirm)}
              </span>
            </h3>
            <p className="text-[11px] font-bold text-emerald-700/80 dark:text-emerald-300/80">
              Essas entradas já chegaram à data de vencimento — confirme quando cair na conta.
            </p>
          </div>
        </div>
        {onNavigateToIncomes && (
          <button
            type="button"
            onClick={onNavigateToIncomes}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/90 dark:bg-emerald-900/40 hover:bg-white dark:hover:bg-emerald-900/70 text-emerald-700 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-700/50 text-xs font-extrabold transition-colors cursor-pointer self-start sm:self-auto shrink-0"
          >
            <span>Ver receitas</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-3">
        {dueUnconfirmedIncomes.slice(0, 6).map((tx) => (
          <div
            key={tx.id}
            className="flex items-center justify-between gap-2.5 p-3 rounded-2xl bg-white/90 dark:bg-[#111726]/90 border border-emerald-200/70 dark:border-emerald-800/30"
          >
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-slate-900 dark:text-zinc-100 truncate">
                {tx.description}
              </p>
              <div className="flex items-center gap-2 mt-0.5 text-[11px] font-bold text-slate-500 dark:text-zinc-400">
                <span className="inline-flex items-center gap-1 font-mono-numbers">
                  <Calendar className="w-3 h-3 text-emerald-500" />
                  {formatFullDate(tx.date)}
                </span>
                <span className="text-emerald-600 dark:text-emerald-400 font-mono-numbers font-black">
                  +{formatCurrency(tx.amount)}
                </span>
              </div>
            </div>
            {onConfirmIncome && (
              <button
                type="button"
                onClick={() => onConfirmIncome({ ...tx, isPaid: true })}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-extrabold shadow-xs transition-colors cursor-pointer shrink-0"
                title="Confirmar que esta receita foi recebida"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Recebi</span>
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
