import dotenv from 'dotenv';
import mongoose from 'mongoose';
import path from 'path';
import { pathToFileURL } from 'url';
import { CategoryModel, UserModel } from '../api/_lib/models.js';
import { DEFAULT_SYSTEM_CATEGORIES } from '../api/_lib/initialUserData.js';

dotenv.config();
dotenv.config({ path: '.env.local', override: true });

export async function exportCategoriesToDB(options: { force?: boolean } = {}) {
  const uri = (
    process.env.MONGODB_URI ||
    process.env.MONGODB_URL ||
    process.env.MONGODB_CONNECTION_STRING ||
    ''
  ).trim();

  if (!uri) {
    throw new Error('MONGODB_URI não está configurada no .env ou .env.local.');
  }

  const ownerEmail = (process.env.OWNER_EMAIL || '').trim().toLowerCase();
  if (!ownerEmail) {
    throw new Error('OWNER_EMAIL não está configurada no .env ou .env.local.');
  }

  console.log('🔌 Conectando ao MongoDB Atlas...');
  await mongoose.connect(uri);
  console.log('✅ Conectado com sucesso ao banco de dados!');

  try {
    const ownerUser = await UserModel.findOne({ email: ownerEmail }).lean();
    if (!ownerUser) {
      throw new Error(`Usuário proprietário (${ownerEmail}) não encontrado no banco.`);
    }

    const userId = String(ownerUser._id);
    const updateOp = options.force ? '$set' : '$setOnInsert';

    const bulkOps = DEFAULT_SYSTEM_CATEGORIES.map((cat, index) => ({
      updateOne: {
        filter: { userId, categoryId: cat.categoryId },
        update: { [updateOp]: { userId, ...cat, order: index } },
        upsert: true,
      },
    }));

    const result = await CategoryModel.bulkWrite(bulkOps);
    const totalInCollection = await CategoryModel.countDocuments({ userId });

    console.log('\n=======================================================');
    console.log('🎉 EXPORTAÇÃO CONCLUÍDA COM SUCESSO!');
    console.log('=======================================================');
    console.log(`➕ Categorias inseridas (novas): ${result.upsertedCount}`);
    console.log(`🔄 Categorias atualizadas: ${result.modifiedCount}`);
    console.log(`📊 Total de registros para o proprietário: ${totalInCollection}`);
    console.log('=======================================================\n');
  } finally {
    await mongoose.disconnect();
    console.log('\n🔌 Conexão com o banco finalizada.');
  }
}

const isDirectRun =
  Boolean(process.argv[1]) && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isDirectRun) {
  const force = process.argv.includes('--force');
  exportCategoriesToDB({ force }).catch((err) => {
    console.error('❌ Erro fatal durante a exportação:', err instanceof Error ? err.message : err);
    process.exit(1);
  });
}
