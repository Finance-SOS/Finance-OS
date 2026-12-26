import mongoose from 'mongoose';

// --- Category Model ---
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

// --- Budget Model ---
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

// --- Account Model ---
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

// --- Preference Model ---
export interface UserPreferencesDoc {
  userId: string;
  currency: 'BRL' | 'USD' | 'EUR' | 'GBP';
  privacyMode: boolean;
  accentTheme: string;
  animatedBg: boolean;
  reminderDays: number;
  autoPostponeOverdue?: 'off' | 'month_turn' | 'after_days';
  autoPostponeAfterDays?: number;
  sessionTimeoutMinutes: number;
  sessionWarningSeconds: number;
  maxSessionHours: number;
  cashBalanceAdjustment: number;
  cashBalanceMode?: 'auto' | 'manual';
  manualCashBalance?: number;
  onboardingCompleted?: boolean;
}

const preferenceSchema = new mongoose.Schema<UserPreferencesDoc>(
  {
    userId: { type: String, required: true, unique: true },
    currency: { type: String, default: 'BRL' },
    privacyMode: { type: Boolean, default: false },
    accentTheme: { type: String, default: 'indigo' },
    animatedBg: { type: Boolean, default: true },
    reminderDays: { type: Number, default: 3 },
    autoPostponeOverdue: { type: String, default: 'off' },
    autoPostponeAfterDays: { type: Number, default: 5 },
    sessionTimeoutMinutes: { type: Number, default: 30 },
    sessionWarningSeconds: { type: Number, default: 60 },
    maxSessionHours: { type: Number, default: 168 },
    cashBalanceAdjustment: { type: Number, default: 0 },
    cashBalanceMode: { type: String, enum: ['auto', 'manual'], default: 'auto' },
    manualCashBalance: { type: Number, default: 0 },
    onboardingCompleted: { type: Boolean, default: false },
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
