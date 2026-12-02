import mongoose from 'mongoose';

// --- Transaction Model (Faturas / Despesas) ---
export interface TransactionDoc {
  userId: string;
  date: string;
  description: string;
  amount: number;
  category: string;
  type: string;
  totalInstallments?: number;
  currentInstallment?: number;
  totalAmount?: number;
  isFixed?: boolean;
  isPaid?: boolean;
  attachment?: string;
  account?: string;
  recurrence?: string;
  group?: string;
}

const transactionSchema = new mongoose.Schema<TransactionDoc>(
  {
    userId: { type: String, required: true },
    date: { type: String, required: true },
    description: { type: String, required: true },
    amount: { type: Number, required: true },
    category: { type: String, required: true, default: 'outros' },
    type: { type: String, required: true, default: 'expense' },
    totalInstallments: { type: Number },
    currentInstallment: { type: Number },
    totalAmount: { type: Number },
    isFixed: { type: Boolean, default: false },
    isPaid: { type: Boolean, default: false },
    attachment: { type: String },
    account: { type: String },
    recurrence: { type: String },
    group: { type: String, trim: true },
  },
  { timestamps: true }
);

// Índices compostos otimizados (o prefixo userId elimina a necessidade de índice simples em userId)
transactionSchema.index({ userId: 1, date: -1 });
transactionSchema.index({ userId: 1, type: 1, date: -1 });
transactionSchema.index({ userId: 1, isPaid: 1, date: -1 });
transactionSchema.index({ userId: 1, group: 1 });
transactionSchema.index({ userId: 1, recurrence: 1 });

transactionSchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform: (_doc: unknown, ret: any) => {
    ret.id = ret._id;
    delete ret._id;
  },
});

export const TransactionModel =
  (mongoose.models.Transaction as mongoose.Model<TransactionDoc>) ||
  mongoose.model<TransactionDoc>('Transaction', transactionSchema);

// --- Income Model (Tabela separada 'incomes' para Receitas) ---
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
    userId: { type: String, required: true },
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
incomeSchema.index({ userId: 1, isPaid: 1, date: -1 });
incomeSchema.index({ userId: 1, group: 1 });
incomeSchema.index({ userId: 1, recurrence: 1 });

incomeSchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform: (_doc: unknown, ret: any) => {
    ret.id = ret._id;
    ret.type = 'income';
    delete ret._id;
  },
});

export const IncomeModel =
  (mongoose.models.Income as mongoose.Model<IncomeDoc>) ||
  mongoose.model<IncomeDoc>('Income', incomeSchema);

// --- Folder Model (Tabela 'folders' para Pastas / Grupos sincronizados) ---
export interface FolderDoc {
  userId: string;
  name: string;
  color?: string;
}

const folderSchema = new mongoose.Schema<FolderDoc>(
  {
    userId: { type: String, required: true },
    name: { type: String, required: true, trim: true },
    color: { type: String, default: '#6366f1' },
  },
  { timestamps: true, collection: 'folders' }
);

folderSchema.index({ userId: 1, name: 1 }, { unique: true });

folderSchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform: (_doc: unknown, ret: any) => {
    ret.id = ret._id;
    delete ret._id;
  },
});

export const FolderModel =
  (mongoose.models.Folder as mongoose.Model<FolderDoc>) ||
  mongoose.model<FolderDoc>('Folder', folderSchema);
