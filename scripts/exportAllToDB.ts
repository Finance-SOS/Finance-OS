import dotenv from "dotenv";
import mongoose from "mongoose";
import { categoryLabels, categoryColors, categoryKeywords, paymentMethodLabels } from "../src/lib/constants";
import { DEFAULT_PREFERENCES } from "../src/lib/settings";

dotenv.config({ path: ".env.local", override: true });
dotenv.config({ override: true });

const uri =
  process.env.MONGODB_URI ||
  process.env.MONGODB_URL ||
  process.env.MONGODB_CONNECTION_STRING;

if (!uri) {
  console.error("❌ ERRO: MONGODB_URI não configurada no .env ou .env.local.");
  process.exit(1);
}

// User Model
const userSchema = new mongoose.Schema({
  email: { type: String, required: true },
});
const UserModel = mongoose.models.User || mongoose.model("User", userSchema);

// Category Model
const categorySchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    categoryId: { type: String, required: true },
    label: { type: String, required: true },
    color: { type: String, required: true },
    icon: { type: String },
    keywords: [{ type: String }],
    isDefault: { type: Boolean, default: false },
  },
  { timestamps: true }
);
categorySchema.index({ userId: 1, categoryId: 1 }, { unique: true });
const CategoryModel = mongoose.models.Category || mongoose.model("Category", categorySchema);

// Budget Model
const budgetSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    categoryKey: { type: String, required: true },
    limitAmount: { type: Number, required: true },
    period: { type: String, default: "monthly" },
  },
  { timestamps: true }
);
budgetSchema.index({ userId: 1, categoryKey: 1, period: 1 }, { unique: true });
const BudgetModel = mongoose.models.Budget || mongoose.model("Budget", budgetSchema);

// Account Model
const accountSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    accountId: { type: String, required: true },
    label: { type: String, required: true },
    type: { type: String, default: "checking" },
    color: { type: String, default: "#3b82f6" },
    institution: { type: String },
    isDefault: { type: Boolean, default: false },
  },
  { timestamps: true }
);
accountSchema.index({ userId: 1, accountId: 1 }, { unique: true });
const AccountModel = mongoose.models.Account || mongoose.model("Account", accountSchema);

// Preference Model
const preferenceSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, unique: true, index: true },
    currency: { type: String, default: "BRL" },
    privacyMode: { type: Boolean, default: false },
    accentTheme: { type: String, default: "indigo" },
    animatedBg: { type: Boolean, default: true },
    reminderDays: { type: Number, default: 3 },
    sessionTimeoutMinutes: { type: Number, default: 30 },
    sessionWarningSeconds: { type: Number, default: 60 },
    maxSessionHours: { type: Number, default: 168 },
  },
  { timestamps: true }
);
const PreferenceModel = mongoose.models.Preference || mongoose.model("Preference", preferenceSchema);

const DEFAULT_ICONS: Record<string, string> = {
  alimentacao: "Utensils",
  transporte: "Car",
  moradia: "Home",
  lazer: "Gamepad2",
  saude: "HeartPulse",
  educacao: "GraduationCap",
  vestuario: "Shirt",
  pet: "Dog",
  casa: "Armchair",
  impostos: "Receipt",
  investimentos: "TrendingUp",
  tecnologia: "Laptop",
  beleza: "Sparkles",
  presentes: "Gift",
  outros: "CircleDollarSign",
};

export async function exportAllToDB() {
  console.log("🔌 Conectando ao MongoDB Atlas...");
  await mongoose.connect(uri!);
  console.log("✅ Conexão estabelecida com sucesso!");

  const ownerEmail = (process.env.OWNER_EMAIL || "").trim().toLowerCase();
  if (!ownerEmail) {
    console.error("❌ ERRO: OWNER_EMAIL não configurada no .env ou .env.local.");
    process.exit(1);
  }

  const ownerUser = await UserModel.findOne({ email: ownerEmail }).lean();
  if (!ownerUser) {
    console.error(`❌ ERRO: Usuário proprietário (${ownerEmail}) não encontrado no banco.`);
    process.exit(1);
  }

  const userIds = [String((ownerUser as any)._id)];

  // 1. Exportar Categorias
  const baseCategories = Object.keys(categoryLabels).map((key) => ({
    categoryId: key,
    label: categoryLabels[key],
    color: categoryColors[key] || "#6b7280",
    icon: DEFAULT_ICONS[key] || "Tag",
    keywords: categoryKeywords[key] || [],
    isDefault: true,
  }));

  // 2. Exportar Contas / Formas de Pagamento
  const baseAccounts = Object.keys(paymentMethodLabels).map((key) => {
    let type = "checking";
    let color = "#3b82f6";
    if (key.includes("cartao")) {
      type = "credit_card";
      color = "#8b5cf6";
    } else if (key === "dinheiro") {
      type = "cash";
      color = "#10b981";
    } else if (key === "pix") {
      type = "instant_payment";
      color = "#14b8a6";
    }
    return {
      accountId: key,
      label: paymentMethodLabels[key],
      type,
      color,
      isDefault: true,
    };
  });

  // 3. Exportar Tetos Orçamentários Padrão sugeridos para cada categoria
  const defaultBudgets: Record<string, number> = {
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

  for (const userId of userIds) {
    // 1. Categories
    const catOps = baseCategories.map((c) => ({
      updateOne: {
        filter: { userId, categoryId: c.categoryId },
        update: { $set: { userId, ...c } },
        upsert: true,
      },
    }));
    await CategoryModel.bulkWrite(catOps);

    // 2. Accounts
    const accOps = baseAccounts.map((a) => ({
      updateOne: {
        filter: { userId, accountId: a.accountId },
        update: { $set: { userId, ...a } },
        upsert: true,
      },
    }));
    await AccountModel.bulkWrite(accOps);

    // 3. Budgets
    const budgetOps = Object.entries(defaultBudgets).map(([categoryKey, limitAmount]) => ({
      updateOne: {
        filter: { userId, categoryKey, period: "monthly" },
        update: { $set: { userId, categoryKey, limitAmount, period: "monthly" } },
        upsert: true,
      },
    }));
    await BudgetModel.bulkWrite(budgetOps);

    // 4. Preferences
    await PreferenceModel.findOneAndUpdate(
      { userId },
      { $setOnInsert: { userId, ...DEFAULT_PREFERENCES } },
      { upsert: true }
    );
  }

  const [totalCats, totalAccs, totalBudgets, totalPrefs] = await Promise.all([
    CategoryModel.countDocuments(),
    AccountModel.countDocuments(),
    BudgetModel.countDocuments(),
    PreferenceModel.countDocuments(),
  ]);

  console.log("\n=======================================================");
  console.log("🎉 TODAS AS TABELAS FORAM CRIADAS E POPULADAS NO MONGODB!");
  console.log("=======================================================");
  console.log(`📁 1. Tabela "categories"   -> ${totalCats} registros`);
  console.log(`📁 2. Tabela "accounts"     -> ${totalAccs} registros`);
  console.log(`📁 3. Tabela "budgets"      -> ${totalBudgets} registros`);
  console.log(`📁 4. Tabela "preferences"  -> ${totalPrefs} registros`);
  console.log("=======================================================\n");

  await mongoose.disconnect();
  console.log("🔌 Conexão finalizada com sucesso!");
}

if (import.meta.url.endsWith(process.argv[1]?.replace(/\\/g, "/") || "")) {
  exportAllToDB().catch((err) => {
    console.error("❌ Erro fatal:", err);
    process.exit(1);
  });
}
