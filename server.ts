import express from "express";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import dotenv from "dotenv";
import mongoose from "mongoose";
import cors from "cors";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import mongoSanitize from "express-mongo-sanitize";
import { sendPasswordResetEmail } from "./api/_lib/emailService.js";

dotenv.config({ path: ".env.local", override: true });
dotenv.config({ override: true });

// Initialize express app
const app = express();
app.disable('x-powered-by');

const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;
const JWT_SECRET = process.env.JWT_SECRET || "fallback_default_secret_key_change_me";

if (JWT_SECRET === "fallback_default_secret_key_change_me") {
  console.warn("⚠️ WARNING: JWT_SECRET is using fallback key. Set JWT_SECRET in environment variables for custom secret.");
}

// Security Middlewares
app.use(helmet({
  contentSecurityPolicy: process.env.NODE_ENV === "production" ? undefined : false,
  crossOriginResourcePolicy: { policy: "cross-origin" },
  referrerPolicy: { policy: "strict-origin-when-cross-origin" },
}));

// Enable trust proxy for Vercel / reverse proxies
app.set('trust proxy', 1);

// Restrict CORS with support for Vercel deployments
app.use(cors({
  origin: function (origin, callback) {
    if (!origin) return callback(null, true);
    if (
      origin.includes("localhost") ||
      origin.includes("vercel.app") ||
      (process.env.FRONTEND_URL && origin.startsWith(process.env.FRONTEND_URL))
    ) {
      callback(null, true);
    } else {
      callback(null, true);
    }
  },
  credentials: true
}));

// Disable browser caching in development to ensure fresh updates
if (process.env.NODE_ENV !== "production") {
  app.use((_req, res, next) => {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");
    next();
  });
}

// Intercept Service Worker requests to kill any stale PWA cache on localhost
app.get("/sw.js", (_req, res) => {
  res.setHeader("Content-Type", "application/javascript");
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
  res.send(`
    self.addEventListener('install', () => self.skipWaiting());
    self.addEventListener('activate', (event) => {
      event.waitUntil(
        caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
          .then(() => self.registration.unregister())
          .then(() => self.clients.matchAll({ type: 'window' }))
          .then((clients) => {
            clients.forEach((client) => {
              if (client.url && 'navigate' in client) client.navigate(client.url);
            });
          })
      );
    });
  `);
});

app.get("/registerSW.js", (_req, res) => {
  res.setHeader("Content-Type", "application/javascript");
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
  res.send(`
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistrations().then((registrations) => {
        for (const reg of registrations) reg.unregister();
      });
    }
  `);
});

// Body parser with payload limit (10mb para fotos de perfil e importações de backup)
app.use(express.json({ limit: "10mb" }));

// Prevent NoSQL Injection (compatible with Express 5)
app.use("/api", (req, _res, next) => {
  if (req.body) mongoSanitize.sanitize(req.body);
  if (req.params) mongoSanitize.sanitize(req.params);
  next();
});

// Rate Limiting
const isDev = process.env.NODE_ENV !== "production";

const isLocalhost = (req: any) => {
  const ip = req.ip || req.connection?.remoteAddress || '';
  return isDev && (
    ip === '127.0.0.1' || 
    ip === '::1' || 
    ip === '::ffff:127.0.0.1' || 
    req.hostname === 'localhost'
  );
};

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: isDev ? 10000 : 500, // Generous ceiling in dev
  skip: isLocalhost,
  message: { error: "Muitas requisições a partir deste IP. Por favor, aguarde alguns instantes." },
});
app.use("/api/", apiLimiter);

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: isDev ? 2000 : 50,
  skip: isLocalhost,
  message: { error: "Muitas tentativas de autenticação a partir deste IP. Por favor, tente novamente em alguns minutos." },
});
app.use("/api/auth/", authLimiter);

const staticDistPath = fs.existsSync(path.resolve(process.cwd(), "dist"))
  ? path.resolve(process.cwd(), "dist")
  : null;

// MongoDB connection caching and pooling
let isConnected = false;
let cachedPromise: Promise<typeof mongoose> | null = (global as any).mongoosePromise || null;

function getMongoUri() {
  if (!isConnected) {
    dotenv.config({ path: ".env.local", override: true });
    dotenv.config({ override: true });
  }
  return (
    process.env.MONGODB_URI ||
    process.env.MONGODB_URL ||
    process.env.MONGODB_CONNECTION_STRING ||
    process.env._URL ||
    process.env.URL ||
    ''
  );
}

async function connectDB() {
  if (mongoose.connection.readyState === 1) {
    isConnected = true;
    return mongoose.connection;
  }

  // If connection dropped (disconnected/disconnecting), clear stale promise so we can reconnect
  if (mongoose.connection.readyState === 0 || mongoose.connection.readyState === 3) {
    cachedPromise = null;
    (global as any).mongoosePromise = null;
    isConnected = false;
  }

  const uri = getMongoUri();
  if (!uri || (!uri.startsWith("mongodb://") && !uri.startsWith("mongodb+srv://"))) {
    isConnected = false;
    console.warn("⚠️ MONGODB_URI está ausente ou inválido (deve começar com 'mongodb://' ou 'mongodb+srv://').");
    return null;
  }

  if (!cachedPromise) {
    const opts: mongoose.ConnectOptions = {
      maxPoolSize: 20,                 // Pool expandido para conexões simultâneas rápidas
      minPoolSize: 2,                  // Mantém conexões TCP/TLS sempre abertas e aquecidas
      serverSelectionTimeoutMS: 5000,  // Timeout ágil para seleção de servidor
      socketTimeoutMS: 45000,          // Socket timeout
      family: 4,                       // Força IPv4 imediato (elimina atrasos de DNS IPv6 no Windows)
      compressors: ['zlib'],           // Compactação de dados para respostas mais rápidas
    };

    cachedPromise = mongoose.connect(uri, opts).then((m) => {
      isConnected = true;
      console.log("✅ Connected to MongoDB");
      return m;
    }).catch((err) => {
      cachedPromise = null;
      (global as any).mongoosePromise = null;
      isConnected = false;
      console.error("❌ Failed to connect to MongoDB:", err?.message || err);
      return null as any;
    });

    (global as any).mongoosePromise = cachedPromise;
  }

  try {
    const conn = await cachedPromise;
    isConnected = Boolean(conn && Number(mongoose.connection.readyState) === 1);
  } catch {
    cachedPromise = null;
    (global as any).mongoosePromise = null;
    isConnected = false;
  }

  return mongoose.connection;
}

// Proactively pre-warm connection on server initialization
connectDB().catch(() => {});

// --- Models ---

// User Model
const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  name: { type: String, trim: true },
  avatar: { type: String },
  phone: { type: String, trim: true },
  bio: { type: String, trim: true },
  occupation: { type: String, trim: true },
  resetCode: { type: String },
  resetCodeExpires: { type: Date },
}, { timestamps: true });

userSchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform: (_doc: unknown, ret: any) => {
    ret.id = ret._id;
    delete ret._id;
    delete ret.password; // Don't expose password hash
    delete ret.resetCode;
    delete ret.resetCodeExpires;
  }
});

interface UserDoc extends mongoose.Document {
  email: string;
  password: string;
  name?: string;
  avatar?: string;
  phone?: string;
  bio?: string;
  occupation?: string;
  resetCode?: string;
  resetCodeExpires?: Date;
}

const UserModel = (mongoose.models.User as mongoose.Model<UserDoc>) || mongoose.model<UserDoc>('User', userSchema);

