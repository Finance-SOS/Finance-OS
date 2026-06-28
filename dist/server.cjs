var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// server.ts
var server_exports = {};
__export(server_exports, {
  default: () => server_default
});
module.exports = __toCommonJS(server_exports);
var import_express = __toESM(require("express"), 1);
var import_fs = __toESM(require("fs"), 1);
var import_path = __toESM(require("path"), 1);
var import_dotenv = __toESM(require("dotenv"), 1);
var import_mongoose = __toESM(require("mongoose"), 1);
var import_cors = __toESM(require("cors"), 1);
var import_bcryptjs = __toESM(require("bcryptjs"), 1);
var import_jsonwebtoken = __toESM(require("jsonwebtoken"), 1);
var import_helmet = __toESM(require("helmet"), 1);
var import_express_rate_limit = require("express-rate-limit");
var import_express_mongo_sanitize = __toESM(require("express-mongo-sanitize"), 1);
import_dotenv.default.config({ path: ".env.local" });
import_dotenv.default.config();
var app = (0, import_express.default)();
var PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3e3;
var JWT_SECRET = process.env.JWT_SECRET || "fallback_default_secret_key_change_me";
if (JWT_SECRET === "fallback_default_secret_key_change_me" && process.env.NODE_ENV === "production") {
  console.error("\u{1F6A8} FATAL ERROR: JWT_SECRET is not set in production. Shutting down to prevent insecure token generation.");
  process.exit(1);
} else if (JWT_SECRET === "fallback_default_secret_key_change_me") {
  console.warn("\u26A0\uFE0F WARNING: Using insecure fallback JWT_SECRET. Do NOT use in production.");
}
app.use((0, import_helmet.default)({
  contentSecurityPolicy: process.env.NODE_ENV === "production" ? void 0 : false
}));
var allowedOrigins = [
  process.env.FRONTEND_URL || "http://localhost:5173",
  "http://localhost:3000"
];
app.use((0, import_cors.default)({
  origin: function(origin, callback) {
    if (!origin) return callback(null, true);
    if (allowedOrigins.indexOf(origin) !== -1 || process.env.NODE_ENV !== "production") {
      callback(null, true);
    } else {
      callback(new Error("Not allowed by CORS"));
    }
  },
  credentials: true
}));
app.use(import_express.default.json({ limit: "10kb" }));
app.use("/api", (0, import_express_mongo_sanitize.default)());
var apiLimiter = (0, import_express_rate_limit.rateLimit)({
  windowMs: 15 * 60 * 1e3,
  // 15 minutes
  max: 100,
  // Limit each IP to 100 requests per 15 minutes
  message: { error: "Too many requests from this IP, please try again after 15 minutes" }
});
app.use("/api/", apiLimiter);
var authLimiter = (0, import_express_rate_limit.rateLimit)({
  windowMs: 60 * 60 * 1e3,
  // 1 hour
  max: 10,
  // Limit each IP to 10 login/register requests per hour
  message: { error: "Too many authentication attempts from this IP, please try again after an hour" }
});
app.use("/api/auth/", authLimiter);
var distCandidates = [
  import_path.default.resolve(process.cwd(), "finan\xE7as-autom\xE1ticas", "dist"),
  import_path.default.resolve(process.cwd(), "dist")
];
var staticDistPath = distCandidates.find((candidate) => import_fs.default.existsSync(candidate));
var isConnected = false;
function getMongoUri() {
  return process.env.MONGODB_URI || process.env.MONGODB_URL || process.env.MONGODB_CONNECTION_STRING || process.env._URL || process.env.URL || "";
}
async function connectDB() {
  if (isConnected) return;
  const uri = getMongoUri();
  if (!uri) {
    console.warn("\u26A0\uFE0F MONGODB_URI is not set. Database operations will fail. Please provide it in the environment.");
    return;
  }
  try {
    await import_mongoose.default.connect(uri);
    isConnected = true;
    console.log("\u2705 Connected to MongoDB");
  } catch (error) {
    console.error("\u274C Failed to connect to MongoDB:", error);
  }
}
var userSchema = new import_mongoose.default.Schema({
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true }
}, { timestamps: true });
userSchema.set("toJSON", {
  virtuals: true,
  versionKey: false,
  transform: (_doc, ret) => {
    ret.id = ret._id;
    delete ret._id;
    delete ret.password;
  }
});
var UserModel = import_mongoose.default.models.User || import_mongoose.default.model("User", userSchema);
var transactionSchema = new import_mongoose.default.Schema({
  userId: { type: String, required: true, index: true },
  date: { type: String, required: true },
  description: { type: String, required: true },
  amount: { type: Number, required: true },
  category: { type: String, required: true },
  type: { type: String, required: true },
  totalInstallments: { type: Number },
  currentInstallment: { type: Number },
  totalAmount: { type: Number },
  isFixed: { type: Boolean }
}, { timestamps: true });
transactionSchema.set("toJSON", {
  virtuals: true,
  versionKey: false,
  transform: (_doc, ret) => {
    ret.id = ret._id;
    delete ret._id;
  }
});
var TransactionModel = import_mongoose.default.models.Transaction || import_mongoose.default.model("Transaction", transactionSchema);
var authenticateToken = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];
  if (token == null) return res.status(401).json({ error: "No token provided" });
  import_jsonwebtoken.default.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: "Invalid or expired token" });
    req.user = user;
    next();
  });
};
app.post("/api/auth/register", async (req, res) => {
  try {
    await connectDB();
    if (!isConnected) return res.status(503).json({ error: "Database not connected" });
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: "Email and password are required" });
    const existingUser = await UserModel.findOne({ email });
    if (existingUser) return res.status(400).json({ error: "Email already exists" });
    const hashedPassword = await import_bcryptjs.default.hash(password, 10);
    const newUser = new UserModel({ email, password: hashedPassword });
    await newUser.save();
    const token = import_jsonwebtoken.default.sign({ userId: newUser._id, email: newUser.email }, JWT_SECRET, { expiresIn: "7d" });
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
    const isMatch = await import_bcryptjs.default.compare(password, user.password);
    if (!isMatch) return res.status(401).json({ error: "Invalid email or password" });
    const token = import_jsonwebtoken.default.sign({ userId: user._id, email: user.email }, JWT_SECRET, { expiresIn: "7d" });
    res.json({ token, user: user.toJSON() });
  } catch (error) {
    res.status(500).json({ error: "Failed to login" });
  }
});
app.get("/api/auth/verify", authenticateToken, async (req, res) => {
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
app.get("/api/transactions", authenticateToken, async (req, res) => {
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
app.post("/api/transactions", authenticateToken, async (req, res) => {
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
app.put("/api/transactions/:id", authenticateToken, async (req, res) => {
  try {
    await connectDB();
    if (!isConnected) {
      return res.status(503).json({ error: "Database not connected" });
    }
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
app.delete("/api/transactions/:id", authenticateToken, async (req, res) => {
  try {
    await connectDB();
    if (!isConnected) {
      return res.json({ message: "Transaction deleted successfully (mock)" });
    }
    const deletedTx = await TransactionModel.findOneAndDelete({ _id: req.params.id, userId: req.user.userId });
    if (!deletedTx) {
      return res.status(404).json({ error: "Transaction not found or unauthorized" });
    }
    res.json({ message: "Transaction deleted successfully" });
  } catch (error) {
    res.status(500).json({ error: "Failed to delete transaction" });
  }
});
async function startServer() {
  if (!process.env.VERCEL && process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    if (staticDistPath) {
      app.use(import_express.default.static(staticDistPath));
      app.get("*", (req, res) => {
        res.sendFile(import_path.default.resolve(staticDistPath, "index.html"));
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
var server_default = app;
//# sourceMappingURL=server.cjs.map
