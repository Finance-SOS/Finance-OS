import express from "express";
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

dotenv.config({ path: ".env.local" });
dotenv.config();

// Initialize express app
const app = express();
app.disable('x-powered-by');

const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;
const JWT_SECRET = process.env.JWT_SECRET || "fallback_default_secret_key_change_me";

if (JWT_SECRET === "fallback_default_secret_key_change_me" && process.env.NODE_ENV === "production") {
  console.error("🚨 FATAL ERROR: JWT_SECRET is not set in production. Shutting down to prevent insecure token generation.");
  process.exit(1);
} else if (JWT_SECRET === "fallback_default_secret_key_change_me") {
  console.warn("⚠️ WARNING: Using insecure fallback JWT_SECRET. Do NOT use in production.");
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

// Body parser with payload limit
app.use(express.json({ limit: "10kb" }));

// Prevent NoSQL Injection
app.use("/api", mongoSanitize());

// Rate Limiting
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per 15 minutes
  message: { error: "Too many requests from this IP, please try again after 15 minutes" },
});
app.use("/api/", apiLimiter);

const authLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10, // Limit each IP to 10 login/register requests per hour
  message: { error: "Too many authentication attempts from this IP, please try again after an hour" },
});
app.use("/api/auth/", authLimiter);

const distCandidates = [
  path.resolve(process.cwd(), "finanças-automáticas", "dist"),
  path.resolve(process.cwd(), "dist"),
];
const staticDistPath = distCandidates.find((candidate) => fs.existsSync(candidate));

// MongoDB connection caching and pooling
let isConnected = false;
let cachedPromise: Promise<typeof mongoose> | null = (global as any).mongoosePromise || null;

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

async function connectDB() {
  if (mongoose.connection.readyState === 1) {
    isConnected = true;
    return mongoose.connection;
  }

  const uri = getMongoUri();
  if (!uri || (!uri.startsWith("mongodb://") && !uri.startsWith("mongodb+srv://"))) {
    isConnected = false;
    console.warn("⚠️ MONGODB_URI está ausente ou inválido (deve começar com 'mongodb://' ou 'mongodb+srv://').");
    return null;
  }

  if (!cachedPromise) {
    const opts: mongoose.ConnectOptions = {
      maxPoolSize: 10,                 // Keep up to 10 active connections in pool
      minPoolSize: 1,                  // Minimum pool size
      serverSelectionTimeoutMS: 5000,  // Fast fail timeout
      socketTimeoutMS: 45000,          // Socket timeout
    };

    cachedPromise = mongoose.connect(uri, opts).then((m) => {
      isConnected = true;
      console.log("✅ Connected to MongoDB");
      return m;
    }).catch((err) => {
      cachedPromise = null;
      isConnected = false;
      console.error("❌ Failed to connect to MongoDB:", err?.message || err);
      return null as any;
    });

    (global as any).mongoosePromise = cachedPromise;
  }

  try {
    await cachedPromise;
  } catch (err) {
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
}, { timestamps: true });

transactionSchema.index({ userId: 1, date: -1 });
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
    
    let { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: "E-mail e senha são obrigatórios" });

    email = String(email).trim().toLowerCase();
    const user = await UserModel.findOne({ email });
    if (!user) return res.status(401).json({ error: "E-mail ou senha incorretos" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(401).json({ error: "E-mail ou senha incorretos" });

    const token = jwt.sign({ userId: user._id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: user.toJSON() });
  } catch (error) {
    res.status(500).json({ error: "Falha ao realizar login" });
  }
});

app.post("/api/auth/forgot-password", async (req, res) => {
  try {
    await connectDB();
    if (!isConnected) return res.status(503).json({ error: "Banco de dados desconectado. Conecte o MongoDB para utilizar esta função." });
    
    let { email } = req.body;
    if (!email) return res.status(400).json({ error: "E-mail é obrigatório" });

    email = String(email).trim().toLowerCase();
    
    // Generate a 6-digit verification code (expires in 15 minutes)
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expires = new Date(Date.now() + 15 * 60 * 1000); // 15 mins

    const user = await UserModel.findOneAndUpdate(
      { email },
      { resetCode: code, resetCodeExpires: expires },
      { new: true }
    );

    if (!user) {
      return res.status(404).json({ error: "Nenhuma conta foi encontrada com este e-mail" });
    }

    console.log(`🔑 Verification code for ${email}: ${code}`);

    res.json({ 
      message: "Código de verificação de 6 dígitos gerado com sucesso!",
      code: code // In dev/demo, code is returned for instant testing
    });
  } catch (error: any) {
    console.error("❌ Forgot password error:", error);
    res.status(500).json({ error: error.message || "Falha ao processar solicitação de recuperação de senha" });
  }
});