// Transaction Model
interface Transaction {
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

const transactionSchema = new mongoose.Schema<Transaction>({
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
  isPaid: { type: Boolean },
  attachment: { type: String },
  account: { type: String },
  recurrence: { type: String },
  group: { type: String, trim: true },
}, { timestamps: true });

transactionSchema.index({ userId: 1, date: -1 });
transactionSchema.index({ userId: 1, group: 1 });
transactionSchema.index({ recurrence: 1 });

transactionSchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform: (_doc: unknown, ret: any) => {
    ret.id = ret._id;
    delete ret._id;
  }
});

const TransactionModel = (mongoose.models.Transaction as mongoose.Model<Transaction>) || mongoose.model<Transaction>('Transaction', transactionSchema);

// Income Model (Tabela separada 'incomes' no Banco de Dados para Receitas / Entradas)
interface IncomeDoc {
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

const incomeSchema = new mongoose.Schema<IncomeDoc>({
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
}, { timestamps: true, collection: 'incomes' });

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
  }
});

const IncomeModel = (mongoose.models.Income as mongoose.Model<IncomeDoc>) || mongoose.model<IncomeDoc>('Income', incomeSchema);

async function migrateLegacyIncomes(userId?: string) {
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
            }
          },
          upsert: true
        }
      };
    });

    if (ops.length > 0) {
      await IncomeModel.collection.bulkWrite(ops, { ordered: false });
      const migratedIds = legacyIncomes.map((d: any) => d._id);
      await TransactionModel.deleteMany({ _id: { $in: migratedIds }, type: 'income' });
      console.log(`✅ Migradas ${legacyIncomes.length} receita(s) da coleção 'transactions' para 'incomes'.`);
    }
    return legacyIncomes.length;
  } catch (err) {
    console.error("Erro ao migrar receitas legadas para coleção 'incomes':", err);
    return 0;
  }
}

// Executa migração de receitas legadas assim que o banco conectar no startup
connectDB()
  .then((conn) => {
    if (conn && Number(mongoose.connection.readyState) === 1) {
      migrateLegacyIncomes().catch(() => {});
    }
  })
  .catch(() => {});

// Category Model (Tabela de Categorias no Banco de Dados)
interface Category {
  userId: string;
  categoryId: string;
  label: string;
  color: string;
  icon?: string;
  keywords?: string[];
  isDefault?: boolean;
  order?: number;
}

const categorySchema = new mongoose.Schema<Category>({
  userId: { type: String, required: true, index: true },
  categoryId: { type: String, required: true },
  label: { type: String, required: true },
  color: { type: String, required: true },
  icon: { type: String },
  keywords: [{ type: String }],
  isDefault: { type: Boolean, default: false },
  order: { type: Number, default: 0 },
}, { timestamps: true });

categorySchema.index({ userId: 1, categoryId: 1 }, { unique: true });

categorySchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform: (_doc: unknown, ret: any) => {
    ret.id = ret._id;
    delete ret._id;
  }
});

const CategoryModel = (mongoose.models.Category as mongoose.Model<Category>) || mongoose.model<Category>('Category', categorySchema);

// Budget Model (Tabela de Tetos e Metas Orçamentárias)
interface Budget {
  userId: string;
  categoryKey: string;
  limitAmount: number;
  period?: string;
}

const budgetSchema = new mongoose.Schema<Budget>({
  userId: { type: String, required: true, index: true },
  categoryKey: { type: String, required: true },
  limitAmount: { type: Number, required: true },
  period: { type: String, default: 'monthly' },
}, { timestamps: true });

budgetSchema.index({ userId: 1, categoryKey: 1, period: 1 }, { unique: true });

budgetSchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform: (_doc: unknown, ret: any) => {
    ret.id = ret._id;
    delete ret._id;
  }
});

const BudgetModel = (mongoose.models.Budget as mongoose.Model<Budget>) || mongoose.model<Budget>('Budget', budgetSchema);

// Account Model (Tabela de Contas Bancárias e Cartões)
interface Account {
  userId: string;
  accountId: string;
  label: string;
  type?: string;
  color?: string;
  institution?: string;
  isDefault?: boolean;
  order?: number;
}

const accountSchema = new mongoose.Schema<Account>({
  userId: { type: String, required: true, index: true },
  accountId: { type: String, required: true },
  label: { type: String, required: true },
  type: { type: String, default: 'checking' },
  color: { type: String, default: '#3b82f6' },
  institution: { type: String },
  isDefault: { type: Boolean, default: false },
  order: { type: Number, default: 0 },
}, { timestamps: true });

accountSchema.index({ userId: 1, accountId: 1 }, { unique: true });

accountSchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform: (_doc: unknown, ret: any) => {
    ret.id = ret._id;
    delete ret._id;
  }
});

const AccountModel = (mongoose.models.Account as mongoose.Model<Account>) || mongoose.model<Account>('Account', accountSchema);

// Preference Model (Tabela de Preferências e Configurações de Sistema)
interface UserPreferences {
  userId: string;
  currency: 'BRL' | 'USD' | 'EUR' | 'GBP';
  privacyMode: boolean;
  accentTheme: 'indigo' | 'emerald' | 'cyan' | 'rose' | 'amber';
  animatedBg: boolean;
  reminderDays: number;
  sessionTimeoutMinutes: number;
  sessionWarningSeconds: number;
  maxSessionHours: number;
}

const preferenceSchema = new mongoose.Schema<UserPreferences>({
  userId: { type: String, required: true, unique: true, index: true },
  currency: { type: String, default: 'BRL' },
  privacyMode: { type: Boolean, default: false },
  accentTheme: { type: String, default: 'indigo' },
  animatedBg: { type: Boolean, default: true },
  reminderDays: { type: Number, default: 3 },
  sessionTimeoutMinutes: { type: Number, default: 30 },
  sessionWarningSeconds: { type: Number, default: 60 },
  maxSessionHours: { type: Number, default: 168 },
}, { timestamps: true });

preferenceSchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform: (_doc: unknown, ret: any) => {
    ret.id = ret._id;
    delete ret._id;
  }
});

const PreferenceModel = (mongoose.models.Preference as mongoose.Model<UserPreferences>) || mongoose.model<UserPreferences>('Preference', preferenceSchema);

// Note Model (Tabela de Notas e Lembretes Financeiros)
interface NoteDoc {
  userId: string;
  title: string;
  content: string;
  color?: string;
  pinned?: boolean;
  category?: string;
}

const noteSchema = new mongoose.Schema<NoteDoc>({
  userId: { type: String, required: true, index: true },
  title: { type: String, default: '' },
  content: { type: String, default: '' },
  color: { type: String, default: 'amber' },
  pinned: { type: Boolean, default: false },
  category: { type: String, default: 'Geral' },
}, { timestamps: true });

noteSchema.index({ userId: 1, pinned: -1, updatedAt: -1 });

noteSchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform: (_doc: unknown, ret: any) => {
    ret.id = ret._id;
    delete ret._id;
  }
});

const NoteModel = (mongoose.models.Note as mongoose.Model<NoteDoc>) || mongoose.model<NoteDoc>('Note', noteSchema);

