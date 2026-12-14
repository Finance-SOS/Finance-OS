import {
  AccountModel,
  BudgetModel,
  CategoryModel,
  PreferenceModel,
} from '../models/settings.js';
import { seedInitialUserData } from '../initialUserData.js';
import { MAX_BULK_ITEMS, sanitizeAmount } from '../validators/primitives.js';
import {
  sanitizeAccountPayload,
  sanitizeCategoryPayload,
  sanitizePreferencesPayload,
} from '../validators/settings.js';
import { bumpSyncVersion } from '../syncBump.js';
import { stripLeanMeta, type ServiceResponse } from './helpers.js';

// ============================================================
// SETTINGS SERVICES (Categories, Accounts, Budgets, Preferences)
// ============================================================

export async function listCategoriesService(userId: string): Promise<ServiceResponse> {
  let categories = await CategoryModel.find({ userId }).sort({ order: 1, label: 1 }).lean();
  if (!categories || categories.length === 0) {
    await seedInitialUserData(userId);
    categories = await CategoryModel.find({ userId }).sort({ order: 1, label: 1 }).lean();
  }
  return {
    status: 200,
    body: categories.map((c) => ({
      ...stripLeanMeta(c as unknown as Record<string, unknown>),
      id: c.categoryId || c._id?.toString(),
    })),
  };
}

export async function syncCategoriesService(userId: string, body: unknown): Promise<ServiceResponse> {
  const rawList = Array.isArray(body)
    ? body
    : Array.isArray((body as Record<string, unknown>)?.categories)
      ? ((body as Record<string, unknown>).categories as unknown[])
      : null;

  if (!rawList || rawList.length === 0) {
    return { status: 400, body: { error: 'Lista de categorias vazia ou formato inválido.' } };
  }
  if (rawList.length > MAX_BULK_ITEMS) {
    return { status: 400, body: { error: `Limite máximo de ${MAX_BULK_ITEMS} categorias excedido.` } };
  }

  const bulkOps = [];
  const sentCategoryIds: string[] = [];

  for (let index = 0; index < rawList.length; index++) {
    const rawCat = rawList[index];
    if (!rawCat || typeof rawCat !== 'object') continue;
    const cat = rawCat as Record<string, unknown>;
    const rawId = cat.categoryId || cat.id || cat.label;
    if (!rawId) continue;
    const normalizedId = String(rawId).toLowerCase().trim().replace(/\s+/g, '_').slice(0, 80);
    const sanitized = sanitizeCategoryPayload({ ...cat, categoryId: normalizedId, label: cat.label || normalizedId }, index);
    if (sanitized.error || !sanitized.data) continue;

    sentCategoryIds.push(normalizedId);
    bulkOps.push({
      updateOne: {
        filter: { userId, categoryId: normalizedId },
        update: { $set: { userId, ...sanitized.data } },
        upsert: true,
      },
    });
  }

  if (bulkOps.length === 0) {
    return { status: 400, body: { error: 'Nenhuma categoria válida informada.' } };
  }

  const result = await CategoryModel.bulkWrite(bulkOps);
  await Promise.all([
    CategoryModel.deleteMany({ userId, categoryId: { $nin: sentCategoryIds } }),
    bumpSyncVersion(userId, 'categories'),
  ]);
  const totalCount = new Set(sentCategoryIds).size;

  return {
    status: 200,
    body: {
      message: `${bulkOps.length} categorias sincronizadas com sucesso!`,
      upsertedCount: result.upsertedCount,
      modifiedCount: result.modifiedCount,
      totalCount,
    },
  };
}

export async function upsertCategoryService(
  userId: string,
  body: Record<string, unknown>
): Promise<ServiceResponse> {
  const rawId = body.categoryId || body.id || body.label;
  if (!rawId) return { status: 400, body: { error: 'Identificador ou nome da categoria obrigatório.' } };
  const resolvedId = String(rawId).toLowerCase().trim().replace(/\s+/g, '_').slice(0, 80);

  const sanitized = sanitizeCategoryPayload({ ...body, categoryId: resolvedId, label: body.label || resolvedId });
  if (sanitized.error || !sanitized.data) {
    return { status: 400, body: { error: sanitized.error || 'Dados de categoria inválidos.' } };
  }

  const cat = await CategoryModel.findOneAndUpdate(
    { userId, categoryId: resolvedId },
    { $set: { userId, ...sanitized.data } },
    { upsert: true, returnDocument: 'after', runValidators: true }
  );
  await bumpSyncVersion(userId, 'categories');
  return { status: 201, body: cat.toJSON() };
}

export async function deleteCategoryService(userId: string, rawCategoryId: string): Promise<ServiceResponse> {
  const categoryId = rawCategoryId.trim().toLowerCase();
  if (!categoryId) return { status: 400, body: { error: 'categoryId obrigatório' } };

  await Promise.all([
    CategoryModel.deleteOne({ userId, categoryId }),
    bumpSyncVersion(userId, 'categories'),
  ]);
  return { status: 200, body: { message: 'Category deleted from database successfully' } };
}

