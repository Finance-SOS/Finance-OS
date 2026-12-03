import { Transaction, TransactionType } from '../types';
import { categoryKeywords } from './constants';
import type { CustomCategory } from './settings';

export interface DetectCategoryOptions {
  categories?: CustomCategory[];
  transactions?: Transaction[];
  txType?: TransactionType;
}

const STOP_WORDS = new Set([
  'de', 'da', 'do', 'das', 'dos', 'em', 'no', 'na', 'nos', 'nas',
  'com', 'sem', 'por', 'para', 'pra', 'pro', 'pelo', 'pela', 'que',
  'um', 'uma', 'uns', 'umas', 'e', 'ou', 'a', 'o', 'as', 'os', 'ao', 'aos',
  'conta', 'fatura', 'pagamento', 'pagar', 'compra', 'gasto', 'despesa', 'receita', 'mensal', 'valor', 'pix', 'cartao',
]);

/**
 * Remove acentos, converte para minúsculas e normaliza pontuação em espaços,
 * preservando símbolos relevantes como `&` e `+` em marcas (`c&a`, `disney+`, `tok&stok`).
 */
export function normalizeForCategoryMatch(text: string): string {
  return (text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9&+\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenize(normalized: string): string[] {
  if (!normalized) return [];
  return normalized.split(' ').filter(Boolean);
}

function significantTokens(normalized: string): string[] {
  return tokenize(normalized).filter((tok) => tok.length >= 3 && !STOP_WORDS.has(tok));
}

function containsWholePhrase(normalizedText: string, normalizedPhrase: string): boolean {
  if (!normalizedText || !normalizedPhrase) return false;
  return ` ${normalizedText} `.includes(` ${normalizedPhrase} `);
}

function matchKeywordScore(
  normalizedText: string,
  tokens: string[],
  normalizedKeyword: string,
): number {
  if (!normalizedKeyword) return 0;

  // Expressão composta (ex.: "prime video", "conta de luz", "banho e tosa")
  if (normalizedKeyword.includes(' ')) {
    if (containsWholePhrase(normalizedText, normalizedKeyword)) {
      return 12 + Math.min(normalizedKeyword.length, 20) * 0.4;
    }
    return 0;
  }

  // Palavra exata isolada (evita falsos positivos como "bar" em "barbearia" ou "net" em "netflix")
  if (tokens.includes(normalizedKeyword)) {
    return 7 + Math.min(normalizedKeyword.length, 12) * 0.35;
  }

  // Prefixo de palavra para flexões/plurais (ex.: "farmacia" -> "farmacias", "presente" -> "presentes")
  // Restrito a radicais com >= 4 caracteres para evitar colisões com palavras curtas.
  if (normalizedKeyword.length >= 4) {
    const hasPrefixMatch = tokens.some(
      (tok) => tok.startsWith(normalizedKeyword) && tok.length <= normalizedKeyword.length + 4,
    );
    if (hasPrefixMatch) {
      return 4.5 + Math.min(normalizedKeyword.length, 12) * 0.2;
    }
  }

  return 0;
}

function detectFromHistory(
  normalizedDesc: string,
  transactions: Transaction[],
  txType: TransactionType | undefined,
  allowedIds: Set<string> | null,
): string | null {
  if (!transactions.length || normalizedDesc.length < 3) return null;

  const exactCounts = new Map<string, number>();
  const overlapScores = new Map<string, number>();
  const sigDescTokens = significantTokens(normalizedDesc);

  for (const tx of transactions) {
    if (!tx.category || tx.category === 'outros') continue;
    if (txType && tx.type !== txType) continue;
    if (allowedIds && !allowedIds.has(tx.category)) continue;

    const txNorm = normalizeForCategoryMatch(tx.description || '');
    if (!txNorm) continue;

    if (txNorm === normalizedDesc) {
      exactCounts.set(tx.category, (exactCounts.get(tx.category) || 0) + 1);
      continue;
    }

    // Match por prefixo de descrição completa quando o usuário ainda está digitando (ex.: "condominio so...")
    if (normalizedDesc.length >= 5 && txNorm.startsWith(normalizedDesc)) {
      overlapScores.set(tx.category, (overlapScores.get(tx.category) || 0) + 4);
      continue;
    }

    if (sigDescTokens.length > 0) {
      const txSig = new Set(significantTokens(txNorm));
      if (txSig.size === 0) continue;

      let matched = 0;
      for (const tok of sigDescTokens) {
        if (txSig.has(tok)) matched += 1;
      }

      if (matched > 0) {
        const union = new Set([...sigDescTokens, ...txSig]).size;
        const jaccard = matched / union;
        // Só aproveita histórico se a similaridade de palavras significativas for relevante
        if (jaccard >= 0.5) {
          overlapScores.set(tx.category, (overlapScores.get(tx.category) || 0) + jaccard * 3);
        }
      }
    }
  }

  if (exactCounts.size > 0) {
    let bestCat: string | null = null;
    let bestCount = 0;
    for (const [cat, count] of exactCounts.entries()) {
      if (count > bestCount) {
        bestCount = count;
        bestCat = cat;
      }
    }
    return bestCat;
  }

  let bestCat: string | null = null;
  let bestScore = 0;
  for (const [cat, score] of overlapScores.entries()) {
    if (score > bestScore) {
      bestScore = score;
      bestCat = cat;
    }
  }

  // Exige confiança mínima razoável para não sobrescrever palavras-chave por coincidência fraca
  return bestScore >= 2.2 ? bestCat : null;
}

/**
 * Identifica automaticamente a categoria mais provável para uma descrição:
 * 1. Verifica correspondência no histórico do usuário (mesmo tipo, ignorando 'outros');
 * 2. Pontua correspondências exatas, expressões compostas e flexões no dicionário + nomes de categorias personalizadas.
 */
export function detectCategoryFromDescription(
  description: string,
  options: DetectCategoryOptions = {},
): string | null {
  const normalized = normalizeForCategoryMatch(description);
  if (normalized.length < 2) return null;

  const tokens = tokenize(normalized);
  if (tokens.length === 0) return null;

  const allowedIds =
    options.categories && options.categories.length > 0
      ? new Set(options.categories.map((c) => c.id))
      : null;

  // 1. Histórico do usuário (prioridade para descrições já categorizadas pelo próprio usuário)
  if (options.transactions && options.transactions.length > 0) {
    const historyMatch = detectFromHistory(
      normalized,
      options.transactions,
      options.txType,
      allowedIds,
    );
    if (historyMatch) return historyMatch;
  }

  // 2. Pontuação por palavras-chave padrão + palavras-chave personalizadas + labels das categorias configuradas
  const scores = new Map<string, number>();
  const userKeywordsByCat = new Map<string, Set<string>>();

  if (options.categories && options.categories.length > 0) {
    for (const cat of options.categories) {
      if (!cat.id || !Array.isArray(cat.keywords) || cat.keywords.length === 0) continue;
      const seenUserKws = new Set<string>();
      let customKwScore = 0;

      for (const rawKw of cat.keywords) {
        const kwNorm = normalizeForCategoryMatch(rawKw);
        if (!kwNorm || seenUserKws.has(kwNorm)) continue;
        seenUserKws.add(kwNorm);

        const pts = matchKeywordScore(normalized, tokens, kwNorm);
        if (pts > 0) {
          // Alta prioridade (+4) sobre o dicionário padrão para que regras do usuário sempre prevaleçam
          customKwScore += pts + 4;
        }
      }

      if (seenUserKws.size > 0) {
        userKeywordsByCat.set(cat.id, seenUserKws);
      }
      if (customKwScore > 0) {
        scores.set(cat.id, (scores.get(cat.id) || 0) + customKwScore);
      }
    }
  }

  for (const [catId, keywords] of Object.entries(categoryKeywords)) {
    if (catId === 'outros') continue;
    if (allowedIds && !allowedIds.has(catId)) continue;

    const customSet = userKeywordsByCat.get(catId);
    let catScore = 0;
    for (const rawKw of keywords) {
      const kwNorm = normalizeForCategoryMatch(rawKw);
      if (customSet && customSet.has(kwNorm)) continue;
      const pts = matchKeywordScore(normalized, tokens, kwNorm);
      if (pts > 0) {
        catScore += pts;
      }
    }
    if (catScore > 0) {
      scores.set(catId, (scores.get(catId) || 0) + catScore);
    }
  }

  if (options.categories && options.categories.length > 0) {
    for (const cat of options.categories) {
      if (!cat.id || cat.id === 'outros') continue;
      const labelNorm = normalizeForCategoryMatch(cat.label);
      if (!labelNorm) continue;

      let labelScore = 0;
      const fullLabelPts = matchKeywordScore(normalized, tokens, labelNorm);
      if (fullLabelPts > 0) {
        // Bônus extra quando bate diretamente com o nome da categoria (especialmente categorias customizadas)
        labelScore += fullLabelPts + 3;
      } else {
        const labelTokens = significantTokens(labelNorm);
        for (const lt of labelTokens) {
          const pts = matchKeywordScore(normalized, tokens, lt);
          if (pts > 0) {
            labelScore += pts;
          }
        }
      }

      if (labelScore > 0) {
        scores.set(cat.id, (scores.get(cat.id) || 0) + labelScore);
      }
    }
  }

  let bestCategory: string | null = null;
  let bestScore = 0;
  for (const [catId, score] of scores.entries()) {
    if (score > bestScore) {
      bestScore = score;
      bestCategory = catId;
    }
  }

  return bestCategory;
}
