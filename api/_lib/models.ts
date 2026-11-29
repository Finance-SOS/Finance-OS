import mongoose from 'mongoose';
import { decryptField } from './crypto.js';

// --- 1. User Model ---
export interface UserDoc extends mongoose.Document {
  email: string;
  password: string;
  name?: string;
  avatar?: string;
  phone?: string;
  bio?: string;
  occupation?: string;
  tokenVersion?: number;
  resetCode?: string;
  resetCodeExpires?: Date;
  resetCodeAttempts?: number;
  resetCodeLastSentAt?: Date;
  failedLoginAttempts?: number;
  lockUntil?: Date;
  termsAcceptedAt?: Date;
  privacyPolicyVersion?: string;
}

const userSchema = new mongoose.Schema<UserDoc>(
  {
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true, select: false },
    name: { type: String, trim: true },
    avatar: { type: String },
    phone: { type: String, trim: true },
    bio: { type: String, trim: true },
    occupation: { type: String, trim: true },
    tokenVersion: { type: Number, default: 0, select: false },
    resetCode: { type: String, select: false },
    resetCodeExpires: { type: Date, select: false },
    resetCodeAttempts: { type: Number, default: 0, select: false },
    resetCodeLastSentAt: { type: Date, select: false },
    failedLoginAttempts: { type: Number, default: 0, select: false },
    lockUntil: { type: Date, select: false },
    termsAcceptedAt: { type: Date },
    privacyPolicyVersion: { type: String, trim: true },
  },
  { timestamps: true }
);

userSchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform: (_doc: unknown, ret: any) => {
    ret.id = ret._id;
    delete ret._id;
    delete ret.password;
    delete ret.tokenVersion;
    delete ret.resetCode;
    delete ret.resetCodeExpires;
    delete ret.resetCodeAttempts;
    delete ret.resetCodeLastSentAt;
    delete ret.failedLoginAttempts;
    delete ret.lockUntil;
    if (typeof ret.phone === 'string') ret.phone = decryptField(ret.phone);
    if (typeof ret.bio === 'string') ret.bio = decryptField(ret.bio);
    if (typeof ret.occupation === 'string') ret.occupation = decryptField(ret.occupation);
  },
});

export const UserModel =
  (mongoose.models.User as mongoose.Model<UserDoc>) ||
  mongoose.model<UserDoc>('User', userSchema);

// --- 2. Transaction Model (Faturas / Despesas) ---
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

// --- 3. Income Model (Tabela separada 'incomes' para Receitas) ---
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

// --- 4. Folder Model (Tabela 'folders' para Pastas / Grupos sincronizados) ---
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

// --- 5. Category Model ---
export interface CategoryDoc {
  userId: string;
  categoryId: string;
  label: string;
  color: string;
  icon?: string;
  keywords?: string[];
  isDefault?: boolean;
  order?: number;
}

const categorySchema = new mongoose.Schema<CategoryDoc>(
  {
    userId: { type: String, required: true },
    categoryId: { type: String, required: true },
    label: { type: String, required: true },
    color: { type: String, required: true },
    icon: { type: String },
    keywords: [{ type: String }],
    isDefault: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

categorySchema.index({ userId: 1, categoryId: 1 }, { unique: true });
categorySchema.index({ userId: 1, order: 1, label: 1 });

categorySchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform: (_doc: unknown, ret: any) => {
    ret.id = ret._id;
    delete ret._id;
  },
});

export const CategoryModel =
  (mongoose.models.Category as mongoose.Model<CategoryDoc>) ||
  mongoose.model<CategoryDoc>('Category', categorySchema);

// --- 6. Budget Model ---
export interface BudgetDoc {
  userId: string;
  categoryKey: string;
  limitAmount: number;
  period?: string;
}

const budgetSchema = new mongoose.Schema<BudgetDoc>(
  {
    userId: { type: String, required: true },
    categoryKey: { type: String, required: true },
    limitAmount: { type: Number, required: true },
    period: { type: String, default: 'monthly' },
  },
  { timestamps: true }
);

budgetSchema.index({ userId: 1, categoryKey: 1, period: 1 }, { unique: true });

budgetSchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform: (_doc: unknown, ret: any) => {
    ret.id = ret._id;
    delete ret._id;
  },
});

export const BudgetModel =
  (mongoose.models.Budget as mongoose.Model<BudgetDoc>) ||
  mongoose.model<BudgetDoc>('Budget', budgetSchema);

// --- 7. Account Model ---
export interface AccountDoc {
  userId: string;
  accountId: string;
  label: string;
  type?: string;
  color?: string;
  institution?: string;
  isDefault?: boolean;
  order?: number;
}

const accountSchema = new mongoose.Schema<AccountDoc>(
  {
    userId: { type: String, required: true },
    accountId: { type: String, required: true },
    label: { type: String, required: true },
    type: { type: String, default: 'checking' },
    color: { type: String, default: '#3b82f6' },
    institution: { type: String },
    isDefault: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

accountSchema.index({ userId: 1, accountId: 1 }, { unique: true });
accountSchema.index({ userId: 1, order: 1, label: 1 });

accountSchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform: (_doc: unknown, ret: any) => {
    ret.id = ret._id;
    delete ret._id;
  },
});

export const AccountModel =
  (mongoose.models.Account as mongoose.Model<AccountDoc>) ||
  mongoose.model<AccountDoc>('Account', accountSchema);

