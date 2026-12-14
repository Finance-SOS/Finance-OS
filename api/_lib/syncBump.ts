import mongoose from 'mongoose';
import { UserModel } from './models/user.js';
import { isStrictObjectId } from './validators/primitives.js';

export type SyncDomain =
  | 'transactions'
  | 'incomes'
  | 'folders'
  | 'categories'
  | 'accounts'
  | 'budgets'
  | 'preferences'
  | 'notes'
  | 'futurePurchases'
  | 'savingsGoals'
  | 'profile';

/**
 * Incrementa atomicamente os contadores leves `syncVersions.<domain>` no documento do usuário,
 * permitindo que `GET /api/sync` detecte alterações cross-device em 1 única consulta ao MongoDB.
 */
export async function bumpSyncVersion(userId: string, ...domains: SyncDomain[]): Promise<void> {
  if (!isStrictObjectId(userId) || domains.length === 0) return;
  if (Number(mongoose.connection.readyState) !== 1) return;
  const inc: Record<string, number> = {};
  for (const domain of domains) {
    inc[`syncVersions.${domain}`] = 1;
  }
  try {
    await UserModel.updateOne({ _id: userId }, { $inc: inc });
  } catch {
    // Nunca quebra a mutação principal caso o bump de versão falhe isoladamente
  }
}
