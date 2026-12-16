import { Transaction } from '../../types';
import { CustomAccount, getAccountLabel } from '../../lib/settings';
import { isIncomeDue } from '../../lib/dateUtils';
import type { TableGroupBy } from '../../hooks/useTransactionTableState';

export interface TransactionGroupBucket {
  key: string;
  label: string;
  dotColor?: string;
  items: Transaction[];
  totalAmount: number;
  settledAmount: number;
  pendingAmount: number;
  overdueCount: number;
}

export function buildTransactionGroups(
  items: Transaction[],
  groupBy: TableGroupBy,
  variant: 'expense' | 'income',
  customAccs: CustomAccount[],
  todayIso: string
): TransactionGroupBucket[] {
  if (groupBy === 'none') return [];

  const buckets = new Map<string, TransactionGroupBucket>();

  for (const tx of items) {
    let key: string;
    let label: string;
    let dotColor: string | undefined;

    if (groupBy === 'account') {
      const accId = (tx.account || '').trim();
      if (!accId) {
        key = '__none__';
        label = 'Sem conta definida';
        dotColor = '#94a3b8';
      } else {
        key = accId;
        const found = customAccs.find((a) => a.id === accId);
        label = found?.label || getAccountLabel(accId);
        dotColor = found?.color || 'var(--accent-500)';
      }
    } else {
      const folder = (tx.group || '').trim();
      if (!folder) {
        key = '__none__';
        label = 'Sem pasta';
        dotColor = '#94a3b8';
      } else {
        key = folder;
        label = folder;
        dotColor = '#8b5cf6';
      }
    }

    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = {
        key,
        label,
        dotColor,
        items: [],
        totalAmount: 0,
        settledAmount: 0,
        pendingAmount: 0,
        overdueCount: 0,
      };
      buckets.set(key, bucket);
    }

    const amt = tx.amount || 0;
    bucket.items.push(tx);
    bucket.totalAmount += amt;

    if (variant === 'income') {
      if (isIncomeDue(tx, todayIso)) {
        bucket.settledAmount += amt;
      } else {
        bucket.pendingAmount += amt;
      }
    } else {
      if (tx.isPaid) {
        bucket.settledAmount += amt;
      } else {
        bucket.pendingAmount += amt;
        if (tx.date && tx.date.split('T')[0] < todayIso) {
          bucket.overdueCount += 1;
        }
      }
    }
  }

  return Array.from(buckets.values()).sort((a, b) => {
    if (a.key === '__none__' && b.key !== '__none__') return 1;
    if (b.key === '__none__' && a.key !== '__none__') return -1;
    return b.totalAmount - a.totalAmount;
  });
}
