import { Transaction } from '../types';
import {
  expandAndDeduplicateOccurrences,
  setDayInDateString,
  getDayFromDateString,
  didVirtualOccurrenceDayChange,
  isIncomeDue,
  getTransactionKey,
  InstallmentPayoffSummary,
  parsePostponedRecurrence,
  buildPostponedRecurrence,
  shiftDateByMonths,
} from './dateUtils';
import { generateClientId } from './session';
import type { ViewMode } from '../components/Header';

const MONGO_OBJECT_ID_RE = /^[a-fA-F0-9]{24}$/;

export function isSeriesId(rec: string | undefined): rec is string {
  if (!rec) return false;
  const trimmed = rec.trim();
  return MONGO_OBJECT_ID_RE.test(trimmed) || trimmed.startsWith('series:');
}

export function getPeriodRange(
  selectedMonth: number,
  selectedYear: number,
  viewMode: ViewMode,
  customStartDate: string,
  customEndDate: string
): { start: Date; end: Date } {
  let start: Date;
  let end: Date;

  if (viewMode === 'month') {
    start = new Date(selectedYear, selectedMonth, 1, 0, 0, 0, 0);
    end = new Date(selectedYear, selectedMonth + 1, 0, 23, 59, 59, 999);
  } else if (viewMode === '7days') {
    end = new Date();
    end.setHours(23, 59, 59, 999);
    start = new Date();
    start.setDate(start.getDate() - 7);
    start.setHours(0, 0, 0, 0);
  } else if (viewMode === '30days') {
    end = new Date();
    end.setHours(23, 59, 59, 999);
    start = new Date();
    start.setDate(start.getDate() - 30);
    start.setHours(0, 0, 0, 0);
  } else {
    start = customStartDate ? new Date(`${customStartDate}T00:00:00`) : new Date(selectedYear, selectedMonth, 1);
    end = customEndDate ? new Date(`${customEndDate}T23:59:59`) : new Date(selectedYear, selectedMonth + 1, 0, 23, 59, 59);
    if (isNaN(start.getTime())) start = new Date(selectedYear, selectedMonth, 1, 0, 0, 0, 0);
    if (isNaN(end.getTime())) end = new Date(selectedYear, selectedMonth + 1, 0, 23, 59, 59, 999);
    if (start > end) {
      const tmp = start;
      start = end;
      end = tmp;
    }
  }

  return { start, end };
}

function compareIsoDatesDesc(a: Transaction, b: Transaction): number {
  const da = a.date || '';
  const db = b.date || '';
  if (db > da) return 1;
  if (db < da) return -1;
  return 0;
}

export function sortTransactionsByDateDesc(items: Transaction[]): Transaction[] {
  return [...items].sort(compareIsoDatesDesc);
}

export function buildFilteredOccurrences(
  items: Transaction[],
  selectedMonth: number,
  selectedYear: number,
  viewMode: ViewMode,
  customStartDate: string,
  customEndDate: string
): Transaction[] {
  const { start, end } = getPeriodRange(selectedMonth, selectedYear, viewMode, customStartDate, customEndDate);
  const result = expandAndDeduplicateOccurrences(items, start, end);
  return result.sort(compareIsoDatesDesc);
}

export function normalizeServerTransaction(
  raw: Record<string, unknown>,
  type: 'expense' | 'income',
  fallbackId?: string
): Transaction {
  const id = String(raw.id || raw._id || fallbackId || '');
  return {
    ...(raw as unknown as Transaction),
    type,
    id,
  };
}

export function deduplicateRawIds(keysOrIds: string[]): string[] {
  // Aceita tanto IDs puros quanto chaves compostas (`id__date`) e deduplica para o backend
  return Array.from(new Set(keysOrIds.map((k) => k.split('__')[0])));
}

