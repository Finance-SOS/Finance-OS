import {
  isValidIsoDate,
  sanitizeAmount,
  sanitizeString,
  validateAttachment,
  type SanitizedEntryResult,
} from './primitives.js';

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
    // Sentinel retornado pela projeção leve de listagem: preserva o anexo base64 existente no banco
    if (!(partial && raw.attachment === '__deferred__')) {
      const att = validateAttachment(raw.attachment);
      if (att.invalid) {
        return { error: att.invalid };
      }
      out.attachment = att.value;
    }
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
