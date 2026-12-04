import { Transaction, TransactionType } from '../types';
import {
  detectCategoryFromDescription,
  normalizeForCategoryMatch,
} from './categoryDetection';
import { generateClientId } from './session';
import type { CustomCategory } from './settings';

export type StatementImportMode = 'card_invoice' | 'bank_statement';
export type StatementFileFormat = 'csv' | 'ofx';
export type CsvDelimiter = ';' | ',' | '\t';

export interface ParsedStatementRow {
  rowId: string;
  date: string; // ISO YYYY-MM-DD
  description: string;
  amount: number; // Always positive, rounded to 2 decimals
  rawAmount: number; // Signed value from the source file
  type: TransactionType;
  explicitType?: TransactionType;
  category: string;
  categoryAutoDetected: boolean;
  isPaid?: boolean;
  isDuplicate: boolean;
  duplicateReason?: string;
  selected: boolean;
  fitId?: string;
  sourceFormat: StatementFileFormat;
  sourceLine?: number;
}

export interface StatementParseResult {
  format: StatementFileFormat;
  detectedMode: StatementImportMode;
  rows: ParsedStatementRow[];
  skippedCount: number;
  duplicateCount: number;
  warnings: string[];
  detectedDelimiter?: CsvDelimiter;
  accountHint?: string;
}

export interface StatementParseOptions {
  mode?: StatementImportMode;
  categories?: CustomCategory[];
  existingTransactions?: Transaction[];
  fileName?: string;
}

export interface BuildImportTransactionsOptions {
  defaultAccount?: string;
  defaultGroup?: string;
  defaultPaid?: boolean;
}

const SUMMARY_LINE_PATTERNS = [
  /^saldo\s+(anterior|do\s+dia|atual|total|final|inicial|bloqueado|disponivel)\b/,
  /^s\s+a\s+l\s+d\s+o\b/,
  /^total(\s+da\s+fatura|\s+geral|\s+fatura|\s+de\s+despesas|\s+de\s+receitas)?$/,
  /^subtotal\b/,
  /^pagamento\s+minimo\b/,
  /^limite\s+(total|disponivel)\b/,
];

const HEADER_DATE_ALIASES = new Set([
  'data',
  'date',
  'dt',
  'data lancamento',
  'data do lancamento',
  'data da transacao',
  'data transacao',
  'data compra',
  'data da compra',
  'data movimento',
  'data mov',
  'data operacao',
  'vencimento',
  'data vencimento',
  'data de vencimento',
  'posted',
  'transaction date',
  'booking date',
  'dtposted',
]);

const HEADER_DESC_ALIASES = new Set([
  'descricao',
  'description',
  'title',
  'titulo',
  'estabelecimento',
  'historico',
  'lancamento',
  'memo',
  'detalhes',
  'detalhe',
  'estabelecimento descricao',
  'nome',
  'name',
  'payee',
  'merchant',
  'referencia',
  'descricao lancamento',
  'descricao do lancamento',
  'discriminacao',
]);

const HEADER_AMOUNT_ALIASES = new Set([
  'valor',
  'amount',
  'value',
  'valor parcela',
  'valor da parcela',
  'valor r$',
  'valor (r$)',
  'valor em r$',
  'valor total',
  'quantia',
  'preco',
  'montante',
  'valor lancamento',
  'valor do lancamento',
  'valor transacao',
  'valor (brl)',
  'valor brl',
]);

const HEADER_DEBIT_ALIASES = new Set([
  'debito',
  'debito r$',
  'debito (r$)',
  'debit',
  'saida',
  'saidas',
  'saidas r$',
]);

const HEADER_CREDIT_ALIASES = new Set([
  'credito',
  'credito r$',
  'credito (r$)',
  'credit',
  'entrada',
  'entradas',
  'entradas r$',
]);

const HEADER_CATEGORY_ALIASES = new Set([
  'categoria',
  'category',
  'classificacao',
]);

const HEADER_TYPE_ALIASES = new Set([
  'tipo',
  'type',
  'natureza',
  'd c',
  'dc',
  'operacao',
]);

const HEADER_STATUS_ALIASES = new Set([
  'status',
  'situacao',
  'pago',
  'paid',
]);