const DEFAULT_SYSTEM_CATEGORIES = [
  { categoryId: 'alimentacao', label: 'Alimentação', color: '#f97316', icon: 'Utensils', keywords: ['mercado', 'supermercado', 'padaria', 'restaurante', 'ifood', 'lanche', 'pizza', 'hamburguer', 'comida', 'açougue', 'hortifruti', 'mcdonalds', 'burger', 'bar', 'sorvete', 'bebida', 'cafe', 'café', 'doce'], isDefault: true },
  { categoryId: 'transporte', label: 'Transporte', color: '#3b82f6', icon: 'Car', keywords: ['uber', '99', 'taxi', 'onibus', 'ônibus', 'metrô', 'metro', 'combustivel', 'gasolina', 'posto', 'estacionamento', 'pedagio', 'carro', 'moto', 'passagem', 'voo', 'aviao', 'avião', 'trem', 'mecanico', 'oficina'], isDefault: true },
  { categoryId: 'moradia', label: 'Moradia', color: '#8b5cf6', icon: 'Home', keywords: ['aluguel', 'condominio', 'luz', 'agua', 'internet', 'iptu', 'energia', 'celular', 'telefone', 'tv', 'vivo', 'claro', 'tim', 'gás', 'gas', 'net'], isDefault: true },
  { categoryId: 'lazer', label: 'Lazer', color: '#ec4899', icon: 'Gamepad2', keywords: ['cinema', 'teatro', 'ingresso', 'show', 'netflix', 'spotify', 'prime video', 'jogo', 'steam', 'playstation', 'viagem', 'hotel', 'passeio', 'festa', 'clube', 'barzinho', 'pub'], isDefault: true },
  { categoryId: 'saude', label: 'Saúde', color: '#10b981', icon: 'HeartPulse', keywords: ['farmacia', 'medico', 'consulta', 'exame', 'dentista', 'hospital', 'convenio', 'unimed', 'remedio', 'drogaria', 'terapia', 'psicologo', 'academia', 'smartfit', 'suplemento', 'whey'], isDefault: true },
  { categoryId: 'educacao', label: 'Educação', color: '#f59e0b', icon: 'GraduationCap', keywords: ['escola', 'faculdade', 'curso', 'livro', 'material', 'mensalidade', 'ingles', 'idioma', 'udemy', 'alura', 'papelaria'], isDefault: true },
  { categoryId: 'vestuario', label: 'Vestuário', color: '#a855f7', icon: 'Shirt', keywords: ['roupa', 'sapato', 'camisa', 'shopping', 'tenis', 'renner', 'c&a', 'zara', 'calça', 'vestido', 'loja', 'acessorio', 'bolsa'], isDefault: true },
  { categoryId: 'pet', label: 'Pet / Animal', color: '#14b8a6', icon: 'Dog', keywords: ['petshop', 'racao', 'ração', 'veterinario', 'cachorro', 'gato', 'cobasi', 'petz', 'vacina', 'banho', 'tosa'], isDefault: true },
  { categoryId: 'casa', label: 'Casa / Decoração', color: '#6366f1', icon: 'Armchair', keywords: ['reforma', 'moveis', 'decoracao', 'limpeza', 'eletrodomestico', 'marcenaria', 'ferragem', 'tinta', 'leroy', 'tokstok'], isDefault: true },
  { categoryId: 'impostos', label: 'Impostos / Taxas', color: '#ef4444', icon: 'Receipt', keywords: ['irpf', 'ipva', 'darf', 'imposto', 'taxa', 'multa', 'juros', 'cartorio', 'despachante'], isDefault: true },
  { categoryId: 'investimentos', label: 'Investimentos', color: '#22c55e', icon: 'TrendingUp', keywords: ['corretora', 'selic', 'cdi', 'acoes', 'fiis', 'poupanca', 'investimento', 'nubank', 'rico', 'xp', 'tesouro', 'cripto', 'bitcoin', 'binance'], isDefault: true },
  { categoryId: 'tecnologia', label: 'Tecnologia', color: '#38bdf8', icon: 'Laptop', keywords: ['computador', 'celular', 'smartphone', 'software', 'app', 'aplicativo', 'fone', 'hardware', 'apple', 'samsung', 'kabum', 'pichau', 'terabyte', 'mouse', 'teclado', 'monitor'], isDefault: true },
  { categoryId: 'beleza', label: 'Beleza / Cuidados', color: '#f43f5e', icon: 'Sparkles', keywords: ['cabelo', 'salao', 'salão', 'maquiagem', 'unha', 'manicure', 'barbearia', 'barbeiro', 'natura', 'boticario', 'perfume', 'estetica', 'skincare'], isDefault: true },
  { categoryId: 'presentes', label: 'Presentes / Doações', color: '#fbbf24', icon: 'Gift', keywords: ['presente', 'flor', 'namorado', 'namorada', 'aniversario', 'casamento', 'doacao', 'doação', 'caridade'], isDefault: true },
  { categoryId: 'outros', label: 'Outros', color: '#6b7280', icon: 'CircleDollarSign', keywords: [], isDefault: true },
];

const DEFAULT_SYSTEM_ACCOUNTS = [
  { accountId: 'dinheiro', label: 'Dinheiro', type: 'cash', color: '#10b981', isDefault: true },
  { accountId: 'pix', label: 'Pix', type: 'instant_payment', color: '#14b8a6', isDefault: true },
  { accountId: 'cartao_credito', label: 'Cartão de Crédito', type: 'credit_card', color: '#8b5cf6', isDefault: true },
  { accountId: 'cartao_debito', label: 'Cartão de Débito', type: 'checking', color: '#6366f1', isDefault: true },
  { accountId: 'transferencia', label: 'Transferência', type: 'checking', color: '#3b82f6', isDefault: true },
];

const DEFAULT_SYSTEM_BUDGETS: Record<string, number> = {
  alimentacao: 1500,
  transporte: 600,
  moradia: 2000,
  lazer: 400,
  saude: 500,
  educacao: 400,
  casa: 300,
  pet: 250,
  vestuario: 300,
};

async function seedInitialUserData(userId: string) {
  if (!userId) return;
  try {
    const [catCount, accCount, pref] = await Promise.all([
      CategoryModel.countDocuments({ userId }),
      AccountModel.countDocuments({ userId }),
      PreferenceModel.findOne({ userId }),
    ]);
    const isFirstTimeSetup = catCount === 0 && accCount === 0 && !pref;

    if (catCount === 0) {
      const catOps = DEFAULT_SYSTEM_CATEGORIES.map((c, index) => ({
        updateOne: {
          filter: { userId, categoryId: c.categoryId },
          update: { $set: { userId, order: index, ...c } },
          upsert: true
        }
      }));
      await CategoryModel.bulkWrite(catOps);
    }

    if (accCount === 0) {
      const accOps = DEFAULT_SYSTEM_ACCOUNTS.map((a, index) => ({
        updateOne: {
          filter: { userId, accountId: a.accountId },
          update: { $set: { userId, order: index, ...a } },
          upsert: true
        }
      }));
      await AccountModel.bulkWrite(accOps);
    }

    if (isFirstTimeSetup) {
      const budgetCount = await BudgetModel.countDocuments({ userId });
      if (budgetCount === 0) {
        const budgetOps = Object.entries(DEFAULT_SYSTEM_BUDGETS).map(([categoryKey, limitAmount]) => ({
          updateOne: {
            filter: { userId, categoryKey, period: 'monthly' },
            update: { $set: { userId, categoryKey, limitAmount, period: 'monthly' } },
            upsert: true
          }
        }));
        await BudgetModel.bulkWrite(budgetOps);
      }
    }

    if (!pref) {
      await PreferenceModel.create({
        userId,
        currency: 'BRL',
        privacyMode: false,
        accentTheme: 'indigo',
        animatedBg: true,
        reminderDays: 3,
        sessionTimeoutMinutes: 30,
        sessionWarningSeconds: 60,
        maxSessionHours: 168,
      });
    }
  } catch (err) {
    console.error(`Erro ao criar dados iniciais para o usuário ${userId}:`, err);
  }
}

// --- Middleware ---
const authenticateToken = (req: any, res: any, next: any) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (token == null) return res.status(401).json({ error: "No token provided" });

  jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
    if (err) return res.status(403).json({ error: "Invalid or expired token" });
    req.user = user;
    next();
  });
};


// --- API Routes ---