// --- ACCOUNTS ---

export async function listAccountsService(userId: string): Promise<ServiceResponse> {
  let accounts = await AccountModel.find({ userId }).sort({ order: 1, label: 1 }).lean();
  if (!accounts || accounts.length === 0) {
    await seedInitialUserData(userId);
    accounts = await AccountModel.find({ userId }).sort({ order: 1, label: 1 }).lean();
  }
  return {
    status: 200,
    body: accounts.map((acc) => ({
      ...stripLeanMeta(acc as unknown as Record<string, unknown>),
      id: acc.accountId || acc._id?.toString(),
    })),
  };
}

export async function syncAccountsService(userId: string, body: unknown): Promise<ServiceResponse> {
  const rawList = Array.isArray(body)
    ? body
    : Array.isArray((body as Record<string, unknown>)?.accounts)
      ? ((body as Record<string, unknown>).accounts as unknown[])
      : null;

  if (!rawList || rawList.length === 0) {
    return { status: 400, body: { error: 'Lista de contas bancárias inválida ou vazia' } };
  }
  if (rawList.length > MAX_BULK_ITEMS) {
    return { status: 400, body: { error: `Limite máximo de ${MAX_BULK_ITEMS} contas excedido.` } };
  }

  const bulkOps = [];
  const sentAccountIds: string[] = [];

  for (let index = 0; index < rawList.length; index++) {
    const rawAcc = rawList[index];
    if (!rawAcc || typeof rawAcc !== 'object') continue;
    const acc = rawAcc as Record<string, unknown>;
    const rawId = acc.accountId || acc.id || acc.label;
    if (!rawId) continue;
    const normalizedId = String(rawId).toLowerCase().trim().replace(/\s+/g, '_').slice(0, 80);
    const sanitized = sanitizeAccountPayload({ ...acc, accountId: normalizedId, label: acc.label || normalizedId }, index);
    if (sanitized.error || !sanitized.data) continue;

    sentAccountIds.push(normalizedId);
    bulkOps.push({
      updateOne: {
        filter: { userId, accountId: normalizedId },
        update: { $set: { userId, ...sanitized.data } },
        upsert: true,
      },
    });
  }

  if (bulkOps.length === 0) {
    return { status: 400, body: { error: 'Nenhuma conta válida informada.' } };
  }

  const result = await AccountModel.bulkWrite(bulkOps);
  await Promise.all([
    AccountModel.deleteMany({ userId, accountId: { $nin: sentAccountIds } }),
    bumpSyncVersion(userId, 'accounts'),
  ]);
  const totalCount = new Set(sentAccountIds).size;

  return {
    status: 200,
    body: {
      message: `${bulkOps.length} contas bancárias sincronizadas com sucesso!`,
      upsertedCount: result.upsertedCount,
      totalCount,
    },
  };
}

export async function upsertAccountService(
  userId: string,
  body: Record<string, unknown>
): Promise<ServiceResponse> {
  const rawId = body.accountId || body.id || body.label;
  if (!rawId) return { status: 400, body: { error: 'Identificador ou nome da conta obrigatório.' } };
  const resolvedId = String(rawId).toLowerCase().trim().replace(/\s+/g, '_').slice(0, 80);

  const sanitized = sanitizeAccountPayload({ ...body, accountId: resolvedId, label: body.label || resolvedId });
  if (sanitized.error || !sanitized.data) {
    return { status: 400, body: { error: sanitized.error || 'Dados de conta inválidos.' } };
  }

  const account = await AccountModel.findOneAndUpdate(
    { userId, accountId: resolvedId },
    { $set: { userId, ...sanitized.data } },
    { upsert: true, returnDocument: 'after', runValidators: true }
  );
  await bumpSyncVersion(userId, 'accounts');
  return { status: 201, body: account.toJSON() };
}

export async function deleteAccountService(userId: string, rawAccountId: string): Promise<ServiceResponse> {
  const accountId = rawAccountId.trim().toLowerCase();
  if (!accountId) return { status: 400, body: { error: 'accountId obrigatório' } };

  await Promise.all([
    AccountModel.deleteOne({ userId, accountId }),
    bumpSyncVersion(userId, 'accounts'),
  ]);
  return { status: 200, body: { message: 'Conta bancária excluída com sucesso do banco de dados' } };
}

// --- BUDGETS ---

export async function listBudgetsService(userId: string): Promise<ServiceResponse> {
  const budgets = await BudgetModel.find({ userId }).lean();
  const budgetMap: Record<string, number> = {};
  budgets.forEach((b) => {
    if (b.categoryKey && Number(b.limitAmount) > 0) {
      budgetMap[b.categoryKey] = Number(b.limitAmount);
    }
  });
  return {
    status: 200,
    body: {
      budgets: budgetMap,
      items: budgets.map((b) => stripLeanMeta(b as unknown as Record<string, unknown>)),
    },
  };
}