function normalizeHeader(raw: string): string {
  return (raw || '')
    .replace(/^\uFEFF/, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[()[\]/\\_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (year < 1990 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const dt = new Date(year, month - 1, day);
  return (
    dt.getFullYear() === year &&
    dt.getMonth() === month - 1 &&
    dt.getDate() === day
  );
}

function formatIsoDate(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/**
 * Decodes an ArrayBuffer using UTF-8 (fatal) with automatic fallback to Windows-1252 / ISO-8859-1,
 * which is very common in Brazilian bank statements (Itaú, Bradesco, BB, Santander, Caixa).
 */
export function decodeStatementBuffer(buffer: ArrayBuffer): string {
  try {
    const utf8 = new TextDecoder('utf-8', { fatal: true }).decode(buffer);
    if (!utf8.includes('\uFFFD')) {
      return utf8;
    }
  } catch {
    // Fallback below for non-UTF-8 files (Latin-1 / Windows-1252)
  }

  try {
    return new TextDecoder('windows-1252').decode(buffer);
  } catch {
    return new TextDecoder('iso-8859-1').decode(buffer);
  }
}

/**
 * Parses PT-BR (`DD/MM/YYYY`, `DD/MM/YY`), ISO (`YYYY-MM-DD`), and OFX (`YYYYMMDD...`) dates into `YYYY-MM-DD`.
 */
export function parseStatementDate(raw: string): string | null {
  const cleaned = (raw || '').trim().replace(/^["']|["']$/g, '').trim();
  if (!cleaned) return null;

  // ISO: YYYY-MM-DD or YYYY/MM/DD (with optional time)
  const isoMatch = cleaned.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[T\s].*)?$/);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    const day = Number(isoMatch[3]);
    if (isValidCalendarDate(year, month, day)) {
      return formatIsoDate(year, month, day);
    }
  }

  // PT-BR: DD/MM/YYYY, DD-MM-YYYY, DD.MM.YYYY, DD/MM/YY (with optional time)
  const brMatch = cleaned.match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{2,4})(?:\s+.*)?$/);
  if (brMatch) {
    const day = Number(brMatch[1]);
    const month = Number(brMatch[2]);
    let year = Number(brMatch[3]);
    if (brMatch[3].length === 2) {
      year = year >= 70 ? 1900 + year : 2000 + year;
    }
    if (isValidCalendarDate(year, month, day)) {
      return formatIsoDate(year, month, day);
    }
  }

  // OFX: YYYYMMDD or YYYYMMDDHHMMSS[-3:BRT]
  const ofxMatch = cleaned.match(/^(\d{4})(\d{2})(\d{2})(?:\d{0,6}(?:\.\d+)?(?:\[[^\]]+\])?)?$/);
  if (ofxMatch) {
    const year = Number(ofxMatch[1]);
    const month = Number(ofxMatch[2]);
    const day = Number(ofxMatch[3]);
    if (isValidCalendarDate(year, month, day)) {
      return formatIsoDate(year, month, day);
    }
  }

  return null;
}

/**
 * Parses PT-BR and EN currency strings into a signed number.
 * Examples: "-1.250,90", "R$ 49,90", "1250.90", "49,90-", "(120,00)", "150,00 D".
 */
