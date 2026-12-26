import {
  HEX_COLOR_RE,
  sanitizeHexColor,
  sanitizeString,
  type SanitizedEntryResult,
} from './primitives.js';

const VALID_CURRENCIES = new Set(['BRL', 'USD', 'EUR', 'GBP']);
const VALID_ACCENT_THEMES = new Set(['indigo', 'emerald', 'cyan', 'rose', 'amber']);
const VALID_AUTO_POSTPONE_MODES = new Set(['off', 'month_turn', 'after_days']);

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
  if (raw.autoPostponeOverdue !== undefined) {
    const mode = String(raw.autoPostponeOverdue).trim().toLowerCase();
    if (VALID_AUTO_POSTPONE_MODES.has(mode)) out.autoPostponeOverdue = mode;
  }
  if (raw.autoPostponeAfterDays !== undefined && Number.isFinite(Number(raw.autoPostponeAfterDays))) {
    out.autoPostponeAfterDays = Math.max(1, Math.min(30, Math.round(Number(raw.autoPostponeAfterDays))));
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
  if (raw.cashBalanceAdjustment !== undefined && Number.isFinite(Number(raw.cashBalanceAdjustment))) {
    const clamped = Math.max(-999_999_999.99, Math.min(999_999_999.99, Number(raw.cashBalanceAdjustment)));
    out.cashBalanceAdjustment = Number(clamped.toFixed(2));
  }
  if (raw.cashBalanceMode !== undefined) {
    const mode = String(raw.cashBalanceMode).trim().toLowerCase();
    if (mode === 'auto' || mode === 'manual') out.cashBalanceMode = mode;
  }
  if (raw.manualCashBalance !== undefined && Number.isFinite(Number(raw.manualCashBalance))) {
    const clamped = Math.max(-999_999_999.99, Math.min(999_999_999.99, Number(raw.manualCashBalance)));
    out.manualCashBalance = Number(clamped.toFixed(2));
  }
  if (raw.onboardingCompleted !== undefined) {
    out.onboardingCompleted = Boolean(raw.onboardingCompleted);
  }

  return out;
}
