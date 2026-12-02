import type { Model } from 'mongoose';
import {
  UserModel,
  TransactionModel,
  IncomeModel,
  FolderModel,
  CategoryModel,
  BudgetModel,
  AccountModel,
  PreferenceModel,
  NoteModel,
  FuturePurchaseModel,
  SavingsGoalModel,
} from '../models.js';
import { isTokenVersionValid, type AuthTokenPayload } from '../auth.js';
import { isStrictObjectId } from '../validators.js';
import type { ServiceResponse } from './helpers.js';

// ============================================================
// CROSS-DEVICE SYNC FINGERPRINT SERVICE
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

async function computeCollectionVersion(
  model: Model<any>,
  filter: Record<string, unknown>
): Promise<string> {
  const [count, latest] = await Promise.all([
    model.countDocuments(filter),
    model
      .findOne(filter)
      .sort({ updatedAt: -1 })
      .select('_id updatedAt')
      .lean<{ _id?: unknown; updatedAt?: Date }>(),
  ]);
  const ts = latest?.updatedAt ? new Date(latest.updatedAt).getTime() : 0;
  const id = latest?._id ? String(latest._id) : '';
  return `${count}:${ts}:${id}`;
}

export async function getSyncStateService(
  userPayload: AuthTokenPayload
): Promise<ServiceResponse<{ serverTime: number; versions: SyncVersionsPayload } | { error: string }>> {
  const { userId } = userPayload;

  const [
    transactions,
    incomes,
    folders,
    categories,
    accounts,
    budgets,
    notes,
    futurePurchases,
    savingsGoals,
    preferenceDoc,
    userDoc,
  ] = await Promise.all([
    computeCollectionVersion(TransactionModel, { userId, type: { $ne: 'income' } }),
    computeCollectionVersion(IncomeModel, { userId }),
    computeCollectionVersion(FolderModel, { userId }),
    computeCollectionVersion(CategoryModel, { userId }),
    computeCollectionVersion(AccountModel, { userId }),
    computeCollectionVersion(BudgetModel, { userId }),
    computeCollectionVersion(NoteModel, { userId }),
    computeCollectionVersion(FuturePurchaseModel, { userId }),
    computeCollectionVersion(SavingsGoalModel, { userId }),
    PreferenceModel.findOne({ userId }).select('updatedAt').lean<{ updatedAt?: Date }>(),
    isStrictObjectId(userId)
      ? UserModel.findById(userId)
          .select('+tokenVersion updatedAt')
          .lean<{ updatedAt?: Date; tokenVersion?: number }>()
      : Promise.resolve(null),
  ]);

  if (!userDoc || !isTokenVersionValid(userPayload, userDoc.tokenVersion)) {
    return { status: 401, body: { error: 'Sessão revogada. Faça login novamente.' } };
  }

  const versions: SyncVersionsPayload = {
    transactions,
    incomes,
    folders,
    categories,
    accounts,
    budgets,
    preferences: String(preferenceDoc?.updatedAt ? new Date(preferenceDoc.updatedAt).getTime() : 0),
    notes,
    futurePurchases,
    savingsGoals,
    profile: String(userDoc?.updatedAt ? new Date(userDoc.updatedAt).getTime() : 0),
  };

  return {
    status: 200,
    body: {
      serverTime: Date.now(),
      versions,
    },
  };
}
