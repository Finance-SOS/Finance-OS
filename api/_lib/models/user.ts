import mongoose from 'mongoose';
import { decryptField } from '../crypto.js';

// --- User Model ---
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