// --- 8. Preference Model ---
export interface UserPreferencesDoc {
  userId: string;
  currency: 'BRL' | 'USD' | 'EUR' | 'GBP';
  privacyMode: boolean;
  accentTheme: string;
  animatedBg: boolean;
  reminderDays: number;
  sessionTimeoutMinutes: number;
  sessionWarningSeconds: number;
  maxSessionHours: number;
}

const preferenceSchema = new mongoose.Schema<UserPreferencesDoc>(
  {
    userId: { type: String, required: true, unique: true },
    currency: { type: String, default: 'BRL' },
    privacyMode: { type: Boolean, default: false },
    accentTheme: { type: String, default: 'indigo' },
    animatedBg: { type: Boolean, default: true },
    reminderDays: { type: Number, default: 3 },
    sessionTimeoutMinutes: { type: Number, default: 30 },
    sessionWarningSeconds: { type: Number, default: 60 },
    maxSessionHours: { type: Number, default: 168 },
  },
  { timestamps: true }
);

preferenceSchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform: (_doc: unknown, ret: any) => {
    ret.id = ret._id;
    delete ret._id;
  },
});

export const PreferenceModel =
  (mongoose.models.Preference as mongoose.Model<UserPreferencesDoc>) ||
  mongoose.model<UserPreferencesDoc>('Preference', preferenceSchema);

// --- 9. Note Model ---
export interface NoteDoc {
  userId: string;
  title: string;
  content: string;
  color?: string;
  pinned?: boolean;
  category?: string;
}

const noteSchema = new mongoose.Schema<NoteDoc>(
  {
    userId: { type: String, required: true },
    title: { type: String, default: '' },
    content: { type: String, default: '' },
    color: { type: String, default: 'amber' },
    pinned: { type: Boolean, default: false },
    category: { type: String, default: 'Geral' },
  },
  { timestamps: true }
);

noteSchema.index({ userId: 1, pinned: -1, updatedAt: -1 });

noteSchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform: (_doc: unknown, ret: any) => {
    ret.id = ret._id;
    delete ret._id;
    if (typeof ret.content === 'string') ret.content = decryptField(ret.content);
  },
});

export const NoteModel =
  (mongoose.models.Note as mongoose.Model<NoteDoc>) ||
  mongoose.model<NoteDoc>('Note', noteSchema);

// --- 10. FuturePurchase Model ---
export interface FuturePurchaseDoc {
  userId: string;
  title: string;
  amount: number;
  installments: number;
  targetDate: string;
  category: string;
  account?: string;
  priority: 'high' | 'medium' | 'low';
  status: 'planned' | 'postponed' | 'purchased';
  includeInSimulation: boolean;
  notes?: string;
  link?: string;
}

const futurePurchaseSchema = new mongoose.Schema<FuturePurchaseDoc>(
  {
    userId: { type: String, required: true },
    title: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, default: 0 },
    installments: { type: Number, default: 1 },
    targetDate: { type: String, required: true },
    category: { type: String, default: 'outros' },
    account: { type: String, default: 'cartao_credito' },
    priority: { type: String, enum: ['high', 'medium', 'low'], default: 'medium' },
    status: { type: String, enum: ['planned', 'postponed', 'purchased'], default: 'planned' },
    includeInSimulation: { type: Boolean, default: true },
    notes: { type: String, default: '' },
    link: { type: String, default: '' },
  },
  { timestamps: true }
);

futurePurchaseSchema.index({ userId: 1, targetDate: 1, createdAt: -1 });

futurePurchaseSchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform: (_doc: unknown, ret: any) => {
    ret.id = ret._id;
    delete ret._id;
  },
});

export const FuturePurchaseModel =
  (mongoose.models.FuturePurchase as mongoose.Model<FuturePurchaseDoc>) ||
  mongoose.model<FuturePurchaseDoc>('FuturePurchase', futurePurchaseSchema);

// --- 11. SavingsGoal Model ---
export interface SavingsBlockDoc {
  index: number;
  amount: number;
  saved: boolean;
  savedAt?: string;
}

export interface SavingsGoalDoc {
  userId: string;
  title: string;
  description?: string;
  templateId?: string;
  color: string;
  icon?: string;
  targetAmount: number;
  blocks: SavingsBlockDoc[];
}

const savingsBlockSchema = new mongoose.Schema<SavingsBlockDoc>(
  {
    index: { type: Number, required: true },
    amount: { type: Number, required: true },
    saved: { type: Boolean, default: false },
    savedAt: { type: String },
  },
  { _id: false }
);

const savingsGoalSchema = new mongoose.Schema<SavingsGoalDoc>(
  {
    userId: { type: String, required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    templateId: { type: String, default: 'custom' },
    color: { type: String, default: '#10b981' },
    icon: { type: String, default: 'PiggyBank' },
    targetAmount: { type: Number, required: true, default: 0 },
    blocks: { type: [savingsBlockSchema], default: [] },
  },
  { timestamps: true }
);

savingsGoalSchema.index({ userId: 1, createdAt: -1 });

savingsGoalSchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform: (_doc: unknown, ret: any) => {
    ret.id = ret._id;
    delete ret._id;
  },
});

export const SavingsGoalModel =
  (mongoose.models.SavingsGoal as mongoose.Model<SavingsGoalDoc>) ||
  mongoose.model<SavingsGoalDoc>('SavingsGoal', savingsGoalSchema);