export function removeSeriesItemsById(items: Transaction[], id: string): Transaction[] {
  const txToDelete = items.find((tx) => tx.id === id);
  if (!txToDelete) return items.filter((tx) => tx.id !== id);
  const rec = txToDelete.recurrence;
  const baseId = isSeriesId(rec) ? rec : txToDelete.id;
  const isPostponedChild = Boolean(parsePostponedRecurrence(rec));
  return items.filter((tx) => {
    if (tx.id === id) return false;
    if (isPostponedChild) return true;
    if (tx.id === baseId || tx.recurrence === baseId) return false;
    const postponed = parsePostponedRecurrence(tx.recurrence);
    if (postponed?.parentId === baseId) return false;
    return true;
  });
}

export function removeSeriesItemsByIds(items: Transaction[], batchIds: string[]): Transaction[] {
  if (batchIds.length === 0) return items;
  const txsToDelete = items.filter((tx) => batchIds.includes(tx.id));
  const baseIds = new Set(
    txsToDelete
      .filter((tx) => !parsePostponedRecurrence(tx.recurrence))
      .map((tx) => (isSeriesId(tx.recurrence) ? tx.recurrence : tx.id))
  );
  const idsSet = new Set(batchIds);
  return items.filter((tx) => {
    if (idsSet.has(tx.id)) return false;
    if (baseIds.has(tx.id)) return false;
    if (tx.recurrence && baseIds.has(tx.recurrence)) return false;
    const postponed = parsePostponedRecurrence(tx.recurrence);
    if (postponed?.parentId && baseIds.has(postponed.parentId)) return false;
    return true;
  });
}

export function selectTransactionsByKeysOrIds(items: Transaction[], keysOrIds: string[]): Transaction[] {
  const selectedSet = new Set(keysOrIds);
  return items.filter((t) => selectedSet.has(getTransactionKey(t)) || selectedSet.has(t.id));
}

export interface BulkUpdateTargets {
  txsToUpdate: Transaction[];
  virtualItems: Transaction[];
  concreteExpenses: Transaction[];
  concreteIncomes: Transaction[];
}

export function partitionBulkUpdateTargets(
  filteredTransactions: Transaction[],
  keysOrIds: string[]
): BulkUpdateTargets {
  const txsToUpdate = selectTransactionsByKeysOrIds(filteredTransactions, keysOrIds);
  const virtualItems = txsToUpdate.filter((t) => t.originalDate && t.originalDate !== t.date);
  const concreteExpenses = txsToUpdate.filter(
    (t) => (!t.originalDate || t.originalDate === t.date) && t.type !== 'income'
  );
  const concreteIncomes = txsToUpdate.filter(
    (t) => (!t.originalDate || t.originalDate === t.date) && t.type === 'income'
  );
  return { txsToUpdate, virtualItems, concreteExpenses, concreteIncomes };
}

export type TransactionUpdatePlan =
  | { kind: 'create_concrete'; payload: Transaction }
  | { kind: 'update_existing'; payload: Transaction };

export function resolveTransactionUpdatePlan(
  updatedTx: Transaction,
  existingList: Transaction[],
  isIncome: boolean
): TransactionUpdatePlan {
  let payloadTx: Transaction = { ...updatedTx };
  const txType = isIncome ? ('income' as const) : ('expense' as const);

  if (payloadTx.originalDate && payloadTx.originalDate !== payloadTx.date) {
    const newDay = getDayFromDateString(payloadTx.date);
    const dayChanged = didVirtualOccurrenceDayChange(
      payloadTx.originalDate,
      payloadTx.date,
      payloadTx.recurrence
    );

    if (!dayChanged) {
      const parentSeriesId = isSeriesId(payloadTx.recurrence) ? payloadTx.recurrence : payloadTx.id;
      const { originalDate: _od, originalCurrentInstallment: _oci, ...rest } = payloadTx;
      const concreteTx: Transaction = {
        ...rest,
        type: txType,
        id: generateClientId('tx'),
        recurrence: parentSeriesId,
      };
      return { kind: 'create_concrete', payload: concreteTx };
    }

    // Quando o dia de vencimento mudou na projeção virtual, atualiza o dia na base preservando o isPaid original da base
    const baseTx = existingList.find((t) => t.id === updatedTx.id);
    const { originalDate, originalCurrentInstallment, ...rest } = payloadTx;
    payloadTx = {
      ...rest,
      date: setDayInDateString(originalDate, newDay),
      currentInstallment: originalCurrentInstallment || baseTx?.currentInstallment || payloadTx.currentInstallment,
      isPaid: baseTx ? baseTx.isPaid : rest.isPaid,
    };
  }

  return {
    kind: 'update_existing',
    payload: { ...payloadTx, type: txType },
  };
}

