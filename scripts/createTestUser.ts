import dotenv from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { categoryLabels, categoryColors, categoryKeywords } from "../src/lib/constants.js";

dotenv.config({ path: ".env.local", override: true });
dotenv.config({ override: true });

const uri =
  process.env.MONGODB_URI ||
  process.env.MONGODB_URL ||
  process.env.MONGODB_CONNECTION_STRING;

if (!uri) {
  console.error("❌ ERRO: MONGODB_URI não encontrada no .env ou .env.local.");
  process.exit(1);
}

// Model Schemas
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

const categorySchema = new mongoose.Schema({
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

const accountSchema = new mongoose.Schema({
  userId: { type: String, required: true, index: true },
  accountId: { type: String, required: true },
  label: { type: String, required: true },
  type: { type: String, default: "checking" },
  color: { type: String, default: "#3b82f6" },
  institution: { type: String },
  isDefault: { type: Boolean, default: false },
  order: { type: Number, default: 0 },
}, { timestamps: true });
accountSchema.index({ userId: 1, accountId: 1 }, { unique: true });

const budgetSchema = new mongoose.Schema({
  userId: { type: String, required: true, index: true },
  categoryKey: { type: String, required: true },
  limitAmount: { type: Number, required: true },
  period: { type: String, default: "monthly" },
}, { timestamps: true });
budgetSchema.index({ userId: 1, categoryKey: 1, period: 1 }, { unique: true });

const preferenceSchema = new mongoose.Schema({
  userId: { type: String, required: true, unique: true, index: true },
  currency: { type: String, default: "BRL" },
  privacyMode: { type: Boolean, default: false },
  accentTheme: { type: String, default: "indigo" },
  animatedBg: { type: Boolean, default: true },
  reminderDays: { type: Number, default: 3 },
  sessionTimeoutMinutes: { type: Number, default: 30 },
  sessionWarningSeconds: { type: Number, default: 60 },
  maxSessionHours: { type: Number, default: 168 },
}, { timestamps: true });

const transactionSchema = new mongoose.Schema({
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

const UserModel: mongoose.Model<UserDoc> = (mongoose.models.User as any) || mongoose.model<UserDoc>("User", userSchema);
const CategoryModel: mongoose.Model<any> = (mongoose.models.Category as any) || mongoose.model("Category", categorySchema);
const AccountModel: mongoose.Model<any> = (mongoose.models.Account as any) || mongoose.model("Account", accountSchema);
const BudgetModel: mongoose.Model<any> = (mongoose.models.Budget as any) || mongoose.model("Budget", budgetSchema);
const PreferenceModel: mongoose.Model<any> = (mongoose.models.Preference as any) || mongoose.model("Preference", preferenceSchema);
const TransactionModel: mongoose.Model<any> = (mongoose.models.Transaction as any) || mongoose.model("Transaction", transactionSchema);

const DEFAULT_SYSTEM_CATEGORIES = [
  { categoryId: 'alimentacao', label: 'Alimentação', color: '#f97316', icon: 'Utensils', keywords: ['mercado', 'supermercado', 'padaria', 'restaurante', 'ifood', 'lanche', 'pizza', 'hamburguer'], isDefault: true },
  { categoryId: 'transporte', label: 'Transporte', color: '#3b82f6', icon: 'Car', keywords: ['uber', '99', 'taxi', 'onibus', 'combustivel', 'gasolina', 'posto', 'estacionamento'], isDefault: true },
  { categoryId: 'moradia', label: 'Moradia', color: '#8b5cf6', icon: 'Home', keywords: ['aluguel', 'condominio', 'luz', 'agua', 'internet', 'iptu', 'energia'], isDefault: true },
  { categoryId: 'lazer', label: 'Lazer', color: '#ec4899', icon: 'Gamepad2', keywords: ['cinema', 'teatro', 'show', 'netflix', 'spotify', 'jogo', 'viagem'], isDefault: true },
  { categoryId: 'saude', label: 'Saúde', color: '#10b981', icon: 'HeartPulse', keywords: ['farmacia', 'medico', 'consulta', 'exame', 'dentista', 'hospital', 'remedio'], isDefault: true },
  { categoryId: 'educacao', label: 'Educação', color: '#f59e0b', icon: 'GraduationCap', keywords: ['escola', 'faculdade', 'curso', 'livro', 'mensalidade', 'udemy'], isDefault: true },
  { categoryId: 'vestuario', label: 'Vestuário', color: '#a855f7', icon: 'Shirt', keywords: ['roupa', 'sapato', 'camisa', 'tenis', 'shopping'], isDefault: true },
  { categoryId: 'pet', label: 'Pet / Animal', color: '#14b8a6', icon: 'Dog', keywords: ['petshop', 'racao', 'veterinario', 'cachorro', 'gato'], isDefault: true },
  { categoryId: 'casa', label: 'Casa / Decoração', color: '#6366f1', icon: 'Armchair', keywords: ['reforma', 'moveis', 'decoracao', 'limpeza'], isDefault: true },
  { categoryId: 'impostos', label: 'Impostos / Taxas', color: '#ef4444', icon: 'Receipt', keywords: ['irpf', 'ipva', 'darf', 'imposto', 'taxa', 'multa'], isDefault: true },
  { categoryId: 'investimentos', label: 'Investimentos', color: '#22c55e', icon: 'TrendingUp', keywords: ['corretora', 'selic', 'cdi', 'acoes', 'fiis', 'poupanca', 'tesouro'], isDefault: true },
  { categoryId: 'tecnologia', label: 'Tecnologia', color: '#38bdf8', icon: 'Laptop', keywords: ['computador', 'celular', 'software', 'app', 'hardware', 'fone'], isDefault: true },
  { categoryId: 'beleza', label: 'Beleza / Cuidados', color: '#f43f5e', icon: 'Sparkles', keywords: ['cabelo', 'salao', 'maquiagem', 'barbearia', 'perfume'], isDefault: true },
  { categoryId: 'presentes', label: 'Presentes / Doações', color: '#fbbf24', icon: 'Gift', keywords: ['presente', 'flor', 'aniversario', 'doacao'], isDefault: true },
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

function parseArgs() {
  const args = process.argv.slice(2);
  let email = "teste@teste.com";
  let password = "teste"; // Will ensure at least 6 chars below: "teste123"
  let withTransactions = true;

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg.startsWith("--email=")) {
      email = arg.split("=")[1];
    } else if (arg.startsWith("--password=")) {
      password = arg.split("=")[1];
    } else if (arg === "--no-transactions") {
      withTransactions = false;
    } else if (!arg.startsWith("--")) {
      if (i === 0) email = arg;
      if (i === 1) password = arg;
    }
  }

  // Ensure minimum password length of 6 characters
  if (password.length < 6) {
    password = "teste123";
  }

  return { email: email.trim().toLowerCase(), password, withTransactions };
}

function formatDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

async function createTestUser() {
  const { email, password, withTransactions } = parseArgs();

  console.log("=========================================");
  console.log("   CRIADOR DE USUÁRIO DE TESTES");
  console.log("=========================================");
  console.log(`🔌 Conectando ao MongoDB...`);

  await mongoose.connect(uri!, {
    serverSelectionTimeoutMS: 8000,
    socketTimeoutMS: 45000,
    family: 4, // Impede hang de IPv6 no Windows
  });

  console.log("✅ Conexão estabelecida com sucesso!");

  let user = await UserModel.findOne({ email });
  const hashedPassword = await bcrypt.hash(password, 12);

  if (user) {
    console.log(`ℹ️ Usuário '${email}' já existe (ID: ${user._id}).`);
    console.log(`🔄 Atualizando senha do usuário existente...`);
    user.password = hashedPassword;
    await user.save();
    console.log(`✅ Senha atualizada com sucesso!`);
  } else {
    console.log(`✨ Criando novo usuário: ${email}...`);
    user = new UserModel({
      email,
      password: hashedPassword,
    });
    await user.save();
    console.log(`✅ Usuário criado com sucesso (ID: ${user._id})!`);
  }

  const userId = user._id.toString();

  // 1. Inicializar Categorias
  console.log(`📁 Verificando categorias padrão...`);
  const catOps: any[] = DEFAULT_SYSTEM_CATEGORIES.map((c, index) => ({
    updateOne: {
      filter: { userId, categoryId: c.categoryId },
      update: { $set: { userId, order: index, ...c } },
      upsert: true,
    },
  }));
  await CategoryModel.bulkWrite(catOps);
  console.log(`✅ ${DEFAULT_SYSTEM_CATEGORIES.length} categorias configuradas.`);

  // 2. Inicializar Contas
  console.log(`💳 Verificando contas/métodos padrão...`);
  const accOps: any[] = DEFAULT_SYSTEM_ACCOUNTS.map((a, index) => ({
    updateOne: {
      filter: { userId, accountId: a.accountId },
      update: { $set: { userId, order: index, ...a } },
      upsert: true,
    },
  }));
  await AccountModel.bulkWrite(accOps);
  console.log(`✅ ${DEFAULT_SYSTEM_ACCOUNTS.length} contas configuradas.`);

  // 3. Inicializar Metas e Orçamentos
  console.log(`🎯 Configurando orçamentos mensais...`);
  const budgetOps: any[] = Object.entries(DEFAULT_SYSTEM_BUDGETS).map(([categoryKey, limitAmount]) => ({
    updateOne: {
      filter: { userId, categoryKey, period: 'monthly' },
      update: { $set: { userId, categoryKey, limitAmount, period: 'monthly' } },
      upsert: true,
    },
  }));
  await BudgetModel.bulkWrite(budgetOps);
  console.log(`✅ ${Object.keys(DEFAULT_SYSTEM_BUDGETS).length} orçamentos configurados.`);

  // 4. Inicializar Preferências
  console.log(`⚙️ Verificando preferências do usuário...`);
  await PreferenceModel.findOneAndUpdate(
    { userId },
    {
      $setOnInsert: {
        userId,
        currency: 'BRL',
        privacyMode: false,
        accentTheme: 'indigo',
        animatedBg: true,
        reminderDays: 3,
        sessionTimeoutMinutes: 30,
        sessionWarningSeconds: 60,
        maxSessionHours: 168,
      },
    },
    { upsert: true, returnDocument: 'after' }
  );
  console.log(`✅ Preferências configuradas.`);

  // 5. Transações de Teste (se solicitado)
  let transactionsCreated = 0;
  if (withTransactions) {
    const existingTxCount = await TransactionModel.countDocuments({ userId });
    if (existingTxCount === 0) {
      console.log(`📊 Criando transações de exemplo para popular o dashboard...`);
      const now = new Date();
      const currentYear = now.getFullYear();
      const currentMonth = now.getMonth();

      const sampleData: any[] = [
        // Receitas do mês atual
        {
          userId,
          date: formatDate(new Date(currentYear, currentMonth, 5)),
          description: "Salário Mensal",
          amount: 6500.0,
          category: "investimentos",
          type: "income",
          account: "transferencia",
          isFixed: true,
          isPaid: true,
        },
        {
          userId,
          date: formatDate(new Date(currentYear, currentMonth, 15)),
          description: "Freelance Desenvolvimento Web",
          amount: 1800.0,
          category: "investimentos",
          type: "income",
          account: "pix",
          isFixed: false,
          isPaid: true,
        },
        // Despesas Fixas
        {
          userId,
          date: formatDate(new Date(currentYear, currentMonth, 1)),
          description: "Aluguel e Condomínio",
          amount: 1650.0,
          category: "moradia",
          type: "expense",
          account: "transferencia",
          isFixed: true,
          isPaid: true,
        },
        {
          userId,
          date: formatDate(new Date(currentYear, currentMonth, 10)),
          description: "Energia Elétrica (Enel)",
          amount: 195.40,
          category: "moradia",
          type: "expense",
          account: "pix",
          isFixed: true,
          isPaid: true,
        },
        {
          userId,
          date: formatDate(new Date(currentYear, currentMonth, 12)),
          description: "Internet Fibra Óptica 600MB",
          amount: 119.90,
          category: "moradia",
          type: "expense",
          account: "cartao_credito",
          isFixed: true,
          isPaid: true,
        },
        // Alimentação & Mercado
        {
          userId,
          date: formatDate(new Date(currentYear, currentMonth, 3)),
          description: "Supermercado Mensal Pão de Açúcar",
          amount: 785.60,
          category: "alimentacao",
          type: "expense",
          account: "cartao_credito",
          isPaid: true,
        },
        {
          userId,
          date: formatDate(new Date(currentYear, currentMonth, 8)),
          description: "Restaurante com a Família",
          amount: 215.00,
          category: "alimentacao",
          type: "expense",
          account: "cartao_credito",
          isPaid: true,
        },
        {
          userId,
          date: formatDate(new Date(currentYear, currentMonth, 14)),
          description: "Feira e Hortifruti Semanal",
          amount: 142.30,
          category: "alimentacao",
          type: "expense",
          account: "pix",
          isPaid: true,
        },
        // Transporte
        {
          userId,
          date: formatDate(new Date(currentYear, currentMonth, 6)),
          description: "Combustível Posto Ipiranga",
          amount: 250.00,
          category: "transporte",
          type: "expense",
          account: "cartao_debito",
          isPaid: true,
        },
        {
          userId,
          date: formatDate(new Date(currentYear, currentMonth, 16)),
          description: "Viagens Uber Trabalho",
          amount: 78.45,
          category: "transporte",
          type: "expense",
          account: "cartao_credito",
          isPaid: true,
        },
        // Lazer & Assinaturas
        {
          userId,
          date: formatDate(new Date(currentYear, currentMonth, 2)),
          description: "Netflix & Spotify Premium",
          amount: 79.80,
          category: "lazer",
          type: "expense",
          account: "cartao_credito",
          isFixed: true,
          isPaid: true,
        },
        {
          userId,
          date: formatDate(new Date(currentYear, currentMonth, 18)),
          description: "Cinema e Pipoca",
          amount: 92.00,
          category: "lazer",
          type: "expense",
          account: "cartao_credito",
          isPaid: true,
        },
        // Saúde & Bem-estar
        {
          userId,
          date: formatDate(new Date(currentYear, currentMonth, 4)),
          description: "Mensalidade Academia SmartFit",
          amount: 129.90,
          category: "saude",
          type: "expense",
          account: "cartao_credito",
          isFixed: true,
          isPaid: true,
        },
        {
          userId,
          date: formatDate(new Date(currentYear, currentMonth, 11)),
          description: "Farmácia Droga Raia - Vitaminas",
          amount: 86.40,
          category: "saude",
          type: "expense",
          account: "cartao_debito",
          isPaid: true,
        },
        // Compra parcelada
        {
          userId,
          date: formatDate(new Date(currentYear, currentMonth, 10)),
          description: "Novo Monitor Dell UltraWide",
          amount: 250.00,
          totalAmount: 2500.00,
          currentInstallment: 1,
          totalInstallments: 10,
          category: "tecnologia",
          type: "expense",
          account: "cartao_credito",
          isPaid: true,
        },
      ];

      await TransactionModel.insertMany(sampleData);
      transactionsCreated = sampleData.length;
      console.log(`✅ ${transactionsCreated} transações de exemplo inseridas.`);
    } else {
      console.log(`ℹ️ O usuário já possui ${existingTxCount} transações registradas.`);
    }
  }

  console.log("\n=========================================");
  console.log("   🎉 USUÁRIO DE TESTES PRONTO PARA USO!");
  console.log("=========================================");
  console.log(`📧 E-mail:    ${email}`);
  console.log(`🔑 Senha:     ${password}`);
  console.log(`🆔 ID:        ${userId}`);
  console.log(`🌐 URL Local: http://localhost:3000`);
  console.log("=========================================\n");
}

createTestUser()
  .then(async () => {
    await mongoose.disconnect();
    process.exit(0);
  })
  .catch(async (err) => {
    console.error("❌ Falha na execução do script:", err);
    try {
      await mongoose.disconnect();
    } catch {}
    process.exit(1);
  });
