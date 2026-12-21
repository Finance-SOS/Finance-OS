import { CategoryModel, AccountModel, BudgetModel, PreferenceModel } from './models/settings.js';

export { CategoryModel, AccountModel, BudgetModel, PreferenceModel };

export const DEFAULT_SYSTEM_CATEGORIES = [
  { categoryId: 'alimentacao', label: 'Alimentação', color: '#f97316', icon: 'Utensils', keywords: ['mercado', 'supermercado', 'padaria', 'restaurante', 'ifood', 'lanche', 'pizza', 'hamburguer', 'comida', 'açougue', 'hortifruti', 'mcdonalds', 'burger', 'bar', 'sorvete', 'bebida', 'cafe', 'café', 'doce'], isDefault: true },
  { categoryId: 'transporte', label: 'Transporte', color: '#3b82f6', icon: 'Car', keywords: ['uber', '99', 'taxi', 'onibus', 'ônibus', 'metrô', 'metro', 'combustivel', 'gasolina', 'posto', 'estacionamento', 'pedagio', 'carro', 'moto', 'passagem', 'voo', 'aviao', 'avião', 'trem', 'mecanico', 'oficina'], isDefault: true },
  { categoryId: 'moradia', label: 'Moradia', color: '#8b5cf6', icon: 'Home', keywords: ['aluguel', 'condominio', 'luz', 'agua', 'internet', 'iptu', 'energia', 'celular', 'telefone', 'tv', 'vivo', 'claro', 'tim', 'gás', 'gas', 'net'], isDefault: true },
  { categoryId: 'lazer', label: 'Lazer', color: '#ec4899', icon: 'Gamepad2', keywords: ['cinema', 'teatro', 'ingresso', 'show', 'netflix', 'spotify', 'prime video', 'jogo', 'steam', 'playstation', 'viagem', 'hotel', 'passeio', 'festa', 'clube', 'barzinho', 'pub'], isDefault: true },
  { categoryId: 'saude', label: 'Saúde', color: '#10b981', icon: 'HeartPulse', keywords: ['farmacia', 'medico', 'consulta', 'exame', 'dentista', 'hospital', 'convenio', 'unimed', 'remedio', 'drogaria', 'terapia', 'psicologo', 'academia', 'smartfit', 'suplemento', 'whey'], isDefault: true },
  { categoryId: 'educacao', label: 'Educação', color: '#f59e0b', icon: 'GraduationCap', keywords: ['escola', 'faculdade', 'curso', 'livro', 'material', 'mensalidade', 'ingles', 'idioma', 'udemy', 'alura', 'papelaria'], isDefault: true },
  { categoryId: 'vestuario', label: 'Vestuário', color: '#a855f7', icon: 'Shirt', keywords: ['roupa', 'sapato', 'camisa', 'shopping', 'tenis', 'renner', 'c&a', 'zara', 'calça', 'vestido', 'loja', 'acessorio', 'bolsa'], isDefault: true },
  { categoryId: 'pet', label: 'Pet / Animal', color: '#14b8a6', icon: 'PawPrint', keywords: ['petshop', 'racao', 'ração', 'veterinario', 'cachorro', 'gato', 'cobasi', 'petz', 'vacina', 'banho', 'tosa'], isDefault: true },
  { categoryId: 'casa', label: 'Casa / Decoração', color: '#6366f1', icon: 'Sofa', keywords: ['reforma', 'moveis', 'decoracao', 'limpeza', 'eletrodomestico', 'marcenaria', 'ferragem', 'tinta', 'leroy', 'tokstok'], isDefault: true },
  { categoryId: 'impostos', label: 'Impostos / Taxas', color: '#ef4444', icon: 'Landmark', keywords: ['irpf', 'ipva', 'darf', 'imposto', 'taxa', 'multa', 'juros', 'cartorio', 'despachante'], isDefault: true },
  { categoryId: 'investimentos', label: 'Investimentos', color: '#22c55e', icon: 'TrendingUp', keywords: ['corretora', 'selic', 'cdi', 'acoes', 'fiis', 'poupanca', 'investimento', 'nubank', 'rico', 'xp', 'tesouro', 'cripto', 'bitcoin', 'binance'], isDefault: true },
  { categoryId: 'tecnologia', label: 'Tecnologia', color: '#38bdf8', icon: 'Laptop', keywords: ['computador', 'celular', 'smartphone', 'software', 'app', 'aplicativo', 'fone', 'hardware', 'apple', 'samsung', 'kabum', 'pichau', 'terabyte', 'mouse', 'teclado', 'monitor'], isDefault: true },
  { categoryId: 'beleza', label: 'Beleza / Cuidados', color: '#f43f5e', icon: 'Sparkles', keywords: ['cabelo', 'salao', 'salão', 'maquiagem', 'unha', 'manicure', 'barbearia', 'barbeiro', 'natura', 'boticario', 'perfume', 'estetica', 'skincare'], isDefault: true },
  { categoryId: 'presentes', label: 'Presentes / Doações', color: '#fbbf24', icon: 'Gift', keywords: ['presente', 'flor', 'namorado', 'namorada', 'aniversario', 'casamento', 'doacao', 'doação', 'caridade'], isDefault: true },
  { categoryId: 'outros', label: 'Outros', color: '#6b7280', icon: 'CircleEllipsis', keywords: [], isDefault: true },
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

const seedingInFlight = new Map<string, Promise<void>>();

function isMongoDuplicateKeyError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { code?: number; writeErrors?: Array<{ code?: number }> };
  if (e.code === 11000) return true;
  if (Array.isArray(e.writeErrors) && e.writeErrors.length > 0) {
    return e.writeErrors.every((we) => we?.code === 11000);
  }
  return false;
}