export function parseStatementAmount(
  raw: string,
  options: { preferDotDecimal?: boolean } = {},
): { value: number; creditDebitHint?: 'debit' | 'credit' } | null {
  let cleaned = (raw || '')
    .replace(/\u00A0/g, ' ')
    .trim()
    .replace(/^["']|["']$/g, '')
    .trim();

  if (!cleaned || cleaned === '-' || cleaned === '--') return null;

  let isNegative = false;
  let creditDebitHint: 'debit' | 'credit' | undefined;

  // Accounting parentheses: (125,50)
  if (/^\(.*\)$/.test(cleaned)) {
    isNegative = true;
    cleaned = cleaned.slice(1, -1).trim();
  }

  // Trailing D/C indicator used in some Brazilian extracts (e.g. "150,00 D" / "150,00 C")
  const dcMatch = cleaned.match(/\s+([DCdc])$/);
  if (dcMatch) {
    const flag = dcMatch[1].toUpperCase();
    if (flag === 'D') {
      isNegative = true;
      creditDebitHint = 'debit';
    } else if (flag === 'C') {
      creditDebitHint = 'credit';
    }
    cleaned = cleaned.slice(0, dcMatch.index).trim();
  }

  // Normalize unicode minus and strip currency symbols
  cleaned = cleaned
    .replace(/[\u2212\u2013\u2014]/g, '-')
    .replace(/R\$|BRL|USD|EUR|GBP|\$|€|£/gi, '')
    .replace(/\s+/g, '');

  // Leading or trailing sign: "-49,90", "+49,90", "49,90-"
  if (cleaned.startsWith('-')) {
    isNegative = true;
    cleaned = cleaned.slice(1);
  } else if (cleaned.startsWith('+')) {
    cleaned = cleaned.slice(1);
  }

  if (cleaned.endsWith('-')) {
    isNegative = true;
    cleaned = cleaned.slice(0, -1);
  } else if (cleaned.endsWith('+')) {
    cleaned = cleaned.slice(0, -1);
  }

  if (!cleaned || !/\d/.test(cleaned)) return null;
  if (/[^0-9.,]/.test(cleaned)) return null;

  const lastComma = cleaned.lastIndexOf(',');
  const lastDot = cleaned.lastIndexOf('.');
  let numericStr = cleaned;

  if (lastComma !== -1 && lastDot !== -1) {
    // Both present: whichever is rightmost is the decimal separator
    if (lastComma > lastDot) {
      numericStr = cleaned.replace(/\./g, '').replace(',', '.');
    } else {
      numericStr = cleaned.replace(/,/g, '');
    }
  } else if (lastComma !== -1) {
    const commaParts = cleaned.split(',');
    if (commaParts.length > 2) {
      numericStr = commaParts.join('');
    } else if (
      commaParts[1].length === 3 &&
      commaParts[0].length >= 1 &&
      commaParts[0] !== '0'
    ) {
      // e.g. "1,250" (EN thousand separator)
      numericStr = commaParts.join('');
    } else {
      numericStr = cleaned.replace(',', '.');
    }
  } else if (lastDot !== -1) {
    const dotParts = cleaned.split('.');
    if (dotParts.length > 2) {
      numericStr = dotParts.join('');
    } else if (
      !options.preferDotDecimal &&
      dotParts[1].length === 3 &&
      dotParts[0].length >= 1 &&
      dotParts[0] !== '0'
    ) {
      // e.g. "1.250" in PT-BR CSV without cents
      numericStr = dotParts.join('');
    } else {
      numericStr = cleaned;
    }
  }

  const parsed = Number.parseFloat(numericStr);
  if (!Number.isFinite(parsed)) return null;

  const signed = isNegative ? -Math.abs(parsed) : parsed;
  return {
    value: roundMoney(signed),
    creditDebitHint,
  };
}

function parseExplicitType(raw: string): TransactionType | undefined {
  const norm = normalizeHeader(raw);
  if (!norm) return undefined;

  if (
    norm === 'd' ||
    norm === 'debit' ||
    norm === 'debito' ||
    norm === 'despesa' ||
    norm === 'expense' ||
    norm === 'saida' ||
    norm === 'compra' ||
    norm === 'pagamento'
  ) {
    return 'expense';
  }

  if (
    norm === 'c' ||
    norm === 'credit' ||
    norm === 'credito' ||
    norm === 'receita' ||
    norm === 'income' ||
    norm === 'entrada' ||
    norm === 'estorno' ||
    norm === 'deposito'
  ) {
    return 'income';
  }

  return undefined;
}

function parseExplicitPaidStatus(raw: string): boolean | undefined {
  const norm = normalizeHeader(raw);
  if (!norm) return undefined;

  if (
    norm === 'pago' ||
    norm === 'paga' ||
    norm === 'paid' ||
    norm === 'recebido' ||
    norm === 'recebida' ||
    norm === 'sim' ||
    norm === 'true' ||
    norm === 'quitado'
  ) {
    return true;
  }

  if (
    norm === 'pendente' ||
    norm === 'pending' ||
    norm === 'aberto' ||
    norm === 'em aberto' ||
    norm === 'a vencer' ||
    norm === 'a receber' ||
    norm === 'vencida a receber' ||
    norm === 'nao' ||
    norm === 'false'
  ) {
    return false;
  }

  return undefined;
}

function isSummaryOrBalanceDescription(description: string): boolean {
  const norm = normalizeForCategoryMatch(description);
  if (!norm) return true;
  return SUMMARY_LINE_PATTERNS.some((pattern) => pattern.test(norm));
}

function matchCategoryFromCsvValue(
  rawCategory: string | undefined,
  categories?: CustomCategory[],
): string | null {
  const norm = normalizeForCategoryMatch(rawCategory || '');
  if (!norm || norm === 'outros' || norm === 'other' || norm === '-') return null;

  if (categories && categories.length > 0) {
    for (const cat of categories) {
      if (
        normalizeForCategoryMatch(cat.id) === norm ||
        normalizeForCategoryMatch(cat.label) === norm
      ) {
        return cat.id;
      }
    }
  }

  return null;
}

function areDescriptionsSimilar(descA: string, descB: string): boolean {
  const normA = normalizeForCategoryMatch(descA);
  const normB = normalizeForCategoryMatch(descB);
  if (!normA || !normB) return false;
  if (normA === normB) return true;

  const shorter = Math.min(normA.length, normB.length);
  if (shorter >= 4 && (normA.includes(normB) || normB.includes(normA))) {
    return true;
  }

  const tokensA = normA.split(' ').filter((t) => t.length >= 3);
  const tokensB = normB.split(' ').filter((t) => t.length >= 3);
  if (tokensA.length === 0 || tokensB.length === 0) return false;

  const setB = new Set(tokensB);
  let shared = 0;
  for (const tok of tokensA) {
    if (setB.has(tok)) shared += 1;
  }
  if (shared === 0) return false;

  const union = new Set([...tokensA, ...tokensB]).size;
  const jaccard = shared / union;
  const overlap = shared / Math.min(tokensA.length, tokensB.length);
  return jaccard >= 0.5 || overlap >= 0.65;
}

function findDuplicateTransaction(
  row: { date: string; amount: number; description: string },
  existingTransactions: Transaction[],
): Transaction | null {
  if (!existingTransactions.length) return null;
  const rowCents = Math.round(row.amount * 100);

  for (const tx of existingTransactions) {
    if (tx.date !== row.date) continue;
    const txCents = Math.round((tx.amount || 0) * 100);
    if (Math.abs(txCents - rowCents) > 1) continue;
    if (areDescriptionsSimilar(row.description, tx.description)) {
      return tx;
    }
  }

  return null;
}

function resolveTypeForMode(
  rawAmount: number,
  mode: StatementImportMode,
  explicitType?: TransactionType,
): TransactionType {
  if (explicitType) return explicitType;
  if (mode === 'card_invoice') {
    return rawAmount >= 0 ? 'expense' : 'income';
  }
  return rawAmount < 0 ? 'expense' : 'income';
}

function categorizeRow(
  description: string,
  txType: TransactionType,
  rawCsvCategory: string | undefined,
  options: StatementParseOptions,
): { category: string; categoryAutoDetected: boolean } {
  const matchedCsvCat = matchCategoryFromCsvValue(rawCsvCategory, options.categories);
  if (matchedCsvCat) {
    return { category: matchedCsvCat, categoryAutoDetected: false };
  }

  const detected = detectCategoryFromDescription(description, {
    categories: options.categories,
    transactions: options.existingTransactions,
    txType,
  });

  if (detected) {
    return { category: detected, categoryAutoDetected: true };
  }

  return { category: 'outros', categoryAutoDetected: false };
}

/**
 * Re-applies the selected import mode (`card_invoice` vs `bank_statement`) to already-parsed rows,
 * updating each row's `type` and re-running auto-categorization where appropriate.
 */
export function applyStatementMode(
  rows: ParsedStatementRow[],
  mode: StatementImportMode,
  options: Pick<StatementParseOptions, 'categories' | 'existingTransactions'> = {},
): ParsedStatementRow[] {
  return rows.map((row) => {
    const nextType = resolveTypeForMode(row.rawAmount, mode, row.explicitType);
    if (nextType === row.type) return row;

    let nextCategory = row.category;
    let nextAutoDetected = row.categoryAutoDetected;
    if (row.categoryAutoDetected || row.category === 'outros') {
      const detected = detectCategoryFromDescription(row.description, {
        categories: options.categories,
        transactions: options.existingTransactions,
        txType: nextType,
      });
      if (detected) {
        nextCategory = detected;
        nextAutoDetected = true;
      }
    }

    return {
      ...row,
      type: nextType,
      category: nextCategory,
      categoryAutoDetected: nextAutoDetected,
    };
  });
}

// ---------------------------------------------------------------------------
// CSV Parsing
// ---------------------------------------------------------------------------

function splitCsvRecords(content: string, delimiter: CsvDelimiter): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  const text = content.replace(/^\uFEFF/, '');

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          currentField += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        currentField += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      currentRow.push(currentField.trim());
      currentField = '';
    } else if (ch === '\r') {
      if (text[i + 1] === '\n') i += 1;
      currentRow.push(currentField.trim());
      rows.push(currentRow);
      currentRow = [];
      currentField = '';
    } else if (ch === '\n') {
      currentRow.push(currentField.trim());
      rows.push(currentRow);
      currentRow = [];
      currentField = '';
    } else {
      currentField += ch;
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField.trim());
    rows.push(currentRow);
  }

  return rows.filter((row) => row.some((cell) => cell.trim() !== ''));
}

