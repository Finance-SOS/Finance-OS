import type { Transaction } from '../../types';
import { detectCategoryFromDescription } from '../categoryDetection';
import type { CustomAccount, CustomCategory } from '../settings';
import { getLocalISODate } from '../utils';
import type { BotTransactionDraft } from './types';

export function normalizeBotText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Extrai um valor monetário em formato PT-BR ou internacional, incluindo sufixo "k" / "mil".
 * Exemplos: "45,90", "R$ 1.250,50", "1200", "1,5k", "2 mil".
 */
export function extractAmountFromText(raw: string): { amount: number; matchedText: string } | null {
  // Evita confundir datas (15/12) ou parcelas (3x, 12x) com valores
  const sanitized = raw
    .replace(/\b\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\b/g, ' ')
    .replace(/\b\d{1,2}\s*(?:x|vezes|parcelas?)\b/gi, ' ')
    .replace(/\bdia\s+\d{1,2}\b/gi, ' ');

  // 1. Padrão explícito com R$ ou sufixo k / mil / reais
  const explicitRegex =
    /(?:r\$\s*)?(\d{1,3}(?:\.\d{3})+|\d+)(?:([.,])(\d{1,2}))?\s*(k|mil|reais|real)?\b/gi;

  let best: { amount: number; matchedText: string; score: number } | null = null;
  let match: RegExpExecArray | null;

  while ((match = explicitRegex.exec(sanitized)) !== null) {
    const full = match[0];
    const intPartRaw = match[1];
    const sep = match[2];
    const decPart = match[3];
    const unit = (match[4] || '').toLowerCase();

    const intClean = intPartRaw.replace(/\./g, '');
    let numeric = Number(decPart ? `${intClean}.${decPart}` : intClean);
    if (!Number.isFinite(numeric) || numeric <= 0) continue;

    if (unit === 'k' || unit === 'mil') {
      numeric *= 1000;
    }

    let score = 1;
    if (/r\$/i.test(full)) score += 5;
    if (sep) score += 2;
    if (unit) score += 3;
    if (numeric >= 1) score += 1;

    if (!best || score > best.score) {
      best = {
        amount: Number(numeric.toFixed(2)),
        matchedText: full.trim(),
        score,
      };
    }
  }

  return best ? { amount: best.amount, matchedText: best.matchedText } : null;
}

/**
 * Extrai número de parcelas (ex: "3x", "em 6 vezes", "12 parcelas") e se o valor informado é por parcela ("6x de 200").
 */
export function extractInstallmentsFromText(raw: string): { count: number; isPerInstallment: boolean } {
  const perInstMatch = raw.match(/\b(\d{1,2})\s*(?:x|vezes|parcelas?)\s+de\s+(?:r\$\s*)?\d/i);
  if (perInstMatch) {
    const count = Math.max(1, Math.min(60, parseInt(perInstMatch[1], 10)));
    return { count, isPerInstallment: true };
  }

  const genericMatch = raw.match(/(?:em\s+)?\b(\d{1,2})\s*(?:x|vezes|parcelas?)\b/i);
  if (genericMatch) {
    const count = Math.max(1, Math.min(60, parseInt(genericMatch[1], 10)));
    if (count > 1) {
      return { count, isPerInstallment: false };
    }
  }

  return { count: 1, isPerInstallment: false };
}

/**
 * Extrai data mencionada na frase ("hoje", "ontem", "amanhã", "dia 15", "15/12", "15/12/2026").
 */