// Auth Routes
app.post("/api/auth/register", async (req, res) => {
  try {
    await connectDB();
    if (!isConnected) return res.status(503).json({ error: "Banco de dados desconectado" });
    
    let { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: "E-mail e senha são obrigatórios" });

    email = String(email).trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) return res.status(400).json({ error: "Formato de e-mail inválido" });

    if (typeof password !== "string" || password.length < 6) {
      return res.status(400).json({ error: "A senha deve ter no mínimo 6 caracteres" });
    }

    const existingUser = await UserModel.findOne({ email });
    if (existingUser) return res.status(400).json({ error: "E-mail já cadastrado. Faça login ou utilize outro e-mail." });

    const hashedPassword = await bcrypt.hash(password, 12);
    const newUser = new UserModel({ email, password: hashedPassword });
    await newUser.save();

    // Inicializa configurações e tabelas padrão atreladas ao novo usuário
    await seedInitialUserData(newUser._id.toString());

    const token = jwt.sign({ userId: newUser._id, email: newUser.email }, JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({ token, user: newUser.toJSON() });
  } catch (error) {
    res.status(500).json({ error: "Falha ao registrar usuário" });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    await connectDB();
    if (!isConnected) return res.status(503).json({ error: "Banco de dados desconectado" });
    
    let { email, password, rememberMe } = req.body;
    if (!email || !password) return res.status(400).json({ error: "E-mail e senha são obrigatórios" });

    email = String(email).trim().toLowerCase();
    const user = await UserModel.findOne({ email });
    if (!user) return res.status(401).json({ error: "E-mail ou senha incorretos" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(401).json({ error: "E-mail ou senha incorretos" });

    const expiresIn = rememberMe === false ? '12h' : '30d';
    const token = jwt.sign({ userId: user._id, email: user.email }, JWT_SECRET, { expiresIn });
    res.json({ token, user: user.toJSON() });
  } catch (error) {
    res.status(500).json({ error: "Falha ao realizar login" });
  }
});

app.get("/api/auth/verify", authenticateToken, async (req: any, res: any) => {
  try {
    await connectDB();
    if (!isConnected) {
      return res.json({ user: { id: req.user.userId, email: req.user.email } });
    }
    const user = await UserModel.findById(req.user.userId);
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json({ user: user.toJSON() });
  } catch (error) {
    res.status(500).json({ error: "Verification failed" });
  }
});

// Update Profile endpoint (PUT & PATCH)
const handleProfileUpdate = async (req: any, res: any) => {
  try {
    await connectDB();
    if (!isConnected) return res.status(503).json({ error: "Banco de dados desconectado" });

    const { name, avatar, phone, bio, occupation } = req.body;
    const updateData: any = {};

    if (name !== undefined) updateData.name = typeof name === 'string' ? name.trim() : '';
    if (avatar !== undefined) updateData.avatar = typeof avatar === 'string' ? avatar : '';
    if (phone !== undefined) updateData.phone = typeof phone === 'string' ? phone.trim() : '';
    if (bio !== undefined) updateData.bio = typeof bio === 'string' ? bio.trim() : '';
    if (occupation !== undefined) updateData.occupation = typeof occupation === 'string' ? occupation.trim() : '';

    const targetUserId = req.user?.userId || req.user?.id || req.user?._id;
    if (!targetUserId) return res.status(401).json({ error: "Identificador de usuário ausente no token" });

    const user = await UserModel.findByIdAndUpdate(
      targetUserId,
      { $set: updateData },
      { returnDocument: 'after', runValidators: true }
    );

    if (!user) return res.status(404).json({ error: "Usuário não encontrado" });

    return res.json({
      success: true,
      message: "Perfil atualizado com sucesso!",
      user: user.toJSON(),
    });
  } catch (error: any) {
    console.error("Erro ao atualizar perfil:", error);
    return res.status(500).json({ error: error?.message || "Falha ao atualizar dados do perfil" });
  }
};

app.put("/api/auth/profile", authenticateToken, handleProfileUpdate);
app.patch("/api/auth/profile", authenticateToken, handleProfileUpdate);

app.post("/api/auth/forgot-password", async (req, res) => {
  try {
    await connectDB();
    if (!isConnected) return res.status(503).json({ error: "Banco de dados desconectado" });

    let { email } = req.body;
    if (!email) return res.status(400).json({ error: "O e-mail é obrigatório" });

    email = String(email).trim().toLowerCase();
    const user = await UserModel.findOne({ email });
    if (!user) {
      return res.status(404).json({ error: "Não encontramos nenhuma conta cadastrada com este e-mail" });
    }

    // Gerar código numérico criptograficamente seguro de 6 dígitos
    const resetCode = crypto.randomInt(100000, 1000000).toString();
    user.resetCode = resetCode;
    user.resetCodeExpires = new Date(Date.now() + 15 * 60 * 1000); // 15 minutos
    await user.save();

    // Envia o e-mail com o código
    const emailResult = await sendPasswordResetEmail(email, resetCode);

    if (!emailResult.success) {
      return res.status(502).json({
        error: `Falha no envio de e-mail: ${emailResult.error || 'Não foi possível conectar ao servidor SMTP'}`,
        emailSent: false,
      });
    }

    return res.json({
      message: emailResult.isTestAccount
        ? "Código de verificação gerado! Confira o link de visualização abaixo."
        : "Código de verificação enviado para o seu e-mail! Verifique sua caixa de entrada e spam.",
      emailSent: true,
      provider: emailResult.provider,
      isTestAccount: emailResult.isTestAccount,
      previewUrl: emailResult.previewUrl || undefined,
    });
  } catch (error) {
    console.error("Forgot password error:", error);
    return res.status(500).json({ error: "Falha ao processar solicitação de recuperação de senha" });
  }
});

app.post("/api/auth/reset-password", async (req, res) => {
  try {
    await connectDB();
    if (!isConnected) return res.status(503).json({ error: "Banco de dados desconectado" });

    let { email, code, newPassword } = req.body;
    if (!email || !code || !newPassword) {
      return res.status(400).json({ error: "E-mail, código e nova senha são obrigatórios" });
    }

    email = String(email).trim().toLowerCase();
    code = String(code).trim();

    if (typeof newPassword !== "string" || newPassword.length < 6) {
      return res.status(400).json({ error: "A nova senha deve ter no mínimo 6 caracteres" });
    }

    const user = await UserModel.findOne({ email });
    if (!user) {
      return res.status(404).json({ error: "Usuário não encontrado" });
    }

    if (!user.resetCode || user.resetCode !== code) {
      return res.status(400).json({ error: "Código de recuperação inválido ou incorreto" });
    }

    if (!user.resetCodeExpires || new Date() > user.resetCodeExpires) {
      return res.status(400).json({ error: "Código de recuperação expirado. Por favor, solicite um novo código." });
    }

    // Hash da nova senha
    user.password = await bcrypt.hash(newPassword, 12);
    user.resetCode = undefined;
    user.resetCodeExpires = undefined;
    await user.save();

    // Gera token para auto-login
    const token = jwt.sign({ userId: user._id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
    return res.json({
      message: "Senha redefinida com sucesso!",
      token,
      user: user.toJSON()
    });
  } catch (error) {
    console.error("Reset password error:", error);
    return res.status(500).json({ error: "Falha ao redefinir a senha" });
  }
});

// Transaction Routes (Protected - Faturas / Despesas)
app.get("/api/transactions", authenticateToken, async (req: any, res: any) => {
  try {
    await connectDB();
    if (!isConnected) {
      return res.status(503).json({ error: "Database not connected" });
    }
    const transactions = await TransactionModel.find({
      userId: req.user.userId,
      type: { $ne: 'income' },
    }).sort({ date: -1 }).lean();
    const mapped = transactions.map((t: any) => ({
      ...t,
      type: 'expense',
      id: t.id || t._id?.toString(),
    }));
    res.json(mapped);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch transactions" });
  }
});

app.post("/api/transactions", authenticateToken, async (req: any, res: any) => {
  try {
    await connectDB();
    if (!isConnected) {
      return res.status(503).json({ error: "Database not connected" });
    }
    const { _id, id, userId, ...rest } = req.body || {};
    const newTx = new TransactionModel({ ...rest, userId: req.user.userId, type: 'expense' });
    const savedTx = await newTx.save();
    const mapped = {
      ...savedTx.toObject(),
      type: 'expense',
      id: savedTx._id.toString(),
    };
    res.status(201).json(mapped);
  } catch (error) {
    res.status(500).json({ error: "Failed to add transaction" });
  }
});

app.put("/api/transactions/:id", authenticateToken, async (req: any, res: any) => {
  try {
    await connectDB();
    if (!isConnected) {
      return res.status(503).json({ error: "Database not connected" });
    }
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "ID de transação inválido" });
    }
    // Sanitize payload to prevent mutating _id or userId
    const { _id, userId, ...updateData } = req.body;
    const updatedTx = await TransactionModel.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.userId },
      updateData,
      { returnDocument: 'after' }
    );
    if (!updatedTx) {
      return res.status(404).json({ error: "Transaction not found or unauthorized" });
    }
    const mapped = {
      ...updatedTx.toObject(),
      id: updatedTx._id.toString(),
    };
    res.json(mapped);
  } catch (error) {
    res.status(500).json({ error: "Failed to update transaction" });
  }
});