export interface PostponeTransactionPlan {
  update?: Transaction;
  create?: Transaction;
  nextDate: string;
  originMonth: string;
}

/**
 * Monta o plano seguro para adiar uma fatura (ex.: Dezembro → Janeiro) sem perder
 * o lançamento do mês destino nem deslocar séries fixas ou parceladas inteiras.
 */
export function buildPostponeTransactionPlan(
  tx: Transaction,
  monthsDelta = 1
): PostponeTransactionPlan {
  const cleanDate = (tx.date || '').split('T')[0];
  const nextDate = shiftDateByMonths(cleanDate, monthsDelta);
  const originMonth = cleanDate.slice(0, 7);
  const txType: 'income' | 'expense' = tx.type === 'income' ? 'income' : 'expense';
  const existingPostponed = parsePostponedRecurrence(tx.recurrence);

  // 1. Já foi adiada anteriormente: move apenas a data preservando o marcador de origem
  if (existingPostponed) {
    const { originalDate: _od, originalCurrentInstallment: _oci, ...rest } = tx;
    return {
      update: {
        ...rest,
        type: txType,
        date: nextDate,
        isFixed: false,
        isPaid: false,
      },
      nextDate,
      originMonth: existingPostponed.originMonth,
    };
  }

  // 2. Ocorrência virtual de uma série fixa ou parcelada: materializa no mês destino
  //    e marca `postponed:<parentId>:<originMonth>` para suprimir só o mês de origem
  if (tx.originalDate && tx.originalDate !== tx.date) {
    const parentSeriesId = isSeriesId(tx.recurrence) ? tx.recurrence : tx.id;
    const { originalDate: _od, originalCurrentInstallment: _oci, ...rest } = tx;
    return {
      create: {
        ...rest,
        id: generateClientId('tx'),
        type: txType,
        date: nextDate,
        isFixed: false,
        isPaid: false,
        recurrence: buildPostponedRecurrence(parentSeriesId, originMonth),
      },
      nextDate,
      originMonth,
    };
  }

  // 3. Ocorrência concreta já materializada de uma série (ex.: editada anteriormente)
  if (isSeriesId(tx.recurrence)) {
    const { originalDate: _od, originalCurrentInstallment: _oci, ...rest } = tx;
    return {
      update: {
        ...rest,
        type: txType,
        date: nextDate,
        isFixed: false,
        isPaid: false,
        recurrence: buildPostponedRecurrence(tx.recurrence, originMonth),
      },
      nextDate,
      originMonth,
    };
  }

  // 4. Documento base de uma série fixa: avança o início da série para o próximo mês
  //    e cria a cópia adiada da competência atual no próximo mês
  if (tx.isFixed) {
    const { originalDate: _od, originalCurrentInstallment: _oci, ...rest } = tx;
    return {
      update: {
        ...rest,
        type: txType,
        date: nextDate,
        isFixed: true,
        isPaid: false,
      },
      create: {
        ...rest,
        id: generateClientId('tx'),
        type: txType,
        date: nextDate,
        isFixed: false,
        isPaid: false,
        recurrence: buildPostponedRecurrence(tx.id, originMonth),
      },
      nextDate,
      originMonth,
    };
  }

  // 5. Documento base de uma série parcelada ainda com parcelas futuras
  const totalInst = tx.totalInstallments || 1;
  const currentInst = tx.currentInstallment || 1;
  if (totalInst > 1 && currentInst < totalInst) {
    const { originalDate: _od, originalCurrentInstallment: _oci, ...rest } = tx;
    return {
      update: {
        ...rest,
        type: txType,
        date: nextDate,
        currentInstallment: currentInst + 1,
        totalInstallments: totalInst,
        isFixed: false,
        isPaid: false,
      },
      create: {
        ...rest,
        id: generateClientId('tx'),
        type: txType,
        date: nextDate,
        currentInstallment: currentInst,
        totalInstallments: totalInst,
        isFixed: false,
        isPaid: false,
        recurrence: buildPostponedRecurrence(tx.id, originMonth),
      },
      nextDate,
      originMonth,
    };
  }

  // 6. Fatura avulsa ou última parcela: apenas move para o mês seguinte
  const { originalDate: _od, originalCurrentInstallment: _oci, ...rest } = tx;
  return {
    update: {
      ...rest,
      type: txType,
      date: nextDate,
      isFixed: false,
      isPaid: false,
      recurrence: buildPostponedRecurrence(null, originMonth),
    },
    nextDate,
    originMonth,
  };
}

