import { Router, type Response } from 'express';
import { connectDB } from '../../api/_lib/db.js';
import {
  bulkDeleteTransactionsService,
  bulkImportTransactionsService,
  bulkUpdateTransactionsService,
  createTransactionService,
  deleteTransactionService,
  getTransactionAttachmentService,
  listTransactionsService,
  updateTransactionService,
} from '../../api/_lib/services/transactions.js';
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
    const result = await listTransactionsService(req.user.userId);
    res.status(result.status).json(result.body);
  } catch (error) {
    console.error('[GET /api/transactions]', error);
    res.status(500).json({ error: 'Failed to fetch transactions' });
  }
});

router.get('/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!(await ensureConnected(res)) || !req.user) return;
    const result = await getTransactionAttachmentService(req.user.userId, String(req.params.id || ''));
    res.status(result.status).json(result.body);
  } catch (error) {
    console.error('[GET /api/transactions/:id]', error);
    res.status(500).json({ error: 'Failed to fetch transaction attachment' });
  }
});

router.post('/bulk', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!(await ensureConnected(res)) || !req.user) return;
    const result = await bulkImportTransactionsService(req.user.userId, req.body);
    res.status(result.status).json(result.body);
  } catch (error) {
    console.error('[POST /api/transactions/bulk]', error);
    res.status(500).json({ error: 'Failed to import transactions' });
  }
});

const handleBulkUpdate = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!(await ensureConnected(res)) || !req.user) return;
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const result = await bulkUpdateTransactionsService(req.user.userId, body);
    res.status(result.status).json(result.body);
  } catch (error) {
    console.error('[PATCH /api/transactions/bulk]', error);
    res.status(500).json({ error: 'Failed to bulk update transactions' });
  }
};

router.patch('/bulk', handleBulkUpdate);
router.put('/bulk', handleBulkUpdate);

router.delete('/bulk', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!(await ensureConnected(res)) || !req.user) return;
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const result = await bulkDeleteTransactionsService(req.user.userId, body);
    res.status(result.status).json(result.body);
  } catch (error) {
    console.error('[DELETE /api/transactions/bulk]', error);
    res.status(500).json({ error: 'Failed to bulk delete transactions' });
  }
});

router.post('/', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!(await ensureConnected(res)) || !req.user) return;
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const result = await createTransactionService(req.user.userId, body);
    res.status(result.status).json(result.body);
  } catch (error) {
    console.error('[POST /api/transactions]', error);
    res.status(500).json({ error: 'Failed to add transaction' });
  }
});

router.put('/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!(await ensureConnected(res)) || !req.user) return;
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const result = await updateTransactionService(req.user.userId, String(req.params.id || ''), body);
    res.status(result.status).json(result.body);
  } catch (error) {
    console.error('[PUT /api/transactions/:id]', error);
    res.status(500).json({ error: 'Failed to update transaction' });
  }
});

router.delete('/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!(await ensureConnected(res)) || !req.user) return;
    const result = await deleteTransactionService(req.user.userId, String(req.params.id || ''));
    res.status(result.status).json(result.body);
  } catch (error) {
    console.error('[DELETE /api/transactions/:id]', error);
    res.status(500).json({ error: 'Failed to delete transaction' });
  }
});

export default router;
