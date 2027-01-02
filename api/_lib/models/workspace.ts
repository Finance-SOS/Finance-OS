import mongoose from 'mongoose';
import { decryptField } from '../crypto.js';

// --- Note Model ---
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

// --- FuturePurchase Model ---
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

// --- SavingsGoal Model ---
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
  targetDate?: string;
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
    targetDate: { type: String, default: '' },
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
