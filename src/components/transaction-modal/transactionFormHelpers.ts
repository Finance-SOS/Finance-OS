import { Transaction, TransactionType } from '../../types';
import { categoryKeywords } from '../../lib/constants';
import { addMonthsToDateString } from '../../lib/dateUtils';
import { generateClientId } from '../../lib/session';

export const DAY_OPTIONS = Array.from({ length: 31 }, (_, i) => ({
  value: i + 1,
  label: `Dia ${String(i + 1).padStart(2, '0')}`,
}));

export const INCOME_AMOUNT_PRESETS = [100, 500, 1000, 2500] as const;
export const EXPENSE_AMOUNT_PRESETS = [10, 50, 100, 500] as const;
export const QUICK_DUE_DAYS = [5, 10, 15, 20, 25] as const;
export const INSTALLMENT_PRESETS = [2, 3, 6, 10, 12, 24] as const;
export const RECURRENCE_OPTIONS = ['mensal', 'semanal', 'anual'] as const;

export type RecurrenceFrequency = (typeof RECURRENCE_OPTIONS)[number];

export interface BuildTransactionPayloadInput {
  description: string;
  totalAmount: string;
  txType: TransactionType;
  category: string;
  date: string;
  isPaid: boolean;
  isInstallment: boolean;
  isFixed: boolean;
  recurrence: RecurrenceFrequency;
  totalInstallments: string;
  currentInstallment: string;
  account: string;
  attachment: string;
  group: string;
  isCreatingNewFolder: boolean;
  newFolderName: string;
}

export interface BuiltTransactionPayload {
  tx: Transaction;
  trimmedGroup: string;
}

export function parseAmountInput(raw: string): number {
  return parseFloat(raw.replace(',', '.'));
}

export function detectCategoryFromDescription(description: string): string | null {
  const lowerVal = (description || '').toLowerCase();
  for (const [cat, keywords] of Object.entries(categoryKeywords)) {
    if (keywords.some((kw) => lowerVal.includes(kw))) {
      return cat;
    }
  }
  return null;
}

export function collectAvailableFolders(
  transactions: Transaction[],
  savedCustomFolders: string[],
): string[] {
  const set = new Set<string>();
  if (transactions && transactions.length > 0) {
    transactions.forEach((t) => {
      if (t.group && t.group.trim()) set.add(t.group.trim());
    });
  }
  savedCustomFolders.forEach((f) => {
    if (f && f.trim()) set.add(f.trim());
  });
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

export function calculateInstallmentValue(
  amountNum: number,
  isInstallment: boolean,
  isIncome: boolean,
  instCountNum: number,
): number {
  return isInstallment && !isIncome && instCountNum > 0
    ? Number((amountNum / instCountNum).toFixed(2))
    : Number(amountNum.toFixed(2));
}

export function formatInstallmentDateSample(
  date: string,
  instCountNum: number,
  currentInstNum: number,
): string {
  if (!date) return '';
  const endDateIso = addMonthsToDateString(date, Math.max(0, instCountNum - currentInstNum));
  const [sy, sm, sd] = date.split('-').map(Number);
  const [ey, em, ed] = endDateIso.split('-').map(Number);
  const startDate = new Date(sy, sm - 1, sd);
  const endDate = new Date(ey, em - 1, ed);
  const format = (dt: Date) => dt.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' });
  return `Início: ${format(startDate)} • Término: ${format(endDate)}`;
}

export function buildTransactionPayload(
  input: BuildTransactionPayloadInput,
): BuiltTransactionPayload | null {
  const amountNum = parseAmountInput(input.totalAmount);
  if (isNaN(amountNum) || amountNum <= 0) return null;

  const isIncome = input.txType === 'income';
  let finalAmount = Number(amountNum.toFixed(2));
  const finalTotalAmount = Number(amountNum.toFixed(2));
  let finalCurrent = 1;
  let finalTotalInst = 1;

  if (input.isInstallment && !isIncome) {
    const instCount = Math.max(1, parseInt(input.totalInstallments, 10) || 1);
    const currInst = Math.min(instCount, Math.max(1, parseInt(input.currentInstallment, 10) || 1));
    finalAmount = Number((amountNum / instCount).toFixed(2));
    finalCurrent = currInst;
    finalTotalInst = instCount;
  }

  // Se o usuário digitou um nome de nova pasta sem clicar em "Usar", aplica automaticamente no submit
  const trimmedGroup = (
    input.isCreatingNewFolder && input.newFolderName.trim() ? input.newFolderName : input.group
  ).trim();

  const tx: Transaction = {
    id: generateClientId('tx'),
    description: input.description.trim() || (isIncome ? 'Receita sem título' : 'Fatura sem título'),
    amount: finalAmount,
    totalAmount: finalTotalAmount,
    currentInstallment: finalCurrent,
    totalInstallments: finalTotalInst,
    type: input.txType,
    category: input.category,
    date: input.date,
    isFixed: input.isFixed,
    isPaid: input.isPaid,
    recurrence: input.isFixed ? input.recurrence : undefined,
    account: input.account || undefined,
    attachment: input.attachment.trim() || undefined,
    group: trimmedGroup || undefined,
  };

  return { tx, trimmedGroup };
}
