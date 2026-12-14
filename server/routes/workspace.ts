import { Router, type Response } from 'express';
import { connectDB } from '../../api/_lib/db.js';
import {
  createFuturePurchaseService,
  createNoteService,
  createSavingsGoalService,
  deleteFuturePurchaseService,
  deleteNoteService,
  deleteSavingsGoalService,
  getSyncStateService,
  listFuturePurchasesService,
  listNotesService,
  listSavingsGoalsService,
  updateFuturePurchaseService,
  updateNoteService,
  updateSavingsGoalService,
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

// --- Notes ---
router.get('/notes', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!(await ensureConnected(res)) || !req.user) return;
    const result = await listNotesService(req.user.userId);
    res.status(result.status).json(result.body);
  } catch (error) {
    console.error('[GET /api/notes]', error);
    res.status(500).json({ error: 'Failed to fetch notes' });
  }
});

router.post('/notes', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!(await ensureConnected(res)) || !req.user) return;
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const result = await createNoteService(req.user.userId, body);
    res.status(result.status).json(result.body);
  } catch (error) {
    console.error('[POST /api/notes]', error);
    res.status(500).json({ error: 'Failed to create note' });
  }
});

router.put('/notes/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!(await ensureConnected(res)) || !req.user) return;
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const result = await updateNoteService(req.user.userId, String(req.params.id || ''), body);
    res.status(result.status).json(result.body);
  } catch (error) {
    console.error('[PUT /api/notes/:id]', error);
    res.status(500).json({ error: 'Failed to update note' });
  }
});

router.delete('/notes/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!(await ensureConnected(res)) || !req.user) return;
    const result = await deleteNoteService(req.user.userId, String(req.params.id || ''));
    res.status(result.status).json(result.body);
  } catch (error) {
    console.error('[DELETE /api/notes/:id]', error);
    res.status(500).json({ error: 'Failed to delete note' });
  }
});

// --- Future Purchases ---
router.get('/future-purchases', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!(await ensureConnected(res)) || !req.user) return;
    const result = await listFuturePurchasesService(req.user.userId);
    res.status(result.status).json(result.body);
  } catch (error) {
    console.error('[GET /api/future-purchases]', error);
    res.status(500).json({ error: 'Failed to fetch future purchases' });
  }
});

router.post('/future-purchases', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!(await ensureConnected(res)) || !req.user) return;
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const result = await createFuturePurchaseService(req.user.userId, body);
    res.status(result.status).json(result.body);
  } catch (error) {
    console.error('[POST /api/future-purchases]', error);
    res.status(500).json({ error: 'Failed to create future purchase' });
  }
});

router.put('/future-purchases/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!(await ensureConnected(res)) || !req.user) return;
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const result = await updateFuturePurchaseService(req.user.userId, String(req.params.id || ''), body);
    res.status(result.status).json(result.body);
  } catch (error) {
    console.error('[PUT /api/future-purchases/:id]', error);
    res.status(500).json({ error: 'Failed to update future purchase' });
  }
});

router.delete('/future-purchases/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!(await ensureConnected(res)) || !req.user) return;
    const result = await deleteFuturePurchaseService(req.user.userId, String(req.params.id || ''));
    res.status(result.status).json(result.body);
  } catch (error) {
    console.error('[DELETE /api/future-purchases/:id]', error);
    res.status(500).json({ error: 'Failed to delete future purchase' });
  }
});

// --- Savings Goals ---
router.get('/savings-goals', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!(await ensureConnected(res)) || !req.user) return;
    const result = await listSavingsGoalsService(req.user.userId);
    res.status(result.status).json(result.body);
  } catch (error) {
    console.error('[GET /api/savings-goals]', error);
    res.status(500).json({ error: 'Failed to fetch savings goals' });
  }
});

router.post('/savings-goals', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!(await ensureConnected(res)) || !req.user) return;
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const result = await createSavingsGoalService(req.user.userId, body);
    res.status(result.status).json(result.body);
  } catch (error) {
    console.error('[POST /api/savings-goals]', error);
    res.status(500).json({ error: 'Failed to create savings goal' });
  }
});

router.put('/savings-goals/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!(await ensureConnected(res)) || !req.user) return;
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const result = await updateSavingsGoalService(req.user.userId, String(req.params.id || ''), body);
    res.status(result.status).json(result.body);
  } catch (error) {
    console.error('[PUT /api/savings-goals/:id]', error);
    res.status(500).json({ error: 'Failed to update savings goal' });
  }
});

router.delete('/savings-goals/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!(await ensureConnected(res)) || !req.user) return;
    const result = await deleteSavingsGoalService(req.user.userId, String(req.params.id || ''));
    res.status(result.status).json(result.body);
  } catch (error) {
    console.error('[DELETE /api/savings-goals/:id]', error);
    res.status(500).json({ error: 'Failed to delete savings goal' });
  }
});

// --- Cross-Device Sync State (+ optional ?include=bootstrap) ---
router.get('/sync', async (req: AuthenticatedRequest, res: Response) => {
  try {
    res.setHeader('Cache-Control', 'no-store');
    if (!(await ensureConnected(res)) || !req.user) return;
    const includeBootstrap = req.query?.include === 'bootstrap';
    const result = await getSyncStateService(req.user, { includeBootstrap });
    res.status(result.status).json(result.body);
  } catch (error) {
    console.error('[GET /api/sync]', error);
    res.status(500).json({ error: 'Failed to fetch sync state' });
  }
});

export default router;