export function extractDateFromText(raw: string, baseDate = new Date()): string {
  const norm = normalizeBotText(raw);

  if (/\bontem\b/.test(norm)) {
    const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() - 1);
    return getLocalISODate(d);
  }
  if (/\bamanha\b/.test(norm)) {
    const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() + 1);
    return getLocalISODate(d);
  }
  if (/\bhoje\b/.test(norm)) {
    return getLocalISODate(baseDate);
  }

  const slashMatch = raw.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/);
  if (slashMatch) {
    const day = parseInt(slashMatch[1], 10);
    const month = parseInt(slashMatch[2], 10);
    let year = slashMatch[3] ? parseInt(slashMatch[3], 10) : baseDate.getFullYear();
    if (year < 100) year += 2000;
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      const candidate = new Date(year, month - 1, day);
      if (candidate.getMonth() === month - 1 && candidate.getDate() === day) {
        return getLocalISODate(candidate);
      }
    }
  }

  const dayMatch = norm.match(/\bdia\s+(\d{1,2})\b/);
  if (dayMatch) {
    const day = parseInt(dayMatch[1], 10);
    if (day >= 1 && day <= 31) {
      const lastDay = new Date(baseDate.getFullYear(), baseDate.getMonth() + 1, 0).getDate();
      const clamped = Math.min(day, lastDay);
      return getLocalISODate(new Date(baseDate.getFullYear(), baseDate.getMonth(), clamped));
    }
  }

  return getLocalISODate(baseDate);
}

/**
 * Identifica conta/forma de pagamento mencionada na frase.
 */
