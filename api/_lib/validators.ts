const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_ATTACHMENT_LEN = 2 * 1024 * 1024; // 2MB max for base64 receipts or URLs

export function isValidIsoDate(val: unknown): val is string {
  if (typeof val !== 'string' || !ISO_DATE_RE.test(val)) return false;
  const [y, m, d] = val.split('-').map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

export function sanitizeAmount(val: unknown): number | null {
  const num = typeof val === 'number' ? val : Number(String(val ?? '').replace(',', '.'));
  if (!Number.isFinite(num) || num < 0) return null;
  return Number(num.toFixed(2));
}

export function sanitizeString(val: unknown, maxLen = 300): string | undefined {
  if (val === undefined || val === null) return undefined;
  const s = String(val).trim();
  if (!s) return undefined;
  return s.slice(0, maxLen);
}

export function sanitizeAttachment(val: unknown): string | undefined {
  if (val === undefined || val === null) return undefined;
  const s = String(val).trim();
  if (!s) return undefined;
  if (s.length > MAX_ATTACHMENT_LEN) {
    return undefined;
  }
  return s;
}

export interface SanitizedEntryResult {
  data?: Record<string, unknown>;
  error?: string;
}

/**
 * Valida e sanitiza payload de criação/atualização de Fatura (expense) ou Receita (income)
 * usando whitelist explícita de campos.
 */
export function sanitizeFinancialEntry(
  raw: Record<string, unknown>,
  forcedType: 'expense' | 'income',
  options: { partial?: boolean } = {}
): SanitizedEntryResult {
  const { partial = false } = options;
  const out: Record<string, unknown> = { type: forcedType };

  if (!partial || raw.date !== undefined) {
    if (!isValidIsoDate(raw.date)) {
      return { error: 'Data inválida. Utilize o formato YYYY-MM-DD.' };
    }
    out.date = raw.date;
  }

  if (!partial || raw.description !== undefined) {
    const desc = sanitizeString(raw.description, 200);
    if (!desc) {
      out.description = forcedType === 'income' ? 'Receita sem título' : 'Fatura sem título';
    } else {
      out.description = desc;
    }
  }

  if (!partial || raw.amount !== undefined) {
    const amt = sanitizeAmount(raw.amount);
    if (amt === null || amt <= 0) {
      return { error: 'Valor inválido. Informe um valor numérico maior que zero.' };
    }
    out.amount = amt;
  }

  if (raw.totalAmount !== undefined) {
    const totalAmt = sanitizeAmount(raw.totalAmount);
    if (totalAmt !== null && totalAmt > 0) {
      out.totalAmount = totalAmt;
    }
  } else if (!partial && out.amount !== undefined) {
    out.totalAmount = out.amount;
  }

  if (!partial || raw.category !== undefined) {
    out.category = sanitizeString(raw.category, 80) || 'outros';
  }

  if (forcedType === 'expense') {
    if (raw.totalInstallments !== undefined) {
      const ti = Math.max(1, Math.min(240, Math.round(Number(raw.totalInstallments) || 1)));
      out.totalInstallments = ti;
    }
    if (raw.currentInstallment !== undefined) {
      const ci = Math.max(1, Math.min(240, Math.round(Number(raw.currentInstallment) || 1)));
      out.currentInstallment = ci;
    }
  }

  if (raw.isFixed !== undefined) {
    out.isFixed = Boolean(raw.isFixed);
  }
  if (raw.isPaid !== undefined) {
    out.isPaid = Boolean(raw.isPaid);
  }
  if (raw.account !== undefined) {
    out.account = sanitizeString(raw.account, 80) || '';
  }
  if (raw.attachment !== undefined) {
    out.attachment = sanitizeAttachment(raw.attachment) || '';
  }
  if (raw.recurrence !== undefined) {
    out.recurrence = sanitizeString(raw.recurrence, 80) || undefined;
  }
  if (raw.group !== undefined) {
    out.group = sanitizeString(raw.group, 100) || '';
  }

  return { data: out };
}

export function sanitizeFolderName(raw: unknown): string | null {
  const clean = sanitizeString(raw, 80);
  if (!clean || clean.length < 1) return null;
  return clean;
}

export interface SanitizedSavingsBlock {
  index: number;
  amount: number;
  saved: boolean;
  savedAt?: string;
}

export function sanitizeSavingsBlocks(rawBlocks: unknown): SanitizedSavingsBlock[] {
  if (!Array.isArray(rawBlocks)) return [];
  return rawBlocks.map((b: any, i: number) => ({
    index: Number.isFinite(Number(b?.index)) ? Number(b.index) : i + 1,
    amount: Math.max(0, Number(b?.amount) || 0),
    saved: Boolean(b?.saved),
    savedAt: b?.saved && b?.savedAt ? String(b.savedAt) : undefined,
  }));
}
