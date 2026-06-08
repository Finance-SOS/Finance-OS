import express from "express";
import fs from "fs";
import path from "path";
import dotenv from "dotenv";
import mongoose from "mongoose";
import cors from "cors";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

dotenv.config({ path: ".env.local" });
dotenv.config();

// Initialize express app
const app = express();
const PORT = 3000;
const JWT_SECRET = process.env.JWT_SECRET || "fallback_default_secret_key_change_me";

app.use(cors());
app.use(express.json());

const distCandidates = [
  path.resolve(process.cwd(), "finanças-automáticas", "dist"),
  path.resolve(process.cwd(), "dist"),
];
const staticDistPath = distCandidates.find((candidate) => fs.existsSync(candidate));

// MongoDB connection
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
async function connectDB() {
  if (isConnected) return;
  const uri = getMongoUri();
  if (!uri) {
    console.warn("⚠️ MONGODB_URI is not set. Database operations will fail. Please provide it in the environment.");
    return;
  }
  try {
    await mongoose.connect(uri);
    isConnected = true;
    console.log("✅ Connected to MongoDB");
  } catch (error) {
    console.error("❌ Failed to connect to MongoDB:", error);
  }
}

// --- Models ---

// User Model
const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
}, { timestamps: true });

userSchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform: (_doc: unknown, ret: any) => {
    ret.id = ret._id;
    delete ret._id;
    delete ret.password; // Don't expose password hash
  }
});

const UserModel = (mongoose.models.User) || mongoose.model<any>('User', userSchema);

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
}, { timestamps: true });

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
    if (!isConnected) return res.status(503).json({ error: "Database not connected" });
    
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: "Email and password are required" });

    const existingUser = await UserModel.findOne({ email });
    if (existingUser) return res.status(400).json({ error: "Email already exists" });

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = new UserModel({ email, password: hashedPassword });
    await newUser.save();

    const token = jwt.sign({ userId: newUser._id, email: newUser.email }, JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({ token, user: newUser.toJSON() });
  } catch (error) {
    res.status(500).json({ error: "Failed to register user" });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    await connectDB();
    if (!isConnected) return res.status(503).json({ error: "Database not connected" });
    
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: "Email and password are required" });

    const user = await UserModel.findOne({ email });
    if (!user) return res.status(401).json({ error: "Invalid email or password" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(401).json({ error: "Invalid email or password" });

    const token = jwt.sign({ userId: user._id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: user.toJSON() });
  } catch (error) {
    res.status(500).json({ error: "Failed to login" });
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
    const transactions = await TransactionModel.find({ userId: req.user.userId }).sort({ date: -1 });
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
    // Only update if it belongs to the user
    const updatedTx = await TransactionModel.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.userId },
      req.body,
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
    // Only delete if it belongs to the user
    const deletedTx = await TransactionModel.findOneAndDelete({ _id: req.params.id, userId: req.user.userId });
    if (!deletedTx) {
      return res.status(404).json({ error: "Transaction not found or unauthorized" });
    }
    res.json({ message: "Transaction deleted successfully" });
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
