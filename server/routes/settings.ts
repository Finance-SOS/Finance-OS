import { Router, type Response } from 'express';
import { connectDB } from '../../api/_lib/db.js';
import {
  deleteAccountService,
  deleteCategoryService,
  getPreferencesService,
  listAccountsService,
  listBudgetsService,
  listCategoriesService,
  syncAccountsService,
  syncBudgetsService,
  syncCategoriesService,
  updatePreferencesService,
  upsertAccountService,
  upsertBudgetService,
  upsertCategoryService,
} from '../../api/_lib/services.js';
import { authenticateToken, type AuthenticatedRequest } from '../middleware/auth.js';

const router = Router();
router.use(authenticateToken);

async function ensureConnected(res: Response): Promise<boolean> {
  const connected = await connectDB();
  if (!connected) {
    res.status(503).json({ error: 'Database not connected' });
    return false;
  }
  return true;
}

// --- Categories ---
router.get('/categories', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!(await ensureConnected(res)) || !req.user) return;
    const result = await listCategoriesService(req.user.userId);
    res.status(result.status).json(result.body);
  } catch (error) {
    console.error('[GET /api/categories]', error);
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
});

router.post('/categories/sync', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!(await ensureConnected(res)) || !req.user) return;
    const result = await syncCategoriesService(req.user.userId, req.body);
    res.status(result.status).json(result.body);
  } catch (error) {
    console.error('[POST /api/categories/sync]', error);
    res.status(500).json({ error: 'Falha ao sincronizar categorias' });
  }
});

router.post('/categories', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!(await ensureConnected(res)) || !req.user) return;
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const result = await upsertCategoryService(req.user.userId, body);
    res.status(result.status).json(result.body);
  } catch (error) {
    console.error('[POST /api/categories]', error);
    res.status(500).json({ error: 'Failed to save category' });
  }
});

router.delete('/categories/:categoryId', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!(await ensureConnected(res)) || !req.user) return;
    const result = await deleteCategoryService(req.user.userId, String(req.params.categoryId || ''));
    res.status(result.status).json(result.body);
  } catch (error) {
    console.error('[DELETE /api/categories/:categoryId]', error);
    res.status(500).json({ error: 'Failed to delete category' });
  }
});

// --- Budgets ---
router.get('/budgets', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!(await ensureConnected(res)) || !req.user) return;
    const result = await listBudgetsService(req.user.userId);
    res.status(result.status).json(result.body);
  } catch (error) {
    console.error('[GET /api/budgets]', error);
    res.status(500).json({ error: 'Failed to fetch budgets' });
  }
});

router.post('/budgets/sync', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!(await ensureConnected(res)) || !req.user) return;
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const result = await syncBudgetsService(req.user.userId, body);
    res.status(result.status).json(result.body);
  } catch (error) {
    console.error('[POST /api/budgets/sync]', error);
    res.status(500).json({ error: 'Falha ao sincronizar orçamentos' });
  }
});

router.post('/budgets', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!(await ensureConnected(res)) || !req.user) return;
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const result = await upsertBudgetService(req.user.userId, body);
    res.status(result.status).json(result.body);
  } catch (error) {
    console.error('[POST /api/budgets]', error);
    res.status(500).json({ error: 'Failed to update budget' });
  }
});

// --- Accounts ---
router.get('/accounts', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!(await ensureConnected(res)) || !req.user) return;
    const result = await listAccountsService(req.user.userId);
    res.status(result.status).json(result.body);
  } catch (error) {
    console.error('[GET /api/accounts]', error);
    res.status(500).json({ error: 'Failed to fetch accounts' });
  }
});

router.post('/accounts/sync', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!(await ensureConnected(res)) || !req.user) return;
    const result = await syncAccountsService(req.user.userId, req.body);
    res.status(result.status).json(result.body);
  } catch (error) {
    console.error('[POST /api/accounts/sync]', error);
    res.status(500).json({ error: 'Falha ao sincronizar contas bancárias' });
  }
});

router.post('/accounts', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!(await ensureConnected(res)) || !req.user) return;
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const result = await upsertAccountService(req.user.userId, body);
    res.status(result.status).json(result.body);
  } catch (error) {
    console.error('[POST /api/accounts]', error);
    res.status(500).json({ error: 'Failed to save account' });
  }
});

router.delete('/accounts/:accountId', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!(await ensureConnected(res)) || !req.user) return;
    const result = await deleteAccountService(req.user.userId, String(req.params.accountId || ''));
    res.status(result.status).json(result.body);
  } catch (error) {
    console.error('[DELETE /api/accounts/:accountId]', error);
    res.status(500).json({ error: 'Failed to delete account' });
  }
});

// --- Preferences ---
router.get('/preferences', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!(await ensureConnected(res)) || !req.user) return;
    const result = await getPreferencesService(req.user.userId);
    res.status(result.status).json(result.body);
  } catch (error) {
    console.error('[GET /api/preferences]', error);
    res.status(500).json({ error: 'Failed to fetch preferences' });
  }
});

const handlePreferencesUpdate = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!(await ensureConnected(res)) || !req.user) return;
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const result = await updatePreferencesService(req.user.userId, body);
    res.status(result.status).json(result.body);
  } catch (error) {
    console.error('[PUT /api/preferences]', error);
    res.status(500).json({ error: 'Failed to update preferences' });
  }
};

router.put('/preferences', handlePreferencesUpdate);
router.post('/preferences', handlePreferencesUpdate);

export default router;