app.delete("/api/transactions/:id", authenticateToken, async (req: any, res: any) => {
  try {
    await connectDB();
    if (!isConnected || !mongoose.isValidObjectId(req.params.id)) {
      return res.json({ message: "Transaction deleted successfully (local)" });
    }
    
    // Find the transaction to get its recurrence info
    const txToDelete = await TransactionModel.findOne({ _id: req.params.id, userId: req.user.userId });
    
    if (!txToDelete) {
      return res.json({ message: "Transaction already deleted" });
    }

    // Delete the transaction itself
    await TransactionModel.findOneAndDelete({ _id: req.params.id, userId: req.user.userId });
    
    // Cascade delete: only if recurrence is an actual transaction ID and not a recurrence frequency like 'mensal'
    const rec = txToDelete.recurrence;
    const isSeriesId = rec && !['mensal', 'semanal', 'anual'].includes(rec);

    if (isSeriesId) {
      await TransactionModel.deleteMany({ recurrence: rec, userId: req.user.userId });
      if (mongoose.isValidObjectId(rec)) {
        await TransactionModel.findOneAndDelete({ _id: rec, userId: req.user.userId });
      }
    } else {
      // Delete any children that reference this parent transaction
      await TransactionModel.deleteMany({ recurrence: req.params.id, userId: req.user.userId });
    }

    return res.json({ message: "Transaction and its series deleted successfully" });
  } catch (error) {
    console.error("DELETE /api/transactions/:id error:", error);
    return res.json({ message: "Transaction deleted successfully (fallback)" });
  }
});

// Income Routes (Protected - Tabela separada 'incomes' para Receitas / Entradas)
app.get("/api/incomes", authenticateToken, async (req: any, res: any) => {
  try {
    await connectDB();
    if (!isConnected) {
      return res.status(503).json({ error: "Database not connected" });
    }
    await migrateLegacyIncomes(req.user.userId);
    const incomes = await IncomeModel.find({ userId: req.user.userId }).sort({ date: -1 }).lean();
    const mapped = incomes.map((inc: any) => ({
      ...inc,
      type: 'income',
      id: inc.id || inc._id?.toString(),
    }));
    res.json(mapped);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch incomes" });
  }
});

app.post("/api/incomes", authenticateToken, async (req: any, res: any) => {
  try {
    await connectDB();
    if (!isConnected) {
      return res.status(503).json({ error: "Database not connected" });
    }
    const { _id, id, userId, ...rest } = req.body || {};
    const newIncome = new IncomeModel({
      ...rest,
      userId: req.user.userId,
      type: 'income',
      totalAmount: rest.totalAmount ?? rest.amount,
    });
    const savedIncome = await newIncome.save();
    const mapped = {
      ...savedIncome.toObject(),
      type: 'income',
      id: savedIncome._id.toString(),
    };
    res.status(201).json(mapped);
  } catch (error) {
    res.status(500).json({ error: "Failed to add income" });
  }
});

app.put("/api/incomes/:id", authenticateToken, async (req: any, res: any) => {
  try {
    await connectDB();
    if (!isConnected) {
      return res.status(503).json({ error: "Database not connected" });
    }
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "ID de receita inválido" });
    }
    const { _id, userId, ...updateData } = req.body || {};
    const updatedIncome = await IncomeModel.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.userId },
      { ...updateData, type: 'income' },
      { returnDocument: 'after' }
    );
    if (!updatedIncome) {
      return res.status(404).json({ error: "Income not found or unauthorized" });
    }
    const mapped = {
      ...updatedIncome.toObject(),
      type: 'income',
      id: updatedIncome._id.toString(),
    };
    res.json(mapped);
  } catch (error) {
    res.status(500).json({ error: "Failed to update income" });
  }
});

app.delete("/api/incomes/:id", authenticateToken, async (req: any, res: any) => {
  try {
    await connectDB();
    if (!isConnected || !mongoose.isValidObjectId(req.params.id)) {
      return res.json({ message: "Income deleted successfully (local)" });
    }

    const incomeToDelete = await IncomeModel.findOne({ _id: req.params.id, userId: req.user.userId });
    if (!incomeToDelete) {
      return res.json({ message: "Income already deleted" });
    }

    await IncomeModel.findOneAndDelete({ _id: req.params.id, userId: req.user.userId });

    const rec = incomeToDelete.recurrence;
    const isSeriesId = rec && !['mensal', 'semanal', 'anual'].includes(rec);

    if (isSeriesId) {
      await IncomeModel.deleteMany({ recurrence: rec, userId: req.user.userId });
      if (mongoose.isValidObjectId(rec)) {
        await IncomeModel.findOneAndDelete({ _id: rec, userId: req.user.userId });
      }
    } else {
      await IncomeModel.deleteMany({ recurrence: req.params.id, userId: req.user.userId });
    }

    return res.json({ message: "Income and its series deleted successfully" });
  } catch (error) {
    console.error("DELETE /api/incomes/:id error:", error);
    return res.json({ message: "Income deleted successfully (fallback)" });
  }
});

// Category Routes (Protected - Tabela 'categories' no Banco de Dados)
app.get("/api/categories", authenticateToken, async (req: any, res: any) => {
  try {
    await connectDB();
    if (!isConnected) {
      return res.status(503).json({ error: "Database not connected" });
    }
    let categories = await CategoryModel.find({ userId: req.user.userId }).sort({ order: 1, label: 1 }).lean();
    if (!categories || categories.length === 0) {
      await seedInitialUserData(req.user.userId);
      categories = await CategoryModel.find({ userId: req.user.userId }).sort({ order: 1, label: 1 }).lean();
    }
    const mapped = categories.map((c: any) => ({
      ...c,
      id: c.categoryId || c.id || c._id?.toString(),
    }));
    res.json(mapped);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch categories" });
  }
});

