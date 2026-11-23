import mongoose from 'mongoose';
import { getTransactionModel } from './transactions.js';

export interface IncomeDoc {
  userId: string;
  date: string;
  description: string;
  amount: number;
  totalAmount?: number;
  category: string;
  type: 'income';
  isFixed?: boolean;
  isPaid?: boolean;
  attachment?: string;
  account?: string;
  recurrence?: string;
  group?: string;
}

const incomeSchema = new mongoose.Schema<IncomeDoc>(
  {
    userId: { type: String, required: true, index: true },
    date: { type: String, required: true },
    description: { type: String, required: true },
    amount: { type: Number, required: true },
    totalAmount: { type: Number },
    category: { type: String, required: true, default: 'outros' },
    type: { type: String, default: 'income' },
    isFixed: { type: Boolean, default: false },
    isPaid: { type: Boolean, default: false },
    attachment: { type: String },
    account: { type: String },
    recurrence: { type: String },
    group: { type: String, trim: true },
  },
  { timestamps: true, collection: 'incomes' }
);

incomeSchema.index({ userId: 1, date: -1 });
incomeSchema.index({ userId: 1, group: 1 });
incomeSchema.index({ recurrence: 1 });

incomeSchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform: (_doc: unknown, ret: any) => {
    ret.id = ret._id;
    ret.type = 'income';
    delete ret._id;
  },
});

const IncomeModel =
  (mongoose.models.Income as mongoose.Model<IncomeDoc>) ||
  mongoose.model<IncomeDoc>('Income', incomeSchema);

export function getIncomeModel() {
  return IncomeModel;
}

/**
 * Migra automaticamente receitas legadas salvas anteriormente na coleção `transactions`
 * para a tabela/coleção separada `incomes`, preservando os mesmos `_id` e vínculos de recorrência.
 */
export async function migrateLegacyIncomes(userId: string): Promise<number> {
  if (!userId) return 0;
  try {
    const TransactionModel = getTransactionModel();
    const legacyIncomes = await TransactionModel.find({ userId, type: 'income' }).lean();
    if (!legacyIncomes || legacyIncomes.length === 0) return 0;

    const ops = legacyIncomes.map((doc: any) => {
      const { _id, __v, ...rest } = doc;
      return {
        updateOne: {
          filter: { _id },
          update: {
            $setOnInsert: {
              ...rest,
              userId: String(doc.userId || userId),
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
      await TransactionModel.deleteMany({ _id: { $in: migratedIds }, userId, type: 'income' });
    }
    return legacyIncomes.length;
  } catch (err) {
    console.error('[incomes] Failed to migrate legacy incomes:', err);
    return 0;
  }
}