export function buildDuplicateTransaction(tx: Transaction): Transaction {
  const {
    id: _id,
    originalDate: _od,
    originalCurrentInstallment: _oci,
    ...rest
  } = tx;
  return {
    ...rest,
    id: generateClientId('tx'),
    description: `${tx.description} (Cópia)`,
  };
}

export function buildVirtualPayoffInstallments(
  virtualUnpaid: Transaction[],
  seriesId: string
): Array<Omit<Transaction, 'id'>> {
  return virtualUnpaid.map((occ) => {
    const { id: _id, originalDate: _od, originalCurrentInstallment: _oci, ...rest } = occ;
    return {
      ...rest,
      type: 'expense' as const,
      isFixed: false,
      isPaid: true,
      recurrence: seriesId,
    };
  });
}

export interface SinglePayoffSettlement {
  settlementPayload: Omit<Transaction, 'id'>;
  discount: number;
}

export function buildSinglePayoffSettlement(
  summary: InstallmentPayoffSummary,
  payoffDate: string,
  payoffAmount: number
): SinglePayoffSettlement {
  const { baseTx, unpaidCount, remainingAmount } = summary;
  const baseDesc = baseTx.description.replace(/\s*\(Quitação[^)]*\)\s*$/i, '').trim() || 'Compra parcelada';
  const settledDesc = `${baseDesc}${unpaidCount > 1 ? ` (Quitação ${unpaidCount}x)` : ' (Quitação)'}`.slice(0, 200);
  const discount = Number(Math.max(0, remainingAmount - payoffAmount).toFixed(2));

  const settlementPayload: Omit<Transaction, 'id'> = {
    description: settledDesc,
    amount: payoffAmount,
    totalAmount: payoffAmount,
    currentInstallment: 1,
    totalInstallments: 1,
    type: 'expense',
    category: baseTx.category,
    date: payoffDate,
    isFixed: false,
    isPaid: true,
    recurrence: '',
    account: baseTx.account || '',
    group: baseTx.group || '',
    attachment: baseTx.attachment || '',
  };

  return { settlementPayload, discount };
}

export function calculateCurrentMonthIncome(filteredIncomes: Transaction[]): number {
  return Number(
    filteredIncomes
      .filter((tx) => isIncomeDue(tx))
      .reduce((acc, tx) => acc + (tx.amount || 0), 0)
      .toFixed(2)
  );
}

export function calculateCurrentMonthExpense(filteredExpenses: Transaction[]): number {
  return Number(
    filteredExpenses
      .reduce((acc, tx) => acc + (tx.amount || 0), 0)
      .toFixed(2)
  );
}

export function calculatePreviousMonthsAverageExpense(
  expenses: Transaction[],
  selectedMonth: number,
  selectedYear: number,
  monthsToCheck = 3
): number {
  if (monthsToCheck <= 0 || expenses.length === 0) return 0;

  // Única passagem cobrindo todo o intervalo de N meses anteriores
  const rangeStart = new Date(selectedYear, selectedMonth - monthsToCheck, 1, 0, 0, 0, 0);
  const rangeEnd = new Date(selectedYear, selectedMonth, 0, 23, 59, 59, 999);
  const occurrences = expandAndDeduplicateOccurrences(expenses, rangeStart, rangeEnd);
  let totalPrevious = 0;
  for (let i = 0; i < occurrences.length; i++) {
    totalPrevious += occurrences[i].amount || 0;
  }

  return Number((totalPrevious / monthsToCheck).toFixed(2));
}