function detectCsvDelimiter(content: string): CsvDelimiter {
  const sampleLines = content
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 20);

  const candidates: CsvDelimiter[] = [';', ',', '\t'];
  let bestDelimiter: CsvDelimiter = ';';
  let bestScore = -1;

  for (const delim of candidates) {
    const counts: number[] = [];
    let headerHits = 0;

    for (const line of sampleLines) {
      let inQuotes = false;
      let count = 0;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') {
          inQuotes = !inQuotes;
        } else if (!inQuotes && ch === delim) {
          count += 1;
        }
      }
      if (count > 0) {
        counts.push(count);
        const cols = line.split(delim).map((c) => normalizeHeader(c.replace(/^"|"$/g, '')));
        const matchedHeaders = cols.filter(
          (h) =>
            HEADER_DATE_ALIASES.has(h) ||
            HEADER_DESC_ALIASES.has(h) ||
            HEADER_AMOUNT_ALIASES.has(h) ||
            HEADER_DEBIT_ALIASES.has(h) ||
            HEADER_CREDIT_ALIASES.has(h),
        ).length;
        if (matchedHeaders >= 2) {
          headerHits += matchedHeaders * 5;
        }
      }
    }

    if (counts.length === 0) continue;

    // Mode frequency of column counts (consistency across data rows)
    const freq = new Map<number, number>();
    for (const c of counts) {
      freq.set(c, (freq.get(c) || 0) + 1);
    }
    let maxConsistency = 0;
    for (const [colCount, occurrences] of freq.entries()) {
      if (colCount >= 2 && occurrences > maxConsistency) {
        maxConsistency = occurrences;
      }
    }

    const score = headerHits + maxConsistency * 3 + counts.length;
    if (score > bestScore) {
      bestScore = score;
      bestDelimiter = delim;
    }
  }

  return bestDelimiter;
}

interface CsvColumnMap {
  headerRowIndex: number;
  dateIndex: number;
  descIndex: number;
  secondaryDescIndex: number;
  amountIndex: number;
  debitIndex: number;
  creditIndex: number;
  categoryIndex: number;
  typeIndex: number;
  statusIndex: number;
  headerNames: string[];
}