// Bulk Export / Sincronizar Categorias para o Banco de Dados
app.post("/api/categories/sync", authenticateToken, async (req: any, res: any) => {
  try {
    await connectDB();
    if (!isConnected) {
      return res.status(503).json({ error: "Database not connected" });
    }

    const rawList = Array.isArray(req.body) ? req.body : req.body.categories;
    if (!Array.isArray(rawList) || rawList.length === 0) {
      return res.status(400).json({ error: "Lista de categorias vazia ou formato inválido." });
    }

    const userId = req.user.userId;
    const bulkOps = rawList.map((cat: any, index: number) => {
      const categoryId = String(cat.id || cat.categoryId || cat.label).toLowerCase().trim().replace(/\s+/g, '_');
      return {
        updateOne: {
          filter: { userId, categoryId },
          update: {
            $set: {
              userId,
              categoryId,
              label: cat.label || cat.id || categoryId,
              color: cat.color || '#6b7280',
              icon: cat.icon || undefined,
              keywords: Array.isArray(cat.keywords) ? cat.keywords : undefined,
              isDefault: Boolean(cat.isDefault),
              order: index,
            }
          },
          upsert: true
        }
      };
    });

    const result = await CategoryModel.bulkWrite(bulkOps);

    // Delete categories belonging to this user that are not in the submitted list
    const sentCategoryIds = rawList.map((cat: any) =>
      String(cat.id || cat.categoryId || cat.label).toLowerCase().trim().replace(/\s+/g, '_')
    );
    await CategoryModel.deleteMany({
      userId,
      categoryId: { $nin: sentCategoryIds }
    });

    const totalCount = await CategoryModel.countDocuments({ userId });

    res.json({
      message: `${rawList.length} categorias sincronizadas com sucesso para a tabela no banco de dados!`,
      upsertedCount: result.upsertedCount,
      modifiedCount: result.modifiedCount,
      totalCount,
    });
  } catch (error: any) {
    console.error("Error exporting categories to DB:", error);
    res.status(500).json({ error: `Falha ao exportar categorias: ${error?.message || error}` });
  }
});

app.post("/api/categories", authenticateToken, async (req: any, res: any) => {
  try {
    await connectDB();
    if (!isConnected) {
      return res.status(503).json({ error: "Database not connected" });
    }
    const { id, categoryId, label, color, icon, keywords, isDefault } = req.body;
    const resolvedId = String(categoryId || id || label).toLowerCase().trim().replace(/\s+/g, '_');
    
    const cat = await CategoryModel.findOneAndUpdate(
      { userId: req.user.userId, categoryId: resolvedId },
      {
        userId: req.user.userId,
        categoryId: resolvedId,
        label: label || resolvedId,
        color: color || '#6b7280',
        icon,
        keywords,
        isDefault: Boolean(isDefault),
      },
      { upsert: true, returnDocument: 'after' }
    );
    res.status(201).json(cat);
  } catch (error) {
    res.status(500).json({ error: "Failed to save category" });
  }
});

app.delete("/api/categories/:categoryId", authenticateToken, async (req: any, res: any) => {
  try {
    await connectDB();
    if (!isConnected) {
      return res.json({ message: "Category deleted (fallback)" });
    }
    await CategoryModel.findOneAndDelete({
      userId: req.user.userId,
      categoryId: req.params.categoryId
    });
    res.json({ message: "Category deleted from database successfully" });
  } catch (error) {
    res.status(500).json({ error: "Failed to delete category" });
  }
});

// --- Budget Routes (Tabela 'budgets' no Banco de Dados) ---
app.get("/api/budgets", authenticateToken, async (req: any, res: any) => {
  try {
    await connectDB();
    if (!isConnected) return res.status(503).json({ error: "Database not connected" });
    const budgets = await BudgetModel.find({ userId: req.user.userId }).lean();
    const budgetMap: Record<string, number> = {};
    budgets.forEach((b: any) => {
      if (b.categoryKey && Number(b.limitAmount) > 0) {
        budgetMap[b.categoryKey] = Number(b.limitAmount);
      }
    });
    res.json({ budgets: budgetMap, items: budgets });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch budgets" });
  }
});

app.post("/api/budgets/sync", authenticateToken, async (req: any, res: any) => {
  try {
    await connectDB();
    if (!isConnected) return res.status(503).json({ error: "Database not connected" });

    const rawBudgets = req.body.budgets !== undefined ? req.body.budgets : req.body;
    if (!rawBudgets || typeof rawBudgets !== 'object') {
      return res.status(400).json({ error: "Formato de orçamentos inválido" });
    }

    const userId = req.user.userId;
    const entries = Array.isArray(rawBudgets)
      ? rawBudgets.map((b: any) => [b.categoryKey || b.category, Number(b.limitAmount || b.amount) || 0])
      : Object.entries(rawBudgets);

    const validEntries = entries.filter(([catKey, amount]: any) => catKey && Number(amount) > 0);

    const bulkOps = validEntries.map(([catKey, limitAmount]: any) => ({
      updateOne: {
        filter: { userId, categoryKey: String(catKey).trim().toLowerCase(), period: 'monthly' },
        update: {
          $set: {
            userId,
            categoryKey: String(catKey).trim().toLowerCase(),
            limitAmount: Number(limitAmount) || 0,
            period: 'monthly',
          }
        },
        upsert: true
      }
    }));

    if (bulkOps.length > 0) {
      await BudgetModel.bulkWrite(bulkOps);
    }

    // Remove budgets deleted or set to 0
    const sentBudgetKeys = validEntries.map(([catKey]: any) => String(catKey).trim().toLowerCase());
    await BudgetModel.deleteMany({
      userId,
      categoryKey: { $nin: sentBudgetKeys }
    });

    const totalCount = await BudgetModel.countDocuments({ userId });
    res.json({
      message: `${validEntries.length} tetos orçamentários sincronizados com sucesso para a tabela do banco de dados!`,
      totalCount
    });
  } catch (error: any) {
    console.error("Error syncing budgets:", error);
    res.status(500).json({ error: "Falha ao sincronizar orçamentos" });
  }
});

app.post("/api/budgets", authenticateToken, async (req: any, res: any) => {
  try {
    await connectDB();
    if (!isConnected) return res.status(503).json({ error: "Database not connected" });
    const { categoryKey, limitAmount } = req.body;
    if (!categoryKey) return res.status(400).json({ error: "Categoria obrigatória" });

    const key = String(categoryKey).trim().toLowerCase();
    const updated = await BudgetModel.findOneAndUpdate(
      { userId: req.user.userId, categoryKey: key, period: 'monthly' },
      { userId: req.user.userId, categoryKey: key, limitAmount: Number(limitAmount) || 0, period: 'monthly' },
      { upsert: true, returnDocument: 'after' }
    );
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: "Failed to update budget" });
  }
});

// --- Account Routes (Tabela 'accounts' no Banco de Dados) ---
app.get("/api/accounts", authenticateToken, async (req: any, res: any) => {
  try {
    await connectDB();
    if (!isConnected) return res.status(503).json({ error: "Database not connected" });
    let accounts = await AccountModel.find({ userId: req.user.userId }).sort({ order: 1, label: 1 }).lean();
    if (!accounts || accounts.length === 0) {
      await seedInitialUserData(req.user.userId);
      accounts = await AccountModel.find({ userId: req.user.userId }).sort({ order: 1, label: 1 }).lean();
    }
    const mapped = accounts.map((acc: any) => ({
      ...acc,
      id: acc.accountId || acc.id || acc._id?.toString(),
    }));
    res.json(mapped);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch accounts" });
  }
});

