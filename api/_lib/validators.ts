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

const VALID_NOTE_COLORS = new Set(['amber', 'blue', 'emerald', 'rose', 'purple', 'slate', 'indigo', 'cyan']);
const VALID_PRIORITIES = new Set(['high', 'medium', 'low']);
const VALID_PURCHASE_STATUSES = new Set(['planned', 'postponed', 'purchased']);
const VALID_CURRENCIES = new Set(['BRL', 'USD', 'EUR', 'GBP']);
const VALID_ACCENT_THEMES = new Set(['indigo', 'emerald', 'cyan', 'rose', 'amber']);

export function sanitizeNotePayload(
  raw: Record<string, unknown>,
  options: { partial?: boolean } = {}
): Record<string, unknown> {
  const { partial = false } = options;
  const out: Record<string, unknown> = {};

  if (!partial || raw.title !== undefined) {
    out.title = typeof raw.title === 'string' ? raw.title.trim().slice(0, 200) : '';
  }
  if (!partial || raw.content !== undefined) {
    out.content = typeof raw.content === 'string' ? raw.content.slice(0, 20000) : '';
  }
  if (!partial || raw.color !== undefined) {
    const color = typeof raw.color === 'string' ? raw.color.trim().toLowerCase() : '';
    out.color = VALID_NOTE_COLORS.has(color) ? color : 'amber';
  }
  if (!partial || raw.pinned !== undefined) {
    out.pinned = Boolean(raw.pinned);
  }
  if (!partial || raw.category !== undefined) {
    out.category = sanitizeString(raw.category, 80) || 'Geral';
  }

  return out;
}

export function sanitizeFuturePurchasePayload(
  raw: Record<string, unknown>,
  options: { partial?: boolean } = {}
): SanitizedEntryResult {
  const { partial = false } = options;
  const out: Record<string, unknown> = {};

  if (!partial || raw.title !== undefined) {
    out.title = sanitizeString(raw.title, 200) || 'Compra Planejada';
  }
  if (!partial || raw.amount !== undefined) {
    const amt = sanitizeAmount(raw.amount);
    if (amt === null) {
      return { error: 'Valor inválido para compra planejada.' };
    }
    out.amount = amt;
  }
  if (!partial || raw.installments !== undefined) {
    out.installments = Math.max(1, Math.min(240, Math.round(Number(raw.installments) || 1)));
  }
  if (!partial || raw.targetDate !== undefined) {
    if (raw.targetDate !== undefined && isValidIsoDate(raw.targetDate)) {
      out.targetDate = raw.targetDate;
    } else if (!partial) {
      out.targetDate = new Date().toISOString().split('T')[0];
    } else {
      return { error: 'Data alvo inválida. Utilize o formato YYYY-MM-DD.' };
    }
  }
  if (!partial || raw.category !== undefined) {
    out.category = sanitizeString(raw.category, 80) || 'outros';
  }
  if (!partial || raw.account !== undefined) {
    out.account = sanitizeString(raw.account, 80) || 'cartao_credito';
  }
  if (!partial || raw.priority !== undefined) {
    const p = typeof raw.priority === 'string' ? raw.priority.trim().toLowerCase() : '';
    out.priority = VALID_PRIORITIES.has(p) ? p : 'medium';
  }
  if (!partial || raw.status !== undefined) {
    const s = typeof raw.status === 'string' ? raw.status.trim().toLowerCase() : '';
    out.status = VALID_PURCHASE_STATUSES.has(s) ? s : 'planned';
  }
  if (!partial || raw.includeInSimulation !== undefined) {
    out.includeInSimulation = raw.includeInSimulation !== undefined ? Boolean(raw.includeInSimulation) : true;
  }
  if (!partial || raw.notes !== undefined) {
    out.notes = typeof raw.notes === 'string' ? raw.notes.trim().slice(0, 2000) : '';
  }
  if (!partial || raw.link !== undefined) {
    out.link = typeof raw.link === 'string' ? raw.link.trim().slice(0, 1000) : '';
  }

  return { data: out };
}

export function sanitizePreferencesPayload(raw: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};

  if (raw.currency !== undefined) {
    const c = String(raw.currency).trim().toUpperCase();
    if (VALID_CURRENCIES.has(c)) out.currency = c;
  }
  if (raw.privacyMode !== undefined) {
    out.privacyMode = Boolean(raw.privacyMode);
  }
  if (raw.accentTheme !== undefined) {
    const t = String(raw.accentTheme).trim().toLowerCase();
    if (VALID_ACCENT_THEMES.has(t)) out.accentTheme = t;
  }
  if (raw.animatedBg !== undefined) {
    out.animatedBg = Boolean(raw.animatedBg);
  }
  if (raw.reminderDays !== undefined && Number.isFinite(Number(raw.reminderDays))) {
    out.reminderDays = Math.max(0, Math.min(60, Math.round(Number(raw.reminderDays))));
  }
  if (raw.sessionTimeoutMinutes !== undefined && Number.isFinite(Number(raw.sessionTimeoutMinutes))) {
    out.sessionTimeoutMinutes = Math.max(0, Math.min(10080, Math.round(Number(raw.sessionTimeoutMinutes))));
  }
  if (raw.sessionWarningSeconds !== undefined && Number.isFinite(Number(raw.sessionWarningSeconds))) {
    out.sessionWarningSeconds = Math.max(5, Math.min(600, Math.round(Number(raw.sessionWarningSeconds))));
  }
  if (raw.maxSessionHours !== undefined && Number.isFinite(Number(raw.maxSessionHours))) {
    out.maxSessionHours = Math.max(0, Math.min(8760, Math.round(Number(raw.maxSessionHours))));
  }

  return out;
}

export function sanitizeProfilePayload(raw: Record<string, unknown>): SanitizedEntryResult {
  const out: Record<string, unknown> = {};

  if (raw.name !== undefined) {
    out.name = typeof raw.name === 'string' ? raw.name.trim().slice(0, 120) : '';
  }
  if (raw.avatar !== undefined) {
    if (typeof raw.avatar !== 'string') {
      out.avatar = '';
    } else if (raw.avatar.length > MAX_ATTACHMENT_LEN) {
      return { error: 'A imagem de perfil excede o tamanho máximo permitido (2MB).' };
    } else {
      out.avatar = raw.avatar;
    }
  }
  if (raw.phone !== undefined) {
    out.phone = typeof raw.phone === 'string' ? raw.phone.trim().slice(0, 40) : '';
  }
  if (raw.bio !== undefined) {
    out.bio = typeof raw.bio === 'string' ? raw.bio.trim().slice(0, 500) : '';
  }
  if (raw.occupation !== undefined) {
    out.occupation = typeof raw.occupation === 'string' ? raw.occupation.trim().slice(0, 120) : '';
  }

  return { data: out };
}
