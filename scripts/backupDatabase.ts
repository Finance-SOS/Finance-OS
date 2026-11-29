import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import { connectDB } from '../api/_lib/db.js';
import {
  UserModel,
  TransactionModel,
  IncomeModel,
  FolderModel,
  CategoryModel,
  AccountModel,
  BudgetModel,
  PreferenceModel,
  NoteModel,
  FuturePurchaseModel,
  SavingsGoalModel,
} from '../api/_lib/models.js';

/**
 * Script de backup automatizado do MongoDB com rotação por retenção (Item 31).
 * Uso: npm run db:backup
 * Variáveis opcionais:
 *  - BACKUP_DIR (padrão: ./backups)
 *  - BACKUP_RETENTION_DAYS (padrão: 14)
 */
async function runBackup() {
  const connected = await connectDB();
  if (!connected) {
    console.error('❌ Não foi possível conectar ao MongoDB. Verifique MONGODB_URI.');
    process.exit(1);
  }

  const backupDir = path.resolve(process.cwd(), process.env.BACKUP_DIR || 'backups');
  const retentionDays = Math.max(1, parseInt(process.env.BACKUP_RETENTION_DAYS || '14', 10) || 14);
  fs.mkdirSync(backupDir, { recursive: true });

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const targetFile = path.join(backupDir, `financas-backup-${timestamp}.json`);

  const [
    users,
    transactions,
    incomes,
    folders,
    categories,
    accounts,
    budgets,
    preferences,
    notes,
    futurePurchases,
    savingsGoals,
  ] = await Promise.all([
    // Exclui campos de OTP transitórios do snapshot
    UserModel.find({}).select('-resetCode -resetCodeExpires -resetCodeAttempts -resetCodeLastSentAt').lean(),
    TransactionModel.find({}).lean(),
    IncomeModel.find({}).lean(),
    FolderModel.find({}).lean(),
    CategoryModel.find({}).lean(),
    AccountModel.find({}).lean(),
    BudgetModel.find({}).lean(),
    PreferenceModel.find({}).lean(),
    NoteModel.find({}).lean(),
    FuturePurchaseModel.find({}).lean(),
    SavingsGoalModel.find({}).lean(),
  ]);

  const snapshot = {
    createdAt: new Date().toISOString(),
    schemaVersion: '3.0.0',
    counts: {
      users: users.length,
      transactions: transactions.length,
      incomes: incomes.length,
      folders: folders.length,
      categories: categories.length,
      accounts: accounts.length,
      budgets: budgets.length,
      preferences: preferences.length,
      notes: notes.length,
      futurePurchases: futurePurchases.length,
      savingsGoals: savingsGoals.length,
    },
    collections: {
      users,
      transactions,
      incomes,
      folders,
      categories,
      accounts,
      budgets,
      preferences,
      notes,
      futurePurchases,
      savingsGoals,
    },
  };

  fs.writeFileSync(targetFile, JSON.stringify(snapshot, null, 2), { encoding: 'utf8', mode: 0o600 });
  console.log(`✅ Backup salvo em: ${targetFile}`);

  // Rotação automática removendo snapshots mais antigos que BACKUP_RETENTION_DAYS
  const cutoffMs = Date.now() - retentionDays * 24 * 60 * 60 * 1000;
  const files = fs.readdirSync(backupDir).filter((f) => f.startsWith('financas-backup-') && f.endsWith('.json'));
  let removed = 0;
  for (const file of files) {
    const full = path.join(backupDir, file);
    const stat = fs.statSync(full);
    if (stat.mtimeMs < cutoffMs) {
      fs.unlinkSync(full);
      removed += 1;
    }
  }
  if (removed > 0) {
    console.log(`🧹 Rotação aplicada: ${removed} backup(s) anterior(es) a ${retentionDays} dias removido(s).`);
  }

  await mongoose.disconnect();
}

runBackup().catch(async (err) => {
  console.error('❌ Falha ao executar backup:', err instanceof Error ? err.message : String(err));
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