function detectCsvColumns(records: string[][]): CsvColumnMap | null {
  const maxHeaderScan = Math.min(records.length, 20);

  for (let rowIdx = 0; rowIdx < maxHeaderScan; rowIdx++) {
    const row = records[rowIdx];
    if (row.length < 2) continue;

    const normalized = row.map(normalizeHeader);
    let dateIndex = -1;
    let descIndex = -1;
    let secondaryDescIndex = -1;
    let amountIndex = -1;
    let debitIndex = -1;
    let creditIndex = -1;
    let categoryIndex = -1;
    let typeIndex = -1;
    let statusIndex = -1;

    normalized.forEach((cell, idx) => {
      if (dateIndex === -1 && HEADER_DATE_ALIASES.has(cell)) {
        dateIndex = idx;
        return;
      }
      if (HEADER_DESC_ALIASES.has(cell)) {
        if (descIndex === -1) {
          descIndex = idx;
        } else if (secondaryDescIndex === -1) {
          secondaryDescIndex = idx;
        }
        return;
      }
      if (amountIndex === -1 && HEADER_AMOUNT_ALIASES.has(cell)) {
        amountIndex = idx;
        return;
      }
      if (debitIndex === -1 && HEADER_DEBIT_ALIASES.has(cell)) {
        debitIndex = idx;
        return;
      }
      if (creditIndex === -1 && HEADER_CREDIT_ALIASES.has(cell)) {
        creditIndex = idx;
        return;
      }
      if (categoryIndex === -1 && HEADER_CATEGORY_ALIASES.has(cell)) {
        categoryIndex = idx;
        return;
      }
      if (typeIndex === -1 && HEADER_TYPE_ALIASES.has(cell)) {
        typeIndex = idx;
        return;
      }
      if (statusIndex === -1 && HEADER_STATUS_ALIASES.has(cell)) {
        statusIndex = idx;
      }
    });

    // Prefer "valor parcela" over "valor total" when both exist (e.g. Finance-OS export)
    const parcelaIdx = normalized.findIndex(
      (h) => h === 'valor parcela' || h === 'valor da parcela',
    );
    if (parcelaIdx !== -1) {
      amountIndex = parcelaIdx;
    }

    const hasAmount = amountIndex !== -1 || debitIndex !== -1 || creditIndex !== -1;
    if (dateIndex !== -1 && hasAmount) {
      // If description wasn't matched by alias, pick the first unused text column
      if (descIndex === -1) {
        const used = new Set([
          dateIndex,
          amountIndex,
          debitIndex,
          creditIndex,
          categoryIndex,
          typeIndex,
          statusIndex,
        ]);
        for (let i = 0; i < row.length; i++) {
          if (!used.has(i)) {
            descIndex = i;
            break;
          }
        }
      }

      return {
        headerRowIndex: rowIdx,
        dateIndex,
        descIndex,
        secondaryDescIndex,
        amountIndex,
        debitIndex,
        creditIndex,
        categoryIndex,
        typeIndex,
        statusIndex,
        headerNames: normalized,
      };
    }
  }

  // Heuristic fallback for headerless CSVs (e.g. Itaú raw export: DD/MM/YYYY;Descrição;-12,34)
  const sampleRows = records.slice(0, Math.min(records.length, 15));
  if (sampleRows.length === 0) return null;

  const maxCols = Math.max(...sampleRows.map((r) => r.length));
  if (maxCols < 3) return null;

  let bestDateCol = -1;
  let bestDateHits = 0;
  let bestAmountCol = -1;
  let bestAmountHits = 0;

  for (let col = 0; col < maxCols; col++) {
    let dateHits = 0;
    let amountHits = 0;
    for (const row of sampleRows) {
      const val = row[col] || '';
      if (parseStatementDate(val)) dateHits += 1;
      else if (parseStatementAmount(val)) amountHits += 1;
    }
    if (dateHits > bestDateHits) {
      bestDateHits = dateHits;
      bestDateCol = col;
    }
    if (amountHits > bestAmountHits) {
      bestAmountHits = amountHits;
      bestAmountCol = col;
    }
  }

  if (bestDateCol === -1 || bestAmountCol === -1 || bestDateHits === 0 || bestAmountHits === 0) {
    return null;
  }

  let bestDescCol = -1;
  let bestAvgLen = -1;
  for (let col = 0; col < maxCols; col++) {
    if (col === bestDateCol || col === bestAmountCol) continue;
    const totalLen = sampleRows.reduce((acc, row) => acc + (row[col] || '').trim().length, 0);
    if (totalLen > bestAvgLen) {
      bestAvgLen = totalLen;
      bestDescCol = col;
    }
  }

  if (bestDescCol === -1) return null;

  return {
    headerRowIndex: -1,
    dateIndex: bestDateCol,
    descIndex: bestDescCol,
    secondaryDescIndex: -1,
    amountIndex: bestAmountCol,
    debitIndex: -1,
    creditIndex: -1,
    categoryIndex: -1,
    typeIndex: -1,
    statusIndex: -1,
    headerNames: [],
  };
}