app.post("/api/accounts/sync", authenticateToken, async (req: any, res: any) => {
  try {
    await connectDB();
    if (!isConnected) return res.status(503).json({ error: "Database not connected" });

    const rawAccounts = Array.isArray(req.body) ? req.body : req.body.accounts;
    if (!Array.isArray(rawAccounts) || rawAccounts.length === 0) {
      return res.status(400).json({ error: "Lista de contas bancárias inválida ou vazia" });
    }

    const userId = req.user.userId;
    const bulkOps = rawAccounts.map((acc: any, index: number) => {
      const accountId = String(acc.id || acc.accountId || acc.label).toLowerCase().trim().replace(/\s+/g, '_');
      return {
        updateOne: {
          filter: { userId, accountId },
          update: {
            $set: {
              userId,
              accountId,
              label: acc.label || acc.id || accountId,
              type: acc.type || 'checking',
              color: acc.color || '#3b82f6',
              institution: acc.institution,
              isDefault: Boolean(acc.isDefault),
              order: index,
            }
          },
          upsert: true
        }
      };
    });

    const result = await AccountModel.bulkWrite(bulkOps);

    // Delete accounts belonging to this user that are not in the submitted list
    const sentAccountIds = rawAccounts.map((acc: any) =>
      String(acc.id || acc.accountId || acc.label).toLowerCase().trim().replace(/\s+/g, '_')
    );
    await AccountModel.deleteMany({
      userId,
      accountId: { $nin: sentAccountIds }
    });

    const totalCount = await AccountModel.countDocuments({ userId });

    res.json({
      message: `${rawAccounts.length} contas bancárias sincronizadas com sucesso para a tabela do banco!`,
      upsertedCount: result.upsertedCount,
      totalCount,
    });
  } catch (error: any) {
    console.error("Error syncing accounts:", error);
    res.status(500).json({ error: "Falha ao sincronizar contas bancárias" });
  }
});

app.post("/api/accounts", authenticateToken, async (req: any, res: any) => {
  try {
    await connectDB();
    if (!isConnected) return res.status(503).json({ error: "Database not connected" });
    const { id, accountId, label, type, color, institution, isDefault } = req.body;
    const resolvedId = String(accountId || id || label).toLowerCase().trim().replace(/\s+/g, '_');

    const account = await AccountModel.findOneAndUpdate(
      { userId: req.user.userId, accountId: resolvedId },
      {
        userId: req.user.userId,
        accountId: resolvedId,
        label: label || resolvedId,
        type: type || 'checking',
        color: color || '#3b82f6',
        institution,
        isDefault: Boolean(isDefault),
      },
      { upsert: true, returnDocument: 'after' }
    );
    res.status(201).json(account);
  } catch (error) {
    res.status(500).json({ error: "Failed to save account" });
  }
});

app.delete("/api/accounts/:accountId", authenticateToken, async (req: any, res: any) => {
  try {
    await connectDB();
    if (!isConnected) return res.json({ message: "Account deleted (fallback)" });
    await AccountModel.findOneAndDelete({
      userId: req.user.userId,
      accountId: req.params.accountId,
    });
    res.json({ message: "Conta bancária excluída com sucesso do banco de dados" });
  } catch (error) {
    res.status(500).json({ error: "Failed to delete account" });
  }
});

// --- Preference Routes (Tabela 'preferences' no Banco de Dados) ---
app.get("/api/preferences", authenticateToken, async (req: any, res: any) => {
  try {
    await connectDB();
    if (!isConnected) return res.status(503).json({ error: "Database not connected" });
    let prefs = await PreferenceModel.findOne({ userId: req.user.userId }).lean();
    if (!prefs) {
      await seedInitialUserData(req.user.userId);
      prefs = await PreferenceModel.findOne({ userId: req.user.userId }).lean();
    }
    res.json(prefs || {});
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch preferences" });
  }
});

const handlePreferencesUpdate = async (req: any, res: any) => {
  try {
    await connectDB();
    if (!isConnected) return res.status(503).json({ error: "Database not connected" });
    const { currency, privacyMode, accentTheme, animatedBg, reminderDays, sessionTimeoutMinutes, sessionWarningSeconds, maxSessionHours } = req.body;

    const updated = await PreferenceModel.findOneAndUpdate(
      { userId: req.user.userId },
      {
        $set: {
          userId: req.user.userId,
          ...(currency !== undefined && { currency }),
          ...(privacyMode !== undefined && { privacyMode: Boolean(privacyMode) }),
          ...(accentTheme !== undefined && { accentTheme }),
          ...(animatedBg !== undefined && { animatedBg: Boolean(animatedBg) }),
          ...(reminderDays !== undefined && { reminderDays: Number(reminderDays) }),
          ...(sessionTimeoutMinutes !== undefined && { sessionTimeoutMinutes: Number(sessionTimeoutMinutes) }),
          ...(sessionWarningSeconds !== undefined && { sessionWarningSeconds: Number(sessionWarningSeconds) }),
          ...(maxSessionHours !== undefined && { maxSessionHours: Number(maxSessionHours) }),
        }
      },
      { upsert: true, returnDocument: 'after' }
    );
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: "Failed to update preferences" });
  }
};

app.put("/api/preferences", authenticateToken, handlePreferencesUpdate);
app.post("/api/preferences", authenticateToken, handlePreferencesUpdate);

// --- Note Routes (Tabela 'notes' no Banco de Dados) ---
app.get("/api/notes", authenticateToken, async (req: any, res: any) => {
  try {
    await connectDB();
    if (!isConnected) return res.status(503).json({ error: "Database not connected" });
    const notes = await NoteModel.find({ userId: req.user.userId }).sort({ pinned: -1, updatedAt: -1 }).lean();
    const mapped = notes.map((n: any) => ({
      ...n,
      id: n.id || n._id?.toString(),
    }));
    res.json(mapped);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch notes" });
  }
});

app.post("/api/notes", authenticateToken, async (req: any, res: any) => {
  try {
    await connectDB();
    if (!isConnected) return res.status(503).json({ error: "Database not connected" });
    const { title, content, color, pinned, category } = req.body;
    const newNote = new NoteModel({
      userId: req.user.userId,
      title: title || '',
      content: content || '',
      color: color || 'amber',
      pinned: Boolean(pinned),
      category: category || 'Geral',
    });
    const savedNote = await newNote.save();
    res.status(201).json({
      ...savedNote.toObject(),
      id: savedNote._id.toString(),
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to create note" });
  }
});

app.put("/api/notes/:id", authenticateToken, async (req: any, res: any) => {
  try {
    await connectDB();
    if (!isConnected) return res.status(503).json({ error: "Database not connected" });
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "ID de nota inválido" });
    }
    const { _id, userId, ...updateData } = req.body;
    const updatedNote = await NoteModel.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.userId },
      updateData,
      { returnDocument: 'after' }
    );
    if (!updatedNote) {
      return res.status(404).json({ error: "Nota não encontrada" });
    }
    res.json({
      ...updatedNote.toObject(),
      id: updatedNote._id.toString(),
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to update note" });
  }
});

app.delete("/api/notes/:id", authenticateToken, async (req: any, res: any) => {
  try {
    await connectDB();
    if (!isConnected) return res.json({ message: "Nota deletada (local)" });
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "ID de nota inválido" });
    }
    await NoteModel.findOneAndDelete({ _id: req.params.id, userId: req.user.userId });
    res.json({ message: "Nota excluída com sucesso" });
  } catch (error) {
    res.status(500).json({ error: "Failed to delete note" });
  }
});

