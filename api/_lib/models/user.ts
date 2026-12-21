import mongoose from 'mongoose';
import { decryptField } from '../crypto.js';

export interface UserSyncVersions {
  transactions?: number;
  incomes?: number;
  folders?: number;
  categories?: number;
  accounts?: number;
  budgets?: number;
  preferences?: number;
  notes?: number;
  futurePurchases?: number;
  savingsGoals?: number;
  profile?: number;
}

// --- User Model ---
export interface UserDoc extends mongoose.Document {
  email: string;
  password: string;
  googleId?: string;
  authProvider?: 'local' | 'google' | 'hybrid';
  name?: string;
  avatar?: string;
  phone?: string;
  bio?: string;
  occupation?: string;
  tokenVersion?: number;
  syncVersions?: UserSyncVersions;
  legacyIncomesMigrated?: boolean;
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
    googleId: { type: String, unique: true, sparse: true, select: false },
    authProvider: { type: String, enum: ['local', 'google', 'hybrid'], default: 'local' },
    name: { type: String, trim: true },
    avatar: { type: String },
    phone: { type: String, trim: true },
    bio: { type: String, trim: true },
    occupation: { type: String, trim: true },
    tokenVersion: { type: Number, default: 0, select: false },
    syncVersions: {
      type: {
        transactions: { type: Number, default: 0 },
        incomes: { type: Number, default: 0 },
        folders: { type: Number, default: 0 },
        categories: { type: Number, default: 0 },
        accounts: { type: Number, default: 0 },
        budgets: { type: Number, default: 0 },
        preferences: { type: Number, default: 0 },
        notes: { type: Number, default: 0 },
        futurePurchases: { type: Number, default: 0 },
        savingsGoals: { type: Number, default: 0 },
        profile: { type: Number, default: 0 },
      },
      default: () => ({}),
      select: false,
      _id: false,
    },
    legacyIncomesMigrated: { type: Boolean, default: false, select: false },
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
    delete ret.googleId;
    delete ret.tokenVersion;
    delete ret.syncVersions;
    delete ret.legacyIncomesMigrated;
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