function detectCsvMode(
  rawAmounts: number[],
  headerNames: string[],
  fileName?: string,
): StatementImportMode {
  const lowerFile = normalizeHeader(fileName || '');

  // Explicit income export from Finance-OS
  if (lowerFile.includes('receita')) {
    return 'bank_statement';
  }

  // Strong card invoice hints in filename or headers
  if (
    lowerFile.includes('fatura') ||
    lowerFile.includes('cartao') ||
    lowerFile.includes('card') ||
    lowerFile.includes('credit') ||
    headerNames.includes('estabelecimento') ||
    headerNames.includes('valor parcela') ||
    (headerNames.includes('title') && headerNames.includes('amount'))
  ) {
    return 'card_invoice';
  }

  if (
    lowerFile.includes('extrato') ||
    lowerFile.includes('conta') ||
    headerNames.includes('saldo') ||
    headerNames.includes('debito') ||
    headerNames.includes('credito')
  ) {
    return 'bank_statement';
  }

  // Distribution heuristic: if almost all values are positive, likely a credit card invoice
  if (rawAmounts.length > 0) {
    const positiveCount = rawAmounts.filter((v) => v > 0).length;
    const negativeCount = rawAmounts.filter((v) => v < 0).length;
    if (negativeCount === 0 && positiveCount > 0) {
      return 'card_invoice';
    }
    if (positiveCount / rawAmounts.length >= 0.85 && negativeCount <= 2) {
      return 'card_invoice';
    }
  }

  return 'bank_statement';
}

export function parseCsvStatement(
  content: string,
  options: StatementParseOptions = {},
): StatementParseResult {
  const warnings: string[] = [];
  const delimiter = detectCsvDelimiter(content);
  const records = splitCsvRecords(content, delimiter);

  if (records.length === 0) {
    return {
      format: 'csv',
      detectedMode: options.mode || 'bank_statement',
      rows: [],
      skippedCount: 0,
      duplicateCount: 0,
      warnings: ['O arquivo CSV está vazio.'],
      detectedDelimiter: delimiter,
    };
  }

  const colMap = detectCsvColumns(records);
  if (!colMap) {
    return {
      format: 'csv',
      detectedMode: options.mode || 'bank_statement',
      rows: [],
      skippedCount: records.length,
      duplicateCount: 0,
      warnings: [
        'Não foi possível identificar as colunas de Data, Descrição e Valor no CSV. Verifique se o arquivo é um extrato ou fatura válida.',
      ],
      detectedDelimiter: delimiter,
    };
  }

  interface RawCsvCandidate {
    date: string;
    description: string;
    rawAmount: number;
    explicitType?: TransactionType;
    rawCategory?: string;
    isPaid?: boolean;
    sourceLine: number;
  }

  const candidates: RawCsvCandidate[] = [];
  let skippedCount = 0;

  const startIndex = colMap.headerRowIndex + 1;
  for (let i = startIndex; i < records.length; i++) {
    const row = records[i];
    const date = parseStatementDate(row[colMap.dateIndex] || '');
    if (!date) {
      skippedCount += 1;
      continue;
    }

    const primaryDesc = (colMap.descIndex >= 0 ? row[colMap.descIndex] : '') || '';
    const secondaryDesc =
      colMap.secondaryDescIndex >= 0 ? row[colMap.secondaryDescIndex] || '' : '';

    let description = primaryDesc.trim();
    if (secondaryDesc.trim()) {
      const normPrimary = normalizeForCategoryMatch(description);
      const normSecondary = normalizeForCategoryMatch(secondaryDesc);
      if (!description) {
        description = secondaryDesc.trim();
      } else if (normSecondary && !normPrimary.includes(normSecondary)) {
        description = `${description} - ${secondaryDesc.trim()}`;
      }
    }

    if (!description || isSummaryOrBalanceDescription(description)) {
      skippedCount += 1;
      continue;
    }

    let rawAmount: number | null = null;
    let explicitType: TransactionType | undefined;

    if (colMap.typeIndex >= 0) {
      explicitType = parseExplicitType(row[colMap.typeIndex] || '');
    }

    if (colMap.amountIndex >= 0) {
      const parsed = parseStatementAmount(row[colMap.amountIndex] || '');
      if (parsed) {
        rawAmount = parsed.value;
        if (!explicitType && parsed.creditDebitHint) {
          explicitType = parsed.creditDebitHint === 'debit' ? 'expense' : 'income';
        }
      }
    } else {
      const debitParsed =
        colMap.debitIndex >= 0 ? parseStatementAmount(row[colMap.debitIndex] || '') : null;
      const creditParsed =
        colMap.creditIndex >= 0 ? parseStatementAmount(row[colMap.creditIndex] || '') : null;

      if (debitParsed && Math.abs(debitParsed.value) > 0) {
        rawAmount = -Math.abs(debitParsed.value);
        explicitType = explicitType || 'expense';
      } else if (creditParsed && Math.abs(creditParsed.value) > 0) {
        rawAmount = Math.abs(creditParsed.value);
        explicitType = explicitType || 'income';
      }
    }

    if (rawAmount === null || Math.abs(rawAmount) < 0.005) {
      skippedCount += 1;
      continue;
    }

    const rawCategory = colMap.categoryIndex >= 0 ? row[colMap.categoryIndex] : undefined;
    const isPaid =
      colMap.statusIndex >= 0 ? parseExplicitPaidStatus(row[colMap.statusIndex] || '') : undefined;

    candidates.push({
      date,
      description,
      rawAmount,
      explicitType,
      rawCategory,
      isPaid,
      sourceLine: i + 1,
    });
  }

  const detectedMode =
    options.mode ||
    detectCsvMode(
      candidates.map((c) => c.rawAmount),
      colMap.headerNames,
      options.fileName,
    );

  const existingTransactions = options.existingTransactions || [];
  let duplicateCount = 0;

  const rows: ParsedStatementRow[] = candidates.map((cand, idx) => {
    const type = resolveTypeForMode(cand.rawAmount, detectedMode, cand.explicitType);
    const amount = roundMoney(Math.abs(cand.rawAmount));
    const { category, categoryAutoDetected } = categorizeRow(
      cand.description,
      type,
      cand.rawCategory,
      options,
    );

    const dup = findDuplicateTransaction(
      { date: cand.date, amount, description: cand.description },
      existingTransactions,
    );
    const isDuplicate = Boolean(dup);
    if (isDuplicate) duplicateCount += 1;

    return {
      rowId: `csv_${idx}_${cand.sourceLine}`,
      date: cand.date,
      description: cand.description,
      amount,
      rawAmount: cand.rawAmount,
      type,
      explicitType: cand.explicitType,
      category,
      categoryAutoDetected,
      isPaid: cand.isPaid,
      isDuplicate,
      duplicateReason: isDuplicate
        ? `Possível duplicada de "${dup!.description}" (${dup!.date})`
        : undefined,
      selected: !isDuplicate,
      sourceFormat: 'csv',
      sourceLine: cand.sourceLine,
    };
  });

  if (rows.length === 0) {
    warnings.push('Nenhuma transação válida foi encontrada no arquivo CSV.');
  }

  return {
    format: 'csv',
    detectedMode,
    rows,
    skippedCount,
    duplicateCount,
    warnings,
    detectedDelimiter: delimiter,
  };
}

