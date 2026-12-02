import { Transaction, TransactionType } from '../../types';
import { addMonthsToDateString } from '../../lib/dateUtils';
import { generateClientId } from '../../lib/session';
import { normalizeForCategoryMatch } from '../../lib/categoryDetection';

export { detectCategoryFromDescription } from '../../lib/categoryDetection';
export type { DetectCategoryOptions } from '../../lib/categoryDetection';

export const DAY_OPTIONS = Array.from({ length: 31 }, (_, i) => ({
  value: i + 1,
  label: `Dia ${String(i + 1).padStart(2, '0')}`,
}));

export const INCOME_AMOUNT_PRESETS = [100, 500, 1000, 2500] as const;
export const EXPENSE_AMOUNT_PRESETS = [10, 50, 100, 500] as const;
export const QUICK_DUE_DAYS = [5, 10, 15, 20, 25] as const;
export const INSTALLMENT_PRESETS = [2, 3, 6, 10, 12, 18, 24] as const;
export const RECURRENCE_OPTIONS = ['semanal', 'mensal', 'anual'] as const;

export type RecurrenceFrequency = (typeof RECURRENCE_OPTIONS)[number];
export type InstallmentAmountMode = 'total' | 'installment';

export interface RecentDescriptionSuggestion {
  description: string;
  category: string;
  account?: string;
  group?: string;
  lastAmount: number;
  count: number;
}

export interface BuildTransactionPayloadInput {
  description: string;
  totalAmount: string;
  txType: TransactionType;
  category: string;
  date: string;
  isPaid: boolean;
  isInstallment: boolean;
  installmentAmountMode: InstallmentAmountMode;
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

/**
 * Aceita entradas em formato brasileiro (`1.250,90`, `150,50`) ou padrão (`1250.90`).
 */
export function parseAmountInput(raw: string): number {
  const cleaned = (raw || '').replace(/[^\d.,]/g, '').trim();
  if (!cleaned) return NaN;

  const lastComma = cleaned.lastIndexOf(',');
  const lastDot = cleaned.lastIndexOf('.');

  if (lastComma > lastDot) {
    // Ex.: "1.250,90" ou "150,50" -> vírgula é separador decimal
    const normalized = cleaned.replace(/\./g, '').replace(',', '.');
    return parseFloat(normalized);
  }

  if (lastDot > lastComma && lastComma !== -1) {
    // Ex.: "1,250.90" -> ponto é separador decimal
    const normalized = cleaned.replace(/,/g, '');
    return parseFloat(normalized);
  }

  // Apenas dígitos ou um único tipo de separador
  if (lastDot !== -1) {
    const parts = cleaned.split('.');
    // Múltiplos pontos são separadores de milhar (ex.: "1.000.000")
    if (parts.length > 2) {
      return parseFloat(parts.join(''));
    }
    return parseFloat(cleaned);
  }

  return parseFloat(cleaned.replace(',', '.'));
}

/**
 * Sanitiza digitação livre no campo monetário mantendo dígitos, vírgula e ponto.
 */
export function sanitizeAmountInput(raw: string): string {
  return raw.replace(/[^\d.,]/g, '');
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

export function collectRecentDescriptionSuggestions(
  transactions: Transaction[],
  txType: TransactionType,
  query: string,
  limit = 5,
): RecentDescriptionSuggestion[] {
  if (!transactions || transactions.length === 0) return [];

  const map = new Map<string, RecentDescriptionSuggestion>();
  for (const tx of transactions) {
    if (tx.type !== txType) continue;
    const desc = (tx.description || '').trim();
    if (!desc) continue;
    const key = normalizeForCategoryMatch(desc);
    if (!key) continue;

    const existing = map.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      map.set(key, {
        description: desc,
        category: tx.category || 'outros',
        account: tx.account,
        group: tx.group,
        lastAmount: tx.totalAmount || tx.amount,
        count: 1,
      });
    }
  }

  const normalizedQuery = normalizeForCategoryMatch(query);
  const items = Array.from(map.values()).filter((item) => {
    if (!normalizedQuery) return true;
    const normDesc = normalizeForCategoryMatch(item.description);
    // Oculta se o usuário já digitou exatamente essa descrição
    if (normDesc === normalizedQuery) return false;
    return normDesc.includes(normalizedQuery);
  });

  return items
    .sort((a, b) => b.count - a.count || a.description.localeCompare(b.description))
    .slice(0, limit);
}

export function calculateInstallmentBreakdown(
  amountNum: number,
  isInstallment: boolean,
  isIncome: boolean,
  instCountNum: number,
  mode: InstallmentAmountMode = 'total',
): { installmentValue: number; totalPurchaseValue: number } {
  const safeAmount = Number.isFinite(amountNum) && amountNum > 0 ? amountNum : 0;
  if (!isInstallment || isIncome || instCountNum <= 1) {
    const val = Number(safeAmount.toFixed(2));
    return { installmentValue: val, totalPurchaseValue: val };
  }

  if (mode === 'installment') {
    const installmentValue = Number(safeAmount.toFixed(2));
    const totalPurchaseValue = Number((safeAmount * instCountNum).toFixed(2));
    return { installmentValue, totalPurchaseValue };
  }

  const totalPurchaseValue = Number(safeAmount.toFixed(2));
  const installmentValue = Number((safeAmount / instCountNum).toFixed(2));
  return { installmentValue, totalPurchaseValue };
}

export function calculateInstallmentValue(
  amountNum: number,
  isInstallment: boolean,
  isIncome: boolean,
  instCountNum: number,
  mode: InstallmentAmountMode = 'total',
): number {
  return calculateInstallmentBreakdown(amountNum, isInstallment, isIncome, instCountNum, mode)
    .installmentValue;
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
  return `${format(startDate)} → ${format(endDate)}`;
}

export function formatShortDateBR(isoDate: string): string {
  if (!isoDate || !isoDate.includes('-')) return '';
  const [y, m, d] = isoDate.split('-');
  if (!y || !m || !d) return isoDate;
  return `${d}/${m}/${y}`;
}

export function buildTransactionPayload(
  input: BuildTransactionPayloadInput,
): BuiltTransactionPayload | null {
  const amountNum = parseAmountInput(input.totalAmount);
  if (isNaN(amountNum) || amountNum <= 0) return null;

  const isIncome = input.txType === 'income';
  const instCount =
    input.isInstallment && !isIncome
      ? Math.max(1, parseInt(input.totalInstallments, 10) || 1)
      : 1;
  const currInst =
    input.isInstallment && !isIncome
      ? Math.min(instCount, Math.max(1, parseInt(input.currentInstallment, 10) || 1))
      : 1;

  const { installmentValue, totalPurchaseValue } = calculateInstallmentBreakdown(
    amountNum,
    input.isInstallment,
    isIncome,
    instCount,
    input.installmentAmountMode,
  );

  // Se o usuário digitou um nome de nova pasta sem clicar em "Usar", aplica automaticamente no submit
  const trimmedGroup = (
    input.isCreatingNewFolder && input.newFolderName.trim() ? input.newFolderName : input.group
  ).trim();

  const tx: Transaction = {
    id: generateClientId('tx'),
    description: input.description.trim() || (isIncome ? 'Receita sem título' : 'Fatura sem título'),
    amount: installmentValue,
    totalAmount: totalPurchaseValue,
    currentInstallment: currInst,
    totalInstallments: instCount,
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