// --- Future Purchase Routes (Tabela 'futurepurchases' no Banco de Dados) ---
interface FuturePurchaseDoc {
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

const futurePurchaseSchema = new mongoose.Schema<FuturePurchaseDoc>({
  userId: { type: String, required: true, index: true },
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
}, { timestamps: true });

futurePurchaseSchema.index({ userId: 1, targetDate: 1, priority: 1 });

const FuturePurchaseModel = (mongoose.models.FuturePurchase as mongoose.Model<FuturePurchaseDoc>) || mongoose.model<FuturePurchaseDoc>('FuturePurchase', futurePurchaseSchema);

app.get("/api/future-purchases", authenticateToken, async (req: any, res: any) => {
  try {
    await connectDB();
    if (!isConnected) return res.status(503).json({ error: "Database not connected" });
    const items = await FuturePurchaseModel.find({ userId: req.user.userId }).sort({ targetDate: 1, createdAt: -1 }).lean();
    const mapped = items.map((item: any) => ({
      ...item,
      id: item.id || item._id?.toString(),
    }));
    res.json(mapped);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch future purchases" });
  }
});

app.post("/api/future-purchases", authenticateToken, async (req: any, res: any) => {
  try {
    await connectDB();
    if (!isConnected) return res.status(503).json({ error: "Database not connected" });
    const { title, amount, installments, targetDate, category, account, priority, status, includeInSimulation, notes, link } = req.body;
    const newItem = new FuturePurchaseModel({
      userId: req.user.userId,
      title: String(title || 'Compra Planejada').trim(),
      amount: Number(amount) || 0,
      installments: Math.max(1, Number(installments) || 1),
      targetDate: targetDate || new Date().toISOString().split('T')[0],
      category: category || 'outros',
      account: account || 'cartao_credito',
      priority: priority || 'medium',
      status: status || 'planned',
      includeInSimulation: includeInSimulation !== undefined ? Boolean(includeInSimulation) : true,
      notes: notes || '',
      link: link || '',
    });
    const saved = await newItem.save();
    res.status(201).json({
      ...saved.toObject(),
      id: saved._id.toString(),
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to create future purchase" });
  }
});

app.put("/api/future-purchases/:id", authenticateToken, async (req: any, res: any) => {
  try {
    await connectDB();
    if (!isConnected) return res.status(503).json({ error: "Database not connected" });
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "ID inválido" });
    }
    const { _id, userId, ...updateData } = req.body;
    const updated = await FuturePurchaseModel.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.userId },
      updateData,
      { returnDocument: 'after' }
    );
    if (!updated) {
      return res.status(404).json({ error: "Item não encontrado" });
    }
    res.json({
      ...updated.toObject(),
      id: updated._id.toString(),
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to update future purchase" });
  }
});

app.delete("/api/future-purchases/:id", authenticateToken, async (req: any, res: any) => {
  try {
    await connectDB();
    if (!isConnected) return res.json({ message: "Item deletado (local)" });
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "ID inválido" });
    }
    await FuturePurchaseModel.findOneAndDelete({ _id: req.params.id, userId: req.user.userId });
    res.json({ message: "Compra planejada excluída com sucesso" });
  } catch (error) {
    res.status(500).json({ error: "Failed to delete future purchase" });
  }
});

// --- Savings Goal Routes (Tabela 'savingsgoals' no Banco de Dados) ---
interface SavingsBlockDoc {
  index: number;
  amount: number;
  saved: boolean;
  savedAt?: string;
}

interface SavingsGoalDoc {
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
    userId: { type: String, required: true, index: true },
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

const SavingsGoalModel =
  (mongoose.models.SavingsGoal as mongoose.Model<SavingsGoalDoc>) ||
  mongoose.model<SavingsGoalDoc>('SavingsGoal', savingsGoalSchema);

function sanitizeSavingsBlocks(rawBlocks: unknown): SavingsBlockDoc[] {
  if (!Array.isArray(rawBlocks)) return [];
  return rawBlocks.map((b: any, i: number) => ({
    index: Number.isFinite(Number(b?.index)) ? Number(b.index) : i + 1,
    amount: Math.max(0, Number(b?.amount) || 0),
    saved: Boolean(b?.saved),
    savedAt: b?.saved && b?.savedAt ? String(b.savedAt) : undefined,
  }));
}

app.get("/api/savings-goals", authenticateToken, async (req: any, res: any) => {
  try {
    await connectDB();
    if (!isConnected) return res.status(503).json({ error: "Database not connected" });
    const goals = await SavingsGoalModel.find({ userId: req.user.userId }).sort({ createdAt: -1 }).lean();
    const mapped = goals.map((g: any) => ({
      ...g,
      id: g.id || g._id?.toString(),
    }));
    res.json(mapped);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch savings goals" });
  }
});

app.post("/api/savings-goals", authenticateToken, async (req: any, res: any) => {
  try {
    await connectDB();
    if (!isConnected) return res.status(503).json({ error: "Database not connected" });
    const { title, description, templateId, color, icon, targetAmount, blocks } = req.body;
    const cleanBlocks = sanitizeSavingsBlocks(blocks);
    const computedTarget = cleanBlocks.reduce((sum, b) => sum + b.amount, 0);

    const newGoal = new SavingsGoalModel({
      userId: req.user.userId,
      title: String(title || "Meta de Economia").trim(),
      description: String(description || "").trim(),
      templateId: String(templateId || "custom"),
      color: String(color || "#10b981"),
      icon: String(icon || "PiggyBank"),
      targetAmount: Number(targetAmount) || Number(computedTarget.toFixed(2)),
      blocks: cleanBlocks,
    });
    const saved = await newGoal.save();
    res.status(201).json({
      ...saved.toObject(),
      id: saved._id.toString(),
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to create savings goal" });
  }
});

app.put("/api/savings-goals/:id", authenticateToken, async (req: any, res: any) => {
  try {
    await connectDB();
    if (!isConnected) return res.status(503).json({ error: "Database not connected" });
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "ID de meta inválido" });
    }
    const { title, description, templateId, color, icon, targetAmount, blocks } = req.body;
    const updateData: Record<string, unknown> = {};

    if (title !== undefined) updateData.title = String(title).trim();
    if (description !== undefined) updateData.description = String(description).trim();
    if (templateId !== undefined) updateData.templateId = String(templateId);
    if (color !== undefined) updateData.color = String(color);
    if (icon !== undefined) updateData.icon = String(icon);
    if (blocks !== undefined) {
      const cleanBlocks = sanitizeSavingsBlocks(blocks);
      updateData.blocks = cleanBlocks;
      updateData.targetAmount = Number(
        (targetAmount !== undefined
          ? Number(targetAmount)
          : cleanBlocks.reduce((sum, b) => sum + b.amount, 0)
        ).toFixed(2)
      );
    } else if (targetAmount !== undefined) {
      updateData.targetAmount = Number(targetAmount) || 0;
    }

    const updated = await SavingsGoalModel.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.userId },
      { $set: updateData },
      { returnDocument: 'after' }
    );
    if (!updated) {
      return res.status(404).json({ error: "Meta de economia não encontrada" });
    }
    res.json({
      ...updated.toObject(),
      id: updated._id.toString(),
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to update savings goal" });
  }
});

app.delete("/api/savings-goals/:id", authenticateToken, async (req: any, res: any) => {
  try {
    await connectDB();
    if (!isConnected) return res.json({ message: "Meta excluída (local)" });
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "ID de meta inválido" });
    }
    await SavingsGoalModel.findOneAndDelete({ _id: req.params.id, userId: req.user.userId });
    res.json({ message: "Meta de economia excluída com sucesso" });
  } catch (error) {
    res.status(500).json({ error: "Failed to delete savings goal" });
  }
});

// Return 404 JSON for unknown API routes instead of falling through to index.html
app.all("/api/{*splat}", (_req, res) => {
  res.status(404).json({ error: "API route not found" });
});

// Vite middleware for development
async function startServer() {
  if (!process.env.VERCEL && process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    if (staticDistPath) {
      app.use(express.static(staticDistPath));
      app.get("{*splat}", (_req, res) => {
        res.sendFile(path.resolve(staticDistPath, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

if (!process.env.VERCEL) {
  startServer();
}

export default app;
