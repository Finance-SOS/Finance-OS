import { IncomeModel, TransactionModel, type IncomeDoc } from './models.js';

export type { IncomeDoc };
export { IncomeModel };

export function getIncomeModel() {
  return IncomeModel;
}

/**
 * Migra automaticamente receitas legadas salvas anteriormente na coleção `transactions`
 * para a tabela/coleção separada `incomes`, preservando `_id` e vínculos de recorrência.
 */
export async function migrateLegacyIncomes(userId?: string): Promise<number> {
  try {
    const filter: Record<string, unknown> = { type: 'income' };
    if (userId) filter.userId = userId;

    const legacyIncomes = await TransactionModel.find(filter).lean();
    if (!legacyIncomes || legacyIncomes.length === 0) return 0;

    const ops = legacyIncomes.map((doc: any) => {
      const { _id, __v, ...rest } = doc;
      return {
        updateOne: {
          filter: { _id },
          update: {
            $setOnInsert: {
              ...rest,
              userId: String(doc.userId || userId || ''),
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
      const migratedIds = legacyIncomes.map((d: any) => d._id);
      await TransactionModel.deleteMany({ _id: { $in: migratedIds }, type: 'income' });
    }
    return legacyIncomes.length;
  } catch (err) {
    console.error('[incomes] Failed to migrate legacy incomes:', err);
    return 0;
  }
}
