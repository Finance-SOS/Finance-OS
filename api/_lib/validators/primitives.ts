import { validateRasterDataImageUrl } from './magicBytes.js';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
export const MAX_ATTACHMENT_LEN = 2 * 1024 * 1024; // 2MB max for base64 receipts or URLs
export const MAX_BULK_ITEMS = 500;
export const SAFE_RASTER_DATA_IMAGE_RE = /^data:image\/(png|jpe?g|webp|gif|avif);base64,[A-Za-z0-9+/=\s]+$/i;
const SAFE_HTTP_URL_RE = /^https?:\/\//i;
export const HEX_COLOR_RE = /^#[0-9a-fA-F]{3,8}$/;
const MONGO_OBJECT_ID_RE = /^[a-fA-F0-9]{24}$/;
const ANY_URI_SCHEME_RE = /^[a-zA-Z][a-zA-Z0-9+.-]*:/;

export interface SanitizedEntryResult {
  data?: Record<string, unknown>;
  error?: string;
}

export function isStrictObjectId(val: unknown): val is string {
  return typeof val === 'string' && MONGO_OBJECT_ID_RE.test(val);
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
    const check = validateRasterDataImageUrl(s, MAX_ATTACHMENT_LEN);
    if (!check.valid) {
      return { value: '', invalid: check.error || 'Conteúdo binário de imagem inválido.' };
    }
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
