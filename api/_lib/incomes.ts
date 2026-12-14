import { IncomeModel, TransactionModel, type IncomeDoc } from './models/finance.js';
import { UserModel } from './models/user.js';
import { isStrictObjectId } from './validators/primitives.js';

export type { IncomeDoc };
export { IncomeModel };

const migratedUsers = new Set<string>();

/**
 * Migra automaticamente receitas legadas salvas anteriormente na coleção `transactions`
 * para a tabela/coleção separada `incomes`, preservando `_id` e vínculos de recorrência.
 * Persiste `legacyIncomesMigrated` no usuário para evitar re-varredura em cold starts da Vercel.
 */
export async function migrateLegacyIncomes(userId?: string): Promise<number> {
  if (!userId) return 0;
  if (migratedUsers.has(userId)) return 0;

  try {
    if (isStrictObjectId(userId)) {
      const userFlag = await UserModel.findById(userId)
        .select('+legacyIncomesMigrated')
        .lean<{ legacyIncomesMigrated?: boolean }>();
      if (userFlag?.legacyIncomesMigrated) {
        migratedUsers.add(userId);
        return 0;
      }
    }

    const legacyIncomes = await TransactionModel.find({ userId, type: 'income' }).lean();
    if (!legacyIncomes || legacyIncomes.length === 0) {
      migratedUsers.add(userId);
      if (isStrictObjectId(userId)) {
        await UserModel.updateOne({ _id: userId }, { $set: { legacyIncomesMigrated: true } }).catch(() => {});
      }
      return 0;
    }

    const ops = legacyIncomes.map((doc) => {
      const { _id, ...rawRest } = doc;
      const rest = { ...(rawRest as Record<string, unknown>) };
      delete rest.__v;
      return {
        updateOne: {
          filter: { _id },
          update: {
            $setOnInsert: {
              ...rest,
              userId: String(rest.userId || userId || ''),
              type: 'income',
              totalAmount: rest.totalAmount ?? rest.amount,
            },
          },
          upsert: true,
        },
      };
    });

    if (ops.length > 0) {
      await IncomeModel.collection.bulkWrite(ops, { ordered: false });
      const migratedIds = legacyIncomes.map((d) => d._id);
      await TransactionModel.deleteMany({ _id: { $in: migratedIds }, userId, type: 'income' });
    }

    migratedUsers.add(userId);
    if (isStrictObjectId(userId)) {
      await UserModel.updateOne({ _id: userId }, { $set: { legacyIncomesMigrated: true } }).catch(() => {});
    }
    return legacyIncomes.length;
  } catch (err) {
    console.error('[incomes] Failed to migrate legacy incomes:', err);
    return 0;
  }
}