export async function syncBudgetsService(userId: string, body: Record<string, unknown>): Promise<ServiceResponse> {
  const hasExplicitWrapper = Boolean(body && typeof body === 'object' && !Array.isArray(body) && body.budgets !== undefined);
  const rawBudgets = hasExplicitWrapper ? body.budgets : body;
  if (!rawBudgets || typeof rawBudgets !== 'object') {
    return { status: 400, body: { error: 'Formato de orçamentos inválido' } };
  }
  // Evita que payload vazio/malformado (ex: {} de JSON inválido) apague todos os orçamentos;
  // limpeza explícita continua suportada via { budgets: {} } ou [].
  if (!hasExplicitWrapper && !Array.isArray(rawBudgets) && Object.keys(rawBudgets).length === 0) {
    return { status: 400, body: { error: 'Formato de orçamentos inválido' } };
  }

  const entries: Array<[string, number]> = Array.isArray(rawBudgets)
    ? rawBudgets.slice(0, MAX_BULK_ITEMS).map((b: Record<string, unknown>) => [
        String(b?.categoryKey || b?.category || '').trim().toLowerCase().slice(0, 80),
        sanitizeAmount(b?.limitAmount ?? b?.amount) ?? 0,
      ])
    : Object.entries(rawBudgets as Record<string, unknown>)
        .slice(0, MAX_BULK_ITEMS)
        .map(([k, v]) => [String(k).trim().toLowerCase().slice(0, 80), sanitizeAmount(v) ?? 0]);

  const validEntries = entries.filter(([catKey, amount]) => Boolean(catKey) && amount > 0);
  const bulkOps = validEntries.map(([catKey, limitAmount]) => ({
    updateOne: {
      filter: { userId, categoryKey: catKey, period: 'monthly' },
      update: {
        $set: {
          userId,
          categoryKey: catKey,
          limitAmount,
          period: 'monthly',
        },
      },
      upsert: true,
    },
  }));

  if (bulkOps.length > 0) {
    await BudgetModel.bulkWrite(bulkOps);
  }

  const sentBudgetKeys = validEntries.map(([catKey]) => catKey);
  await Promise.all([
    BudgetModel.deleteMany({ userId, categoryKey: { $nin: sentBudgetKeys } }),
    bumpSyncVersion(userId, 'budgets'),
  ]);
  const totalCount = new Set(sentBudgetKeys).size;

  return {
    status: 200,
    body: {
      message: `${validEntries.length} tetos orçamentários sincronizados com sucesso!`,
      totalCount,
    },
  };
}

export async function upsertBudgetService(
  userId: string,
  body: Record<string, unknown>
): Promise<ServiceResponse> {
  const rawKey = body.categoryKey;
  if (!rawKey || typeof rawKey !== 'string' || !rawKey.trim()) {
    return { status: 400, body: { error: 'Categoria obrigatória' } };
  }
  const key = rawKey.trim().toLowerCase().slice(0, 80);
  const limitAmount = sanitizeAmount(body.limitAmount);
  if (limitAmount === null) {
    return { status: 400, body: { error: 'Valor de teto orçamentário inválido' } };
  }

  if (limitAmount === 0) {
    await Promise.all([
      BudgetModel.deleteOne({ userId, categoryKey: key, period: 'monthly' }),
      bumpSyncVersion(userId, 'budgets'),
    ]);
    return { status: 200, body: { categoryKey: key, limitAmount: 0, deleted: true } };
  }

  const updated = await BudgetModel.findOneAndUpdate(
    { userId, categoryKey: key, period: 'monthly' },
    { $set: { userId, categoryKey: key, limitAmount, period: 'monthly' } },
    { upsert: true, returnDocument: 'after', runValidators: true }
  );
  await bumpSyncVersion(userId, 'budgets');
  return { status: 200, body: updated.toJSON() };
}

// --- PREFERENCES ---

export async function getPreferencesService(userId: string): Promise<ServiceResponse> {
  let prefs = await PreferenceModel.findOne({ userId }).lean();
  if (!prefs) {
    await seedInitialUserData(userId);
    prefs = await PreferenceModel.findOne({ userId }).lean();
  }
  return { status: 200, body: prefs ? stripLeanMeta(prefs as unknown as Record<string, unknown>) : {} };
}

export async function updatePreferencesService(
  userId: string,
  body: Record<string, unknown>
): Promise<ServiceResponse> {
  const sanitizedPrefs = sanitizePreferencesPayload(body);
  const updated = await PreferenceModel.findOneAndUpdate(
    { userId },
    { $set: { userId, ...sanitizedPrefs } },
    { upsert: true, returnDocument: 'after', runValidators: true }
  );
  await bumpSyncVersion(userId, 'preferences');
  return { status: 200, body: updated.toJSON() };
}