async function runSeedStep(label: string, userId: string, fn: () => Promise<unknown>): Promise<void> {
  try {
    await fn();
  } catch (err) {
    if (isMongoDuplicateKeyError(err)) return;
    console.error(`Erro ao criar ${label} iniciais para o usuário ${userId}:`, err);
  }
}

export async function seedInitialUserData(userId: string, isNewUser = false) {
  if (!userId) return;

  const existing = seedingInFlight.get(userId);
  if (existing) {
    return existing;
  }

  const job = (async () => {
    try {
      const [catCount, accCount, pref] = await Promise.all([
        isNewUser ? Promise.resolve(0) : CategoryModel.countDocuments({ userId }),
        isNewUser ? Promise.resolve(0) : AccountModel.countDocuments({ userId }),
        isNewUser ? Promise.resolve(null) : PreferenceModel.findOne({ userId }).select('_id').lean(),
      ]);

      const isFirstTimeSetup = isNewUser || (catCount === 0 && accCount === 0 && !pref);
      const tasks: Array<Promise<void>> = [];

      if (catCount === 0 && isFirstTimeSetup) {
        const catOps = DEFAULT_SYSTEM_CATEGORIES.map((c, index) => ({
          updateOne: {
            filter: { userId, categoryId: c.categoryId },
            update: { $setOnInsert: { userId, ...c, order: index } },
            upsert: true,
          },
        }));
        tasks.push(runSeedStep('categorias', userId, () => CategoryModel.bulkWrite(catOps, { ordered: false })));
      }

      if (accCount === 0 && isFirstTimeSetup) {
        const accOps = DEFAULT_SYSTEM_ACCOUNTS.map((a, index) => ({
          updateOne: {
            filter: { userId, accountId: a.accountId },
            update: { $setOnInsert: { userId, ...a, order: index } },
            upsert: true,
          },
        }));
        tasks.push(runSeedStep('contas', userId, () => AccountModel.bulkWrite(accOps, { ordered: false })));
      }

      if (isFirstTimeSetup) {
        tasks.push(
          runSeedStep('orçamentos', userId, async () => {
            const budgetCount = isNewUser ? 0 : await BudgetModel.countDocuments({ userId });
            if (budgetCount === 0) {
              const budgetOps = Object.entries(DEFAULT_SYSTEM_BUDGETS).map(([categoryKey, limitAmount]) => ({
                updateOne: {
                  filter: { userId, categoryKey, period: 'monthly' },
                  update: { $setOnInsert: { userId, categoryKey, limitAmount, period: 'monthly' } },
                  upsert: true,
                },
              }));
              await BudgetModel.bulkWrite(budgetOps, { ordered: false });
            }
          })
        );
      }

      if (!pref) {
        // Upsert atômico + tolerância a E11000 em chamadas concorrentes no primeiro login
        tasks.push(
          runSeedStep('preferências', userId, () =>
            PreferenceModel.findOneAndUpdate(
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
                  cashBalanceAdjustment: 0,
                  cashBalanceMode: 'auto',
                  manualCashBalance: 0,
                },
              },
              { upsert: true }
            )
          )
        );
      }

      if (tasks.length > 0) {
        await Promise.all(tasks);
      }
    } catch (err) {
      console.error(`Erro ao criar dados iniciais para o usuário ${userId}:`, err);
    } finally {
      seedingInFlight.delete(userId);
    }
  })();

  seedingInFlight.set(userId, job);
  return job;
}
