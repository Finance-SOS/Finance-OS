const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_ATTACHMENT_LEN = 2 * 1024 * 1024; // 2MB max for base64 receipts or URLs
const MAX_SAVINGS_BLOCKS = 500;
export const MAX_BULK_ITEMS = 500;
const SAFE_RASTER_DATA_IMAGE_RE = /^data:image\/(png|jpe?g|webp|gif|avif);base64,[A-Za-z0-9+/=\s]+$/i;
const SAFE_PRESET_AVATAR_RE = /^preset:[a-z0-9-]{2,40}$/;
const SAFE_HTTP_URL_RE = /^https?:\/\//i;
const HEX_COLOR_RE = /^#[0-9a-fA-F]{3,8}$/;
const MONGO_OBJECT_ID_RE = /^[a-fA-F0-9]{24}$/;
export const MIN_PASSWORD_LEN = 8;
export const MAX_PASSWORD_LEN = 128;

export function isStrictObjectId(val: unknown): val is string {
  return typeof val === 'string' && MONGO_OBJECT_ID_RE.test(val);
}

export function validatePasswordStrength(password: unknown): { valid: boolean; error?: string } {
  if (typeof password !== 'string') {
    return { valid: false, error: 'A senha informada é inválida.' };
  }
  if (password.length < MIN_PASSWORD_LEN || password.length > MAX_PASSWORD_LEN) {
    return {
      valid: false,
      error: `A senha deve ter entre ${MIN_PASSWORD_LEN} e ${MAX_PASSWORD_LEN} caracteres.`,
    };
  }
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return {
      valid: false,
      error: 'A senha deve conter pelo menos uma letra e um número.',
    };
  }
  return { valid: true };
}

export function isValidIsoDate(val: unknown): val is string {
  if (typeof val !== 'string' || !ISO_DATE_RE.test(val)) return false;
  const [y, m, d] = val.split('-').map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

/**
 * Converte valores numéricos ou strings (incluindo formato brasileiro "1.500,50") para número com 2 casas.
 */
export function sanitizeAmount(val: unknown): number | null {
  if (typeof val === 'number') {
    if (!Number.isFinite(val) || val < 0) return null;
    return Number(val.toFixed(2));
  }
  const raw = String(val ?? '').trim();
  if (!raw) return null;

  let normalized = raw.replace(/\s+/g, '');
  if (normalized.includes(',') && normalized.includes('.')) {
    // Decide qual separador é decimal pelo último caractere separador
    if (normalized.lastIndexOf(',') > normalized.lastIndexOf('.')) {
      normalized = normalized.replace(/\./g, '').replace(',', '.');
    } else {
      normalized = normalized.replace(/,/g, '');
    }
  } else if (normalized.includes(',')) {
    normalized = normalized.replace(',', '.');
  }

  const num = Number(normalized);
  if (!Number.isFinite(num) || num < 0) return null;
  return Number(num.toFixed(2));
}

export function sanitizeString(val: unknown, maxLen = 300): string | undefined {
  if (val === undefined || val === null) return undefined;
  const s = String(val).trim();
  if (!s) return undefined;
  return s.slice(0, maxLen);
}

export function sanitizeHexColor(val: unknown, fallback = '#6366f1'): string {
  const c = typeof val === 'string' ? val.trim() : '';
  return HEX_COLOR_RE.test(c) ? c : fallback;
}

/**
 * Valida URL estritamente via allowlist http:// ou https://.
 */
export function sanitizeHttpUrl(val: unknown, maxLen = 1000): string {
  if (typeof val !== 'string') return '';
  const trimmed = val.trim().slice(0, maxLen);
  if (!trimmed || !SAFE_HTTP_URL_RE.test(trimmed)) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
    return parsed.href;
  } catch {
    return '';
  }
}

const ANY_URI_SCHEME_RE = /^[a-zA-Z][a-zA-Z0-9+.-]*:/;

/**
 * Allowlist estrita para anexos:
 * - imagem raster base64 (`data:image/png|jpeg|jpg|webp|gif;base64,...`)
 * - URL `http://` ou `https://`
 * - anotação textual simples (até 500 chars, sem esquema URI como `javascript:`, `data:`, `file:`, `ftp:`)
 * Retorna `{ value, invalid }` para que o chamador diferencie limpeza vazia de anexo inválido.
 */
export function validateAttachment(val: unknown): { value: string; invalid?: string } {
  if (val === undefined || val === null) return { value: '' };
  const s = String(val).trim();
  if (!s) return { value: '' };
  if (s.length > MAX_ATTACHMENT_LEN) {
    return { value: '', invalid: 'O anexo excede o tamanho máximo permitido (2MB).' };
  }
  if (SAFE_RASTER_DATA_IMAGE_RE.test(s)) {
    return { value: s };
  }
  if (/^data:/i.test(s)) {
    return { value: '', invalid: 'Formato de imagem inválido. Use PNG, JPG, WEBP ou GIF.' };
  }
  if (ANY_URI_SCHEME_RE.test(s)) {
    const safeUrl = sanitizeHttpUrl(s, 2000);
    if (safeUrl) {
      return { value: safeUrl };
    }
    return { value: '', invalid: 'URL de anexo inválida. Use apenas links http:// ou https://.' };
  }
  if (s.length > 500) {
    return { value: '', invalid: 'A anotação do anexo excede o limite de 500 caracteres.' };
  }
  return { value: s };
}

export function sanitizeAttachment(val: unknown): string | undefined {
  const res = validateAttachment(val);
  if (res.invalid || !res.value) return undefined;
  return res.value;
}

/**
 * Determina se `recurrence` identifica uma série compartilhada (ObjectId de pai ou prefixo `series:`),
 * evitando que rótulos genéricos como 'mensal', 'quinzenal' ou 'none' apaguem itens não relacionados.
 */
