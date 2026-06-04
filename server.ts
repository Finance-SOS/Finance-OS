import express from "express";
import fs from "fs";
import path from "path";
import dotenv from "dotenv";
import mongoose from "mongoose";
import cors from "cors";

dotenv.config({ path: ".env.local" });
dotenv.config();

// Initialize express app
const app = express();
const PORT = 3000;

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

interface Transaction {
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

// Transaction Mongoose Schema
const transactionSchema = new mongoose.Schema<Transaction>({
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

// We transform the _id to id in the response
transactionSchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform: (_doc: unknown, ret: any) => {
    ret.id = ret._id;
    delete ret._id;
  }
});

const TransactionModel = (mongoose.models.Transaction as mongoose.Model<Transaction>) || mongoose.model<Transaction>('Transaction', transactionSchema);

// API Routes
app.get("/api/transactions", async (req, res) => {
  try {
    await connectDB();
    if (!isConnected) {
      return res.status(503).json({ error: "Database not connected" });
    }
    const transactions = await TransactionModel.find().sort({ date: -1 });
    res.json(transactions);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch transactions" });
  }
});

app.post("/api/transactions", async (req, res) => {
  try {
    await connectDB();
    if (!isConnected) {
      return res.status(503).json({ error: "Database not connected" });
    }
    const newTx = new TransactionModel(req.body);
    const savedTx = await newTx.save();
    res.status(201).json(savedTx);
  } catch (error) {
    res.status(500).json({ error: "Failed to add transaction" });
  }
});

app.put("/api/transactions/:id", async (req, res) => {
  try {
    await connectDB();
    if (!isConnected) {
      return res.status(503).json({ error: "Database not connected" });
    }
    const updatedTx = await TransactionModel.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!updatedTx) {
      return res.status(404).json({ error: "Transaction not found" });
    }
    res.json(updatedTx);
  } catch (error) {
    res.status(500).json({ error: "Failed to update transaction" });
  }
});

app.delete("/api/transactions/:id", async (req, res) => {
  try {
    await connectDB();
    if (!isConnected) {
      return res.status(503).json({ error: "Database not connected" });
    }
    const deletedTx = await TransactionModel.findByIdAndDelete(req.params.id);
    if (!deletedTx) {
      return res.status(404).json({ error: "Transaction not found" });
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
