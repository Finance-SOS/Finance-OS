import React, { useMemo } from 'react';
import { Transaction } from '../../types';
import { formatCurrency } from '../../lib/utils';
import { isIncomeDue } from '../../lib/dateUtils';
import { useSettings, getAccountLabel } from '../../lib/settings';
import { CreditCard, ArrowUpRight, ArrowDownRight } from 'lucide-react';

interface AccountsBalanceCardProps {
  filteredTransactions: Transaction[];
}

export const AccountsBalanceCard: React.FC<AccountsBalanceCardProps> = ({ filteredTransactions }) => {
  const { accounts: customAccs } = useSettings();

  const accountStats = useMemo(() => {
    const map = new Map<string, { id: string; label: string; color: string; income: number; expense: number; count: number }>();

    filteredTransactions.forEach((tx) => {
      const accId = (tx.account || '').trim() || '__unassigned__';
      const found = customAccs.find((a) => a.id === accId);
      const label = accId === '__unassigned__' ? 'Sem conta definida' : (found?.label || getAccountLabel(accId));
      const color = accId === '__unassigned__' ? '#94a3b8' : (found?.color || '#6366f1');

      const entry = map.get(accId) || { id: accId, label, color, income: 0, expense: 0, count: 0 };
      if (tx.type === 'income') {
        if (isIncomeDue(tx)) {
          entry.income += tx.amount || 0;
          entry.count += 1;
        }
      } else {
        entry.expense += tx.amount || 0;
        entry.count += 1;
      }
      map.set(accId, entry);
    });

    return Array.from(map.values())
      .filter((a) => a.income > 0 || a.expense > 0)
      .sort((a, b) => (b.income + b.expense) - (a.income + a.expense));
  }, [filteredTransactions, customAccs]);

  if (accountStats.length === 0) return null;

  return (
    <div className="bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl sm:rounded-2xl p-4 sm:p-6 shadow-2xs">
      <div className="flex items-center justify-between gap-3 pb-4 border-b border-zinc-100 dark:border-[#20232b]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center border border-indigo-500/20">
            <CreditCard className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-semibold text-zinc-900 dark:text-zinc-100">
              Movimentação & Saldo por Conta
            </h3>
            <p className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400">
              Entradas vencidas vs faturas agrupadas por conta ou método de pagamento
            </p>
          </div>
        </div>
        <span className="text-[11px] font-mono font-bold px-2.5 py-1 rounded-full bg-zinc-100 dark:bg-[#1d2029] text-zinc-600 dark:text-zinc-300">
          {accountStats.length} {accountStats.length === 1 ? 'conta' : 'contas'}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 pt-4">
        {accountStats.map((acc) => {
          const net = acc.income - acc.expense;
          const isPositive = net >= 0;
          return (
            <div
              key={acc.id}
              className="p-4 rounded-2xl bg-zinc-50/80 dark:bg-[#0e1118] border border-zinc-200/80 dark:border-[#232631] flex flex-col justify-between gap-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: acc.color }} />
                  <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                    {acc.label}
                  </span>
                </div>
                <span className="text-[10px] font-mono font-bold text-zinc-400 dark:text-zinc-500 shrink-0">
                  {acc.count} {acc.count === 1 ? 'item' : 'itens'}
                </span>
              </div>

              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                  Saldo líquido
                </span>
                <span
                  className={`text-base font-semibold font-mono-numbers ${
                    isPositive ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {isPositive ? '+' : ''}
                  {formatCurrency(net)}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2.5 border-t border-zinc-200/70 dark:border-[#1e212b] text-[11px] font-bold">
                <div className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-mono-numbers">
                  <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{formatCurrency(acc.income)}</span>
                </div>
                <div className="flex items-center justify-end gap-1 text-rose-600 dark:text-rose-400 font-mono-numbers">
                  <ArrowDownRight className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{formatCurrency(acc.expense)}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
