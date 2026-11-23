import { Router } from 'express';
import { connectDB } from '../../api/_lib/db.js';
import { CategoryModel, BudgetModel, AccountModel, PreferenceModel } from '../../api/_lib/models.js';
import { seedInitialUserData } from '../../api/_lib/initialUserData.js';
import { authenticateToken } from '../middleware/auth.js';

const router = Router();
router.use(authenticateToken);

// --- Categories ---
router.get('/categories', async (req: any, res: any) => {
  try {
    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Database not connected' });

    let categories = await CategoryModel.find({ userId: req.user.userId }).sort({ order: 1, label: 1 }).lean();
    if (!categories || categories.length === 0) {
      await seedInitialUserData(req.user.userId);
      categories = await CategoryModel.find({ userId: req.user.userId }).sort({ order: 1, label: 1 }).lean();
    }
    res.json(categories.map((c: any) => ({ ...c, id: c.categoryId || c.id || c._id?.toString() })));
  } catch {
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
});

router.post('/categories/sync', async (req: any, res: any) => {
  try {
    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Database not connected' });

    const rawList = Array.isArray(req.body) ? req.body : req.body.categories;
    if (!Array.isArray(rawList) || rawList.length === 0) {
      return res.status(400).json({ error: 'Lista de categorias vazia ou formato inválido.' });
    }

    const userId = req.user.userId;
    const bulkOps = rawList.map((cat: any, index: number) => {
      const categoryId = String(cat.id || cat.categoryId || cat.label).toLowerCase().trim().replace(/\s+/g, '_');
      return {
        updateOne: {
          filter: { userId, categoryId },
          update: {
            $set: {
              userId,
              categoryId,
              label: cat.label || cat.id || categoryId,
              color: cat.color || '#6b7280',
              icon: cat.icon || undefined,
              keywords: Array.isArray(cat.keywords) ? cat.keywords : undefined,
              isDefault: Boolean(cat.isDefault),
              order: index,
            },
          },
          upsert: true,
        },
      };
    });

    const result = await CategoryModel.bulkWrite(bulkOps);
    const sentCategoryIds = rawList.map((cat: any) =>
      String(cat.id || cat.categoryId || cat.label).toLowerCase().trim().replace(/\s+/g, '_')
    );
    await CategoryModel.deleteMany({ userId, categoryId: { $nin: sentCategoryIds } });

    const totalCount = await CategoryModel.countDocuments({ userId });
    res.json({
      message: `${rawList.length} categorias sincronizadas com sucesso para a tabela no banco de dados!`,
      upsertedCount: result.upsertedCount,
      modifiedCount: result.modifiedCount,
      totalCount,
    });
  } catch (error: any) {
    console.error('Error exporting categories to DB:', error);
    res.status(500).json({ error: `Falha ao exportar categorias: ${error?.message || error}` });
  }
});

router.post('/categories', async (req: any, res: any) => {
  try {
    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Database not connected' });

    const { id, categoryId, label, color, icon, keywords, isDefault } = req.body;
    const resolvedId = String(categoryId || id || label).toLowerCase().trim().replace(/\s+/g, '_');

    const cat = await CategoryModel.findOneAndUpdate(
      { userId: req.user.userId, categoryId: resolvedId },
      {
        userId: req.user.userId,
        categoryId: resolvedId,
        label: label || resolvedId,
        color: color || '#6b7280',
        icon,
        keywords,
        isDefault: Boolean(isDefault),
      },
      { upsert: true, returnDocument: 'after' }
    );
    res.status(201).json(cat);
  } catch {
    res.status(500).json({ error: 'Failed to save category' });
  }
});

router.delete('/categories/:categoryId', async (req: any, res: any) => {
  try {
    const connected = await connectDB();
    if (!connected) return res.json({ message: 'Category deleted (fallback)' });

    await CategoryModel.findOneAndDelete({ userId: req.user.userId, categoryId: req.params.categoryId });
    res.json({ message: 'Category deleted from database successfully' });
  } catch {
    res.status(500).json({ error: 'Failed to delete category' });
  }
});

// --- Budgets ---
router.get('/budgets', async (req: any, res: any) => {
  try {
    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Database not connected' });

    const budgets = await BudgetModel.find({ userId: req.user.userId }).lean();
    const budgetMap: Record<string, number> = {};
    budgets.forEach((b: any) => {
      if (b.categoryKey && Number(b.limitAmount) > 0) {
        budgetMap[b.categoryKey] = Number(b.limitAmount);
      }
    });
    res.json({ budgets: budgetMap, items: budgets });
  } catch {
    res.status(500).json({ error: 'Failed to fetch budgets' });
  }
});

router.post('/budgets/sync', async (req: any, res: any) => {
  try {
    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Database not connected' });

    const rawBudgets = req.body.budgets !== undefined ? req.body.budgets : req.body;
    if (!rawBudgets || typeof rawBudgets !== 'object') {
      return res.status(400).json({ error: 'Formato de orçamentos inválido' });
    }

    const userId = req.user.userId;
    const entries = Array.isArray(rawBudgets)
      ? rawBudgets.map((b: any) => [b.categoryKey || b.category, Number(b.limitAmount || b.amount) || 0])
      : Object.entries(rawBudgets);

    const validEntries = entries.filter(([catKey, amount]: any) => catKey && Number(amount) > 0);
    const bulkOps = validEntries.map(([catKey, limitAmount]: any) => ({
      updateOne: {
        filter: { userId, categoryKey: String(catKey).trim().toLowerCase(), period: 'monthly' },
        update: {
          $set: {
            userId,
            categoryKey: String(catKey).trim().toLowerCase(),
            limitAmount: Number(limitAmount) || 0,
            period: 'monthly',
          },
        },
        upsert: true,
      },
    }));

    if (bulkOps.length > 0) {
      await BudgetModel.bulkWrite(bulkOps);
    }

    const sentBudgetKeys = validEntries.map(([catKey]: any) => String(catKey).trim().toLowerCase());
    await BudgetModel.deleteMany({ userId, categoryKey: { $nin: sentBudgetKeys } });

    const totalCount = await BudgetModel.countDocuments({ userId });
    res.json({
      message: `${validEntries.length} tetos orçamentários sincronizados com sucesso para a tabela do banco de dados!`,
      totalCount,
    });
  } catch (error) {
    console.error('Error syncing budgets:', error);
    res.status(500).json({ error: 'Falha ao sincronizar orçamentos' });
  }
});

router.post('/budgets', async (req: any, res: any) => {
  try {
    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Database not connected' });

    const { categoryKey, limitAmount } = req.body;
    if (!categoryKey) return res.status(400).json({ error: 'Categoria obrigatória' });

    const key = String(categoryKey).trim().toLowerCase();
    const updated = await BudgetModel.findOneAndUpdate(
      { userId: req.user.userId, categoryKey: key, period: 'monthly' },
      { userId: req.user.userId, categoryKey: key, limitAmount: Number(limitAmount) || 0, period: 'monthly' },
      { upsert: true, returnDocument: 'after' }
    );
    res.json(updated);
  } catch {
    res.status(500).json({ error: 'Failed to update budget' });
  }
});

// --- Accounts ---
router.get('/accounts', async (req: any, res: any) => {
  try {
    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Database not connected' });

    let accounts = await AccountModel.find({ userId: req.user.userId }).sort({ order: 1, label: 1 }).lean();
    if (!accounts || accounts.length === 0) {
      await seedInitialUserData(req.user.userId);
      accounts = await AccountModel.find({ userId: req.user.userId }).sort({ order: 1, label: 1 }).lean();
    }
    res.json(accounts.map((acc: any) => ({ ...acc, id: acc.accountId || acc.id || acc._id?.toString() })));
  } catch {
    res.status(500).json({ error: 'Failed to fetch accounts' });
  }
});

router.post('/accounts/sync', async (req: any, res: any) => {
  try {
    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Database not connected' });

    const rawAccounts = Array.isArray(req.body) ? req.body : req.body.accounts;
    if (!Array.isArray(rawAccounts) || rawAccounts.length === 0) {
      return res.status(400).json({ error: 'Lista de contas bancárias inválida ou vazia' });
    }

    const userId = req.user.userId;
    const bulkOps = rawAccounts.map((acc: any, index: number) => {
      const accountId = String(acc.id || acc.accountId || acc.label).toLowerCase().trim().replace(/\s+/g, '_');
      return {
        updateOne: {
          filter: { userId, accountId },
          update: {
            $set: {
              userId,
              accountId,
              label: acc.label || acc.id || accountId,
              type: acc.type || 'checking',
              color: acc.color || '#3b82f6',
              institution: acc.institution,
              isDefault: Boolean(acc.isDefault),
              order: index,
            },
          },
          upsert: true,
        },
      };
    });

    const result = await AccountModel.bulkWrite(bulkOps);
    const sentAccountIds = rawAccounts.map((acc: any) =>
      String(acc.id || acc.accountId || acc.label).toLowerCase().trim().replace(/\s+/g, '_')
    );
    await AccountModel.deleteMany({ userId, accountId: { $nin: sentAccountIds } });

    const totalCount = await AccountModel.countDocuments({ userId });
    res.json({
      message: `${rawAccounts.length} contas bancárias sincronizadas com sucesso para a tabela do banco!`,
      upsertedCount: result.upsertedCount,
      totalCount,
    });
  } catch (error) {
    console.error('Error syncing accounts:', error);
    res.status(500).json({ error: 'Falha ao sincronizar contas bancárias' });
  }
});

router.post('/accounts', async (req: any, res: any) => {
  try {
    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Database not connected' });

    const { id, accountId, label, type, color, institution, isDefault } = req.body;
    const resolvedId = String(accountId || id || label).toLowerCase().trim().replace(/\s+/g, '_');

    const account = await AccountModel.findOneAndUpdate(
      { userId: req.user.userId, accountId: resolvedId },
      {
        userId: req.user.userId,
        accountId: resolvedId,
        label: label || resolvedId,
        type: type || 'checking',
        color: color || '#3b82f6',
        institution,
        isDefault: Boolean(isDefault),
      },
      { upsert: true, returnDocument: 'after' }
    );
    res.status(201).json(account);
  } catch {
    res.status(500).json({ error: 'Failed to save account' });
  }
});

router.delete('/accounts/:accountId', async (req: any, res: any) => {
  try {
    const connected = await connectDB();
    if (!connected) return res.json({ message: 'Account deleted (fallback)' });

    await AccountModel.findOneAndDelete({ userId: req.user.userId, accountId: req.params.accountId });
    res.json({ message: 'Conta bancária excluída com sucesso do banco de dados' });
  } catch {
    res.status(500).json({ error: 'Failed to delete account' });
  }
});

// --- Preferences ---
router.get('/preferences', async (req: any, res: any) => {
  try {
    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Database not connected' });

    let prefs = await PreferenceModel.findOne({ userId: req.user.userId }).lean();
    if (!prefs) {
      await seedInitialUserData(req.user.userId);
      prefs = await PreferenceModel.findOne({ userId: req.user.userId }).lean();
    }
    res.json(prefs || {});
  } catch {
    res.status(500).json({ error: 'Failed to fetch preferences' });
  }
});

const handlePreferencesUpdate = async (req: any, res: any) => {
  try {
    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Database not connected' });

    const {
      currency,
      privacyMode,
      accentTheme,
      animatedBg,
      reminderDays,
      sessionTimeoutMinutes,
      sessionWarningSeconds,
      maxSessionHours,
    } = req.body;

    const updated = await PreferenceModel.findOneAndUpdate(
      { userId: req.user.userId },
      {
        $set: {
          userId: req.user.userId,
          ...(currency !== undefined && { currency }),
          ...(privacyMode !== undefined && { privacyMode: Boolean(privacyMode) }),
          ...(accentTheme !== undefined && { accentTheme }),
          ...(animatedBg !== undefined && { animatedBg: Boolean(animatedBg) }),
          ...(reminderDays !== undefined && { reminderDays: Number(reminderDays) }),
          ...(sessionTimeoutMinutes !== undefined && { sessionTimeoutMinutes: Number(sessionTimeoutMinutes) }),
          ...(sessionWarningSeconds !== undefined && { sessionWarningSeconds: Number(sessionWarningSeconds) }),
          ...(maxSessionHours !== undefined && { maxSessionHours: Number(maxSessionHours) }),
        },
      },
      { upsert: true, returnDocument: 'after' }
    );
    res.json(updated);
  } catch {
    res.status(500).json({ error: 'Failed to update preferences' });
  }
};

router.put('/preferences', handlePreferencesUpdate);
router.post('/preferences', handlePreferencesUpdate);

export default router;