export function isRecurringSeriesId(recurrence: unknown): recurrence is string {
  if (typeof recurrence !== 'string') return false;
  const trimmed = recurrence.trim();
  if (!trimmed) return false;
  return MONGO_OBJECT_ID_RE.test(trimmed) || trimmed.startsWith('series:');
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
    const att = validateAttachment(raw.attachment);
    if (att.invalid) {
      return { error: att.invalid };
    }
    out.attachment = att.value;
  }
  if (raw.recurrence !== undefined) {
    // Permite limpar recurrence explicitamente enviando '' ou null
    out.recurrence = sanitizeString(raw.recurrence, 80) || '';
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

export function sanitizeCategoryPayload(raw: Record<string, unknown>, order?: number): SanitizedEntryResult {
  const categoryId = sanitizeString(raw.categoryId ?? raw.id, 80)?.toLowerCase();
  const label = sanitizeString(raw.label, 80);
  if (!categoryId || !label) {
    return { error: 'categoryId e label são obrigatórios para categoria.' };
  }
  const keywords = Array.isArray(raw.keywords)
    ? raw.keywords
        .slice(0, 50)
        .map((k) => sanitizeString(k, 50))
        .filter((k): k is string => Boolean(k))
    : [];

  return {
    data: {
      categoryId,
      label,
      color: sanitizeHexColor(raw.color, '#6b7280'),
      icon: sanitizeString(raw.icon, 50) || 'Tag',
      keywords,
      isDefault: Boolean(raw.isDefault),
      ...(order !== undefined ? { order } : {}),
    },
  };
}

export function sanitizeAccountPayload(raw: Record<string, unknown>, order?: number): SanitizedEntryResult {
  const accountId = sanitizeString(raw.accountId ?? raw.id, 80)?.toLowerCase();
  const label = sanitizeString(raw.label, 80);
  if (!accountId || !label) {
    return { error: 'accountId e label são obrigatórios para conta.' };
  }
  return {
    data: {
      accountId,
      label,
      type: sanitizeString(raw.type, 40) || 'checking',
      color: sanitizeHexColor(raw.color, '#3b82f6'),
      institution: sanitizeString(raw.institution, 80) || '',
      isDefault: Boolean(raw.isDefault),
      ...(order !== undefined ? { order } : {}),
    },
  };
}

export interface SanitizedSavingsBlock {
  index: number;
  amount: number;
  saved: boolean;
  savedAt?: string;
}

export function sanitizeSavingsBlocks(rawBlocks: unknown): SanitizedSavingsBlock[] {
  if (!Array.isArray(rawBlocks)) return [];
  return rawBlocks.slice(0, MAX_SAVINGS_BLOCKS).map((b: Record<string, unknown>, i: number) => ({
    index: Number.isFinite(Number(b?.index)) ? Math.max(1, Math.round(Number(b.index))) : i + 1,
    amount: Number(Math.max(0, Number(b?.amount) || 0).toFixed(2)),
    saved: Boolean(b?.saved),
    savedAt: b?.saved && b?.savedAt ? String(b.savedAt).slice(0, 40) : undefined,
  }));
}

export function sanitizeSavingsGoalPayload(
  raw: Record<string, unknown>,
  options: { partial?: boolean } = {}
): Record<string, unknown> {
  const { partial = false } = options;
  const out: Record<string, unknown> = {};

  if (!partial || raw.title !== undefined) {
    out.title = sanitizeString(raw.title, 120) || 'Meta de Economia';
  }
  if (!partial || raw.description !== undefined) {
    out.description = typeof raw.description === 'string' ? raw.description.trim().slice(0, 500) : '';
  }
  if (!partial || raw.templateId !== undefined) {
    out.templateId = sanitizeString(raw.templateId, 80) || 'custom';
  }
  if (!partial || raw.color !== undefined) {
    out.color = sanitizeHexColor(raw.color, '#10b981');
  }
  if (!partial || raw.icon !== undefined) {
    out.icon = sanitizeString(raw.icon, 50) || 'PiggyBank';
  }
  if (!partial || raw.blocks !== undefined) {
    const cleanBlocks = sanitizeSavingsBlocks(raw.blocks);
    out.blocks = cleanBlocks;
    const computedTarget = Number(cleanBlocks.reduce((sum, b) => sum + b.amount, 0).toFixed(2));
    const parsedTarget = raw.targetAmount !== undefined ? sanitizeAmount(raw.targetAmount) : null;
    out.targetAmount = parsedTarget !== null && parsedTarget > 0 ? parsedTarget : computedTarget;
  } else if (raw.targetAmount !== undefined) {
    const parsedTarget = sanitizeAmount(raw.targetAmount);
    if (parsedTarget !== null) {
      out.targetAmount = parsedTarget;
    }
  }

  return out;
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
    out.link = sanitizeHttpUrl(raw.link, 1000);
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
    if (VALID_ACCENT_THEMES.has(t) || HEX_COLOR_RE.test(t)) out.accentTheme = t;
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
      const trimmedAvatar = raw.avatar.trim();
      if (trimmedAvatar) {
        if (SAFE_RASTER_DATA_IMAGE_RE.test(trimmedAvatar) || SAFE_PRESET_AVATAR_RE.test(trimmedAvatar)) {
          out.avatar = trimmedAvatar;
        } else {
          const normalizedUrl = sanitizeHttpUrl(trimmedAvatar, 2000);
          if (!normalizedUrl) {
            return { error: 'Formato de imagem de perfil inválido.' };
          }
          out.avatar = normalizedUrl;
        }
      } else {
        out.avatar = '';
      }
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
