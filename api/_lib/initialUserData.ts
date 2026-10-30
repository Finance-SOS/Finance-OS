import mongoose from 'mongoose';

export const DEFAULT_SYSTEM_CATEGORIES = [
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

export const DEFAULT_SYSTEM_ACCOUNTS = [
  { accountId: 'dinheiro', label: 'Dinheiro', type: 'cash', color: '#10b981', isDefault: true },
  { accountId: 'pix', label: 'Pix', type: 'instant_payment', color: '#14b8a6', isDefault: true },
  { accountId: 'cartao_credito', label: 'Cartão de Crédito', type: 'credit_card', color: '#8b5cf6', isDefault: true },
  { accountId: 'cartao_debito', label: 'Cartão de Débito', type: 'checking', color: '#6366f1', isDefault: true },
  { accountId: 'transferencia', label: 'Transferência', type: 'checking', color: '#3b82f6', isDefault: true },
];

export const DEFAULT_SYSTEM_BUDGETS: Record<string, number> = {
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

// Category Schema
const categorySchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    categoryId: { type: String, required: true },
    label: { type: String, required: true },
    color: { type: String, required: true },
    icon: { type: String },
    keywords: [{ type: String }],
    order: { type: Number, default: 0 },
    isDefault: { type: Boolean, default: false },
  },
  { timestamps: true }
);
categorySchema.index({ userId: 1, categoryId: 1 }, { unique: true });
export const CategoryModel = mongoose.models.Category || mongoose.model('Category', categorySchema);

// Account Schema
const accountSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    accountId: { type: String, required: true },
    label: { type: String, required: true },
    type: { type: String, default: 'checking' },
    color: { type: String, default: '#3b82f6' },
    institution: { type: String },
    order: { type: Number, default: 0 },
    isDefault: { type: Boolean, default: false },
  },
  { timestamps: true }
);
accountSchema.index({ userId: 1, accountId: 1 }, { unique: true });
export const AccountModel = mongoose.models.Account || mongoose.model('Account', accountSchema);

// Budget Schema
const budgetSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    categoryKey: { type: String, required: true },
    limitAmount: { type: Number, required: true },
    period: { type: String, default: 'monthly' },
  },
  { timestamps: true }
);
budgetSchema.index({ userId: 1, categoryKey: 1, period: 1 }, { unique: true });
export const BudgetModel = mongoose.models.Budget || mongoose.model('Budget', budgetSchema);

// Preference Schema
const preferenceSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, unique: true, index: true },
    currency: { type: String, default: 'BRL' },
    privacyMode: { type: Boolean, default: false },
    accentTheme: { type: String, default: 'indigo' },
    animatedBg: { type: Boolean, default: true },
    reminderDays: { type: Number, default: 3 },
    sessionTimeoutMinutes: { type: Number, default: 30 },
    sessionWarningSeconds: { type: Number, default: 60 },
    maxSessionHours: { type: Number, default: 168 },
  },
  { timestamps: true }
);
export const PreferenceModel = mongoose.models.Preference || mongoose.model('Preference', preferenceSchema);

export async function seedInitialUserData(userId: string, isNewUser = false) {
  if (!userId) return;
  try {
    const [catCount, accCount, pref] = await Promise.all([
      CategoryModel.countDocuments({ userId }),
      AccountModel.countDocuments({ userId }),
      PreferenceModel.findOne({ userId }),
    ]);

    const isFirstTimeSetup = isNewUser || (catCount === 0 && accCount === 0 && !pref);

    if (catCount === 0) {
      const catOps = DEFAULT_SYSTEM_CATEGORIES.map((c, index) => ({
        updateOne: {
          filter: { userId, categoryId: c.categoryId },
          update: { $set: { userId, ...c, order: index } },
          upsert: true,
        },
      }));
      await CategoryModel.bulkWrite(catOps);
    }

    if (accCount === 0) {
      const accOps = DEFAULT_SYSTEM_ACCOUNTS.map((a, index) => ({
        updateOne: {
          filter: { userId, accountId: a.accountId },
          update: { $set: { userId, ...a, order: index } },
          upsert: true,
        },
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
            upsert: true,
          },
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