// ---------------------------------------------------------------------------
// OFX / QFX Parsing (SGML unclosed tags + XML closed tags)
// ---------------------------------------------------------------------------

function decodeXmlEntities(text: string): string {
  return text
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const num = Number.parseInt(hex, 16);
      return Number.isFinite(num) && num >= 0 && num <= 0x10ffff ? String.fromCodePoint(num) : _;
    })
    .replace(/&#(\d+);/g, (_, code) => {
      const num = Number.parseInt(code, 10);
      return Number.isFinite(num) && num >= 0 && num <= 0x10ffff ? String.fromCodePoint(num) : _;
    });
}

function extractOfxTag(block: string, tagName: string): string {
  // Supports both XML (<TAG>value</TAG>) and SGML (<TAG>value\n<NEXTTAG>)
  const regex = new RegExp(`<${tagName}>\\s*([^<\\r\\n]+)`, 'i');
  const match = block.match(regex);
  if (!match || !match[1]) return '';
  return decodeXmlEntities(match[1].trim()).replace(/\s+/g, ' ').trim();
}

function extractOfxTransactionBlocks(content: string): string[] {
  const parts = content.split(/<STMTTRN>/i);
  if (parts.length <= 1) return [];

  const blocks: string[] = [];
  for (let i = 1; i < parts.length; i++) {
    let chunk = parts[i];
    const endIdx = chunk.search(/<\/STMTTRN>|<\/BANKTRANLIST>/i);
    if (endIdx !== -1) {
      chunk = chunk.slice(0, endIdx);
    }
    if (chunk.trim()) {
      blocks.push(chunk);
    }
  }

  return blocks;
}

