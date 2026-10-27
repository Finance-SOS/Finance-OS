import mongoose from 'mongoose';

export interface Transaction {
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

const transactionSchema = new mongoose.Schema<Transaction>(
  {
    userId: { type: String, required: true, index: true },
    date: { type: String, required: true },
    description: { type: String, required: true },
    amount: { type: Number, required: true },
    category: { type: String, required: true },
    type: { type: String, required: true },
    totalInstallments: { type: Number },
    currentInstallment: { type: Number },
    totalAmount: { type: Number },
    isFixed: { type: Boolean },
    isPaid: { type: Boolean, default: false },
    attachment: { type: String },
    account: { type: String, default: 'Principal' },
    recurrence: { type: String },
    group: { type: String, trim: true },
  },
  { timestamps: true }
);

transactionSchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform: (_doc: unknown, ret: any) => {
    ret.id = ret._id;
    delete ret._id;
  },
});

const TransactionModel =
  (mongoose.models.Transaction as mongoose.Model<Transaction>) ||
  mongoose.model<Transaction>('Transaction', transactionSchema);

let isConnected = false;

function getMongoUri() {
  return (
    process.env.MONGODB_URI ||
    process.env.MONGODB_URL ||
    process.env.MONGODB_CONNECTION_STRING ||
    process.env._URL ||
    process.env.URL ||
    ''
  );
}

export async function connectDB() {
  if (mongoose.connection.readyState === 1) {
    isConnected = true;
    return true;
  }
  if (isConnected) return true;

  const uri = getMongoUri();
  if (!uri) {
    console.warn('MongoDB connection string was not found in environment variables.');
    return false;
  }

  try {
    console.log(`Attempting MongoDB connection using ${uri.startsWith('mongodb+srv://') ? 'mongodb+srv' : 'mongodb'} URI`);
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    });
    isConnected = true;
    console.log('MongoDB connection established');
    return true;
  } catch (error) {
    isConnected = false;
    console.error('Failed to connect to MongoDB:', error);
    return false;
  }
}

export function getTransactionModel() {
  return TransactionModel;
}

export function parseRequestBody(body: unknown) {
  if (typeof body === 'string') {
    try {
      return JSON.parse(body) as Record<string, unknown>;
    } catch {
      return {};
    }
  }

  if (body && typeof body === 'object') {
    return body as Record<string, unknown>;
  }

  return {};
}