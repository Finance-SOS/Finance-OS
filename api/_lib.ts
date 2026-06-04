import mongoose from "mongoose";

type Transaction = {
  date: string;
  description: string;
  amount: number;
  category: string;
  type: string;
  totalInstallments?: number;
  currentInstallment?: number;
  totalAmount?: number;
  isFixed?: boolean;
};

let isConnected = false;

export async function connectDB() {
  if (isConnected) return;
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI is not set");
  }

  await mongoose.connect(uri);
  isConnected = true;
}

const transactionSchema = new mongoose.Schema<Transaction>(
  {
    date: { type: String, required: true },
    description: { type: String, required: true },
    amount: { type: Number, required: true },
    category: { type: String, required: true },
    type: { type: String, required: true },
    totalInstallments: { type: Number },
    currentInstallment: { type: Number },
    totalAmount: { type: Number },
    isFixed: { type: Boolean },
  },
  { timestamps: true },
);

transactionSchema.set("toJSON", {
  virtuals: true,
  versionKey: false,
  transform: (_doc: unknown, ret: any) => {
    ret.id = ret._id;
    delete ret._id;
  },
});

export const TransactionModel =
  (mongoose.models.Transaction as mongoose.Model<Transaction>) ||
  mongoose.model<Transaction>("Transaction", transactionSchema);

export type { Transaction };
