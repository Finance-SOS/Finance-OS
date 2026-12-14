import { UserModel, type UserSyncVersions } from '../models/user.js';
import { isEmailAuthorized, isTokenVersionValid, type AuthTokenPayload } from '../auth.js';
import { isStrictObjectId } from '../validators/primitives.js';
import {
  getPreferencesService,
  listAccountsService,
  listBudgetsService,
  listCategoriesService,
} from './settings.js';
import { listFoldersService } from './folders.js';
import type { ServiceResponse } from './helpers.js';

// ============================================================
// CROSS-DEVICE SYNC FINGERPRINT + OPTIONAL BOOTSTRAP SERVICE
// ============================================================

export interface SyncVersionsPayload {
  transactions: string;
  incomes: string;
  folders: string;
  categories: string;
  accounts: string;
  budgets: string;
  preferences: string;
  notes: string;
  futurePurchases: string;
  savingsGoals: string;
  profile: string;
}

export interface SyncBootstrapPayload {
  categories: unknown;
  accounts: unknown;
  budgets: unknown;
  preferences: unknown;
  folders: unknown;
}

export interface SyncStateResponseBody {
  serverTime: number;
  versions: SyncVersionsPayload;
  bootstrap?: SyncBootstrapPayload;
}

/**
 * Retorna as versões de sincronização em 1 ÚNICA consulta ao MongoDB (validando sessão + `syncVersions`).
 * Quando `includeBootstrap` é true, também retorna os metadados essenciais de boot em paralelo
 * (eliminando a cascata de 5–8 requisições HTTP separadas na abertura do app).
 */
export async function getSyncStateService(
  userPayload: AuthTokenPayload,
  options: { includeBootstrap?: boolean } = {}
): Promise<ServiceResponse<SyncStateResponseBody | { error: string }>> {
  const { userId } = userPayload;
  const { includeBootstrap = false } = options;

  const userDoc = isStrictObjectId(userId)
    ? await UserModel.findById(userId)
        .select('+tokenVersion +syncVersions email updatedAt -avatar')
        .lean<{
          email?: string;
          updatedAt?: Date;
          tokenVersion?: number;
          syncVersions?: UserSyncVersions;
        }>()
    : null;

  if (!userDoc || !isEmailAuthorized(userDoc.email) || !isTokenVersionValid(userPayload, userDoc.tokenVersion)) {
    return { status: 401, body: { error: 'Sessão revogada. Faça login novamente.' } };
  }

  const sv = userDoc.syncVersions || {};
  const profileFallbackTs = userDoc.updatedAt ? new Date(userDoc.updatedAt).getTime() : 0;

  const versions: SyncVersionsPayload = {
    transactions: String(sv.transactions ?? 0),
    incomes: String(sv.incomes ?? 0),
    folders: String(sv.folders ?? 0),
    categories: String(sv.categories ?? 0),
    accounts: String(sv.accounts ?? 0),
    budgets: String(sv.budgets ?? 0),
    preferences: String(sv.preferences ?? 0),
    notes: String(sv.notes ?? 0),
    futurePurchases: String(sv.futurePurchases ?? 0),
    savingsGoals: String(sv.savingsGoals ?? 0),
    profile: `${sv.profile ?? 0}:${profileFallbackTs}`,
  };

  if (!includeBootstrap) {
    return {
      status: 200,
      body: {
        serverTime: Date.now(),
        versions,
      },
    };
  }

  const [catRes, accRes, budRes, prefRes, foldRes] = await Promise.all([
    listCategoriesService(userId),
    listAccountsService(userId),
    listBudgetsService(userId),
    getPreferencesService(userId),
    listFoldersService(userId),
  ]);

  return {
    status: 200,
    body: {
      serverTime: Date.now(),
      versions,
      bootstrap: {
        categories: catRes.status === 200 ? catRes.body : [],
        accounts: accRes.status === 200 ? accRes.body : [],
        budgets: budRes.status === 200 ? budRes.body : { budgets: {}, items: [] },
        preferences: prefRes.status === 200 ? prefRes.body : {},
        folders: foldRes.status === 200 ? foldRes.body : [],
      },
    },
  };
}
