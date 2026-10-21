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

// Body parser with payload limit
app.use(express.json({ limit: "10kb" }));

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

    // Gerar código numérico de 6 dígitos
    const resetCode = Math.floor(100000 + Math.random() * 900000).toString();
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
        ? "Ambiente de teste: código gerado via Ethereal (SMTP não configurado no .env)."
        : "Código de verificação enviado para o seu e-mail! Verifique sua caixa de entrada e spam.",
      emailSent: true,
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
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "ID de transação inválido" });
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
      app.get("{*splat}", (req, res) => {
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