export function extractAccountFromText(
  raw: string,
  accounts: CustomAccount[],
  type: 'expense' | 'income'
): { accountId: string; matchedLabel?: string } {
  const norm = normalizeBotText(raw);

  // Primeiro verifica contas personalizadas pelo rótulo exato
  for (const acc of accounts) {
    const accNorm = normalizeBotText(acc.label);
    if (accNorm.length >= 3 && new RegExp(`\\b${accNorm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(norm)) {
      return { accountId: acc.id, matchedLabel: acc.label };
    }
  }

  const builtinHints: Array<{ regex: RegExp; id: string }> = [
    { regex: /\bpix\b/, id: 'pix' },
    { regex: /\b(?:credito|cartao\s+de\s+credito|cartao|fatura\s+do\s+cartao)\b/, id: 'cartao_credito' },
    { regex: /\b(?:debito|cartao\s+de\s+debito)\b/, id: 'cartao_debito' },
    { regex: /\b(?:dinheiro|especie)\b/, id: 'dinheiro' },
    { regex: /\b(?:transferencia|ted|doc|boleto)\b/, id: 'transferencia' },
  ];

  for (const hint of builtinHints) {
    if (hint.regex.test(norm)) {
      const exists = accounts.find((a) => a.id === hint.id);
      return { accountId: exists ? exists.id : hint.id };
    }
  }

  if (type === 'income') {
    const pix = accounts.find((a) => a.id === 'pix') || accounts.find((a) => a.id === 'transferencia');
    return { accountId: pix?.id || accounts[0]?.id || 'pix' };
  }

  const credit = accounts.find((a) => a.id === 'cartao_credito');
  return { accountId: credit?.id || accounts[0]?.id || 'cartao_credito' };
}

function cleanDescription(raw: string, matchedAmount: string, matchedAccountLabel?: string): string {
  let desc = raw;

  // Remove valor encontrado
  if (matchedAmount) {
    const escaped = matchedAmount.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    desc = desc.replace(new RegExp(escaped, 'i'), ' ');
  }

  // Remove conta personalizada mencionada (ex: "no Nubank")
  if (matchedAccountLabel) {
    const escapedAcc = matchedAccountLabel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    desc = desc.replace(new RegExp(`\\b(?:no|na|via|pelo|pela|com|em)?\\s*${escapedAcc}\\b`, 'i'), ' ');
  }

  // Remove verbos de ação iniciais e palavras auxiliares de comando
  desc = desc
    .replace(
      /^(?:gastei|paguei|comprei|lancar|lançar|registrar|adicionar|cadastrar|anotar|parcelei|parcelar|recebi|ganhei|entrou|faturei|nova\s+despesa|novo\s+gasto|nova\s+fatura|nova\s+receita|despesa|receita)\b/gi,
      ' '
    )
    .replace(/\b(?:r\$|reais|real)\b/gi, ' ')
    .replace(/\b(?:em\s+)?\d{1,2}\s*(?:x|vezes|parcelas?)(?:\s+de)?\b/gi, ' ')
    .replace(/\b\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\b/g, ' ')
    .replace(/\bdia\s+\d{1,2}\b/gi, ' ')
    .replace(/\b(?:hoje|ontem|amanha|amanhã)\b/gi, ' ')
    .replace(
      /\b(?:no|na|via|pelo|pela|com|em)\s+(?:pix|cartao(?:\s+de\s+(?:credito|crédito|debito|débito))?|cartão(?:\s+de\s+(?:credito|crédito|debito|débito))?|credito|crédito|debito|débito|dinheiro|especie|espécie|transferencia|transferência)\b/gi,
      ' '
    )
    .replace(/\b(?:pix|credito|crédito|debito|débito|dinheiro)\b/gi, ' ')
    .replace(/\b(?:ja\s+pago|já\s+pago|pago|paga|quitado|quitada|pendente|a\s+pagar|recebido|recebida|a\s+vista|à\s+vista)\b/gi, ' ')
    .replace(/\b(?:fixo|fixa|mensal|todo\s+mes|todo\s+mês|semanal|anual|recorrente)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Remove preposições soltas no início ou fim
  desc = desc.replace(/^(?:de|do|da|dos|das|no|na|nos|nas|em|com|para|pra|por|um|uma)\s+/i, '').trim();
  desc = desc.replace(/\s+(?:de|do|da|dos|das|no|na|nos|nas|em|com|para|pra|por)$/i, '').trim();

  if (!desc) return '';
  return desc.charAt(0).toUpperCase() + desc.slice(1);
}

const EXPENSE_VERB_RE =
  /^(?:gastei|paguei|comprei|parcelei|lancar|lançar|registrar|adicionar|cadastrar|anotar|despesa|gasto|nova\s+despesa|nova\s+fatura|novo\s+gasto)\b/i;

const INCOME_VERB_RE =
  /^(?:recebi|ganhei|entrou|faturei|receita|nova\s+receita|entrada|adicionar\s+receita|lancar\s+receita|lançar\s+receita|registrar\s+receita)\b/i;

/**
 * Tenta interpretar uma mensagem do usuário como um rascunho de lançamento (despesa ou receita).
 */
export function parseTransactionCommand(
  rawText: string,
  options: {
    categories: CustomCategory[];
    accounts: CustomAccount[];
    transactions: Transaction[];
    today?: Date;
  }
): BotTransactionDraft | null {
  const trimmed = rawText.trim();
  const norm = normalizeBotText(trimmed);

  // Não confunde perguntas/simulações com comandos de lançamento
  if (
    /^(?:quanto|qual|quais|como|quando|onde|posso|da\s+pra|simular|simule|resumo|saldo|orcamento|dicas|me\s+mostre|mostre|listar|ver|quais\s+sao)\b/.test(
      norm
    ) ||
    norm.endsWith('?')
  ) {
    return null;
  }

  const isIncomeVerb = INCOME_VERB_RE.test(norm) || /\b(?:recebi|entrou|ganhei|salario|freela|freelance|rendimento|dividendos)\b/.test(norm);
  const isExpenseVerb = EXPENSE_VERB_RE.test(norm);

  if (!isIncomeVerb && !isExpenseVerb) {
    return null;
  }

  // Se começou explicitamente com verbo de despesa (ex: "gastei 50 ..."), prioriza despesa
  const type: 'expense' | 'income' = isExpenseVerb && !INCOME_VERB_RE.test(norm) ? 'expense' : isIncomeVerb ? 'income' : 'expense';

  const extracted = extractAmountFromText(trimmed);
  if (!extracted || extracted.amount <= 0) {
    return null;
  }

  const { count: installments, isPerInstallment } = extractInstallmentsFromText(trimmed);
  const date = extractDateFromText(trimmed, options.today || new Date());
  const { accountId, matchedLabel: matchedAccountLabel } = extractAccountFromText(trimmed, options.accounts, type);

  let isFixed = false;
  let recurrence: string | undefined;
  if (/\b(?:mensal|todo\s+mes|fixo|fixa|recorrente)\b/.test(norm)) {
    isFixed = true;
    recurrence = 'mensal';
  } else if (/\bsemanal\b/.test(norm)) {
    isFixed = true;
    recurrence = 'semanal';
  } else if (/\banual\b/.test(norm)) {
    isFixed = true;
    recurrence = 'anual';
  }

  // Por padrão novas faturas ficam Pendentes, a menos que o usuário diga explicitamente "pago/quitado"
  const explicitlyPaid = /\b(?:ja\s+pago|pago|paga|quitado|quitada)\b/.test(norm);
  const explicitlyPending = /\b(?:pendente|a\s+pagar|nao\s+pago)\b/.test(norm);
  const isPaid =
    type === 'income'
      ? !explicitlyPending
      : explicitlyPaid && !explicitlyPending;

  const description =
    cleanDescription(trimmed, extracted.matchedText, matchedAccountLabel) ||
    (type === 'income' ? 'Receita rápida' : 'Despesa rápida');

  const detectedCategory =
    type === 'income'
      ? 'outros'
      : detectCategoryFromDescription(description, {
          categories: options.categories,
          transactions: options.transactions,
          txType: 'expense',
        }) || 'outros';

  if (type === 'expense' && installments > 1 && !isFixed) {
    const installmentAmount = isPerInstallment
      ? extracted.amount
      : Number((extracted.amount / installments).toFixed(2));
    const totalAmount = isPerInstallment
      ? Number((extracted.amount * installments).toFixed(2))
      : extracted.amount;

    return {
      type: 'expense',
      description,
      amount: installmentAmount,
      totalAmount,
      totalInstallments: installments,
      currentInstallment: 1,
      category: detectedCategory,
      account: accountId,
      date,
      isPaid,
      isFixed: false,
    };
  }

  return {
    type,
    description,
    amount: extracted.amount,
    category: detectedCategory,
    account: accountId,
    date,
    isPaid,
    isFixed,
    recurrence,
  };
}

/**
 * Tenta interpretar uma solicitação de simulação de compra/parcelamento.
 * Ex.: "posso comprar um celular de 2400 em 12x?", "simular 1500 em 5x", "dá pra gastar 800 à vista?"
 */
export function parseSimulationCommand(
  rawText: string
): { totalAmount: number; installments: number; description?: string } | null {
  const norm = normalizeBotText(rawText);

  const isSimulationIntent =
    /\b(?:simular|simule|simulacao|posso\s+comprar|posso\s+gastar|posso\s+parcelar|da\s+pra\s+comprar|da\s+pra\s+gastar|consigo\s+comprar|consigo\s+pagar|cabe\s+no\s+orcamento|cabe\s+no\s+bolso|viavel|vale\s+a\s+pena\s+parcelar)\b/.test(
      norm
    );

  if (!isSimulationIntent) return null;

  const extracted = extractAmountFromText(rawText);
  if (!extracted || extracted.amount <= 0) return null;

  const { count: installments, isPerInstallment } = extractInstallmentsFromText(rawText);
  const totalAmount = isPerInstallment
    ? Number((extracted.amount * installments).toFixed(2))
    : extracted.amount;

  const desc = cleanDescription(
    rawText
      .replace(/\b(?:simular|simule|simulacao|simulação|posso\s+comprar|posso\s+gastar|posso\s+parcelar|da\s+pra\s+comprar|dá\s+pra\s+comprar|da\s+pra\s+gastar|dá\s+pra\s+gastar|consigo\s+comprar|consigo\s+pagar|compra\s+de|um|uma)\b/gi, ' ')
      .replace(/[?!]/g, ''),
    extracted.matchedText
  );

  return {
    totalAmount,
    installments,
    description: desc || undefined,
  };
}
