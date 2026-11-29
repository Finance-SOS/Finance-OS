import dotenv from 'dotenv';
import mongoose from 'mongoose';
import path from 'path';
import { pathToFileURL } from 'url';
import {
  AccountModel,
  BudgetModel,
  CategoryModel,
  PreferenceModel,
  UserModel,
} from '../api/_lib/models.js';
import {
  DEFAULT_SYSTEM_ACCOUNTS,
  DEFAULT_SYSTEM_BUDGETS,
  DEFAULT_SYSTEM_CATEGORIES,
} from '../api/_lib/initialUserData.js';
import { DEFAULT_PREFERENCES } from '../src/lib/settings';

dotenv.config();
dotenv.config({ path: '.env.local', override: true });

export async function exportAllToDB(options: { force?: boolean } = {}) {
  const uri = (
    process.env.MONGODB_URI ||
    process.env.MONGODB_URL ||
    process.env.MONGODB_CONNECTION_STRING ||
    ''
  ).trim();

  if (!uri) {
    throw new Error('MONGODB_URI não configurada no .env ou .env.local.');
  }

  const ownerEmail = (process.env.OWNER_EMAIL || '').trim().toLowerCase();
  if (!ownerEmail) {
    throw new Error('OWNER_EMAIL não configurada no .env ou .env.local.');
  }

  console.log('🔌 Conectando ao MongoDB Atlas...');
  await mongoose.connect(uri);
  console.log('✅ Conexão estabelecida com sucesso!');

  try {
    const ownerUser = await UserModel.findOne({ email: ownerEmail }).lean();
    if (!ownerUser) {
      throw new Error(`Usuário proprietário (${ownerEmail}) não encontrado no banco.`);
    }

    const userId = String(ownerUser._id);
    const updateOp = options.force ? '$set' : '$setOnInsert';

    const catOps = DEFAULT_SYSTEM_CATEGORIES.map((c, index) => ({
      updateOne: {
        filter: { userId, categoryId: c.categoryId },
        update: { [updateOp]: { userId, ...c, order: index } },
        upsert: true,
      },
    }));
    await CategoryModel.bulkWrite(catOps);

    const accOps = DEFAULT_SYSTEM_ACCOUNTS.map((a, index) => ({
      updateOne: {
        filter: { userId, accountId: a.accountId },
        update: { [updateOp]: { userId, ...a, order: index } },
        upsert: true,
      },
    }));
    await AccountModel.bulkWrite(accOps);

    const budgetOps = Object.entries(DEFAULT_SYSTEM_BUDGETS).map(([categoryKey, limitAmount]) => ({
      updateOne: {
        filter: { userId, categoryKey, period: 'monthly' },
        update: { [updateOp]: { userId, categoryKey, limitAmount, period: 'monthly' } },
        upsert: true,
      },
    }));
    await BudgetModel.bulkWrite(budgetOps);

    await PreferenceModel.findOneAndUpdate(
      { userId },
      { $setOnInsert: { userId, ...DEFAULT_PREFERENCES } },
      { upsert: true }
    );

    const [totalCats, totalAccs, totalBudgets, totalPrefs] = await Promise.all([
      CategoryModel.countDocuments({ userId }),
      AccountModel.countDocuments({ userId }),
      BudgetModel.countDocuments({ userId }),
      PreferenceModel.countDocuments({ userId }),
    ]);

    console.log('\n=======================================================');
    console.log('🎉 TODAS AS TABELAS FORAM SINCRONIZADAS NO MONGODB!');
    console.log('=======================================================');
    console.log(`📁 1. Tabela "categories"   -> ${totalCats} registros`);
    console.log(`📁 2. Tabela "accounts"     -> ${totalAccs} registros`);
    console.log(`📁 3. Tabela "budgets"      -> ${totalBudgets} registros`);
    console.log(`📁 4. Tabela "preferences"  -> ${totalPrefs} registros`);
    console.log('=======================================================\n');
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Conexão finalizada com sucesso!');
  }
}

const isDirectRun =
  Boolean(process.argv[1]) && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isDirectRun) {
  const force = process.argv.includes('--force');
  exportAllToDB({ force }).catch((err) => {
    console.error('❌ Erro fatal:', err instanceof Error ? err.message : err);
    process.exit(1);
  });
}
