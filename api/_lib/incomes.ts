import { IncomeModel, TransactionModel, type IncomeDoc } from './models.js';

export type { IncomeDoc };
export { IncomeModel };

const migratedUsers = new Set<string>();
let globalMigrationRan = false;

/**
 * Migra automaticamente receitas legadas salvas anteriormente na coleção `transactions`
 * para a tabela/coleção separada `incomes`, preservando `_id` e vínculos de recorrência.
 * Memoriza por processo/usuário para evitar varredura em toda requisição GET /api/incomes.
 */
export async function migrateLegacyIncomes(userId?: string): Promise<number> {
  if (userId && migratedUsers.has(userId)) return 0;
  if (!userId && globalMigrationRan) return 0;

  try {
    const filter: Record<string, unknown> = { type: 'income' };
    if (userId) filter.userId = userId;

    const legacyIncomes = await TransactionModel.find(filter).lean();
    if (!legacyIncomes || legacyIncomes.length === 0) {
      if (userId) migratedUsers.add(userId);
      else globalMigrationRan = true;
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
      await TransactionModel.deleteMany({ _id: { $in: migratedIds }, type: 'income' });
    }

    if (userId) migratedUsers.add(userId);
    else globalMigrationRan = true;
    return legacyIncomes.length;
  } catch (err) {
    console.error('[incomes] Failed to migrate legacy incomes:', err);
    return 0;
  }
}
