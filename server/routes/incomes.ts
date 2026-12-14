import { Router, type Response } from 'express';
import { connectDB } from '../../api/_lib/db.js';
import {
  bulkDeleteIncomesService,
  bulkImportIncomesService,
  bulkUpdateIncomesService,
  createIncomeService,
  deleteIncomeService,
  getIncomeAttachmentService,
  listIncomesService,
  updateIncomeService,
} from '../../api/_lib/services/incomes.js';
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

router.get('/', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!(await ensureConnected(res)) || !req.user) return;
    const result = await listIncomesService(req.user.userId);
    res.status(result.status).json(result.body);
  } catch (error) {
    console.error('[GET /api/incomes]', error);
    res.status(500).json({ error: 'Failed to fetch incomes' });
  }
});

router.get('/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!(await ensureConnected(res)) || !req.user) return;
    const result = await getIncomeAttachmentService(req.user.userId, String(req.params.id || ''));
    res.status(result.status).json(result.body);
  } catch (error) {
    console.error('[GET /api/incomes/:id]', error);
    res.status(500).json({ error: 'Failed to fetch income attachment' });
  }
});

router.post('/bulk', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!(await ensureConnected(res)) || !req.user) return;
    const result = await bulkImportIncomesService(req.user.userId, req.body);
    res.status(result.status).json(result.body);
  } catch (error) {
    console.error('[POST /api/incomes/bulk]', error);
    res.status(500).json({ error: 'Failed to import incomes' });
  }
});

const handleBulkUpdate = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!(await ensureConnected(res)) || !req.user) return;
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const result = await bulkUpdateIncomesService(req.user.userId, body);
    res.status(result.status).json(result.body);
  } catch (error) {
    console.error('[PATCH /api/incomes/bulk]', error);
    res.status(500).json({ error: 'Failed to bulk update incomes' });
  }
};

router.patch('/bulk', handleBulkUpdate);
router.put('/bulk', handleBulkUpdate);

router.delete('/bulk', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!(await ensureConnected(res)) || !req.user) return;
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const result = await bulkDeleteIncomesService(req.user.userId, body);
    res.status(result.status).json(result.body);
  } catch (error) {
    console.error('[DELETE /api/incomes/bulk]', error);
    res.status(500).json({ error: 'Failed to bulk delete incomes' });
  }
});

router.post('/', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!(await ensureConnected(res)) || !req.user) return;
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const result = await createIncomeService(req.user.userId, body);
    res.status(result.status).json(result.body);
  } catch (error) {
    console.error('[POST /api/incomes]', error);
    res.status(500).json({ error: 'Failed to add income' });
  }
});

router.put('/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!(await ensureConnected(res)) || !req.user) return;
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const result = await updateIncomeService(req.user.userId, String(req.params.id || ''), body);
    res.status(result.status).json(result.body);
  } catch (error) {
    console.error('[PUT /api/incomes/:id]', error);
    res.status(500).json({ error: 'Failed to update income' });
  }
});

router.delete('/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!(await ensureConnected(res)) || !req.user) return;
    const result = await deleteIncomeService(req.user.userId, String(req.params.id || ''));
    res.status(result.status).json(result.body);
  } catch (error) {
    console.error('[DELETE /api/incomes/:id]', error);
    res.status(500).json({ error: 'Failed to delete income' });
  }
});

export default router;
