import {
  isValidIsoDate,
  sanitizeAmount,
  sanitizeHexColor,
  sanitizeHttpUrl,
  sanitizeString,
  type SanitizedEntryResult,
} from './primitives.js';

const MAX_SAVINGS_BLOCKS = 500;
const VALID_NOTE_COLORS = new Set(['amber', 'blue', 'emerald', 'rose', 'purple', 'slate', 'indigo', 'cyan']);
const VALID_PRIORITIES = new Set(['high', 'medium', 'low']);
const VALID_PURCHASE_STATUSES = new Set(['planned', 'postponed', 'purchased']);

export interface SanitizedSavingsBlock {
  index: number;
  amount: number;
  saved: boolean;
  savedAt?: string;
}

export function sanitizeSavingsBlocks(rawBlocks: unknown): SanitizedSavingsBlock[] {
  if (!Array.isArray(rawBlocks)) return [];
  return rawBlocks.slice(0, MAX_SAVINGS_BLOCKS).map((b: Record<string, unknown>, i: number) => {
    const parsedAmount = sanitizeAmount(b?.amount);
    return {
      index: Number.isFinite(Number(b?.index)) ? Math.max(1, Math.round(Number(b.index))) : i + 1,
      amount: parsedAmount !== null ? parsedAmount : 0,
      saved: Boolean(b?.saved),
      savedAt: b?.saved && b?.savedAt ? String(b.savedAt).slice(0, 40) : undefined,
    };
  });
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
  if (!partial || raw.targetDate !== undefined) {
    if (raw.targetDate === '' || raw.targetDate === null) {
      out.targetDate = '';
    } else if (isValidIsoDate(raw.targetDate)) {
      out.targetDate = raw.targetDate;
    } else if (!partial) {
      out.targetDate = '';
    }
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