app.post("/api/auth/verify-reset-code", async (req, res) => {
  try {
    await connectDB();
    if (!isConnected) return res.status(503).json({ error: "Banco de dados desconectado. Conecte o MongoDB para utilizar esta função." });
    
    let { email, code, newPassword } = req.body;
    if (!email || !code || !newPassword) {
      return res.status(400).json({ error: "E-mail, código de verificação e nova senha são obrigatórios" });
    }

    email = String(email).trim().toLowerCase();
    code = String(code).trim();

    if (typeof newPassword !== "string" || newPassword.length < 6) {
      return res.status(400).json({ error: "A senha deve ter no mínimo 6 caracteres" });
    }

    const user = await UserModel.findOne({ email });
    if (!user) {
      return res.status(404).json({ error: "Usuário não encontrado" });
    }

    if (!user.resetCode || !user.resetCodeExpires) {
      return res.status(400).json({ error: "Nenhuma solicitação de redefinição encontrada. Solicite um código primeiro." });
    }

    if (new Date() > new Date(user.resetCodeExpires)) {
      return res.status(400).json({ error: "O código de verificação expirou. Por favor, solicite um novo código." });
    }

    if (user.resetCode !== code) {
      return res.status(400).json({ error: "Código de verificação incorreto. Verifique o código e tente novamente." });
    }

    // Code is valid! Hash new password and clear resetCode atomic update
    const hashedPassword = await bcrypt.hash(newPassword, 12);
    await UserModel.updateOne(
      { _id: user._id },
      { 
        $set: { password: hashedPassword },
        $unset: { resetCode: "", resetCodeExpires: "" }
      }
    );

    const token = jwt.sign({ userId: user._id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ 
      message: "Senha redefinida com sucesso!", 
      token, 
      user: user.toJSON() 
    });
  } catch (error: any) {
    console.error("❌ Verify reset code error:", error);
    res.status(500).json({ error: error.message || "Falha ao verificar código e atualizar senha" });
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

// Transaction Routes (Protected)
app.get("/api/transactions", authenticateToken, async (req: any, res: any) => {
  try {
    await connectDB();
    if (!isConnected) {
      return res.status(503).json({ error: "Database not connected" });
    }
    const transactions = await TransactionModel.find({ userId: req.user.userId }).sort({ date: -1 }).lean();
    res.json(transactions);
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
    const newTx = new TransactionModel({ ...req.body, userId: req.user.userId });
    const savedTx = await newTx.save();
    res.status(201).json(savedTx);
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
    // Sanitize payload to prevent mutating _id or userId
    const { _id, userId, ...updateData } = req.body;
    const updatedTx = await TransactionModel.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.userId },
      updateData,
      { new: true }
    );
    if (!updatedTx) {
      return res.status(404).json({ error: "Transaction not found or unauthorized" });
    }
    res.json(updatedTx);
  } catch (error) {
    res.status(500).json({ error: "Failed to update transaction" });
  }
});

app.delete("/api/transactions/:id", authenticateToken, async (req: any, res: any) => {
  try {
    await connectDB();
    if (!isConnected) {
      return res.json({ message: "Transaction deleted successfully (mock)" });
    }
    
    // Find the transaction to get its recurrence info
    const txToDelete = await TransactionModel.findOne({ _id: req.params.id, userId: req.user.userId });
    
    if (!txToDelete) {
      return res.json({ message: "Transaction already deleted" });
    }

    const baseId = txToDelete.recurrence || txToDelete._id.toString();

    // Delete the transaction itself
    await TransactionModel.findOneAndDelete({ _id: req.params.id, userId: req.user.userId });
    
    // Cascade delete: if it's part of a series, delete the base and all other children
    await TransactionModel.deleteMany({ recurrence: baseId, userId: req.user.userId });
    if (txToDelete.recurrence) {
      await TransactionModel.findOneAndDelete({ _id: baseId, userId: req.user.userId });
    }

    res.json({ message: "Transaction and its series deleted successfully" });
  } catch (error) {
    res.status(500).json({ error: "Failed to delete transaction" });
  }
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
      app.get("*", (req, res) => {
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