export function parseOfxStatement(
  content: string,
  options: StatementParseOptions = {},
): StatementParseResult {
  const warnings: string[] = [];
  const text = content.replace(/^\uFEFF/, '');
  const blocks = extractOfxTransactionBlocks(text);

  const orgHint = extractOfxTag(text, 'ORG');
  const acctHint = extractOfxTag(text, 'ACCTID');
  const accountHint = [orgHint, acctHint ? `•••• ${acctHint.slice(-4)}` : '']
    .filter(Boolean)
    .join(' ');

  if (blocks.length === 0) {
    return {
      format: 'ofx',
      detectedMode: options.mode || 'bank_statement',
      rows: [],
      skippedCount: 0,
      duplicateCount: 0,
      warnings: ['Nenhum bloco <STMTTRN> foi encontrado no arquivo OFX/QFX.'],
      accountHint: accountHint || undefined,
    };
  }

  interface RawOfxCandidate {
    date: string;
    description: string;
    rawAmount: number;
    trnType: string;
    fitId?: string;
    index: number;
  }

  const candidates: RawOfxCandidate[] = [];
  let skippedCount = 0;

  blocks.forEach((block, idx) => {
    const dtPosted =
      extractOfxTag(block, 'DTPOSTED') ||
      extractOfxTag(block, 'DTUSER') ||
      extractOfxTag(block, 'DTAVAIL');
    const date = parseStatementDate(dtPosted);

    const trnAmtRaw = extractOfxTag(block, 'TRNAMT');
    const parsedAmt = parseStatementAmount(trnAmtRaw, { preferDotDecimal: true });

    const name = extractOfxTag(block, 'NAME');
    const memo = extractOfxTag(block, 'MEMO');
    const trnType = extractOfxTag(block, 'TRNTYPE').toUpperCase();
    const fitId = extractOfxTag(block, 'FITID') || undefined;

    let description = name;
    if (memo) {
      const normName = normalizeForCategoryMatch(name);
      const normMemo = normalizeForCategoryMatch(memo);
      if (!name) {
        description = memo;
      } else if (normMemo && !normName.includes(normMemo) && !normMemo.includes(normName)) {
        description = `${name} - ${memo}`;
      } else if (memo.length > name.length) {
        description = memo;
      }
    }

    if (!date || !parsedAmt || Math.abs(parsedAmt.value) < 0.005) {
      skippedCount += 1;
      return;
    }

    const cleanDescription = description || (trnType ? `Lançamento ${trnType}` : 'Lançamento OFX');
    if (isSummaryOrBalanceDescription(cleanDescription)) {
      skippedCount += 1;
      return;
    }

    candidates.push({
      date,
      description: cleanDescription,
      rawAmount: parsedAmt.value,
      trnType,
      fitId,
      index: idx + 1,
    });
  });

  // OFX standard uses negative <TRNAMT> for debits/charges (even on CCSTMTRS),
  // so only default to card_invoice when almost all amounts are positive in a credit-card OFX.
  const isCreditCardOfx = /<CCSTMTRS>|<CREDITCARDMSGSRSV1>|<CCACCTFROM>/i.test(text);
  const positiveRatio =
    candidates.length > 0
      ? candidates.filter((c) => c.rawAmount > 0).length / candidates.length
      : 0;

  const detectedMode: StatementImportMode =
    options.mode || (isCreditCardOfx && positiveRatio >= 0.85 ? 'card_invoice' : 'bank_statement');

  const existingTransactions = options.existingTransactions || [];
  let duplicateCount = 0;

  const rows: ParsedStatementRow[] = candidates.map((cand, idx) => {
    const type = resolveTypeForMode(cand.rawAmount, detectedMode);
    const amount = roundMoney(Math.abs(cand.rawAmount));
    const { category, categoryAutoDetected } = categorizeRow(
      cand.description,
      type,
      undefined,
      options,
    );

    const dup = findDuplicateTransaction(
      { date: cand.date, amount, description: cand.description },
      existingTransactions,
    );
    const isDuplicate = Boolean(dup);
    if (isDuplicate) duplicateCount += 1;

    return {
      rowId: `ofx_${idx}_${cand.fitId || cand.index}`,
      date: cand.date,
      description: cand.description,
      amount,
      rawAmount: cand.rawAmount,
      type,
      category,
      categoryAutoDetected,
      isDuplicate,
      duplicateReason: isDuplicate
        ? `Possível duplicada de "${dup!.description}" (${dup!.date})`
        : undefined,
      selected: !isDuplicate,
      fitId: cand.fitId,
      sourceFormat: 'ofx',
      sourceLine: cand.index,
    };
  });

  if (rows.length === 0) {
    warnings.push('Nenhuma transação válida foi encontrada no arquivo OFX/QFX.');
  }

  return {
    format: 'ofx',
    detectedMode,
    rows,
    skippedCount,
    duplicateCount,
    warnings,
    accountHint: accountHint || undefined,
  };
}

/**
 * Automatically detects whether the file content is OFX/QFX or CSV and parses it.
 */
export function parseStatementFile(
  content: string,
  options: StatementParseOptions = {},
): StatementParseResult {
  const trimmed = (content || '').trim();
  const lowerName = (options.fileName || '').toLowerCase();

  const looksLikeOfx =
    lowerName.endsWith('.ofx') ||
    lowerName.endsWith('.qfx') ||
    /<OFX>/i.test(trimmed) ||
    /<STMTTRN>/i.test(trimmed) ||
    /^OFXHEADER\s*:/im.test(trimmed);

  if (looksLikeOfx) {
    return parseOfxStatement(content, options);
  }

  return parseCsvStatement(content, options);
}

/**
 * Converts selected parsed statement rows into ready-to-save `Transaction` payloads.
 */
export function buildTransactionsFromImportRows(
  rows: ParsedStatementRow[],
  options: BuildImportTransactionsOptions = {},
): Transaction[] {
  const defaultAccount = options.defaultAccount?.trim() || undefined;
  const defaultGroup = options.defaultGroup?.trim() || undefined;
  const defaultPaid = options.defaultPaid ?? false;

  return rows
    .filter((row) => row.selected && Number.isFinite(row.amount) && row.amount > 0 && Boolean(row.date))
    .map((row) => {
      const amount = roundMoney(Math.abs(row.amount));
      const description =
        row.description.trim() ||
        (row.type === 'income' ? 'Receita importada' : 'Despesa importada');

      return {
        id: generateClientId('tx'),
        date: row.date,
        description,
        amount,
        totalAmount: amount,
        currentInstallment: 1,
        totalInstallments: 1,
        type: row.type,
        category: row.category || 'outros',
        isFixed: false,
        isPaid: defaultPaid,
        account: defaultAccount,
        group: defaultGroup,
      };
    });
}
